/* Construction : chaque version associe une porte, un paquet vérifié et des icônes.
   Les URL immuables des paquets empêchent le mélange porte/paquet lors d'un déploiement. */
const VERSION='e483f392ccbe86ab2320d7b4d1423a6d78e86af1614d3041ef79badbb5f68522',PORTE='6dfdbf6bf5e238fd76fb27b648a76a09489e7882ce99cef5d609b88b1d1443a0',C='epha-r-'+VERSION;
const BIN='epha-'+VERSION+'.bin',F=['index.html',BIN,'manifest.webmanifest','icone-192.png','icone-512.png','icone-pleine.png'];
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const verifie=async(r,h)=>{if(!r.ok||hex(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer()))!==h)throw Error('Version incohérente')};
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(C);
 try{
  const rs=await Promise.all(F.map(u=>fetch(new URL(u,self.registration.scope),{cache:'reload'})));
  if(rs.some(r=>!r.ok))throw Error('Fichier absent');
  await verifie(rs[0],PORTE);await verifie(rs[1],VERSION);
  await Promise.all(F.map((u,i)=>c.put(new URL(u,self.registration.scope),rs[i])));
 }catch(err){await caches.delete(C);throw err}
 // Ce n'est qu'après téléchargement cohérent que la nouvelle version entre en service.
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // Retient au plus la version précédente pour permettre à une porte ancienne de
 // récupérer son paquet chiffré ; les pages déjà déchiffrées ne sont pas révocables.
 const prefix='epha-r-',old=(await caches.keys()).filter(x=>x.startsWith(prefix)&&x!==C);
 await Promise.all(old.slice(0,-1).map(x=>caches.delete(x)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const relative=u.pathname.slice(scope.pathname.length);
 // Cache-first cohérent : une nouvelle version arrivera via la mise à jour SW,
 // pas en renouvelant indépendamment la porte et son paquet.
 if(!F.includes(relative)&&!['','index.html'].includes(relative)&&!/^epha-[0-9a-f]{64}\.bin$/.test(relative))return;
 e.respondWith((async()=>{
  const c=await caches.open(C),p=(!relative||relative==='index.html')?'index.html':relative;
  const target=new URL(p,self.registration.scope),r=await c.match(target);
  if(r)return r;
  const ancien=await caches.match(target);if(ancien)return ancien;
  try{return await fetch(e.request,{cache:'no-cache'})}catch(x){return Response.error()}
 })());
});
