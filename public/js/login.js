const root=document.documentElement;
const theme=localStorage.getItem('taranta-theme') === 'dark'?'dark':'light';
root.setAttribute('data-theme',theme);
const themeButton=document.getElementById('themeToggle');
themeButton.textContent=theme==='dark'?'☀':'☾';
themeButton.addEventListener('click',()=>{const next=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',next);localStorage.setItem('taranta-theme',next);themeButton.textContent=next==='dark'?'☀':'☾';});
document.getElementById('showPassword').addEventListener('click',e=>{const input=document.getElementById('password');const visible=input.type==='password';input.type=visible?'text':'password';e.target.textContent=visible?'Hide':'Show';e.target.setAttribute('aria-label',visible?'Hide password':'Show password');});
document.getElementById('loginForm').addEventListener('submit',async e=>{
 e.preventDefault();const btn=document.getElementById('submitBtn'), error=document.getElementById('error');error.textContent='';btn.disabled=true;btn.textContent='Signing in…';
 try{const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({empId:document.getElementById('empId').value,password:document.getElementById('password').value})});const result=await response.json();if(!response.ok)throw new Error(result.error || 'Unable to sign in.');window.location.assign('/dashboard.html');}
 catch(err){error.textContent=err.message;btn.disabled=false;btn.innerHTML='Sign In <span>→</span>';}
});
fetch('/api/auth/me',{credentials:'same-origin'}).then(r=>{if(r.ok)window.location.replace('/dashboard.html')}).catch(()=>{});
