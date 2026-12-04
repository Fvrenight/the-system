// Atomic-ish offline bundle for the v0.5.3 clean restoration.
// Assets are version-tagged. Never overwrite a working cache with a partially
// deployed new release: install either succeeds with every asset or aborts.
const CACHE='system-quests-v5-10-spectrum-balance';
const ASSETS=[
  './','./index.html',
  './style.css?v=0.5.10','./native-input.css?v=0.5.10',
  './subtasks.css?v=0.5.10','./home-focus.css?v=0.5.10','./home-spectrum.css?v=0.5.10','./app.js?v=0.5.10','./manifest.webmanifest',
  './icon-192.png','./icon-512.png'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('system-quests-') && k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(req.mode==='navigate'){
    event.respondWith((async()=>{
      try { const response=await fetch(req,{cache:'no-store'}); if(response.ok)return response; }
      catch(_){ /* offline */ }
      return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
    })());
    return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(req,{ignoreSearch:false});
    if(cached)return cached;
    try { return await fetch(req); } catch(_){return Response.error();}
  })());
});
