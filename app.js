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
 math:'<path d="M6 50H58M12 58V6"/><path d="M18 10Q32 66 54 10" stroke-width="3.5"/><path d="M26 58 60 24" stroke-dasharray="3 5" stroke-width="2.5"/><circle cx="43" cy="41" r="3.5" fill="currentColor"/>',
 physics:'<ellipse cx="32" cy="32" rx="25" ry="10"/><ellipse cx="32" cy="32" rx="25" ry="10" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="10" transform="rotate(-60 32 32)"/><circle cx="32" cy="32" r="5" fill="currentColor"/>',
 mechanics:'<path d="M8 48H56L44 28H20Z M20 28 32 48 44 28 M14 38H50"/><path d="M32 6V22M26 16l6 7 6-7" stroke-width="3.5"/><path d="M6 56h12M46 56h12M12 48 8 56M52 48l4 8"/>',
 drawing:'<path d="M32 8 54 20V44L32 56 10 44V20Z M10 20 32 32 54 20 M32 32V56"/><path d="M4 24V46M1 24h6M1 46h6" stroke-width="2"/>',
 english:'<path d="M8 12H48a6 6 0 0 1 6 6V36a6 6 0 0 1-6 6H26L14 52V42H8a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z"/><text x="28" y="34" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor" stroke="none" font-family="Georgia,serif">Aa</text>',
 rights:'<path d="M32 8V54M20 56H44M12 16H52"/><path d="M12 16 4 34H20ZM52 16 44 34H60Z"/><path d="M4 34a8 5 0 0 0 16 0M44 34a8 5 0 0 0 16 0"/><circle cx="32" cy="10" r="3" fill="currentColor"/>'};
const CAL='<rect x="10" y="13" width="44" height="41" rx="7"/><path d="M10 25h44M22 8v10M42 8v10M20 34h5M30 34h5M40 34h4M20 44h5M30 44h5"/>';
const BELL='<path d="M16 42V29a16 16 0 0 1 32 0v13l6 6H10zM26 56h12"/>';
const ORD=['','الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة','الحادية عشرة','الثانية عشرة','الثالثة عشرة','الرابعة عشرة','الخامسة عشرة'];
const $=id=>document.getElementById(id);
const ic=(n,c='i')=>`<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`; // icons are the <symbol>s in index.html
const logo=(k,c='')=>`<svg class="${c}" viewBox="0 0 64 64" aria-hidden="true">${k==='week'?CAL:k==='news'?BELL:ICO[k]}</svg>`;
const tint=c=>{document.querySelector('meta[name=theme-color]').content=c||'#06182a'}; // phone status bar follows the screen
/* ---------- language: Arabic (RTL) or English (LTR), remembered on this device ---------- */
let LANG=(()=>{try{return localStorage.getItem('eom-lang')}catch(e){return null}})()==='en'?'en':'ar';
const T=(ar,en)=>LANG==='en'?en:ar;
const DAYS_EN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function applyLang(){
 const h=document.documentElement;h.lang=LANG;h.dir=T('rtl','ltr');document.title=T('المهندس','Civil Engineer');
 for(const el of document.querySelectorAll('[data-en]')){if(el.dataset.ar===undefined)el.dataset.ar=el.textContent;el.textContent=T(el.dataset.ar,el.dataset.en)}
 for(const el of document.querySelectorAll('[data-en-label]')){if(el.dataset.arLabel===undefined)el.dataset.arLabel=el.getAttribute('aria-label');el.setAttribute('aria-label',T(el.dataset.arLabel,el.dataset.enLabel))}
 for(const el of document.querySelectorAll('[data-en-ph]')){if(el.dataset.arPh===undefined)el.dataset.arPh=el.placeholder;el.placeholder=T(el.dataset.arPh,el.dataset.enPh)}
 for(const b of document.querySelectorAll('[data-lang]')){b.textContent=T('English','العربية');b.lang=T('en','ar');b.setAttribute('aria-label',T('Switch to English','التبديل إلى العربية'))}
}
function setLang(l){
 LANG=l;try{localStorage.setItem('eom-lang',l)}catch(e){}
 applyLang();showCount();saveUpd();if(L.length)render();
 if(cur&&!$('viewer').classList.contains('hide')){$('vT').textContent=lt(cur);pageNo()}
 document.dispatchEvent(new Event('eom-lang'));
}
document.addEventListener('click',e=>{if(e.target.closest('[data-lang]'))setLang(LANG==='en'?'ar':'en')});
const lt=x=>T(x.titleAr,x.titleEn||x.titleAr); // lecture title in the current language
const sn=s=>T(s.ar,s.en); // subject name
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ordinal=n=>T('المحاضرة '+(ORD[n]||n),'Lecture '+n);
const iso=s=>String(s??'').replace(/[A-Za-z0-9(](?:[^\u0600-\u06FF]*[A-Za-z0-9)])?/g,'\u2066$&\u2069'); // keeps maths and year ranges left-to-right inside Arabic text
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const toast=t=>{const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2800)};
let L=[],SCH=null,subj=null,PK=null,UID='',thumbs={};
const CN='eom-files-v2';

/* ---------- device storage (IndexedDB): the login key and the notes ---------- */
let idb=null;
const idbOpen=()=>within(new Promise(r=>{try{const q=indexedDB.open('eom',1);q.onupgradeneeded=()=>{q.result.createObjectStore('k');q.result.createObjectStore('ann')};q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}}),4000,null);
const idbDo=(st,mode,fn)=>within(new Promise(r=>{if(!idb)return r(null);try{const q=fn(idb.transaction(st,mode).objectStore(st));q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}}),4000,null);

/* ---------- encryption ---------- */
const sub=crypto.subtle,ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),te=new TextEncoder();
const hex=async s=>[...new Uint8Array(await sub.digest('SHA-256',te.encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
// never wait forever: a weak connection used to leave the login spinning
const within=(p,ms,v)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(v),ms))]);
function tfetch(f,ms){const a=new AbortController(),t=setTimeout(()=>a.abort(),ms);return fetch(f,{cache:'no-cache',signal:a.signal}).finally(()=>clearTimeout(t))}
async function fetchC(f,fresh){ // network first for small lists (short wait if a saved copy exists), cache for files
 const c=await within(caches.open(CN),3000,null).catch(()=>null);
 const h=c&&await within(c.match(f),3000,null).catch(()=>null);
 if(!fresh&&h)return h;
 try{const r=await tfetch(f,h?6000:25000);if(r.ok){c&&c.put(f,r.clone()).catch(()=>{});return r}}catch(e){}
 if(h)return h;throw new Error('offline')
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
 await idbDo('k','readwrite',s=>s.delete('me'));PK=null;UID='';L=[];subj=null;document.body.classList.remove('in-page');tint();
 for(const u of Object.values(thumbs))URL.revokeObjectURL(u);thumbs={};
 $('list').innerHTML='<p class="note" id="status"></p>';closeV();$('login').classList.remove('hide');$('le').textContent=msg||'';$('lp').value='';
}
$('out').addEventListener('click',()=>logout());
let busy=false;
$('lf').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;const b=$('lb');b.disabled=true;$('le').textContent=T('جاري التحقق…','Checking…');
 try{await Promise.race([login($('lu').value,$('lp').value),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),40000))]);$('le').textContent=''}
 catch(x){$('le').textContent=x.message==='offline'?T('لازم نت أول مرة تسجّل دخول.','You need internet the first time you sign in.'):x.message==='slow'?T('النت ضعيف هسه. جرّب مرة ثانية.','The connection is slow. Please try again.'):T('اسم المستخدم أو كلمة السر غلط.','Wrong username or password.');busy=false;b.disabled=false;return}
 busy=false;b.disabled=false;
 try{await start()}catch(x){logout(T('صار خطأ أثناء الفتح. جرّب مرة ثانية.','Something went wrong while opening. Please try again.'))}
});

/* ---------- timetable ---------- */
const hm=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const t12=t=>{let [h,m]=t.split(':').map(Number);const ap=h>=12?'م':'ص';h=h%12||12;return `${h}:${String(m).padStart(2,'0')}`};
// schedule text in the current language (English fields are optional: xxxEn)
const dname=x=>T(x.name,x.nameEn||DAYS_EN[x.d]);
const hrs=h=>{if(LANG!=='en')return h||'';const n=parseFloat(String(h||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)));return isFinite(n)?n+(n===1?' hour':' hours'):(h||'')};
function cls(it,live){
 const s=S[it.s]||{ar:it.s,en:it.s,c:'#555'};
 return `<div class="cls${live?' '+live:''}" style="--c:${s.c}"><div class="tm">`+
  (it.from?`<span>${esc(t12(it.from))}</span><span>${esc(t12(it.to))}</span>`:`<span>${esc(hrs(it.h))}</span>`)+
  `</div><i></i><div><div class="nm"><b>${esc(sn(s))}</b>`+(live==='now'?`<em>${T('هسه','Now')}</em>`:live==='done'?`<em class="dn">${T('خلصت','Done')}</em>`:'')+`</div>`+
  (it.from?'':`<small>${T('محاضرة إلكترونية','Online lecture')}</small>`)+
  (it.room?`<small>${esc(T(it.room,it.roomEn||it.room))}</small>`:'')+(it.t?`<small><bdi>${esc(T(it.t,it.tEn||it.t))}</bdi></small>`:'')+`</div></div>`;
}
function todayHTML(){
 if(!SCH)return '';
 const now=new Date(),d=now.getDay(),m=now.getHours()*60+now.getMinutes(),day=SCH.days.find(x=>x.d===d);
 let body;
 if(day&&!day.online)body=day.items.map(it=>cls(it,m>=hm(it.to)?'done':m>=hm(it.from)?'now':'')).join('');
 else if(day)body=`<p class="tnote">${esc(T(day.note,day.noteEn||day.note))}</p>`+day.items.map(it=>cls(it)).join('');
 else{let nx=null;for(let k=1;k<=7&&!nx;k++)nx=SCH.days.find(x=>x.d===(d+k)%7&&!x.online);
  const subs=nx?nx.items.map(it=>esc(S[it.s]?sn(S[it.s]):it.s)):[];
  body=`<p class="tnote">${T('ماكو دوام اليوم.','No classes today.')}${nx?T(` الدوام الجاي يوم ${esc(dname(nx))}: ${subs.join(' و')}.`,` Next classes on ${esc(dname(nx))}: ${subs.join(' and ')}.`):''}</p>`}
 return `<section class="today"><div class="th"><h2>${day?T('اليوم '+esc(dname(day)),'Today, '+esc(dname(day))):T('اليوم','Today')}</h2><button id="week">${T('الجدول الكامل','Full timetable')}${ic('next','i flip')}</button></div>${body}</section>`;
}
function weekHTML(){
 const d=new Date().getDay(),off=SCH?[0,1,2,3,4,5,6].filter(k=>!SCH.days.some(x=>x.d===k)).map(k=>T(['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][k],DAYS_EN[k])):[];
 return `<section style="--c:#0c5672">${band('week',T('جدول المحاضرات','Class timetable'),T(SCH?.title||'',SCH?.titleEn||SCH?.title||''))}`+
  (SCH?SCH.days.map(x=>`<div class="day${x.d===d?' is':''}"><h3>${esc(dname(x))}${x.d===d?` <em>${T('اليوم','Today')}</em>`:''}</h3>${x.note?`<p class="tnote">${esc(T(x.note,x.noteEn||x.note))}</p>`:''}<div class="set">${x.items.map(it=>cls(it)).join('')}</div></div>`).join('')+
   (off.length?`<p class="note">${T(off.join(' و')+': ماكو دوام.','No classes on '+off.join(', ')+'.')}</p>`:''):`<p class="note">${T('الجدول ما وصل بعد.','The timetable has not arrived yet.')}</p>`)+'</section>';
}
/* ---------- list ---------- */
const band=(k,title,line)=>`<div class="band">${logo(k,'mark')}<div class="bi"><button class="back" id="back" aria-label="${T('رجوع','Back')}">${ic('back','i flip')}</button><h2>${esc(title)}</h2><p>${esc(iso(line))}</p></div></div>`;
const count=n=>LANG==='en'?n+(n===1?' lecture':' lectures'):n===1?'محاضرة وحدة':n===2?'محاضرتين':n<11?n+' محاضرات':n+' محاضرة';
const pages=n=>LANG==='en'?n+(n===1?' page':' pages'):n===1?'صفحة وحدة':n===2?'صفحتين':n<11?n+' صفحات':n+' صفحة';
function render(){
 const box=$('list'),inner=subj==='week'||subj==='news'||!!S[subj];
 document.body.classList.toggle('in-page',inner);tint(subj==='week'||subj==='news'?'#0c5672':S[subj]?.c);
 if(subj==='week'){box.innerHTML=weekHTML();return}
 if(subj==='news'){box.innerHTML=newsHTML();return}
 if(!subj||!S[subj]){ // home: today's classes, then subject folders
  box.innerHTML=todayHTML()+`<div class="subs">${Object.entries(S).map(([k,s])=>`<button class="app sub" data-k="${k}" style="--c:${s.c}" aria-label="${esc(sn(s))}"><i class="ic">${logo(k)}</i><b>${esc(sn(s))}</b></button>`).join('')}<button class="app" id="calcOpen" style="--c:#0a3a57" aria-label="${T('الحاسبة','Calculator')}"><i class="ic"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="13" y="6" width="38" height="52" rx="6"/><rect x="20" y="13" width="24" height="10" rx="2"/><path d="M21 32h4M30 32h4M39 32h4M21 41h4M30 41h4M39 41h4M21 50h4M30 50h13"/></svg></i><b>${T('الحاسبة','Calculator')}</b></button><button class="app gold" id="nbOpen" aria-label="${T('النوت بوك','Notebook')}"><i class="ic"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M46 30V12a5 5 0 0 0-5-5H18a5 5 0 0 0-5 5v40a5 5 0 0 0 5 5h12M21 19h16M21 29h11M21 39h7"/><path d="M37 57l1.500-8L52 35.500a4.200 4.200 0 0 1 6 6L44.500 55.500z"/></svg></i><b>${T('النوت بوك','Notebook')}</b></button><button class="app" id="week2" style="--c:#0c5672" aria-label="${T('الجدول الكامل','Full timetable')}"><i class="ic">${logo("week")}</i><b>${T('الجدول','Timetable')}</b></button></div>`;return;
 }
 const s=S[subj],items=L.filter(x=>x.subject===subj).sort((a,b)=>a.num-b.num);
 box.innerHTML=`<section style="--c:${s.c}">${band(subj,sn(s),items.length?count(items.length):T(s.en,s.ar))}`+
  (items.length?`<div class="grid">${items.map(x=>`<button class="card" data-id="${esc(x.id)}">
   <div class="thumb" data-th="${esc(x.id)}">${thumbs[x.id]?`<img alt="" src="${thumbs[x.id]}">`:esc(x.num)}</div>
   <div class="info"><span class="num">${esc(ordinal(x.num))}</span><h3><bdi>${esc(lt(x))}</bdi></h3>${x.titleEn?`<span class="en"><bdi>${esc(T(x.titleEn,x.titleAr))}</bdi></span>`:''}${x.pages?`<span class="pp">${esc(pages(+x.pages))}</span>`:''}</div>${ic('next','i flip')}</button>`).join('')}</div>`
   :`<div class="empty">${logo(subj)}${T('ما تنزلت محاضرات لهذي المادة بعد.','No lectures for this subject yet.')}</div>`)+'</section>';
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
 if(e.target.closest('#nbOpen'))window.openNB?.();if(e.target.closest('#calcOpen'))window.openCalc?.();
 if(e.target.closest('#askBadge'))allowBadge();
});

/* ---------- viewer ---------- */
const pageNo=()=>{$('vP').innerHTML=doc?T(`صفحة <bdi>${lastPage}</bdi> من <bdi>${doc.numPages}</bdi>`,`Page ${lastPage} of ${doc.numPages}`):''};
let cur=null,doc=null,zoom=1,obs=null,lastPage=1,ann={},hist=[],tool={t:'pen',c:'#1d4ed8'},drawing=false;
async function openL(id,page){
 cur=L.find(x=>x.id===id);if(!cur)return;
 const v=$('viewer');v.style.setProperty('--c',S[cur.subject]?.c);tint(S[cur.subject]?.c);v.classList.remove('hide');document.body.style.overflow='hidden';
 $('vT').textContent=lt(cur);$('vP').textContent='';setDraw(false);
 $('pages').innerHTML=`<p class="load">${T('جاري فتح المحاضرة…','Opening the lecture…')}</p>`;
 try{
  pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
  const [buf,a]=await Promise.all([getFile(cur.file),idbDo('ann','readonly',s=>s.get(UID+':'+cur.id))]);
  ann=a||{};hist=[];
  doc=await pdfjsLib.getDocument({data:new Uint8Array(buf),disableFontFace:true,isEvalSupported:false}).promise;
  lastPage=page||1;pageNo();store('mz-last',{id:cur.id,page:lastPage});
  await layout();
  if(page>1)PG(page)?.scrollIntoView();
 }catch(e){$('pages').innerHTML=`<p class="load">${T('ما گدرت أفتح المحاضرة. إذا أول مرة تفتحها، تأكد من النت.','Could not open the lecture. If this is the first time you open it, check your internet.')}</p>`}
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
 if(i!==lastPage){lastPage=i;pageNo();store('mz-last',{id:cur.id,page:i})}},{passive:true});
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
  if(s.t==='text'){x.font=`600 ${s.s*k}px "IBM Plex Sans Arabic",sans-serif`;{const ar=/[\u0600-\u06FF]/.test(s.v);x.direction=ar?'rtl':'ltr';x.textAlign=ar?'right':'left'}x.textBaseline='middle';x.fillText(s.v,s.p[0][0]*k,s.p[0][1]*k)}
  else{x.lineCap=x.lineJoin='round';x.lineWidth=s.w*k;if(s.t==='hl'){x.globalAlpha=.35;x.globalCompositeOperation='multiply';x.lineCap='butt'}
   x.beginPath();s.p.forEach(([a,b],i)=>i?x.lineTo(a*k,b*k):x.moveTo(a*k,b*k));if(s.p.length===1)x.lineTo(s.p[0][0]*k+.1,s.p[0][1]*k);x.stroke()}
  x.restore();
 }
}
let saveT=0;
function save(){clearTimeout(saveT);$('saved').textContent='…';saveT=setTimeout(async()=>{await idbDo('ann','readwrite',s=>s.put(ann,UID+':'+cur.id));$('saved').textContent=T('انحفظ ✓','Saved ✓')},400)}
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

window.EOMNB={ic,iso,tint,idbDo,esc,toast,T,get uid(){return UID},get lang(){return LANG}};
/* ---------- notifications (new lecture, timetable, notice), the number on the icon, and updating by itself ---------- */
let UPD=[],seen=null,told=0,newFrom=0; // updates.json newest first; seen = last one this person has read. App changes are not listed here
const unseen=()=>seen===null?0:UPD.filter(x=>x.n>seen).length;
const saveUpd=()=>seen!==null&&idbDo('k','readwrite',s=>s.put({seen,told,en:LANG==='en'},'upd')); // sw.js reads this
function showCount(){
 const n=unseen(),b=$('bellN');b.textContent=n;b.classList.toggle('hide',!n);
 $('bell').setAttribute('aria-label',T('الإشعارات','Notifications')+(n?T(`، ${n} ما شفتها`,`, ${n} unread`):''));
 try{(n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.())?.catch(()=>{})}catch(e){}
}
async function loadUpd(){
 try{const l=await (await tfetch('updates.json',15000)).json();if(Array.isArray(l))UPD=l.sort((a,b)=>b.n-a.n)}catch(e){return}
 if(seen===null&&UPD.length){ // first time on this device: a new user starts at zero, someone already signed in sees the latest one
  const st=await idbDo('k','readonly',s=>s.get('upd'));
  seen=st?st.seen:UPD[0].n-(PK?1:0);told=st?.told||UPD[0].n;if(!st)await saveUpd();
 }
 showCount();
}
function openNews(){
 newFrom=seen??0;subj='news';
 if(UPD.length){seen=told=Math.max(newFrom,UPD[0].n);saveUpd();showCount()}
 navigator.serviceWorker?.ready.then(r=>r.getNotifications?.()).then(ns=>ns?.forEach(n=>n.close())).catch(()=>{});
 render();scrollTo(0,0);
 openNotices().then(()=>subj==='news'&&render());
}
async function openNotices(){ // the text of a notice is encrypted like the lectures
 for(const x of UPD)if(x.x&&!x.open)try{Object.assign(x,JSON.parse(new TextDecoder().decode(await unseal(ub(x.x).buffer))),{open:1})}catch(e){}
}
const KIND={lecture:['محاضرة جديدة','New lecture'],schedule:['الجدول','Timetable'],notice:['تبليغ','Notice']};
$('bell').addEventListener('click',openNews);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function askHTML(){
 const card=(h,p,b='')=>`<div class="ask"><h3>${h}</h3><p>${p}</p>${b}</div>`,title=T('الرقم على أيقونة التطبيق','The number on the app icon');
 if(!standalone())return card(title,T('حتى يطلع الرقم، ضيف التطبيق على الشاشة الرئيسية وافتحه من هناك.','To see the number, add the app to your home screen and open it from there.'));
 if(!('Notification' in window)||Notification.permission==='granted')return '';
 if(Notification.permission==='denied')return card(title,T('الإشعارات مطفية لهذا التطبيق. شغّلها من إعدادات الجهاز حتى يطلع الرقم.','Notifications are off for this app. Turn them on in your device settings to see the number.'));
 return card(title,T('اسمح بالإشعارات حتى يطلع عدد الإشعارات الجديدة على الأيقونة.','Allow notifications to see how many new ones there are on the icon.'),`<button class="btn" id="askBadge">${T('تفعيل الرقم','Turn on the number')}</button>`);
}
function newsHTML(){
 const day=d=>new Date(d+'T12:00:00').toLocaleDateString(T('ar-IQ-u-nu-latn','en-GB'),{day:'numeric',month:'long',year:'numeric'});
 return `<section style="--c:#0c5672">${band('news',T('الإشعارات','Notifications'),T('المحاضرات الجديدة والجدول والتبليغات','New lectures, timetable and notices'))}<div class="news">${askHTML()}`+
  (UPD.map(x=>`<article><div><b>${esc(T(...(KIND[x.kind]||KIND.notice)))}</b><span>${esc(day(x.date))}</span>${x.n>newFrom?`<em>${T('جديد','New')}</em>`:''}</div><p>${esc(T(x.ar,x.en))}</p></article>`).join('')||`<p class="note">${T('ماكو إشعارات هسه.','No notifications right now.')}</p>`)+'</div></section>';
}
async function allowBadge(){
 let p='denied';try{p=await Notification.requestPermission()}catch(e){}
 if(p==='granted'){toast(T('تفعّل الرقم على الأيقونة.','The number on the icon is on.'));background()}
 if(subj==='news')render();
}
async function background(){ // lets Android and some computers check for updates while the app is closed
 try{const r=await navigator.serviceWorker.ready;if(r.periodicSync&&(await navigator.permissions.query({name:'periodic-background-sync'})).state==='granted')await r.periodicSync.register('eom-updates',{minInterval:6*3600e3})}catch(e){}
}
function autoUpdate(){
 if(!('serviceWorker' in navigator))return;
 const sw=navigator.serviceWorker;let had=!!sw.controller,reg=null,last=0,due=0;
 // never reload over something being read, drawn or typed: wait until the person is back on a list page
 const free=()=>!busy&&!$('lp').value&&!document.querySelector('[role=dialog]:not(.hide)')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');
 const go=()=>{if(free()){clearInterval(due);location.reload()}};
 sw.addEventListener('controllerchange',()=>{if(!had){had=true;return}if(!due){due=setInterval(go,1500);go()}});
 const check=()=>{if(document.visibilityState!=='visible'||Date.now()-last<20000)return;last=Date.now();reg?.update().catch(()=>{});loadUpd()};
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;return r.update()}).catch(()=>{});
 document.addEventListener('visibilitychange',check);addEventListener('pageshow',check);addEventListener('focus',check);addEventListener('online',()=>{last=0;check()});
 setInterval(check,5*60e3);
 background();
}
/* ---------- start ---------- */
async function start(){
 if(!$('status'))$('list').innerHTML='<p class="note" id="status"></p>';
 $('status').textContent=T('جاري فتح المحاضرات…','Opening your lectures…');$('login').classList.add('hide');
 try{
  const users=await (await fetchC('users.json',true)).json();
  if(!users.some(x=>x.id===UID))return logout(T('هذا الحساب انشال. تواصل ويا صاحب التطبيق.','This account was removed. Contact the app owner.'));
  L=JSON.parse(new TextDecoder().decode(await unseal(await (await fetchC('data.bin',true)).arrayBuffer()))).filter(x=>x.file&&S[x.subject]);
 }catch(e){return logout(e.message==='offline'?T('لازم نت حتى تفتح أول مرة.','You need internet to open the app the first time.'):T('سجّل دخول مرة ثانية.','Please sign in again.'))}
 try{SCH=JSON.parse(new TextDecoder().decode(await unseal(await (await fetchC('sched.bin',true)).arrayBuffer())))}catch(e){}
 render();loadThumbs();cacheAll();
}
(async()=>{
 applyLang();
 autoUpdate();
 idb=await idbOpen();
 const me=await idbDo('k','readonly',s=>s.get('me'));
 if(me?.PK){PK=me.PK;UID=me.UID;start()}else $('login').classList.remove('hide');
 loadUpd();
})();
}
