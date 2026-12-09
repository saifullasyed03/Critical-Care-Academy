/* Critical Care Academy installable-app update manager.
 * Installed home-screen apps can stay installed; refresh only when the user chooses.
 */
(()=>{
 const current=String(window.CCA_VERSION||'18');
 let checking=false,noticed=false;
 const path='./version.json';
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
  if(!navigator.onLine){if(showResult)window.alert('You are offline. Connect to the internet to check for Academy updates.');return}
  checking=true;
  try {
   const reg=await navigator.serviceWorker?.getRegistration?.();
   if(reg)await reg.update();
   const response=await fetch(path+'?t='+Date.now(),{cache:'no-store'});
   if(response.ok){
    const data=await response.json();
    if(data?.version&&String(data.version)!==current)promptUpdate(data.version);
    else if(showResult)window.alert('Critical Care Academy v'+current+' is up to date.');
   }
  }catch(e){console.warn('Update check unavailable; continuing offline.',e);if(showResult)window.alert('Could not check for updates. Please try again online.')}
  finally{checking=false}
 }
 window.addEventListener('load',()=>{setTimeout(check,1800)});
 window.addEventListener('focus',check);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 setInterval(check,15*60*1000);
 window.CCAUpdateChecker={check:()=>check(true),version:current};
 // The header also has a manual update check, even when no version change is available.
})();
