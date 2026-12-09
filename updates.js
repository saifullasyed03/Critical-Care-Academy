/* Critical Care Academy installable-app update manager.
 * Installed home-screen apps can stay installed; refresh only when the user chooses.
 */
(()=>{
 const current=String(window.CCA_VERSION||'18');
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
 function promptUpdate(version){
  if(noticed)return;
  noticed=true;
  const banner=document.createElement('div');
  banner.id='academy-update-banner';
  banner.className='academy-update-banner';
  banner.setAttribute('role','status');
  banner.innerHTML='<div><strong>Academy update available</strong><small>New lessons, medications or app improvements are ready. Your saved progress remains intact.</small></div><button type="button" class="btn sm" id="academy-update-now">Update now</button><button type="button" class="academy-update-dismiss" id="academy-update-later" aria-label="Dismiss update notice">×</button>';
  document.body.appendChild(banner);
  document.getElementById('academy-update-now').addEventListener('click',()=>{
   const button=document.getElementById('academy-update-now');
   button.disabled=true;button.textContent='Refreshing…';
   // The service worker uses network-first retrieval for the navigation document.
   // A query token additionally avoids old intermediary HTML caches.
   const u=new URL(window.location.href);
   u.searchParams.set('updated',String(version||Date.now()));
   window.location.replace(u.href);
  });
  document.getElementById('academy-update-later').addEventListener('click',()=>banner.remove());
 }
 async function check(showResult=false){
  if(checking)return;
  if(!navigator.onLine){if(showResult)showStatus('You are offline. Connect to the internet to check for updates.');return}
  checking=true;
  try {
   const reg=await navigator.serviceWorker?.getRegistration?.();
   if(reg)await reg.update();
   const response=await fetch(path+'?t='+Date.now(),{cache:'no-store'});
   if(response.ok){
    const data=await response.json();
    if(data?.version&&String(data.version)!==current)promptUpdate(data.version);
    else if(showResult)showStatus('Academy v'+current+' is up to date ✓');
   }
  }catch(e){console.warn('Update check unavailable; continuing offline.',e);if(showResult)showStatus('Could not check for updates. Try again when online.')}
  finally{checking=false}
 }
 window.addEventListener('load',()=>{setTimeout(check,1800)});
 window.addEventListener('focus',check);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 setInterval(check,15*60*1000);
 window.CCAUpdateChecker={check:()=>check(true),version:current};
 // The header also has a manual update check, even when no version change is available.
})();
