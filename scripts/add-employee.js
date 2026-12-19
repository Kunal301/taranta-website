import { db, hashPassword } from '../db.js';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
const rl=createInterface({input,output});
try {
  const empId=(await rl.question('Employee ID (e.g. EMP001): ')).trim().toUpperCase();
  const name=(await rl.question('Employee name: ')).trim();
  const password=await rl.question('Initial password (at least 12 characters; input visible): ');
  if(!/^EMP[A-Z0-9_-]{1,30}$/.test(empId) || !name || password.length<12) throw new Error('Invalid employee ID, name, or password (minimum 12 characters).');
  const {salt,hash}=hashPassword(password);
  db.prepare('INSERT INTO employees(emp_id,name,salt,password_hash) VALUES(?,?,?,?)').run(empId,name,salt,hash);
  console.log(`Employee ${empId} created.`);
} catch(err) { console.error(err.message); process.exitCode=1; } finally { rl.close(); }
