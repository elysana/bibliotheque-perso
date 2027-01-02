const CACHE='rayons-v0.29-1'
const root=new URL('./',self.location.href)
const files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','atelier.css?v=15','Dos-A1.js','rayons-a1.js?v=14','camera.js','scan.js','grain.svg','cat.webp','back.webp','edge.webp','wood.webp','fond-80.webp',...Array.from({length:9},(_,i)=>'s'+i+'.webp'),...['0420','0024','8228','0789'].map(n=>'978207036'+n+'.jpg')]
const urls=files.map(x=>new URL(x,root).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==CACHE&&key.startsWith('rayons-v'))await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==root.origin||!u.href.startsWith(root.href)||r.headers.has('authorization'))return
 if(r.mode==='navigate'&&(u.pathname===root.pathname||u.pathname===root.pathname+'index.html')){
  e.respondWith((async()=>{
   try{const response=await fetch(r);if(response.ok)return response}catch{}
   return (await caches.open(CACHE)).match(urls[0])
  })())
 }else if(urls.includes(r.url))e.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(r)||fetch(r)})())
})
