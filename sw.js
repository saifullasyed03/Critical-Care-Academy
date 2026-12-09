/* Critical Care Academy PWA: online-first navigation, offline fallback, versioned static assets. */
const CACHE='cca-static-v24';
const CORE=['./','./index.html','./app.css','./content.js','./lesson-companions.js','./pharmacology.js','./pharmacology-extra.js','./updates.js','./audio-reader.js','./version.json','./app.js','./config.js','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(name=>name.startsWith('cca-static-')&&name!==CACHE).map(name=>caches.delete(name)))));
 self.clients.claim();
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 // Navigation and version checks are always network-first. Installed iOS shortcuts
 // must be able to fetch a new index without deleting their home-screen icon.
 event.respondWith((async()=>{
  try{
   const fresh=await fetch(request,{cache:'no-store'});
   if(fresh.ok){
    const cache=await caches.open(CACHE);
    cache.put(request,fresh.clone()).catch(()=>{});
   }
   return fresh;
  }catch(e){
   const cached=await caches.match(request,{ignoreSearch:true});
   if(cached)return cached;
   if(request.mode==='navigate'){
    const fallback=await caches.match('./index.html');
    if(fallback)return fallback;
   }
   throw e;
  }
 })());
});
