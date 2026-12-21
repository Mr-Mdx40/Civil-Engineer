/* Civil Engineer smart notebook + engineering scientific calculator.
   Works offline: math.js (numbers, units), nerdamer (algebra & calculus), KaTeX (math display).
   Notebook pages are saved on this device only (IndexedDB), per user. */
(function(){
const H=window.EOMNB; // helpers from index.html: idbDo, esc, toast, uid
const $=id=>document.getElementById(id), esc=H.esc, T=H.T, ic=H.ic, iso=H.iso;
const uerr=m=>Object.assign(new Error(m),{user:1}); // a message meant for the student
let libs=null, data=null, page=0, deg=true, eng=false, ans='', saveT=0;

function load(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
function css(href){const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.append(l)}
async function ready(){if(!libs){css('lib/katex.min.css');libs=Promise.all([load('lib/math.js'),load('lib/nerdamer.js'),load('lib/katex.min.js')])}return libs}

/* ---------- maths engine ---------- */
const AR='٠١٢٣٤٥٦٧٨٩';
function norm(s){
 return s.replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[×✕]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/√/g,'sqrt').replace(/π/g,'pi')
  .replace(/²/g,'^2').replace(/³/g,'^3').replace(/،/g,',').replace(/→/g,'->').replace(/∞/g,'Infinity').replace(/[θΘ]/g,'theta').replace(/α/g,'alpha').replace(/β/g,'beta').replace(/ω/g,'omega').replace(/σ/g,'sigma').replace(/τ/g,'tau').replace(/ρ/g,'rho').replace(/μ/g,'mu').replace(/λ/g,'lambda').replace(/[φϕ]/g,'phi').replace(/Δ/g,'delta').replace(/[·•]/g,'*').replace(/\bans\b/gi,()=>ans?`(${ans})`:'0').trim();
}
const tex=e=>{try{return nerdamer(e).toTeX()}catch(x){return String(e)}};
const K=t=>{try{return katex.renderToString(t,{throwOnError:false,displayMode:true})}catch(x){return '<code>'+esc(t)+'</code>'}};
const num=v=>{const n=Number(v);if(!isFinite(n))return String(v);
 if(eng&&n!==0){const e=Math.floor(Math.log10(Math.abs(n))/3)*3;return +(n/10**e).toPrecision(6)+(e?'×10^'+e:'')}
 return String(+n.toPrecision(10))};
const dec=e=>{try{const v=nerdamer(e).evaluate().text('decimals');return isFinite(+v)?num(v):null}catch(x){return null}};
const trig=()=>deg?{sin:x=>Math.sin(x*Math.PI/180),cos:x=>Math.cos(x*Math.PI/180),tan:x=>Math.tan(x*Math.PI/180),
  asin:x=>Math.asin(x)*180/Math.PI,acos:x=>Math.acos(x)*180/Math.PI,atan:x=>Math.atan(x)*180/Math.PI}:{};
const step=(t,m)=>`<li><span>${esc(t)}</span>${m?`<div dir="ltr">${K(m)}</div>`:''}</li>`;
const VAR=s=>(s.match(/(?:^|\s)(?:بالنسبة\s*(?:ل|الى|إلى)?|wrt|with respect to|d\/d)\s*([a-z])\b/i)||[])[1]||(/\bx\b/.test(s)||!/[a-z]/i.test(s.replace(/sin|cos|tan|log|ln|sqrt|exp|pi|abs/g,''))?'x':(s.replace(/sin|cos|tan|log|ln|sqrt|exp|pi|abs|e\b/g,'').match(/[a-z]/i)||['x'])[0]);
function strip(s,words){for(const w of words)s=s.replace(new RegExp(w,'ig'),' ');return s.replace(/^[\s:،,]+|[\s:،,]+$/g,'').trim()}

/* ---------- laws written by hand: v=d/t, then give values ---------- */
const FN=new Set(['sin','cos','tan','asin','acos','atan','sqrt','ln','log','log10','exp','abs','pi','e','Infinity']),GR=new Set(['theta','alpha','beta','omega','sigma','tau','rho','mu','lambda','phi','delta']);
const UNITS='kN|N|MPa|kPa|Pa|GPa|km|cm|mm|m|kg|g|s|sec|min|h|hr|J|kJ|W|kW|m/s|km/h|m/s\\^2|m/s2|rad|deg|°';
const idents=e=>[...new Set((e.match(/[A-Za-z_][A-Za-z0-9_]*/g)||[]).filter(w=>!FN.has(w)))];
function implicit(e){ // vt -> v*t , 2x -> 2*x , 2(x) -> 2*(x)
 e=e.replace(/[A-Za-z_][A-Za-z0-9_]*/g,w=>FN.has(w)||GR.has(w)||/^[A-Za-z]\d*$/.test(w)||w.includes('_')?w:(w.match(/[A-Za-z]\d*/g)||[w]).join('*'));
 return e.replace(/(^|[^A-Za-z0-9_.])(\d+(?:\.\d+)?)\s*(?=[A-Za-z(])/g,'$1$2*').replace(/\)\s*(?=[A-Za-z0-9(])/g,')*');
}
function degWrap(e){if(!deg)return e;let out='',i=0;const re=/\b(sin|cos|tan)\(/g;let m;
 while((m=re.exec(e))){let j=m.index+m[0].length,d=1;while(j<e.length&&d){if(e[j]==='(')d++;else if(e[j]===')')d--;j++}
  out+=e.slice(i,m.index+m[0].length)+'('+e.slice(m.index+m[0].length,j-1)+')*pi/180)';i=j;re.lastIndex=j}
 return out+e.slice(i)}
function assign(q){ // "d = 100 m" -> ['d','100']
 const m=q.match(new RegExp('^\\s*([A-Za-z_][A-Za-z0-9_]*)\\s*=\\s*(.+?)\\s*(?:'+UNITS+')?\\s*$'));if(!m)return null;
 const r=m[2];return /^[-+*/^().\d\s]+$|^[-+*/^().\d\s]*(pi|e)[-+*/^().\d\s]*$/.test(r)&&/\d|pi/.test(r)?[m[1],r]:null}
function lawSolve(L,R,vals,u){
 const ex=degWrap(`(${L})-(${R})`),sub={};for(const k in vals)sub[k]=`(${vals[k]})`;
 const se=nerdamer(ex,sub).toString();let r=nerdamer.solve(se,u).toString().replace(/[\[\]]/g,'').split(',').filter(Boolean);
 let d=r.map(x=>{try{return +nerdamer(x).evaluate().text('decimals')}catch(z){return NaN}}).filter(isFinite);
 if(d.some(x=>x>0))d=d.filter(x=>x>0);d=d.filter((x,i)=>d.findIndex(y=>Math.abs(y-x)<1e-9*Math.max(1,Math.abs(x)))===i);
 if(!d.length)throw uerr(T('ما لگيت قيمة حقيقية لـ '+u+' بهاي القيم.','No real value of '+u+' fits these values.'));
 const st=[step(T('القانون:','Law:'),`${tex(L)} = ${tex(R)}`),
  step(T('نعوّض القيم:','Substitute the values:'),Object.entries(vals).map(([k,v])=>`${tex(k)} = ${String(v).replace(/\*/g,'\\cdot ')}`).join(',\\quad ')),
  step(T(`نحل لـ ${u}:`,`Solve for ${u}:`),d.map(x=>`${tex(u)} = ${num(x).replace('×10^','\\times10^{')+(num(x).includes('×10^')?'}':'')}`).join(',\\quad '))];
 if(deg&&/sin|cos|tan/.test(L+R))st.push(step(T('الزوايا محسوبة بالدرجات (DEG).','Angles are in degrees (DEG).')));
 return {steps:st,ans:String(d[0])}}

function solve(q){
 const raw=norm(q);
 let s=raw, m;
 // ---- limit
 if(/(^|\s)(غاية|نهاية|limit|lim)(?=[\s(:]|$)/i.test(s)||/->/.test(s)&&!/=/.test(s)){
  m=s.match(/([a-z])\s*->\s*([^\s]+)/i);if(!m)throw uerr(T('اكتب الغاية هيج: غاية (sin(x))/x عندما x->0','Write the limit like this: limit sin(x)/x as x->0'));
  const v=m[1],a=m[2].replace(/Infinity/,'Infinity');let e=strip(s.replace(m[0],''),['غاية','نهاية','limit','lim','عندما','when','as','of']);
  const st=[];let sub=null;try{sub=nerdamer(e,{[v]:a}).evaluate().text('decimals')}catch(x){}
  if(sub===null||/NaN|undefined|Infinity/.test(String(sub))||!isFinite(+sub))st.push(step(T('التعويض المباشر يعطي صيغة غير محددة (مثل 0/0)، فنبسّط أو نستخدم قواعد الغايات.','Direct substitution gives an indeterminate form (like 0/0), so we simplify or use limit rules.'),`\\lim_{${v}\\to ${a==='Infinity'?'\\infty':a}} ${tex(e)}`));
  else st.push(step(T('التعويض المباشر: نعوّض '+v+' = '+a+' بالدالة.','Direct substitution: put '+v+' = '+a+' into the function.'),`${tex(e)}\\Big|_{${v}=${a}}`));
  const r=nerdamer(`limit(${e},${v},${a})`).toString();
  st.push(step(T('النتيجة:','Result:'),`\\lim_{${v}\\to ${a==='Infinity'?'\\infty':a}} ${tex(e)} = ${tex(r)}`));
  return {kind:T('غاية','Limit'),steps:st,ans:r};
 }
 // ---- derivative
 if(/(^|\s)(اشتق|مشتقة|المشتقة|derivative|diff|differentiate)(?=[\s(:]|$)/i.test(s)||/^d\/d[a-z]/i.test(s)){
  const v=VAR(s);let e=strip(s.replace(/d\/d[a-z]/i,''),['المشتقة','مشتقة','اشتق','derivative of','derivative','differentiate','diff','بالنسبة\\s*(ل|الى|إلى)?\\s*[a-z]\\b','with respect to [a-z]','wrt [a-z]','of']);
  const st=[];if(/\*/.test(e)&&!/^\(.*\)$/.test(e))st.push(step(T('نستخدم قاعدة الضرب: (uv)′ = u′v + uv′','Use the product rule: (uv)′ = u′v + uv′')));
  if(/\//.test(e))st.push(step(T('نستخدم قاعدة القسمة: (u/v)′ = (u′v − uv′)/v²','Use the quotient rule: (u/v)′ = (u′v − uv′)/v²')));
  if(/(sin|cos|tan|sqrt|ln|log|exp)\s*\(.*[a-z].*[\^*+\-]/i.test(e))st.push(step(T('نستخدم قاعدة السلسلة للدالة المركّبة: f(g(x))′ = f′(g(x))·g′(x)','Use the chain rule for the composite function: f(g(x))′ = f′(g(x))·g′(x)')));
  const r=nerdamer.diff(e,v),rs=nerdamer(`simplify(${r})`).toString();
  st.push(step(T('المشتقة:','Derivative:'),`\\frac{d}{d${v}}\\left(${tex(e)}\\right) = ${tex(rs)}`));
  return {kind:T('مشتقة','Derivative'),steps:st,ans:rs};
 }
 // ---- integral
 if(/(^|\s)(كامل|تكامل|integrate|integral|int)(?=[\s(:]|$)|∫/i.test(s)){
  const v=VAR(s);m=s.match(/(?:من|from)\s*([^\s]+)\s*(?:الى|إلى|لـ|to)\s*([^\s]+)/i);
  let e=strip(s.replace(m?m[0]:'',''),['∫','تكامل','كامل','integrate','integral of','integral','int','d[a-z]\\b','بالنسبة\\s*(ل|الى|إلى)?\\s*[a-z]\\b']);
  const F=nerdamer(`integrate(${e},${v})`).toString(),st=[step(T('نجد الدالة الأصلية (المقابلة):','Find the antiderivative:'),`\\int ${tex(e)}\\,d${v} = ${tex(F)}${m?'':' + C'}`)];
  if(!m)return {kind:T('تكامل','Integral'),steps:st,ans:F+' + C'};
  const [a,b]=[m[1],m[2]],val=nerdamer(`defint(${e},${a},${b},${v})`),vs=val.toString(),vd=dec(vs);
  st.push(step(T('نعوّض الحدود: F(b) − F(a)','Apply the limits: F(b) − F(a)'),`\\left[${tex(F)}\\right]_{${a}}^{${b}} = ${tex(vs)}${vd&&vd!==vs?' \\approx '+vd:''}`));
  return {kind:T('تكامل محدد','Definite integral'),steps:st,ans:vs};
 }
 // ---- simplify / factor / expand
 for(const [re,fn,name] of [[/(^|\s)(بسط|بسّط|تبسيط|simplify)(?=[\s(:]|$)/i,'simplify',T('تبسيط','Simplify')],[/(^|\s)(حلل|حلّل|تحليل|factor)(?=[\s(:]|$)/i,'factor',T('تحليل','Factor')],[/(^|\s)(فك|افتح|expand)(?=[\s(:]|$)/i,'expand',T('فك الأقواس','Expand')]])
  if(re.test(s)){const e=strip(s,['بسّط','بسط','تبسيط','simplify','حلّل','حلل','تحليل','factor','فك','افتح','expand']);const r=nerdamer(`${fn}(${e})`).toString();
   return {kind:name,steps:[step(name+':',`${tex(e)} = ${tex(r)}`)],ans:r}}
 // ---- equations
 if(/=/.test(s)&&!/==/.test(s)){
  const e=strip(s,['حل المعادلات','حل المعادلة','حل','جد قيمة','جد','solve','find']);
  const eqs=e.split(/[,;\n]|\s+و\s+/).map(x=>x.trim()).filter(Boolean);
  { const asg=[],laws=[];for(const q of eqs){const a=assign(q);if(a&&!asg.some(x=>x[0]===a[0]))asg.push(a);else laws.push(implicit(q))}
    if(laws.length===1&&(asg.length||(!/(^|\s)(حل|solve|جد|find)(?=[\s(:]|$)/i.test(s)&&idents(laws[0]).length>=2))){
     const [L,R]=laws[0].split('='),vs=idents(laws[0]),vals=Object.fromEntries(asg),unk=vs.filter(v=>!(v in vals));
     if(!asg.length)return {kind:T('قانون','Law'),form:{L,R,vars:vs},steps:[step(T('القانون:','Law:'),`${tex(L)} = ${tex(R)}`)],ans:''};
     if(unk.length!==1)throw uerr(unk.length?T('باقي أكثر من مجهول: '+unk.join(' ، ')+'. انطيني قيمهم إلا واحد.','More than one unknown: '+unk.join(', ')+'. Give all their values except one.'):T('كل المتغيرات إلها قيم، شيل قيمة اللي تريد تحسبه.','Every variable has a value. Remove the value of the one you want to find.'));
     const r=lawSolve(L,R,vals,unk[0]);return {kind:T('قانون','Law'),steps:r.steps,ans:r.ans};}
    if(asg.length&&!laws.length&&eqs.length===1){} }
  if(eqs.length>1){const r=nerdamer.solveEquations(eqs),out=r.map(([k,v])=>`${k} = ${tex(String(v))}`).join(',\\quad ');
   return {kind:T('منظومة معادلات','System of equations'),steps:[step(T('نحل المعادلات سوية (بالتعويض أو الحذف):','Solve the equations together (substitution or elimination):'),eqs.map(tex).join('\\\\')),step(T('الحل:','Solution:'),out)],ans:r.map(([k,v])=>k+'='+v).join(', ')}}
  const v=VAR(e),[L,R]=e.split('='),ex=`(${L})-(${R})`,st=[step(T('نرتّب المعادلة بحيث يكون الطرف الأيمن صفر:','Rearrange so the right side is zero:'),`${tex(nerdamer(`expand(${ex})`).toString())} = 0`)];
  let deg2=0;try{deg2=+nerdamer.deg(nerdamer(`expand(${ex})`),v).toString()}catch(x){}
  if(deg2===2){const c=nerdamer.coeffs(nerdamer(`expand(${ex})`),v).toString().replace(/[\[\]]/g,'').split(',');const [cc,b,a]=c;
   const D=nerdamer(`(${b})^2-4*(${a})*(${cc})`).toString();
   st.push(step(T('معادلة من الدرجة الثانية: a = '+a+'، b = '+b+'، c = '+cc,'Quadratic equation: a = '+a+', b = '+b+', c = '+cc)));
   st.push(step(T('المميّز:','Discriminant:'),`\\Delta = b^2-4ac = ${tex(D)}`));
   st.push(step(T('القانون العام:','Quadratic formula:'),`${v} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}`));}
  const r=nerdamer.solve(ex,v).toString().replace(/[\[\]]/g,'').split(',').filter(Boolean);
  st.push(step(r.length?T('الحل:','Solution:'):T('ماكو حل حقيقي.','No real solution.'),r.length?r.map(x=>`${v} = ${tex(x)}${dec(x)&&dec(x)!==x?' \\approx '+dec(x):''}`).join(',\\quad '):''));
  return {kind:T('معادلة','Equation'),steps:st,ans:r.join(', ')};
 }
 // ---- calculation (numbers, units like kN, m, MPa)
 const e=strip(s,['احسب','calculate','compute','=']);
 try{const v=math.evaluate(e,trig());if(typeof v==='function')throw 0;
  const out=typeof v==='number'?num(v):math.format(v,{precision:10});
  return {kind:T('حساب','Calculation')+(deg?T(' (درجات)',' (degrees)'):T(' (راديان)',' (radians)')),steps:[step('',`${tex2(e)} = ${out.replace('×10^','\\times10^{')+(out.includes('×10^')?'}':'')}`)],ans:typeof v==='number'?String(v):out};
 }catch(x){}
 const r=nerdamer(`simplify(${e})`).toString();
 return {kind:T('تبسيط','Simplify'),steps:[step('',`${tex(e)} = ${tex(r)}`)],ans:r};
}
function tex2(e){try{return math.parse(e).toTex()}catch(x){return e}}

/* ---------- notebook UI ---------- */
const blank=()=>({pages:[{t:T('صفحة 1','Page 1'),cells:[]}]});
let owner=null; // whose pages are in memory: reopening must not replace an edit that is still being saved
async function loadData(){if(data&&owner===H.uid)return;page=0;owner=H.uid;data=await H.idbDo('ann','readonly',s=>s.get(H.uid+':nb'))||blank();if(!data.pages?.length)data=blank()}
function save(){clearTimeout(saveT);saveT=setTimeout(()=>H.idbDo('ann','readwrite',s=>s.put(data,H.uid+':nb')),300)}
function cellHTML(c,i){
 if(c.note)return `<div class="nc note" data-i="${i}"><p dir="auto">${esc(c.q)}</p><button class="del" aria-label="${T('حذف','Delete')}">${ic('trash')}</button></div>`;
 let body;try{const r=solve(c.q);body=`<div class="kind">${esc(r.kind)}</div><ol class="steps">${r.steps.join('')}</ol>`;c.ans=r.ans;
  if(r.form){c.form=r.form;c.vals=c.vals||{};body+=`<div class="fv">${r.form.vars.map(v=>`<label dir="ltr"><span>${esc(v)} =</span><input data-v="${esc(v)}" value="${esc(c.vals[v]||'')}" inputmode="decimal" autocapitalize="off" autocorrect="off" placeholder="?"></label>`).join('')}</div><div class="fres">${fres(c)}</div>`}}
 catch(e){body=`<div class="err">${esc(e.user?e.message:T('ما گدرت أحل هذا. جرّب تكتبه بشكل ثاني، مثلاً: حل x^2-5x+6=0','Could not solve this. Try writing it another way, e.g. solve x^2-5x+6=0'))}</div>`}
 return `<div class="nc" data-i="${i}"><div class="q" dir="auto">${esc(iso(c.q))}</div>${body}<div class="ca"><button class="use" aria-label="${T('استخدم السؤال','Reuse the question')}">${ic('pen')}${T('تعديل','Edit')}</button><button class="del" aria-label="${T('حذف','Delete')}">${ic('trash')}</button></div></div>`;
}
function fres(c){
 const f=c.form,vals={};for(const v of f.vars){const x=(c.vals[v]||'').trim().replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[×]/g,'*').replace(/،/g,'.');if(x)vals[v]=x}
 const unk=f.vars.filter(v=>!(v in vals));
 if(unk.length!==1)return `<p class="fh">${T(`اكتب قيم ${f.vars.length-1} من المتغيرات، وخلّي اللي تريد تحسبه فارغ.`,`Enter ${f.vars.length-1} of the values and leave the one you want empty.`)}</p>`;
 try{for(const v in vals)if(!/^[-+*/^().\d\s]+$|pi/.test(vals[v]))throw uerr(T('القيمة لازم تكون رقم: ','The value must be a number: ')+v);const r=lawSolve(f.L,f.R,vals,unk[0]);c.ans=r.ans;return `<ol class="steps">${r.steps.slice(1).join('')}</ol>`}
 catch(e){return `<div class="err">${esc(e.user?e.message:T('ما گدرت أحسبها بهاي القيم.','Could not work it out with these values.'))}</div>`}
}
const EXAMPLES=()=>LANG_EN()?['solve x^2 - 5x + 6 = 0','solve x + y = 10 , x - y = 2','derivative sin(x)*x^2','integrate x^2 from 0 to 2','limit sin(x)/x as x->0','factor x^2 - 9','v=d/t, d=100, t=20','200 MPa to N/mm^2']
 :['حل x^2 - 5x + 6 = 0','حل x + y = 10 , x - y = 2','اشتق sin(x)*x^2','تكامل x^2 من 0 الى 2','غاية sin(x)/x عندما x->0','حلل x^2 - 9','v=d/t, d=100, t=20','200 MPa to N/mm^2'];
const LANG_EN=()=>H.lang==='en';
const helpHTML=()=>`<div class="nbhelp"><h3>${T('اكتب سؤالك أو جرّب مثال','Type a question or try an example')}</h3>${EXAMPLES().map(x=>`<button data-ex="${esc(x)}"><bdi>${esc(iso(x))}</bdi>${ic('next','i flip')}</button>`).join('')}<p>${T('زر «ملاحظة» يحفظ كتابة عادية بدون حل.','The “Note” button saves plain text without solving it.')}</p></div>`;
function draw(){
 const p=data.pages[page];
 $('nbPg').innerHTML=data.pages.map((x,i)=>`<option value="${i}"${i===page?' selected':''}>${esc(x.t)}</option>`).join('')+`<option value="new">＋ ${T('صفحة أسئلة','Question page')}</option><option value="ink">＋ ${T('صفحة كتابة يدوية','Handwriting page')}</option>`;
 const isInk=!!p.ink;$('nb').classList.toggle('inkmode',isInk);if(isInk)return drawInk();
 $('nbCells').innerHTML=p.cells.length?p.cells.map(cellHTML).join(''):helpHTML();
 const sc=$('nbCells');sc.scrollTop=p.cells.length?sc.scrollHeight:0;
}
function add(note){
 const q=$('nbIn').value.trim();if(!q)return;$('nbPrev')&&($('nbPrev').innerHTML='');
 data.pages[page].cells.push(note?{q,note:1}:{q});$('nbIn').value='';draw();save();
 const last=data.pages[page].cells.at(-1);if(!note&&last.ans!==undefined)ans=last.ans;
}
const KEYS=[['sin(','sin'],['cos(','cos'],['tan(','tan'],['asin(','sin⁻¹'],['acos(','cos⁻¹'],['atan(','tan⁻¹'],
 ['sqrt(','√'],['^2','x²'],['^','xʸ'],['ln(','ln'],['log10(','log'],['exp(','eˣ'],
 ['pi','π'],['e','e'],['(','('],[')',')'],['abs(','|x|'],['!','n!'],
 ['7'],['8'],['9'],['/','÷'],['x'],['y'],
 ['4'],['5'],['6'],['*','×'],['='],['->','→'],
 ['1'],['2'],['3'],['-','−'],[' kN','kN'],[' m','m'],
 ['0'],['.'],['ans','Ans'],['+'],[' MPa','MPa'],[' to ','to']];
const PH=()=>T('مثلاً: حل '+iso('x^2-9=0'),'e.g. solve x^2-9=0');
function ui(){
 if($('nb'))return;
 const d=document.createElement('div');d.className='nbv hide';d.id='nb';d.setAttribute('role','dialog');d.setAttribute('aria-label',T('النوت بوك','Notebook'));
 d.innerHTML=`<div class="vbar"><button id="nbX" aria-label="${T('رجوع','Back')}">${ic('back','i flip')}</button><div class="tt"><div class="t">${T('النوت بوك','Notebook')}</div></div><select id="nbPg" aria-label="${T('الصفحة','Page')}"></select><button id="nbRen" aria-label="${T('تسمية الصفحة','Rename page')}">${ic('pen')}</button></div>
 <div class="nbcells" id="nbCells"></div>
 <div class="nbin"><div class="modes"><button id="nbDeg">${deg?'DEG':'RAD'}</button><button id="nbEng">${eng?'ENG':'NORM'}</button><button id="nbPen" aria-pressed="false">${T('بالقلم','Pencil')}</button><button id="nbKb">${T('الحاسبة','Keypad')}</button><button id="nbNote">${T('ملاحظة','Note')}</button><button id="nbClr" aria-label="${T('مسح','Clear')}">${ic('x')}</button></div>
 <div class="row"><textarea id="nbIn" rows="1" aria-label="${T('اكتب السؤال','Type a question')}" dir="auto" placeholder="${PH()}" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><button class="btn" id="nbGo">${T('حل','Solve')}</button></div><div class="nbprev" id="nbPrev" aria-live="polite"></div>
 <div class="keys hide" id="nbKeys">${KEYS.map(([v,l])=>`<button data-v="${esc(v)}" class="${/^[\d.]$/.test(v)?'n':/^[-+*/=]$/.test(v)?'op':''}">${esc(l||v)}</button>`).join('')}<button data-v=", " class="w">,</button><button data-v="⌫" class="w" aria-label="${T('حذف حرف','Backspace')}">${ic('bksp')}</button></div></div>`;
 document.body.append(d);
 $('nbX').onclick=()=>{d.classList.add('hide');H.tint();document.body.style.overflow=''};
 $('nbGo').onclick=()=>add(false);$('nbNote').onclick=()=>add(true);$('nbClr').onclick=()=>{$('nbIn').value='';$('nbIn').focus()};
 $('nbIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();add(false)}});
 $('nbKb').onclick=()=>{$('nbKeys').classList.toggle('hide');$('nbKb').setAttribute('aria-pressed',!$('nbKeys').classList.contains('hide'))};
 $('nbDeg').onclick=()=>{deg=!deg;$('nbDeg').textContent=deg?'DEG':'RAD';draw()};
 $('nbEng').onclick=()=>{eng=!eng;$('nbEng').textContent=eng?'ENG':'NORM';draw()};
 $('nbKeys').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=$('nbIn'),v=b.dataset.v,a=t.selectionStart??t.value.length,z=t.selectionEnd??a;
  if(v==='⌫'){const p=a===z?Math.max(0,a-1):a;t.value=t.value.slice(0,p)+t.value.slice(z);t.setSelectionRange(p,p);return}
  t.value=t.value.slice(0,a)+v+t.value.slice(z);t.setSelectionRange(a+v.length,a+v.length)});
 $('nbKeys').addEventListener('mousedown',e=>e.preventDefault());
 $('nbPg').onchange=e=>{const v=e.target.value;
  if(v==='new'||v==='ink'){data.pages.push(v==='ink'?{t:T('كتابة ','Handwriting ')+(data.pages.length+1),cells:[],ink:[[]]}:{t:T('صفحة ','Page ')+(data.pages.length+1),cells:[]});page=data.pages.length-1;save()}else page=+v;draw()};
 $('nbRen').onclick=()=>{const t=$('nbIn').value.trim();if(!t){H.toast(T('اكتب الاسم الجديد بمربع الكتابة وبعدين اضغط زر التسمية فوق','Type the new name in the input box, then tap the rename button at the top'));return}data.pages[page].t=t.slice(0,40);$('nbIn').value='';draw();save()};
 $('nbCells').addEventListener('click',e=>{const x=e.target.closest('[data-ex]');if(x){$('nbIn').value=x.dataset.ex;return add(false)}const c=e.target.closest('.nc');if(!c)return;const i=+c.dataset.i,cells=data.pages[page].cells;
  if(e.target.closest('.del')){const b=e.target.closest('.del');if(!b.dataset.sure){b.dataset.sure=1;b.textContent=T('متأكد؟','Sure?');return}cells.splice(i,1);draw();save()}
  else if(e.target.closest('.use')){$('nbIn').value=cells[i].q;$('nbIn').focus()}});
 $('nbCells').addEventListener('input',e=>{const t=e.target.closest('.fv input');if(!t)return;const c=t.closest('.nc'),cell=data.pages[page].cells[+c.dataset.i];
  cell.vals=cell.vals||{};cell.vals[t.dataset.v]=t.value;c.querySelector('.fres').innerHTML=fres(cell);if(cell.ans)ans=cell.ans;save()});
 $('nbPen').onclick=()=>{const on=d.classList.toggle('penin');$('nbPen').setAttribute('aria-pressed',on);if(on){$('nbKeys').classList.add('hide');$('nbKb').setAttribute('aria-pressed',false);$('nbIn').setAttribute('dir','ltr');$('nbIn').placeholder=T('اكتب بالقلم هنا… مثلاً v = d/t','Write here with the pencil… e.g. v = d/t');$('nbIn').focus()}else{$('nbIn').setAttribute('dir','auto');$('nbIn').placeholder=PH()}prev()};
 let pt=0;const prev=()=>{clearTimeout(pt);pt=setTimeout(()=>{const q=$('nbIn').value.trim(),o=$('nbPrev');if(!d.classList.contains('penin')||!q){o.innerHTML='';return}
  try{const r=solve(q);o.innerHTML=r.form?T('قانون: '+r.form.vars.map(esc).join('، ')+'. اضغط حل حتى تكتب القيم','Law: '+r.form.vars.map(esc).join(', ')+'. Tap Solve to enter the values'):(r.ans!==''?'<span dir="ltr">= '+esc(String(r.ans).slice(0,80))+'</span>':'')}catch(x){o.innerHTML='<span class="mut">'+T('كمّل الكتابة…','Keep writing…')+'</span>'}},450)};
 $('nbIn').addEventListener('input',prev);
}

/* ---------- handwriting pages (Apple Pencil / stylus) with palm rejection ---------- */
let itool={t:'pen',c:'#0f172a'},palm=true,penSeen=false,ihist=[],live=null;
function drawInk(){
 const p=data.pages[page],box=$('nbCells');
 box.innerHTML=`<div class="itools"><button data-t="pen" data-c="#0f172a" aria-label="${T('قلم أسود','Black pen')}"><i class="sw" style="background:#0f172a"></i></button><button data-t="pen" data-c="#1d4ed8" aria-label="${T('قلم أزرق','Blue pen')}"><i class="sw" style="background:#1d4ed8"></i></button><button data-t="pen" data-c="#dc2626" aria-label="${T('قلم أحمر','Red pen')}"><i class="sw" style="background:#dc2626"></i></button><button data-t="hl" aria-label="${T('هايلايتر','Highlighter')}"><i class="sw hl" style="background:#facc15"></i></button><button data-t="erase" aria-label="${T('ممحاة','Eraser')}">${ic('erase')}</button><button id="iUndo" aria-label="${T('تراجع','Undo')}">${ic('undo')}</button><button id="iPalm" class="lb" aria-pressed="${palm}">${ic('hand')}${T('راحة اليد','Palm rejection')}</button><button id="iAdd" class="lb">${ic('plus')}${T('ورقة','Sheet')}</button></div>`+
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
 if(e.pointerType==='pen'&&!penSeen){penSeen=true}
 if(palm&&e.pointerType==='touch'&&penSeen)return; // palm or finger: ignore, let it scroll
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
 if(b.id==='iPalm'){palm=!palm;drawInk();H.toast(palm?T('راحة اليد شغّالة: القلم يكتب، والإصبع يمرّر','Palm rejection on: the pencil writes, your finger scrolls'):T('الإصبع هم يكتب هسه','Your finger writes too now'));return}
 if(b.id==='iAdd'){p.ink.push([]);drawInk();save();const sc=$('nbCells');sc.scrollTop=sc.scrollHeight}
});
window.openNB=async function(){
 ui();$('nb').classList.remove('hide');document.body.style.overflow='hidden';
 $('nbCells').innerHTML=`<p class="load">${T('جاري التحميل…','Loading…')}</p>`;
 try{await ready();await loadData();page=Math.min(page,data.pages.length-1);draw()}catch(e){$('nbCells').innerHTML=`<p class="load">${T('ما گدرت أحمّل الحاسبة. افتحها مرة وحدة وأنت متصل بالنت.','Could not load the calculator. Open it once while connected to the internet.')}</p>`}
};
// language switched: rebuild the notebook screen in the new language (pages and answers are kept)
document.addEventListener('eom-lang',()=>{const d=$('nb');if(!d)return;const open=!d.classList.contains('hide');d.remove();if(open)window.openNB()});
})();
