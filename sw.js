/* Garde l'appli dans l'appareil : en ligne, elle prend toujours la dernière version ; hors connexion, elle ouvre la copie gardée. */
const C='epha-r-1',F=['./','index.html','epha.bin','manifest.webmanifest','icone-192.png','icone-512.png','icone-pleine.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('epha-r-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(C);try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)c.put(e.request,r.clone());return r}catch(x){return(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?c.match('./'):Response.error())}})())});
