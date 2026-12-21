// refuse to run inside another site's frame (clickjacking)
if(window.top!==window.self){document.documentElement.className+=' framed';throw new Error('framed')}
{
const S={
 math:{ar:'الرياضيات',en:'Mathematics',c:'#1d4ed8'},
 physics:{ar:'الفيزياء الهندسية',en:'Engineering Physics',c:'#0f766e'},
 mechanics:{ar:'الميكانيك الهندسي',en:'Engineering Mechanics',c:'#c2410c'},
 drawing:{ar:'الرسم الهندسي',en:'Engineering Drawing',c:'#b91c1c'},
 english:{ar:'المهارات الإنكليزية',en:'Advanced English Skills',c:'#9f1239'},
 rights:{ar:'الحقوق والديمقراطية',en:'Rights & Democracy',c:'#4d7c0f'}};
const ICO={ // white line logos, one per subject (64x64)
 math:'<path d="M6 50H58M12 58V6"/><path d="M18 10Q32 66 54 10" stroke-width="3.5"/><path d="M26 58 60 24" stroke-dasharray="3 5" stroke-width="2.5"/><circle cx="43" cy="41" r="3.5" fill="currentColor"/><text x="50" y="62" font-size="11" font-style="italic" fill="currentColor" stroke="none" font-family="Georgia,serif">f(x)</text>',
 physics:'<ellipse cx="32" cy="32" rx="25" ry="10"/><ellipse cx="32" cy="32" rx="25" ry="10" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="10" transform="rotate(-60 32 32)"/><circle cx="32" cy="32" r="5" fill="currentColor"/>',
 mechanics:'<path d="M8 48H56L44 28H20Z M20 28 32 48 44 28 M14 38H50"/><path d="M32 6V22M26 16l6 7 6-7" stroke-width="3.5"/><path d="M6 56h12M46 56h12M12 48 8 56M52 48l4 8"/>',
 drawing:'<path d="M32 8 54 20V44L32 56 10 44V20Z M10 20 32 32 54 20 M32 32V56"/><path d="M4 24V46M1 24h6M1 46h6" stroke-width="2"/>',
 english:'<path d="M8 12H48a6 6 0 0 1 6 6V36a6 6 0 0 1-6 6H26L14 52V42H8a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z"/><text x="28" y="34" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor" stroke="none" font-family="Georgia,serif">Aa</text>',
 rights:'<path d="M32 8V54M20 56H44M12 16H52"/><path d="M12 16 4 34H20ZM52 16 44 34H60Z"/><path d="M4 34a8 5 0 0 0 16 0M44 34a8 5 0 0 0 16 0"/><circle cx="32" cy="10" r="3" fill="currentColor"/>'};
const ORD=['','الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة','الحادية عشرة','الثانية عشرة','الثالثة عشرة','الرابعة عشرة','الخامسة عشرة'];
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ordinal=n=>'المحاضرة '+(ORD[n]||n);
const mb=b=>b?(b/1048576).toFixed(1)+' MB':'';
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const toast=t=>{const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2800)};
let L=[],SCH=null,subj=null,PK=null,UID='',thumbs={};
const CN='eom-files-v2';

/* ---------- device storage (IndexedDB): the login key and the notes ---------- */
let idb=null;
const idbOpen=()=>new Promise(r=>{try{const q=indexedDB.open('eom',1);q.onupgradeneeded=()=>{q.result.createObjectStore('k');q.result.createObjectStore('ann')};q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}});
const idbDo=(st,mode,fn)=>new Promise(r=>{if(!idb)return r(null);try{const q=fn(idb.transaction(st,mode).objectStore(st));q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}});

/* ---------- encryption ---------- */
const sub=crypto.subtle,ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),te=new TextEncoder();
const hex=async s=>[...new Uint8Array(await sub.digest('SHA-256',te.encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function fetchC(f,fresh){ // network first for small lists, cache for files
 const c=await caches.open(CN).catch(()=>null);
 if(!fresh&&c){const h=await c.match(f);if(h)return h}
 try{const r=await fetch(f,{cache:'no-cache'});if(r.ok){c&&c.put(f,r.clone());return r}}catch(e){}
 const h=c&&await c.match(f);if(h)return h;throw new Error('offline')
}
async function login(u,p){
 u=u.toLowerCase().trim();
 const users=await (await fetchC('users.json',true)).json(),id=await hex('eom-user:'+u),e=users.find(x=>x.id===id);
 if(!e)throw new Error('bad');
 const base=await sub.importKey('raw',te.encode(u+'\n'+p),'PBKDF2',false,['deriveKey']);
 const kek=await sub.deriveKey({name:'PBKDF2',salt:ub(e.salt),iterations:e.iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
 let raw;try{raw=await sub.decrypt({name:'AES-GCM',iv:ub(e.iv)},kek,ub(e.priv))}catch(x){throw new Error('bad')}
 PK=await sub.importKey('pkcs8',raw,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);UID=id;
 await idbDo('k','readwrite',s=>s.put({PK,UID},'me'));
}
async function unseal(buf){
 const dv=new DataView(buf),n=dv.getUint16(0),wk=buf.slice(2,2+n),iv=buf.slice(2+n,14+n),ct=buf.slice(14+n);
 const k=await sub.importKey('raw',await sub.decrypt({name:'RSA-OAEP'},PK,wk),'AES-GCM',false,['decrypt']);
 return sub.decrypt({name:'AES-GCM',iv:new Uint8Array(iv)},k,ct);
}
const getFile=async f=>unseal(await (await fetchC(f)).arrayBuffer());
async function logout(msg){
 await idbDo('k','readwrite',s=>s.delete('me'));PK=null;UID='';L=[];
 for(const u of Object.values(thumbs))URL.revokeObjectURL(u);thumbs={};
 $('list').innerHTML='';closeV();$('login').classList.remove('hide');$('le').textContent=msg||'';$('lp').value='';
}
$('out').addEventListener('click',()=>logout());
$('lf').addEventListener('submit',async e=>{
 e.preventDefault();const b=$('lb');b.disabled=true;$('le').textContent='جاري التحقق…';
 try{await login($('lu').value,$('lp').value);$('le').textContent='';await start()}
 catch(x){$('le').textContent=x.message==='offline'?'لازم نت أول مرة تسجّل دخول.':'اسم المستخدم أو كلمة السر غلط.'}
 b.disabled=false;
});

/* ---------- timetable ---------- */
const hm=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const t12=t=>{let [h,m]=t.split(':').map(Number);const ap=h>=12?'م':'ص';h=h%12||12;return `${h}:${String(m).padStart(2,'0')}`};
function cls(it,live){
 const s=S[it.s]||{ar:it.s,c:'#555'};
 return `<div class="cls${live?' '+live:''}" style="--c:${s.c}"><i></i><div><b>${esc(s.ar)}</b>`+
  (it.from?`<span dir="ltr" class="tm">${esc(t12(it.from))} – ${esc(t12(it.to))}</span>`:`<span class="tm">${esc(it.h||'')} · إلكتروني</span>`)+
  (it.t?`<small>${esc(it.t)}</small>`:'')+(it.room?`<small>${esc(it.room)}</small>`:'')+
  (live==='now'?'<em>هسه</em>':live==='done'?'<em class="dn">خلصت</em>':'')+`</div></div>`;
}
function todayHTML(){
 if(!SCH)return '';
 const now=new Date(),d=now.getDay(),m=now.getHours()*60+now.getMinutes(),day=SCH.days.find(x=>x.d===d);
 let body;
 if(day&&!day.online)body=day.items.map(it=>cls(it,m>=hm(it.to)?'done':m>=hm(it.from)?'now':'')).join('');
 else if(day)body=`<p class="tnote">${esc(day.note)}</p>`+day.items.map(it=>cls(it)).join('');
 else{let nx=null;for(let k=1;k<=7&&!nx;k++)nx=SCH.days.find(x=>x.d===(d+k)%7&&!x.online);
  body=`<p class="tnote">ماكو دوام اليوم.${nx?` الدوام الجاي يوم ${esc(nx.name)}: ${nx.items.map(it=>esc(S[it.s]?.ar)).join(' و')}.`:''}</p>`}
 return `<section class="today"><div class="th"><h2>اليوم${day?' · '+esc(day.name):''}</h2><button id="week">الجدول الكامل ←</button></div>${body}</section>`;
}
function weekHTML(){
 const d=new Date().getDay();
 return `<section style="--c:#0a3a57"><div class="band wk"><button class="back" id="back" aria-label="رجوع">→</button><h2>جدول المحاضرات</h2><span>${esc(SCH?.title||'')}</span></div>`+
  (SCH?SCH.days.map(x=>`<div class="day${x.d===d?' is':''}"><h3>${esc(x.name)}${x.d===d?' <em>اليوم</em>':''}</h3>${x.note?`<p class="tnote">${esc(x.note)}</p>`:''}${x.items.map(it=>cls(it)).join('')}</div>`).join('')+'<p class="note">الأحد والخميس: ماكو دوام.</p>':'<p class="note">الجدول ما وصل بعد.</p>')+'</section>';
}
/* ---------- list ---------- */
function render(){
 const box=$('list');
 if(subj==='week'){box.innerHTML=weekHTML();return}
 if(!subj||!S[subj]){ // home: today's classes, then subject folders
  box.innerHTML=todayHTML()+`<div class="subs">${Object.entries(S).map(([k,s])=>`<button class="app sub" data-k="${k}" style="--c:${s.c}" aria-label="${esc(s.ar)}"><i class="ic"><svg viewBox="0 0 64 64" aria-hidden="true">${ICO[k]}</svg></i><b>${esc(s.ar)}</b></button>`).join('')}<button class="app gold" id="nbOpen" aria-label="النوت بوك والحاسبة"><i class="ic"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="7" width="36" height="50" rx="5"/><rect x="20" y="13" width="24" height="10" rx="2"/><path d="M22 32h3M31 32h3M40 32h3M22 40h3M31 40h3M40 40h3M22 48h3M31 48h3M40 48h3"/></svg></i><b>النوت بوك</b></button><button class="app" id="week2" style="--c:#e5484d" aria-label="الجدول الكامل"><i class="ic"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="13" width="44" height="41" rx="7"/><path d="M10 25h44M22 8v10M42 8v10M20 34h5M30 34h5M40 34h4M20 44h5M30 44h5"/></svg></i><b>الجدول</b></button></div>`;return;
 }
 const s=S[subj],items=L.filter(x=>x.subject===subj).sort((a,b)=>a.num-b.num);
 box.innerHTML=`<section style="--c:${s.c}"><div class="band"><button class="back" id="back" aria-label="رجوع للمواد">→</button><h2>${esc(s.ar)}</h2><span dir="ltr">${esc(s.en)}</span></div>`+
  (items.length?`<div class="grid">${items.map(x=>`<button class="card" data-id="${esc(x.id)}">
   <div class="thumb" data-th="${esc(x.id)}">${thumbs[x.id]?`<img alt="" src="${thumbs[x.id]}">`:esc(x.num)}</div>
   <div class="info"><span class="num">${esc(ordinal(x.num))}</span><h3>${esc(x.titleAr)}</h3>${x.titleEn?`<span class="en">${esc(x.titleEn)}</span>`:''}
   <div class="meta">${x.pages?`<i>${esc(x.pages)} صفحات</i>`:''}</div></div></button>`).join('')}</div>`
   :`<p class="empty">ما تنزلت محاضرات لهذي المادة بعد.</p>`)+'</section>';
}
async function loadThumbs(){
 for(const x of L){if(thumbs[x.id]||!x.thumb)continue;
  try{thumbs[x.id]=URL.createObjectURL(new Blob([await getFile(x.thumb)],{type:'image/jpeg'}));
   const el=document.querySelector(`[data-th="${CSS.escape(x.id)}"]`);if(el){const i=new Image();i.alt='';i.src=thumbs[x.id];el.replaceChildren(i)}}catch(e){}}
}
async function cacheAll(){ // silent: keeps every lecture on the phone for offline use
 try{const c=await caches.open(CN);for(const x of L)for(const f of [x.file,x.thumb]){if(!f||await c.match(f))continue;const r=await fetch(f);if(r.ok)await c.put(f,r)}}catch(e){}
}
$('list').addEventListener('click',e=>{
 const c=e.target.closest('.card');if(c)return openL(c.dataset.id);
 const t=e.target.closest('.sub');if(t){subj=t.dataset.k;render();scrollTo(0,0);return}
 if(e.target.closest('#back')){subj=null;render();scrollTo(0,0)}
 if(e.target.closest("#week,#week2")){subj='week';render();scrollTo(0,0)}
 if(e.target.closest('#nbOpen'))window.openNB?.();
});

/* ---------- viewer ---------- */
let cur=null,doc=null,zoom=1,obs=null,lastPage=1,ann={},hist=[],tool={t:'pen',c:'#1d4ed8'},drawing=false;
async function openL(id,page){
 cur=L.find(x=>x.id===id);if(!cur)return;
 const v=$('viewer');v.style.setProperty('--c',S[cur.subject]?.c);v.classList.remove('hide');document.body.style.overflow='hidden';
 $('vT').textContent=cur.titleAr;$('vP').textContent='';setDraw(false);
 $('pages').innerHTML='<p class="load">جاري فتح المحاضرة…</p>';
 try{
  pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
  const [buf,a]=await Promise.all([getFile(cur.file),idbDo('ann','readonly',s=>s.get(UID+':'+cur.id))]);
  ann=a||{};hist=[];
  doc=await pdfjsLib.getDocument({data:new Uint8Array(buf),disableFontFace:true,isEvalSupported:false}).promise;
  lastPage=page||1;$('vP').textContent=lastPage+' / '+doc.numPages;store('mz-last',{id:cur.id,page:lastPage});
  await layout();
  if(page>1)PG(page)?.scrollIntoView();
 }catch(e){$('pages').innerHTML='<p class="load">ما گدرت أفتح المحاضرة. إذا أول مرة تفتحها، تأكد من النت.</p>'}
}
let W=0;
const PG=i=>$('inner')?.children[i-1];
async function layout(){
 const box=$('pages');box.innerHTML='<div id="inner"></div>';const inner=$('inner');obs?.disconnect();
 W=Math.min(box.clientWidth-16,900)*zoom;
 const p1=await doc.getPage(1),vp1=p1.getViewport({scale:1}),sc=W/vp1.width,H=vp1.height*sc;
 // sharp at any zoom, but keep each canvas inside what phones can hold (about 16M pixels)
 const dpr=Math.max(1,Math.min(devicePixelRatio||1,3,Math.sqrt(16e6/(W*H))));
 inner.style.width=(W+16)+'px';
 for(let i=1;i<=doc.numPages;i++){const d=document.createElement('div');d.className='pw';d.dataset.p=i;d.style.width=W+'px';d.style.height=H+'px';
  d.innerHTML='<canvas class="pdf"></canvas><canvas class="ink"></canvas>';inner.append(d)}
 obs=new IntersectionObserver(es=>{for(const en of es){const d=en.target,i=+d.dataset.p;
   if(!en.isIntersecting){if(d.dataset.done){d.firstChild.width=d.lastChild.width=0;delete d.dataset.done}continue} // free far pages
   if(d.dataset.done)continue;d.dataset.done=1;
   doc.getPage(i).then(pg=>{if(!d.dataset.done)return;const vp=pg.getViewport({scale:sc*dpr}),c=d.firstChild;c.width=vp.width;c.height=vp.height;
    const ink=d.lastChild;ink.width=vp.width;ink.height=vp.height;pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise.then(()=>paint(i)).catch(()=>{})});
 }},{root:box,rootMargin:'900px 900px'});
 for(const c of inner.children)obs.observe(c);
}
/* pinch to zoom: live preview with a CSS scale, then re-draw the pages sharp at the new size */
let pinch=null;
const dist=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
$('pages').addEventListener('touchstart',e=>{
 if(!doc||drawing||e.touches.length!==2)return;const box=$('pages'),r=box.getBoundingClientRect(),[a,b]=e.touches;
 const cx=(a.clientX+b.clientX)/2-r.left,cy=(a.clientY+b.clientY)/2-r.top;
 const ox=$('inner').offsetLeft;pinch={d0:dist(a,b),s:1,cx,cy,ox,px:box.scrollLeft+cx-ox,py:box.scrollTop+cy};
 $('inner').style.transformOrigin=pinch.px+'px '+pinch.py+'px';
},{passive:true});
$('pages').addEventListener('touchmove',e=>{
 if(!pinch||e.touches.length!==2)return;e.preventDefault();
 pinch.s=Math.max(.6/zoom,Math.min(5/zoom,dist(...e.touches)/pinch.d0));$('inner').style.transform=`scale(${pinch.s})`;
},{passive:false});
const endPinch=async()=>{if(!pinch)return;const p=pinch;pinch=null;if(Math.abs(p.s-1)<.03){$('inner').style.transform='';return}
 zoom=Math.max(.6,Math.min(5,zoom*p.s));await layout();const box=$('pages');box.scrollLeft=p.px*p.s+$('inner').offsetLeft-p.cx;box.scrollTop=p.py*p.s-p.cy};
$('pages').addEventListener('touchend',e=>{if(e.touches.length<2)endPinch()});
$('pages').addEventListener('touchcancel',endPinch);
document.addEventListener('gesturestart',e=>{if(!$('viewer').classList.contains('hide'))e.preventDefault()});
function closeV(){$('viewer').classList.add('hide');document.body.style.overflow='';obs?.disconnect();doc?.destroy();doc=null;zoom=1;setDraw(false);$('tbar').classList.add('hide');if(L.length)render()}
$('vX').addEventListener('click',closeV);
$('pages').addEventListener('scroll',()=>{if(!doc)return;const box=$('pages'),c=PG(1);if(!c)return;
 const i=Math.min(doc.numPages,Math.floor((box.scrollTop+box.clientHeight/3)/(c.offsetHeight+10))+1);
 if(i!==lastPage){lastPage=i;$('vP').textContent=i+' / '+doc.numPages;store('mz-last',{id:cur.id,page:i})}},{passive:true});
const rezoom=async f=>{if(!doc)return;const keep=lastPage;zoom=Math.max(.6,Math.min(5,zoom*f));await layout();PG(keep)?.scrollIntoView()};
$('vIn').addEventListener('click',()=>rezoom(1.25));$('vOut').addEventListener('click',()=>rezoom(.8));
$('viewer').addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- pen, highlighter, text, eraser (saved on this device, per user and lecture) ---------- */
function setDraw(on){drawing=on;$('pages').classList.toggle('drawing',on);$('viewer').classList.toggle('drawing-on',on);$('vPen').setAttribute('aria-pressed',on);pickTool()}
function pickTool(){for(const b of $('tools').querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',b.dataset.t===tool.t&&(!b.dataset.c||b.dataset.c===tool.c))}
$('vPen').addEventListener('click',()=>setDraw(!drawing));
$('tools').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tool={t:b.dataset.t,c:b.dataset.c||tool.c};pickTool()});
function paint(p){
 const d=PG(p);if(!d||!d.dataset.done||!d.lastChild.width)return;const c=d.lastChild,x=c.getContext('2d'),k=c.width;
 x.clearRect(0,0,c.width,c.height);
 for(const s of ann[p]||[]){
  x.save();x.strokeStyle=x.fillStyle=s.c;
  if(s.t==='text'){x.font=`600 ${s.s*k}px "IBM Plex Sans Arabic",sans-serif`;x.direction='rtl';x.textAlign='right';x.textBaseline='middle';x.fillText(s.v,s.p[0][0]*k,s.p[0][1]*k)}
  else{x.lineCap=x.lineJoin='round';x.lineWidth=s.w*k;if(s.t==='hl'){x.globalAlpha=.35;x.globalCompositeOperation='multiply';x.lineCap='butt'}
   x.beginPath();s.p.forEach(([a,b],i)=>i?x.lineTo(a*k,b*k):x.moveTo(a*k,b*k));if(s.p.length===1)x.lineTo(s.p[0][0]*k+.1,s.p[0][1]*k);x.stroke()}
  x.restore();
 }
}
let saveT=0;
function save(){clearTimeout(saveT);$('saved').textContent='…';saveT=setTimeout(async()=>{await idbDo('ann','readwrite',s=>s.put(ann,UID+':'+cur.id));$('saved').textContent='انحفظ ✓'},400)}
const pt=(e,c)=>{const r=c.getBoundingClientRect();return [+((e.clientX-r.left)/r.width).toFixed(4),+((e.clientY-r.top)/r.width).toFixed(4)]};
let live=null,pendingText=null;
function eraseAt(p,[a,b]){const list=ann[p]||[],r=.025;const hit=list.filter(s=>s.p.some(([x,y])=>Math.hypot(x-a,y-b)<r));
 if(hit.length){ann[p]=list.filter(s=>!hit.includes(s));hist.push({p,del:hit});paint(p);save()}}
$('pages').addEventListener('pointerdown',e=>{
 const c=e.target.closest('.ink');if(!drawing||!c)return;
 if(e.pointerType==='pen')document.body.classList.add('pen');
 if(e.pointerType==='touch'&&document.body.classList.contains('pen'))return; // palm rejection: with a pencil, fingers scroll
 e.preventDefault();
 const p=+c.parentNode.dataset.p,q=pt(e,c);
 if(tool.t==='text'){pendingText={p,q};$('tbar').classList.remove('hide');$('tIn').value='';$('tIn').focus();return}
 c.setPointerCapture(e.pointerId);
 if(tool.t==='erase'){live={p,erase:true};eraseAt(p,q);return}
 const s={t:tool.t,c:tool.t==='hl'?'#facc15':tool.c,w:tool.t==='hl'?.022:.0035,p:[q]};
 (ann[p]=ann[p]||[]).push(s);live={p,s,c};paint(p);
});
$('pages').addEventListener('pointermove',e=>{if(!live)return;const c=e.target.closest('.ink')||PG(live.p).lastChild,q=pt(e,c);
 if(live.erase)return eraseAt(live.p,q);const l=live.s.p.at(-1);if(Math.hypot(q[0]-l[0],q[1]-l[1])>.002){live.s.p.push(q);paint(live.p)}});
const endStroke=()=>{if(!live)return;if(!live.erase){hist.push({p:live.p,add:live.s});save()}live=null};
$('pages').addEventListener('pointerup',endStroke);$('pages').addEventListener('pointercancel',endStroke);
$('tGo').addEventListener('click',()=>{const v=$('tIn').value.trim();if(v&&pendingText){const {p,q}=pendingText,s={t:'text',c:tool.c==='#facc15'?'#111827':tool.c,s:.03,v,p:[q]};(ann[p]=ann[p]||[]).push(s);hist.push({p,add:s});paint(p);save()}pendingText=null;$('tbar').classList.add('hide')});
$('tIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('tGo').click()});
$('tX').addEventListener('click',()=>{pendingText=null;$('tbar').classList.add('hide')});
$('undo').addEventListener('click',()=>{const h=hist.pop();if(!h)return;
 if(h.add)ann[h.p]=(ann[h.p]||[]).filter(s=>s!==h.add);else ann[h.p]=[...(ann[h.p]||[]),...h.del];paint(h.p);save()});

window.EOMNB={idbDo,esc,toast,get uid(){return UID}};
/* ---------- start ---------- */
async function start(){
 $('status').textContent='جاري فتح المحاضرات…';$('login').classList.add('hide');
 try{
  const users=await (await fetchC('users.json',true)).json();
  if(!users.some(x=>x.id===UID))return logout('هذا الحساب انشال. تواصل ويا صاحب التطبيق.');
  L=JSON.parse(new TextDecoder().decode(await unseal(await (await fetchC('data.bin',true)).arrayBuffer()))).filter(x=>x.file&&S[x.subject]);
 }catch(e){return logout(e.message==='offline'?'لازم نت حتى تفتح أول مرة.':'سجّل دخول مرة ثانية.')}
 try{SCH=JSON.parse(new TextDecoder().decode(await unseal(await (await fetchC('sched.bin',true)).arrayBuffer())))}catch(e){}
 render();loadThumbs();cacheAll();
}
(async()=>{
 if('serviceWorker' in navigator){ // pick up new versions right away
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!sessionStorage.getItem('eom-r')){sessionStorage.setItem('eom-r',1);location.reload()}});
 }
 idb=await idbOpen();
 const me=await idbDo('k','readonly',s=>s.get('me'));
 if(me?.PK){PK=me.PK;UID=me.UID;start()}else $('login').classList.remove('hide');
})();
}
