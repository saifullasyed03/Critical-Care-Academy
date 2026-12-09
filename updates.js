/* Critical Care Academy installable-app update manager.
 * Installed home-screen apps can stay installed; refresh only when the user chooses.
 */
(()=>{
 const current=String(window.CCA_VERSION||'21');
 let checking=false,noticed=false;
 const path='./version.json';
 function showStatus(message){
  const old=document.getElementById('academy-update-status');if(old)old.remove();
  const banner=document.createElement('div');
  banner.id='academy-update-status';
  banner.className='academy-update-status';
  banner.setAttribute('role','status');
  const label=document.createElement('span');
  label.textContent=message;
  const button=document.createElement('button');
  button.type='button';button.textContent='Dismiss';button.setAttribute('aria-label','Dismiss update status');
  button.addEventListener('click',()=>banner.remove());
  banner.append(label,button);
  document.body.appendChild(banner);
  window.setTimeout(()=>{if(banner.isConnected)banner.remove()},3600);
 }
 async function forceRefresh(version){
  const button=document.getElementById('academy-update-now');
  if(button){button.disabled=true;button.textContent='Updating…'}
  try{
   // Only remove Academy static asset caches. Never touch localStorage,
   // IndexedDB, Supabase records, lesson data or other site caches.
   if('caches' in window){
    const keys=await caches.keys();
    await Promise.all(keys.filter(x=>x.startsWith('cca-static-')).map(x=>caches.delete(x)));
   }
   const reg=await navigator.serviceWorker?.getRegistration?.();
   if(reg)await reg.unregister();
  }catch(error){console.warn('Full cache refresh not supported by this browser',error)}
  const u=new URL(window.location.href);
  u.searchParams.set('v',String(version||Date.now()));
  u.searchParams.set('refresh',String(Date.now()));
  window.location.replace(u.href);
 }
 function promptUpdate(version){
  if(noticed)return;
  noticed=true;
  const banner=document.createElement('div');
  banner.id='academy-update-banner';
  banner.className='academy-update-banner';
  banner.setAttribute('role','status');
  banner.innerHTML='<div><strong>Academy v'+String(version).replace(/[^0-9.]/g,'')+' is ready</strong><small>Update safely without deleting your shortcut or saved study progress.</small></div><button type="button" class="btn sm" id="academy-update-now">Update now</button><button type="button" class="academy-update-dismiss" id="academy-update-later" aria-label="Dismiss update notice">×</button>';
  document.body.appendChild(banner);
  document.getElementById('academy-update-now').addEventListener('click',()=>forceRefresh(version));
  document.getElementById('academy-update-later').addEventListener('click',()=>banner.remove());
 }
 async function check(showResult=false){
  if(checking)return;
  if(!navigator.onLine){if(showResult)showStatus('You are offline. Connect to the internet to check for updates.');return}
  checking=true;
  try {
   const reg=await navigator.serviceWorker?.getRegistration?.();
   if(reg)await reg.update();
   const response=await fetch(path+'?t='+Date.now(),{cache:'no-store',headers:{'Cache-Control':'no-cache'}});
   if(response.ok){
    const data=await response.json();
    if(data?.version&&Number(data.version)>Number(current))promptUpdate(data.version);
    else if(showResult)showStatus('Academy v'+current+' is up to date ✓');
   }
  }catch(e){console.warn('Update check unavailable; continuing offline.',e);if(showResult)showStatus('Could not check for updates. Try again when online.')}
  finally{checking=false}
 }
 window.addEventListener('load',()=>{setTimeout(check,1800)});
 window.addEventListener('focus',check);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 setInterval(check,15*60*1000);
 window.CCAUpdateChecker={check:()=>check(true),version:current,forceRefresh:()=>forceRefresh('21')};
 // The header also has a manual update check, even when no version change is available.
})();
