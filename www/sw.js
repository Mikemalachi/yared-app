// Yared 2.8.1 caches only this installation's shell. Audio stays in IndexedDB.
const PREFIX='yared-web-'+self.registration.scope+'-';
const CACHE=PREFIX+'2.8.1';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 const url=new URL(r.url);url.hash=url.search='';
 const path=CORE.find(p=>new URL(p,self.registration.scope).href===url.href);
 if(!path)return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  if(path==='./'||path==='./index.html'){
   let res;
   try{
    res=await fetch(r);
    if(res.ok&&/text\/html/i.test(res.headers.get('content-type')||'')){
     await c.put('./index.html',res.clone()).catch(()=>{});
     return res;
    }
   }catch{}
   return await c.match('./index.html')||await c.match('./')||res||Response.error();
  }
  return await c.match(path)||fetch(r);
 })())
});
