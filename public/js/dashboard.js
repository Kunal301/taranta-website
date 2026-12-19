let currentEmployee=null, sessionStart=null, records=[];
const $=id=>document.getElementById(id);
const setText=(id,value)=>{if($(id))$(id).textContent=String(value)};
const formatDate=d=>new Date(d).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'medium'});
async function api(url,options={}) {const response=await fetch(url,{credentials:'same-origin',...options});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error || 'Request failed');return data;}
async function initDashboard(){
 try{const data=await api('/api/auth/me');currentEmployee=data.employee.empId;sessionStart=new Date(data.loginAt);
 setText('dash-emp-name',data.employee.name);setText('dash-session-greeting','Session active since '+formatDate(data.loginAt));setText('sess-emp-id',data.employee.empId);setText('sess-login-time',formatDate(data.loginAt));setText('sess-token','Protected server session');
 await refreshRecords();$('guard-screen').classList.add('fade-out');setTimeout(()=>$('guard-screen')?.remove(),550);updateTime();setInterval(updateTime,1000);
 }catch(e){window.location.replace('/login.html');}
}
async function refreshRecords(){const data=await api('/api/attendance');records=data.records;renderLog();updateStats();}
function updateStats(){const ins=records.filter(x=>x.type==='clock-in').length,outs=records.filter(x=>x.type==='clock-out').length;
setText('stat-total-in',ins);setText('stat-total-out',outs);setText('stat-sessions',ins);$('stat-status').innerHTML='<span style="color:var(--success);font-size:1.5rem;font-family:Cormorant Garamond,serif">● Active</span>'}
function renderLog(){const body=$('attend-tbody');body.replaceChildren();if(!records.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.className='table-empty';td.textContent='No attendance records yet.';tr.append(td);body.append(tr);return;}
for(const [i,r] of records.entries()){const tr=document.createElement('tr');const cells=[i+1,r.type==='clock-in'?'Clock In':'Clock Out',r.empId,formatDate(r.timestamp),r.sessionId];for(const [j,value] of cells.entries()){const td=document.createElement('td');td.textContent=String(value);if(j===1)td.style.color=r.type==='clock-in'?'var(--success)':'var(--danger)';tr.append(td)}body.append(tr)}}
function updateTime(){const now=new Date();setText('live-clock',now.toLocaleTimeString('en-IN',{hour12:false}));setText('live-date',now.toLocaleDateString('en-IN',{dateStyle:'full'}));if(sessionStart){let elapsed=Math.max(0,Math.floor((now-sessionStart)/1000));setText('sess-duration',`${Math.floor(elapsed/3600)}h ${Math.floor((elapsed%3600)/60)}m ${elapsed%60}s`)}}
function showLogoutConfirm(){$('logout-confirm-overlay').classList.add('show')}
function closeLogoutConfirm(){$('logout-confirm-overlay').classList.remove('show')}
async function confirmLogout(){const btn=document.querySelector('.confirm-logout');btn.disabled=true;try{await api('/api/auth/logout',{method:'POST'});window.location.replace('/login.html')}catch(e){alert(e.message);btn.disabled=false;closeLogoutConfirm()}}
function exportLog(){if(!records.length)return alert('No records to export.');const rows=[['#','Type','Employee ID','Date & Time','Session ID'],...records.map((r,i)=>[i+1,r.type,r.empId,formatDate(r.timestamp),r.sessionId])];const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');const blob=new Blob([csv],{type:'text/csv'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='taranta-attendance.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function clearLog(){alert('Attendance records are maintained on the server and cannot be cleared from the browser. Please contact an administrator.');}
$('theme-toggle').addEventListener('click',()=>{const mode=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',mode);localStorage.setItem('taranta-theme',mode);$('theme-toggle').textContent=mode==='dark'?'☀️':'🌙'});
const initialTheme=localStorage.getItem('taranta-theme')||'light';document.documentElement.setAttribute('data-theme',initialTheme);$('theme-toggle').textContent=initialTheme==='dark'?'☀️':'🌙';
document.addEventListener('DOMContentLoaded',initDashboard);
