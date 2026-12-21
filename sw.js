// Civil Engineer service worker: app shell cached on install; lecture PDFs/thumbs cached when opened or by "save all".
const SHELL='eom-shell-v16', FILES='eom-files-v2';
const CORE=['./','index.html','users.json','data.bin','sched.bin','lib/pdf.min.js','lib/pdf.worker.min.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','favicon.ico','apple-touch-icon.png','app.js','nb.js','lib/math.js','lib/nerdamer.js','lib/katex.min.js','lib/katex.min.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![SHELL,FILES].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url);
  // encrypted lecture files never change once published: cache first
  if(url.origin===location.origin&&/\/d\/[0-9a-f]+\.bin$/.test(url.pathname)){
    e.respondWith(caches.open(FILES).then(c=>c.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}))));return;
  }
  // page, list, fonts: network first so new lectures appear, cache when offline
  // a weak connection must not leave the app hanging: after 5 s use the saved copy if there is one
  const saved=()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('index.html'):undefined));
  const net=fetch(req,url.origin===location.origin?{cache:'no-cache'}:{}).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(SHELL).then(c=>c.put(req,cp))}return r});
  const slow=new Promise(ok=>setTimeout(ok,5000)).then(saved).then(hit=>hit||net);
  e.respondWith(Promise.race([net,slow]).catch(()=>saved().then(hit=>hit||Response.error())));
});
