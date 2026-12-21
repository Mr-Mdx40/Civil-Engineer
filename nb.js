/* Civil Engineer notebook: typed notes and drawing pages, saved on this device only (IndexedDB), per user.
   On a text page Apple Pencil writing becomes typed text through the iPad's own Scribble, so nothing leaves the device.
   Drawing pages take a pen or a finger. The calculator lives in calc.js. */
(function(){
const H=window.EOMNB; // helpers from app.js: idbDo, esc, toast, uid
const $=id=>document.getElementById(id), esc=H.esc, T=H.T, ic=H.ic;
let data=null, page=0, saveT=0, canSave=true, owner=null; // owner: whose pages are in memory, so reopening never replaces an edit that is still being saved
const textPage=()=>({t:T('ملاحظات ','Notes ')+((data?.pages.length||0)+1),cells:[],text:''}), inkPage=()=>({t:T('رسم ','Drawing ')+(data.pages.length+1),cells:[],ink:[[]]});
async function loadData(){
 if(data&&owner===H.uid)return;const d=await H.idbDo('ann','readonly',s=>s.get(H.uid+':nb'));
 canSave=d!==null; // null means the storage could not be read: never write over pages we could not see
 page=0;owner=H.uid;data=null;data=d?.pages?.length?d:{pages:[textPage()]};
 for(const p of data.pages)if(!p.ink&&p.text===undefined)p.text=(p.cells||[]).map(c=>c.q).join('\n'); // pages from before the calculator moved out
 if(!canSave)H.toast(T('ما گدرت أفتح ملاحظاتك المحفوظة. سد التطبيق وافتحه مرة ثانية.','Could not open your saved notes. Close the app and open it again.'));
}
const put=()=>canSave&&H.idbDo('ann','readwrite',s=>s.put(data,owner+':nb'));
function save(){clearTimeout(saveT);saveT=setTimeout(put,300)}
const grow=t=>{t.style.height='auto';t.style.height=Math.max(t.scrollHeight,$('nbCells').clientHeight-120)+'px'};

function draw(){
 const p=data.pages[page];
 $('nbPg').innerHTML=data.pages.map((x,i)=>`<option value="${i}"${i===page?' selected':''}>${esc(x.t)}</option>`).join('');
 const box=$('nbCells'),title=`<div class="nbt"><input id="nbTitle" dir="auto" maxlength="40" value="${esc(p.t)}" aria-label="${T('اسم الصفحة','Page name')}"><button id="nbDel" aria-label="${T('حذف الصفحة','Delete page')}">${ic('trash')}</button></div>`;
 if(p.ink)drawInk(title);
 else{box.innerHTML=title+`<textarea class="nbtext" id="nbText" dir="auto" aria-label="${T('نص الملاحظة','Note text')}" placeholder="${T('اكتب هنا بقلم Apple أو بالكيبورد. خط القلم يتحول إلى نص مطبوع مباشرة.','Write here with Apple Pencil or the keyboard. Pencil writing turns into typed text right away.')}"></textarea>
  <p class="nbtip">${T('حتى يقرأ القلم العربي: من إعدادات الآيباد شغّل Scribble ضمن Apple Pencil، وضيف الكيبورد العربي.','For the pencil to read your writing, turn on Scribble under Apple Pencil in iPad Settings. Add the Arabic keyboard to write in Arabic.')}</p>`;
  const t=$('nbText');t.value=p.text;grow(t);t.oninput=()=>{p.text=t.value;grow(t);save()}}
 $('nbTitle').oninput=e=>{p.t=e.target.value.trim()||T('بدون اسم','Untitled');$('nbPg').options[page].textContent=p.t;save()};
 $('nbDel').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=T('تأكيد الحذف','Confirm delete');return}
  data.pages.splice(page,1);if(!data.pages.length)data.pages.push(textPage());page=Math.min(page,data.pages.length-1);ihist=[];draw();save()};
 box.scrollTop=0;
}
function ui(){
 if($('nb'))return;
 const d=document.createElement('div');d.className='nbv hide';d.id='nb';d.setAttribute('role','dialog');d.setAttribute('aria-label',T('النوت بوك','Notebook'));
 d.innerHTML=`<div class="vbar"><button id="nbX" aria-label="${T('رجوع','Back')}">${ic('back','i flip')}</button><div class="tt"><div class="t">${T('النوت بوك','Notebook')}</div></div><select id="nbPg" aria-label="${T('الصفحة','Page')}"></select><button id="nbNew" aria-expanded="false" aria-label="${T('صفحة جديدة','New page')}">${ic('plus')}</button></div>
 <div class="nbnew hide" id="nbMenu"><button data-new="text">${ic('text')}<span><b>${T('صفحة ملاحظات','Notes page')}</b><small>${T('خط قلم Apple يصير نص مطبوع','Apple Pencil writing becomes typed text')}</small></span></button><button data-new="ink">${ic('pen')}<span><b>${T('صفحة رسم','Drawing page')}</b><small>${T('بالقلم أو بالإصبع، وتبقى مثل ما رسمتها','Pen or finger, kept exactly as drawn')}</small></span></button></div>
 <div class="nbcells" id="nbCells"></div>`;
 document.body.append(d);
 const menu=on=>{$('nbMenu').classList.toggle('hide',!on);$('nbNew').setAttribute('aria-expanded',on)};
 $('nbX').onclick=()=>{menu(false);d.classList.add('hide');H.tint();document.body.style.overflow='';clearTimeout(saveT);put()};
 $('nbNew').onclick=()=>menu($('nbMenu').classList.contains('hide'));
 $('nbMenu').onclick=e=>{const b=e.target.closest('[data-new]');if(!b)return;data.pages.push(b.dataset.new==='ink'?inkPage():textPage());page=data.pages.length-1;ihist=[];menu(false);draw();save()};
 $('nbPg').onchange=e=>{page=+e.target.value;ihist=[];draw()};
}

/* ---------- handwriting pages (Apple Pencil / stylus) ; palm: fingers only scroll, so a resting hand draws nothing ---------- */
let itool={t:'pen',c:'#0f172a'},palm=false,penSeen=false,ihist=[],live=null;
function drawInk(title){
 const p=data.pages[page],box=$('nbCells');
 box.innerHTML=title+`<div class="itools"><button data-t="pen" data-c="#0f172a" aria-label="${T('قلم أسود','Black pen')}"><i class="sw" style="background:#0f172a"></i></button><button data-t="pen" data-c="#1d4ed8" aria-label="${T('قلم أزرق','Blue pen')}"><i class="sw" style="background:#1d4ed8"></i></button><button data-t="pen" data-c="#dc2626" aria-label="${T('قلم أحمر','Red pen')}"><i class="sw" style="background:#dc2626"></i></button><button data-t="hl" aria-label="${T('هايلايتر','Highlighter')}"><i class="sw hl" style="background:#facc15"></i></button><button data-t="erase" aria-label="${T('ممحاة','Eraser')}">${ic('erase')}</button><button id="iUndo" aria-label="${T('تراجع','Undo')}">${ic('undo')}</button><button id="iPalm" class="lb" aria-pressed="${palm}">${ic('hand')}${palm?T('الإصبع يمرّر','Finger scrolls'):T('الإصبع يكتب','Finger writes')}</button><button id="iAdd" class="lb">${ic('plus')}${T('ورقة','Sheet')}</button></div>`+
  p.ink.map((_,i)=>`<canvas class="isheet${palm?' palm':''}" data-s="${i}"></canvas>`).join('');
 pick();
 for(const c of box.querySelectorAll('.isheet')){const w=c.clientWidth,dpr=Math.min(devicePixelRatio||1,2.5);c.width=w*dpr;c.height=w*1.414*dpr;c.style.height=w*1.414+'px';paintS(+c.dataset.s)}
}
function pick(){for(const b of document.querySelectorAll('.itools [data-t]'))b.setAttribute('aria-pressed',b.dataset.t===itool.t&&(!b.dataset.c||b.dataset.c===itool.c))}
function paintS(i){
 const c=document.querySelector(`.isheet[data-s="${i}"]`);if(!c)return;const x=c.getContext('2d'),k=c.width;x.clearRect(0,0,c.width,c.height);
 for(const s of data.pages[page].ink[i]||[]){x.save();x.strokeStyle=s.c;x.lineCap=x.lineJoin='round';
  if(s.t==='hl'){x.globalAlpha=.35;x.globalCompositeOperation='multiply';x.lineCap='butt'}
  for(let j=1;j<s.p.length;j++){const [a,b,pa=.5]=s.p[j-1],[c2,d,pb=.5]=s.p[j];x.lineWidth=s.w*k*(s.t==='hl'?1:.55+(pa+pb)/2);x.beginPath();x.moveTo(a*k,b*k);x.lineTo(c2*k,d*k);x.stroke()}
  if(s.p.length===1){x.fillStyle=s.c;x.beginPath();x.arc(s.p[0][0]*k,s.p[0][1]*k,s.w*k/2,0,7);x.fill()}
  x.restore()}
}
const ipt=(e,c)=>{const r=c.getBoundingClientRect();return [+((e.clientX-r.left)/r.width).toFixed(4),+((e.clientY-r.top)/r.width).toFixed(4),+(e.pressure||.5).toFixed(2)]};
function ierase(i,[a,b]){const L=data.pages[page].ink[i],hit=L.filter(s=>s.p.some(([x,y])=>Math.hypot(x-a,y-b)<.02));if(hit.length){data.pages[page].ink[i]=L.filter(s=>!hit.includes(s));ihist.push({i,del:hit});paintS(i);save()}}
document.addEventListener('pointerdown',e=>{
 const c=e.target.closest?.('.isheet');if(!c)return;
 if(e.pointerType==='pen'&&!penSeen){penSeen=true;palm=true;const s=$('nbCells').scrollTop;setTimeout(()=>{if(live)return void(penSeen=false);draw();$('nbCells').scrollTop=s},900)} // a pen is in use: from now on fingers scroll
 if(palm&&e.pointerType==='touch')return;
 e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch(_){};const i=+c.dataset.s,q=ipt(e,c);
 if(itool.t==='erase'){live={i,erase:true,id:e.pointerId};ierase(i,q);return}
 const s={t:itool.t,c:itool.t==='hl'?'#facc15':itool.c,w:itool.t==='hl'?.025:.0032,p:[q]};data.pages[page].ink[i].push(s);live={i,s,c,id:e.pointerId};paintS(i);
},{passive:false});
document.addEventListener('pointermove',e=>{if(!live||e.pointerId!==live.id)return;const c=document.querySelector(`.isheet[data-s="${live.i}"]`);
 const ce=e.getCoalescedEvents?.();for(const ev of (ce&&ce.length?ce:[e])){const q=ipt(ev,c);if(live.erase){ierase(live.i,q);continue}const l=live.s.p.at(-1);if(Math.hypot(q[0]-l[0],q[1]-l[1])>.0015)live.s.p.push(q)}
 if(!live.erase)paintS(live.i)});
const iend=e=>{if(!live||e.pointerId!==live.id)return;if(!live.erase){ihist.push({i:live.i,add:live.s});save()}live=null};
document.addEventListener('pointerup',iend);document.addEventListener('pointercancel',iend);
document.addEventListener('click',e=>{
 const b=e.target.closest?.('.itools button');if(!b)return;const p=data.pages[page];
 if(b.dataset.t){itool={t:b.dataset.t,c:b.dataset.c||itool.c};pick();return}
 if(b.id==='iUndo'){const h=ihist.pop();if(!h)return;if(h.add)p.ink[h.i]=p.ink[h.i].filter(s=>s!==h.add);else p.ink[h.i].push(...h.del);paintS(h.i);save();return}
 if(b.id==='iPalm'){palm=!palm;draw();H.toast(palm?T('القلم يكتب، والإصبع يمرّر الصفحة','The pen writes, your finger scrolls'):T('الإصبع هم يكتب هسه','Your finger writes too now'));return}
 if(b.id==='iAdd'){p.ink.push([]);draw();save();const sc=$('nbCells');sc.scrollTop=sc.scrollHeight}
});
window.openNB=async function(){
 ui();$('nb').classList.remove('hide');document.body.style.overflow='hidden';
 $('nbCells').innerHTML=`<p class="load">${T('جاري التحميل…','Loading…')}</p>`;
 await loadData();page=Math.min(page,data.pages.length-1);draw();
};
// language switched: rebuild the screen in the new language (pages are kept)
document.addEventListener('eom-lang',()=>{const d=$('nb');if(!d)return;const open=!d.classList.contains('hide');d.remove();if(open)window.openNB()});
})();
