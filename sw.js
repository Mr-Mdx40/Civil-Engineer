// Civil Engineer service worker: app shell cached on install; lecture PDFs/thumbs cached when opened or by "save all".
// SHELL is stamped by tools/release.mjs on every update; a new value is what makes every device update itself.
const SHELL='eom-shell-20261225180436631', FILES='eom-files-v2';
const CORE=['./','index.html','updates.json','users.json','data.bin','sched.bin','lib/pdf.min.js','lib/pdf.worker.min.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','favicon.ico','apple-touch-icon.png','app.js','scene.js','nb.js','calc.js','engine.js','hw.js','lib/hw-model.bin','lib/math.js','lib/nerdamer.js','lib/katex.min.js','lib/katex.min.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'no-cache'})))).then(()=>self.skipWaiting()))});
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

/* ---------- updates while the app is closed (Android and computers that allow periodic sync; iPhone has no such feature) ---------- */
const idbK=(mode,fn)=>new Promise(r=>{try{const q=indexedDB.open('eom',1);
  q.onupgradeneeded=()=>{q.result.createObjectStore('k');q.result.createObjectStore('ann')};q.onerror=()=>r(null);
  q.onsuccess=()=>{const db=q.result,t=db.transaction('k',mode),g=fn(t.objectStore('k'));t.oncomplete=()=>{db.close();r(g.result)};t.onerror=t.onabort=()=>{db.close();r(null)}}}catch(e){r(null)}});
async function checkUpdates(){
  const st=await idbK('readonly',s=>s.get('upd'));if(!st)return; // never opened yet
  const list=await (await fetch('updates.json',{cache:'no-cache'})).json(),fresh=list.filter(x=>x.n>st.seen);
  if(!fresh.length)return;
  try{await self.navigator.setAppBadge?.(fresh.length)}catch(e){}
  if(self.Notification?.permission==='granted'){ // one notification per update, so launchers that count them show the same number
    const tell=fresh.filter(x=>x.n>(st.told||0)).slice(0,5);
    for(const x of tell.reverse())await self.registration.showNotification((st.en?'Civil Engineer: ':'المهندس: ')+(({lecture:['محاضرة جديدة','new lecture'],schedule:['تحديث الجدول','timetable update']})[x.kind]||['تبليغ جديد','new notice'])[st.en?1:0],{body:st.en?x.en:x.ar,tag:'upd-'+x.n,icon:'icon-192.png',lang:st.en?'en':'ar',dir:st.en?'ltr':'rtl'});
    if(tell.length)await idbK('readwrite',s=>s.put({...st,told:list[0].n},'upd'));
  }
  await self.registration.update().catch(()=>{});
}
self.addEventListener('periodicsync',e=>{if(e.tag==='eom-updates')e.waitUntil(checkUpdates())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>ws[0]?ws[0].focus():self.clients.openWindow('./')))});
