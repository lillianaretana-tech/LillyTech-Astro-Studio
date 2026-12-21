const CACHE='astro-studio-shell-v20261221e';
const files=[
  './','./index.html','./manifest.webmanifest','./icon.svg','./regalo.html','./regalo.css?v=20261219d','./regalo.js?v=20261219d',
  './config.js','./astro-engine.js?v=20261219','./astro-reading.js?v=20261219','./month-covers.webp',
  './astro-events.js?v=20261219','./license.js?v=20261219d',
  './chart-wheel.js?v=20261219','./account.js?v=20261221c','./geo.js'
];
const libraries=[
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js',
  'https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js'
];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(files);
  await Promise.allSettled(libraries.map(url=>cache.add(new Request(url,{mode:'no-cors'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('astro-studio-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const local=url.origin===self.location.origin&&url.pathname.startsWith(new URL(self.registration.scope).pathname);
  if(!local&&!libraries.includes(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const result=await fetch(request);
      if(result.ok||result.type==='opaque')await cache.put(request,result.clone());
      return result;
    }catch{
      const cached=await cache.match(request,{ignoreSearch:request.mode==='navigate'});
      if(cached)return cached;
      if(local&&request.mode==='navigate')return await cache.match('./index.html')||Response.error();
      return Response.error();
    }
  })());
});
