import express from 'express';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, verifyPassword, hashToken } from './db.js';
const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const prod = process.env.NODE_ENV === 'production';
const COOKIE = 'taranta_session';
const TTL = 8 * 60 * 60 * 1000;
const failures = new Map();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));
app.use((req, res, next) => { res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('Referrer-Policy','strict-origin-when-cross-origin'); res.setHeader('X-Frame-Options','DENY'); next(); });
function parseCookie(req) { return (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || ''; }
function putCookie(res, token, maxAge = TTL) { res.cookie(COOKIE, token, { httpOnly: true, secure: prod, sameSite: 'strict', path: '/', maxAge }); }
function session(req) {
  const token = parseCookie(req);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  return db.prepare(`SELECT s.token_hash,s.emp_id,s.created_at,s.expires_at,e.name FROM sessions s JOIN employees e ON e.emp_id=s.emp_id WHERE s.token_hash=? AND s.expires_at>? AND e.active=1`).get(hashToken(token), Date.now()) || null;
}
function requireAuth(req,res,next) { req.session = session(req); if (!req.session) return res.status(401).json({error:'Please sign in to continue.'}); next(); }
function noStore(req,res,next) { res.set('Cache-Control','no-store'); next(); }
function sameOrigin(req,res,next) { if (['POST','PUT','PATCH','DELETE'].includes(req.method)) { const origin=req.get('origin'); if (origin && origin !== `${req.protocol}://${req.get('host')}`) return res.status(403).json({error:'Invalid request origin.'}); } next(); }
app.use('/api', noStore, sameOrigin);
app.post('/api/auth/login',(req,res)=>{
 const empId=String(req.body?.empId || '').trim().toUpperCase();
 const password=req.body?.password;
 const ip=req.ip;
 const key=`${ip}:${empId}`;
 const prev=failures.get(key);
 if (prev && prev.until>Date.now()) return res.status(429).json({error:'Too many attempts. Try again later.'});
 if (!/^EMP[A-Z0-9_-]{1,30}$/.test(empId) || typeof password!=='string' || password.length>1024) return res.status(400).json({error:'Enter a valid employee ID and password.'});
 const user=db.prepare('SELECT * FROM employees WHERE emp_id=? AND active=1').get(empId);
 // Always perform expensive password hash even for unknown users.
 const fallback={salt:'00000000000000000000000000000000',password_hash:'00'.repeat(64)};
 const valid=verifyPassword(password,user || fallback) && !!user;
 if(!valid) { const count=(prev && prev.reset>Date.now() ? prev.count:0)+1; failures.set(key,{count,reset:Date.now()+15*60_000,until:count>=5?Date.now()+15*60_000:0}); return res.status(401).json({error:'Invalid employee ID or password.'}); }
 failures.delete(key);
 const token=randomBytes(32).toString('hex');
 const now=new Date(); const expiry=Date.now()+TTL;
 db.prepare('INSERT INTO sessions(token_hash,emp_id,created_at,expires_at) VALUES(?,?,?,?)').run(hashToken(token),empId,now.toISOString(),expiry);
 db.prepare('INSERT INTO attendance(emp_id,type,occurred_at,session_id) VALUES(?,?,?,?)').run(empId,'clock-in',now.toISOString(),token.slice(0,8));
 putCookie(res,token);
 return res.json({employee:{empId,name:user.name},loginAt:now.toISOString(),expiresAt:new Date(expiry).toISOString()});
});
app.get('/api/auth/me', requireAuth, (req,res)=>res.json({employee:{empId:req.session.emp_id,name:req.session.name},loginAt:req.session.created_at,expiresAt:new Date(req.session.expires_at).toISOString()}));
app.post('/api/auth/logout',requireAuth,(req,res)=>{
 const token=parseCookie(req);const now=new Date();
 db.prepare('INSERT INTO attendance(emp_id,type,occurred_at,session_id) VALUES(?,?,?,?)').run(req.session.emp_id,'clock-out',now.toISOString(),token.slice(0,8));
 db.prepare('DELETE FROM sessions WHERE token_hash=?').run(req.session.token_hash);
 res.clearCookie(COOKIE,{path:'/',sameSite:'strict',secure:prod,httpOnly:true});
 res.json({ok:true});
});
app.get('/api/attendance', requireAuth, (req,res)=>{
 const rows=db.prepare('SELECT id,type,emp_id AS empId,occurred_at AS timestamp,session_id AS sessionId FROM attendance WHERE emp_id=? ORDER BY id DESC LIMIT 1000').all(req.session.emp_id);
 res.json({records:rows});
});
app.get('/dashboard.html', noStore, (req,res)=>{
 if(!session(req)) return res.redirect(303,'/login.html');
 res.sendFile(path.join(root,'public','dashboard.html'));
});
app.use(express.static(path.join(root,'public'),{index:'index.html',extensions:false}));
app.use((err,req,res,next)=>{ console.error(err); res.status(500).json({error:'Server error.'}); });
const port=Number(process.env.PORT||3000);
app.listen(port,()=>console.log(`Taranta running at http://localhost:${port}`));
