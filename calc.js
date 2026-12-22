/* Civil Engineer calculator: write a problem with a pen or a finger (or type it) and get every step.
   hw.js reads the handwriting (in a worker), engine.js solves it, KaTeX shows it. All offline; history is saved on this device per user. */
(function(){
const H=window.EOMNB,$=id=>document.getElementById(id),esc=H.esc,T=H.T,ic=H.ic,iso=H.iso;
let libs=null,data=null,owner=null,canSave=true,saveT=0,deg=true,eng=false,mode='pen';

/* ---------- loading and saving ---------- */
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error(src))};document.head.append(s)});
function ready(){return libs||(libs=(async()=>{if(!document.querySelector('link[href="lib/katex.min.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='lib/katex.min.css';document.head.append(l)}
 await Promise.all([window.math||script('lib/math.js'),window.nerdamer||script('lib/nerdamer.js'),window.katex||script('lib/katex.min.js'),window.EOMSOLVE||script('engine.js')])})().catch(e=>{libs=null;throw e}))}
async function loadData(){
 if(data&&owner===H.uid)return;const get=k=>H.idbDo('ann','readonly',s=>s.get(H.uid+k));let d=await get(':calc');canSave=d!==null; // null: storage could not be read, so never write over it
 if(d===undefined){const nb=await get(':nb');d={cells:(nb?.pages||[]).flatMap(p=>(p.cells||[]).filter(c=>!c.note).map(c=>({q:c.q,vals:c.vals})))}} // questions from the old notebook
 owner=H.uid;data=d||{cells:[]};deg=data.deg!==false;eng=!!data.eng}
function save(){clearTimeout(saveT);saveT=setTimeout(put,250)}
const put=()=>canSave&&H.idbDo('ann','readwrite',s=>s.put({...data,deg,eng},owner+':calc'));

/* ---------- answers ---------- */
const K=(t,block=true)=>{try{return katex.renderToString(t,{throwOnError:false,displayMode:block,strict:false,trust:c=>c.command==='\\htmlData'})}catch(e){return `<code>${esc(t)}</code>`}};
const rows=m=>/\\\\ /.test(m)&&!/\\begin/.test(m)?`\\begin{gathered}${m}\\end{gathered}`:m;
const step=s=>`<li${s.ans?' class="ans"':''}>${s.t?`<span>${esc(s.t)}</span>`:''}${s.m?`<div dir="ltr">${K(rows(s.m))}</div>`:''}</li>`;
const steps=l=>{const a=l.filter(s=>s.ans),r=l.filter(s=>!s.ans);return `${r.length?`<h4>${T('خطوات الحل','Solution steps')}</h4><ol class="steps num">${r.map(step).join('')}</ol>`:''}${a.length?`<ol class="steps top">${a.map(step).join('')}</ol>`:''}`};
const FAIL=()=>T('ما گدرت أحل هذا. تأكد من الكتابة، أو جرّب تكتبه بشكل ثاني.','Could not solve this. Check the writing, or try it another way.');
const lastAns=i=>{for(let j=i-1;j>=0;j--)if(data.cells[j].ans)return data.cells[j].ans;return ''};
const run=(q,c,i)=>EOMSOLVE.solve(q,{deg:c.deg??deg,eng,T,ans:/\bans\b/i.test(q)?lastAns(i):''});
function cellHTML(c,i){
 let body,kind='';try{const r=run(c.q,c,i);kind=r.kind;c.ans=r.ans;
  if(r.form){c.form=r.form;c.vals=c.vals||{};body=`<ol class="steps">${r.steps.map(step).join('')}</ol><div class="fv">${r.form.vars.map(v=>`<label dir="ltr"><span>${esc(v)} =</span><input data-v="${esc(v)}" value="${esc(c.vals[v]||'')}" inputmode="decimal" autocapitalize="off" autocorrect="off" placeholder="?"></label>`).join('')}</div><div class="fres">${fres(c)}</div>`}
  else body=steps(r.steps)}
 catch(e){body=`<div class="err">${esc(e.user?e.message:FAIL())}</div>`}
 const op=c.op&&OPS().find(o=>o[0]===c.op);
 return `<div class="nc" data-i="${i}"><div class="kind">${esc(kind||(op?op[1]:''))}</div><div class="q" dir="${c.tex?'ltr':'auto'}">${c.tex?K(rows(c.tex)):esc(iso(c.q))}</div>${body}<div class="ca"><button class="use">${ic('pen')}${T('تعديل','Edit')}</button><button class="del" aria-label="${T('حذف','Delete')}">${ic('trash')}</button></div></div>`}
function fres(c){
 const f=c.form,vals={};for(const v of f.vars){const x=EOMSOLVE.norm((c.vals[v]||'').replace(/،/g,'.'));if(x)vals[v]=x}
 const unk=f.vars.filter(v=>!(v in vals));if(unk.length!==1)return `<p class="fh">${T(`اكتب قيم ${f.vars.length-1} من المتغيرات، وخلّي اللي تريد تحسبه فارغ.`,`Enter ${f.vars.length-1} of the values and leave the one you want empty.`)}</p>`;
 try{for(const v in vals)if(!/^[-+*/^().\d\s]+$|pi/.test(vals[v]))return `<div class="err">${esc(T('القيمة لازم تكون رقم: ','The value must be a number: ')+v)}</div>`;
  const r=run(`${f.L}=${f.R}, ${Object.entries(vals).map(([k,v])=>k+'='+v).join(', ')}`,c,0);c.ans=r.ans;return steps(r.steps.slice(1))}
 catch(e){return `<div class="err">${esc(e.user?e.message:T('ما گدرت أحسبها بهاي القيم.','Could not work it out with these values.'))}</div>`}}
const EX=()=>H.lang==='en'?['x^2 - 5x + 6 = 0','2x + 3y = 7 , 4x - y = 1','derivative sin(x)*x^2','integrate x*sin(x)','integrate x^2 from 0 to 2','limit (x^2-4)/(x-2) as x->2','M=w*L^2/8, w=25, L=6','5 kN / (20 mm * 30 mm) to MPa']
 :['x^2 - 5x + 6 = 0','2x + 3y = 7 , 4x - y = 1','اشتق sin(x)*x^2','تكامل x*sin(x)','تكامل x^2 من 0 الى 2','غاية (x^2-4)/(x-2) عندما x->2','M=w*L^2/8, w=25, L=6','5 kN / (20 mm * 30 mm) to MPa'];
const help=()=>`<div class="nbhelp"><h3>${T('اكتب المسألة بخط إيدك','Write the problem by hand')}</h3><p>${T('استخدم القلم أو إصبعك بالمربع اللي جوه، واضغط «حل». إذا قرأ رمز غلط، المسه وصححه.','Use a pen or your finger in the box below, then tap Solve. If a symbol is read wrong, tap it to correct it.')}</p><h3>${T('أو جرّب مثال','Or try an example')}</h3>${EX().map(x=>`<button data-ex="${esc(x)}"><bdi>${esc(iso(x))}</bdi>${ic('next','i flip')}</button>`).join('')}</div>`;
function draw(focus){const b=$('cCells');b.innerHTML=data.cells.length?data.cells.map(cellHTML).join(''):help();$('cClr').classList.toggle('hide',!data.cells.length);
 if(data.cells.length){const l=focus===undefined?b.lastElementChild:b.children[focus];b.scrollTop=l?l.offsetTop-b.offsetTop-10:0}else b.scrollTop=0}
const OPS=()=>[['d',T('مشتقة','Derivative')],['i',T('تكامل','Integral')],['s',T('تبسيط','Simplify')],['f',T('تحليل','Factor')]];
const withOp=(q,op)=>op==='d'?(/^d\/d|'\s*$/.test(q)?q:'derivative '+q):op==='i'?(/^∫/.test(q)?q:'integrate '+q):op==='s'?'simplify '+q:op==='f'?'factor '+q:q;
const opTex=(t,op)=>op==='d'?`\\frac{d}{dx}\\left(${t}\\right)`:op==='i'?`\\int ${t}\\,dx`:t;
function submit(op){
 let q,tex='';
 if(mode==='pen'){if(busy){waiting=op||'go';return}if(!seen.text){H.toast(T('اكتب المسألة أولاً','Write the problem first'));return}q=seen.text;tex=seen.tex.replace(/\\htmlData\{hw=\d+\}/g,'')}
 else{q=$('cIn').value.trim();if(!q){$('cIn').focus();return}}
 const c={q:withOp(q,op),deg};if(op)c.op=op;if(tex)c.tex=/^\\frac\{\{?d/.test(tex)||/^\\int/.test(tex)?tex:opTex(tex,op);data.cells.push(c);if(data.cells.length>200)data.cells.shift();
 if(mode==='pen'){wipe();fold(true)}else{$('cIn').value='';$('cIn').blur();fold(true)}draw();save()}

/* ---------- the writing pad ---------- */
let ink=[],undo=[],fixes=[],seen={text:'',tex:'',syms:[]},worker=null,seq=0,busy=false,waiting=null,live=null,penAt=-1e9,uid=0,erase=false,timer=0;
function reader(){
 if(worker)return worker;worker=new Worker('hw.js');
 worker.onmessage=({data:m})=>{if(m.n!==seq)return;busy=false;if(m.error){waiting=null;worker.terminate();worker=null;$('cRead').innerHTML=`<span class="err">${T('ما گدرت أحمّل قارئ الخط. افتح الحاسبة مرة وحدة وأنت متصل بالنت.','Could not load the handwriting reader. Open the calculator once while connected to the internet.')}</span>`;return}
  seen=m;showRead();if(waiting){const w=waiting;waiting=null;submit(w==='go'?undefined:w)}};
 worker.onerror=()=>{busy=false;waiting=null;worker=null;$('cRead').innerHTML=`<span class="err">${T('ما گدرت أحمّل قارئ الخط. افتح الحاسبة مرة وحدة وأنت متصل بالنت.','Could not load the handwriting reader. Open the calculator once while connected to the internet.')}</span>`};
 return worker}
function showRead(){const o=$('cRead');pop();o.innerHTML=seen.text?`<div dir="ltr">${K(rows(seen.tex))}</div>`:`<span class="mut">${T('اكتب المسألة بالقلم أو بإصبعك','Write the problem with a pen or your finger')}</span>`}
function ask(clear){clearTimeout(timer);seq++;pop();if(!ink.length){busy=false;seen={text:'',tex:'',syms:[]};showRead();return}busy=true;
 timer=setTimeout(()=>{const at=new Map(ink.map((s,i)=>[s.id,i])),fx=fixes.filter(f=>f.ids.every(i=>at.has(i))).map(f=>[f.ids.map(i=>at.get(i)).sort((a,b)=>a-b).join(),f.c]);reader().postMessage({n:seq,ink:ink.map(s=>s.p),fixes:fx})},clear?0:140)}
const ctx=()=>$('cPad').getContext('2d');
function size(){const c=$('cPad'),r=c.getBoundingClientRect();if(!r.width)return;const k=Math.min(devicePixelRatio||1,2.5);c.width=r.width*k;c.height=r.height*k;paint()}
const seg=(x,a,b)=>{x.lineWidth=2.1+((a[2]??.5)+(b[2]??.5))*1.5;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()};
function paint(){const c=$('cPad'),x=ctx(),k=Math.min(devicePixelRatio||1,2.5);x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,c.width,c.height);x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle=getComputedStyle(c).color;
 for(const s of ink){if(s.p.length===1){x.beginPath();x.arc(s.p[0][0],s.p[0][1],2.4,0,7);x.fill()}for(let i=1;i<s.p.length;i++)seg(x,s.p[i-1],s.p[i])}$('cHint').classList.toggle('hide',!!ink.length)}
function wipe(){ink=[];undo=[];fixes=[];waiting=null;setErase(false);paint();ask()}
const setErase=on=>{erase=on;$('cEr').setAttribute('aria-pressed',on)};
function pad(){
 const c=$('cPad'),pt=e=>{const r=c.getBoundingClientRect();return [+(e.clientX-r.left).toFixed(1),+(e.clientY-r.top).toFixed(1),+(e.pressure||.5).toFixed(2)]};
 const rub=q=>{const hit=ink.filter(s=>s.p.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<14));if(hit.length){undo.push({del:hit});ink=ink.filter(s=>!hit.includes(s));paint();ask()}};
 c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button)return;if(e.pointerType==='pen')penAt=Date.now();else if(e.pointerType==='touch'&&Date.now()-penAt<15000)return; // a palm resting while the pen writes is ignored
  if(live&&e.pointerType!=='pen')return;e.preventDefault();if(live&&!live.erase){ink=ink.filter(s=>s!==live.s)}try{c.setPointerCapture(e.pointerId)}catch(_){}
  const q=pt(e);clearTimeout(timer);if(erase||e.buttons===32){live={id:e.pointerId,erase:1};rub(q);return}live={id:e.pointerId,s:{id:++uid,p:[q]}};ink.push(live.s);paint()});
 c.addEventListener('pointermove',e=>{if(!live||e.pointerId!==live.id)return;const ev=e.getCoalescedEvents?.()||[],x=ctx();for(const z of ev.length?ev:[e]){const q=pt(z);if(live.erase){rub(q);continue}const l=live.s.p.at(-1);if(Math.hypot(q[0]-l[0],q[1]-l[1])>1.2){live.s.p.push(q);seg(x,l,q)}}});
 const end=e=>{if(!live||e.pointerId!==live.id)return;if(e.pointerType==='pen')penAt=Date.now();if(!live.erase){undo.push({add:live.s});ask()}live=null};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
 c.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})} // stops the page from scrolling or zooming under the writing
/* tap a symbol in the reading to correct it */
function pop(s,at){const o=$('cPop');if(!s){o.classList.add('hide');return}const L=[...new Set([s.c,...s.alts])].slice(0,12);
 o.innerHTML=L.map(c=>`<button data-c="${esc(c)}"${c===s.c?' aria-pressed="true"':''}>${K(c==='*'?'\\cdot':c==='%'?'\\%':c,false)}</button>`).join('')+`<button class="del" data-del aria-label="${T('حذف الرمز','Delete symbol')}">${ic('trash')}</button>`;o.classList.remove('hide');o.sym=s}
function fold(on){$('calc').classList.toggle('folded',on);if(!on)requestAnimationFrame(size)}
function setMode(m){mode=m;$('calc').classList.toggle('typing',m==='key');for(const b of document.querySelectorAll('#calc [data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===m);fold(false)}

/* ---------- screen ---------- */
const KEYS=[['x'],['y'],['='],['(','('],[')',')'],['^','xʸ'],['7'],['8'],['9'],['/','÷'],['sqrt(','√'],['^2','x²'],['4'],['5'],['6'],['*','×'],['sin(','sin'],['cos(','cos'],['1'],['2'],['3'],['-','−'],['tan(','tan'],['pi','π'],['0'],['.'],['ans','Ans'],['+'],['ln(','ln'],['e'],
 ['∫ ','∫'],['d/dx ','d/dx'],['->','→'],['abs(','|x|'],['log(','log'],[', ',','],[' kN','kN'],[' m','m'],[' mm','mm'],[' MPa','MPa'],[' to ','to']];
function ui(){
 if($('calc'))return;const d=document.createElement('div');d.className='nbv calc hide';d.id='calc';d.setAttribute('role','dialog');d.setAttribute('aria-label',T('الحاسبة','Calculator'));
 d.innerHTML=`<div class="vbar"><button id="cX" aria-label="${T('رجوع','Back')}">${ic('back','i flip')}</button><div class="tt"><div class="t">${T('الحاسبة','Calculator')}</div></div><button class="tx" id="cDeg"></button><button class="tx" id="cEng"></button><button id="cClr" aria-label="${T('مسح كل المسائل','Clear all problems')}">${ic('trash')}</button></div>
 <div class="nbcells" id="cCells" aria-live="polite"></div>
 <div class="cpanel"><button class="cnew" id="cNew">${ic('pen')}${T('مسألة جديدة','New problem')}</button>
  <div class="cbody"><div class="seg"><button data-mode="pen" aria-pressed="true">${ic('pen')}${T('خط اليد','Handwriting')}</button><button data-mode="key" aria-pressed="false">${ic('text')}${T('الأزرار','Keypad')}</button></div>
  <div class="cpen"><div class="cread" id="cRead"></div><div class="cpop hide" id="cPop"></div>
   <div class="cpad"><canvas id="cPad" aria-label="${T('مساحة الكتابة','Writing area')}"></canvas><p id="cHint">${T('اكتب هنا','Write here')}</p><div class="ctools"><button id="cUn" aria-label="${T('تراجع','Undo')}">${ic('undo')}</button><button id="cEr" aria-pressed="false" aria-label="${T('ممحاة','Eraser')}">${ic('erase')}</button><button id="cWipe" aria-label="${T('مسح الكل','Clear all')}">${ic('x')}</button></div></div></div>
  <div class="ckey"><textarea id="cIn" rows="1" dir="auto" aria-label="${T('اكتب المسألة','Type the problem')}" placeholder="${T('مثلاً: '+iso('x^2-9=0'),'e.g. x^2-9=0')}" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><div class="keys">${KEYS.map(([v,l])=>`<button data-v="${esc(v)}" class="${/^[\d.]$/.test(v)?'n':/^[-+*/=]$/.test(v)?'op':''}">${esc(l||v)}</button>`).join('')}<button data-v="⌫" aria-label="${T('حذف حرف','Backspace')}">${ic('bksp')}</button></div></div>
  <div class="cgo"><button class="btn" id="cGo">${T('حل','Solve')}</button><div class="cops">${OPS().map(([k,l])=>`<button data-op="${k}">${l}</button>`).join('')}</div></div></div></div>`;
 document.body.append(d);pad();showRead();
 const lab=()=>{$('cDeg').textContent=deg?'DEG':'RAD';$('cDeg').setAttribute('aria-label',deg?T('الزوايا بالدرجات، اضغط للراديان','Angles in degrees, tap for radians'):T('الزوايا بالراديان، اضغط للدرجات','Angles in radians, tap for degrees'));$('cEng').textContent=eng?'ENG':'NORM';$('cEng').setAttribute('aria-label',eng?T('كتابة هندسية، اضغط للعادية','Engineering notation, tap for normal'):T('كتابة عادية، اضغط للهندسية','Normal notation, tap for engineering'))};lab();
 $('cX').onclick=()=>{d.classList.add('hide');H.tint();document.body.style.overflow='';clearTimeout(saveT);put()};
 $('cDeg').onclick=()=>{deg=!deg;lab();save();H.toast(deg?T('المسائل الجديدة بالدرجات','New problems use degrees'):T('المسائل الجديدة بالراديان','New problems use radians'))};$('cEng').onclick=()=>{eng=!eng;lab();draw();save()};
 $('cClr').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('tx');b.textContent=T('مسح الكل؟','Clear all?');setTimeout(()=>{delete b.dataset.sure;b.classList.remove('tx');b.innerHTML=ic('trash')},3500);return}data.cells=[];draw();save();fold(false)};
 $('cNew').onclick=()=>{fold(false);if(mode==='key')$('cIn').focus()};
 d.querySelector('.seg').onclick=e=>{const b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode)};
 $('cGo').onclick=()=>submit();d.querySelector('.cops').onclick=e=>{const b=e.target.closest('[data-op]');if(b)submit(b.dataset.op)};
 $('cUn').onclick=()=>{const h=undo.pop();if(!h)return;ink=h.add?ink.filter(s=>s!==h.add):ink.concat(h.del).sort((a,b)=>a.id-b.id);paint();ask()};$('cEr').onclick=()=>setErase(!erase);$('cWipe').onclick=wipe;
 $('cRead').onclick=e=>{const L=[...$('cRead').querySelectorAll('[data-hw]')];let best=null;for(const n of L){const r=n.getBoundingClientRect(),v=Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-e.clientY,0,e.clientY-r.bottom));if(v<28&&(!best||v<best[1]))best=[n,v]}if(!best)return pop();for(const n of L)n.classList.toggle('on',n===best[0]);pop(seen.syms[+best[0].dataset.hw])};
 $('cPop').onclick=e=>{const b=e.target.closest('button'),s=$('cPop').sym;if(!b||!s)return;const ids=s.ids.map(i=>ink[i].id);if('del'in b.dataset){const hit=ink.filter(z=>ids.includes(z.id));undo.push({del:hit});ink=ink.filter(z=>!hit.includes(z));paint()}else{fixes=fixes.filter(f=>f.ids.join()!==ids.join());fixes.push({ids,c:b.dataset.c})}ask(true)};
 $('cIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit()}});
 const keys=d.querySelector('.keys');keys.addEventListener('pointerdown',e=>e.preventDefault());keys.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=$('cIn'),v=b.dataset.v,a=t.selectionStart??t.value.length,z=t.selectionEnd??a;
  if(v==='⌫'){const p=a===z?Math.max(0,a-1):a;t.value=t.value.slice(0,p)+t.value.slice(z);t.setSelectionRange(p,p);return}t.value=t.value.slice(0,a)+v+t.value.slice(z);t.setSelectionRange(a+v.length,a+v.length)});
 $('cCells').addEventListener('click',e=>{const x=e.target.closest('[data-ex]');if(x){data.cells.push({q:x.dataset.ex,deg});fold(true);draw();save();return}const c=e.target.closest('.nc');if(!c)return;const i=+c.dataset.i;
  if(e.target.closest('.del')){const b=e.target.closest('.del');if(!b.dataset.sure){b.dataset.sure=1;b.textContent=T('تأكيد الحذف','Confirm delete');return}const top=$('cCells').scrollTop;data.cells.splice(i,1);draw(0);$('cCells').scrollTop=top;save()}
  else if(e.target.closest('.use')){setMode('key');$('cIn').value=data.cells[i].q;$('cIn').focus()}});
 $('cCells').addEventListener('input',e=>{const t=e.target.closest('.fv input');if(!t)return;const c=t.closest('.nc'),cell=data.cells[+c.dataset.i];cell.vals=cell.vals||{};cell.vals[t.dataset.v]=t.value;c.querySelector('.fres').innerHTML=fres(cell);save()});
 addEventListener('resize',()=>{if(!d.classList.contains('hide'))size()})}
window.openCalc=async function(){
 ui();$('calc').classList.remove('hide');document.body.style.overflow='hidden';if(mode==='pen')size();
 $('cCells').innerHTML=`<p class="load">${T('جاري التحميل…','Loading…')}</p>`;
 try{await ready();await loadData()}catch(e){$('cCells').innerHTML=`<p class="load">${T('ما گدرت أحمّل الحاسبة. افتحها مرة وحدة وأنت متصل بالنت.','Could not load the calculator. Open it once while connected to the internet.')}</p>`;return}
 $('cDeg').textContent=deg?'DEG':'RAD';$('cEng').textContent=eng?'ENG':'NORM';draw();if(mode==='pen')size();try{reader()}catch(e){}
};
document.addEventListener('eom-lang',()=>{const d=$('calc');if(!d)return;const open=!d.classList.contains('hide');d.remove();ink=[];undo=[];fixes=[];seen={text:'',tex:'',syms:[]};mode='pen';if(open)window.openCalc()});
})();
