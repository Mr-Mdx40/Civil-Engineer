/* Civil Engineer maths engine: solves a question and explains every step.
   Used by the calculator (calc.js). Works offline and has no eval, so it fits the page's security policy.
   Expressions are small trees: {t:'n',n,d} exact number, {t:'v',s} letter, {t:'+',a}, {t:'*',a}, {t:'^',b,e}, {t:'f',f,x}. */
(function(){
let T=(ar)=>ar, DEG=false, DEC=false, ENG=false; // DEC: the question used decimals, so show decimals instead of fractions
const uerr=m=>Object.assign(new Error(m),{user:1}); // a message meant for the student

/* ---------- numbers and trees ---------- */
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a||1};
function Q(n,d=1){if(d<0){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||!d)throw new Error('range');return {t:'n',n:n||0,d}}
const V=s=>({t:'v',s}),A=(...a)=>({t:'+',a}),M=(...a)=>({t:'*',a}),P=(b,e)=>({t:'^',b,e:typeof e==='number'?Q(e):e}),F=(f,x)=>({t:'f',f,x});
const Z=Q(0),O=Q(1),NEG=Q(-1),HALF=Q(1,2),PI=V('pi'),E=V('e');
const isN=e=>e.t==='n',isv=(e,v)=>isN(e)&&e.n===v&&e.d===1,isInt=e=>isN(e)&&e.d===1;
const qa=(a,b)=>Q(a.n*b.d+b.n*a.d,a.d*b.d),qm=(a,b)=>Q(a.n*b.n,a.d*b.d);
const neg=e=>S(M(NEG,e)),sub=(a,b)=>S(A(a,M(NEG,b))),div=(a,b)=>S(M(a,P(b,-1))),mul=(...a)=>S(M(...a)),add=(...a)=>S(A(...a));
const kids=e=>e.a||(e.t==='^'?[e.b,e.e]:e.t==='f'?[e.x]:[]);
const has=(e,x)=>e.t==='v'?e.s===x:kids(e).some(k=>has(k,x));
const count=(e,x)=>e.t==='v'?+(e.s===x):kids(e).reduce((n,k)=>n+count(k,x),0);
const map=(e,g)=>e.a?{t:e.t,a:e.a.map(g)}:e.t==='^'?{t:'^',b:g(e.b),e:g(e.e)}:e.t==='f'?F(e.f,g(e.x)):e;
const key=e=>e.k||(e.k=e.t==='n'?e.n+'/'+e.d:e.t==='v'?e.s:e.a?'('+e.a.map(key).sort().join(e.t)+')':e.t==='^'?key(e.b)+'^'+key(e.e):e.f+'['+key(e.x)+']');
const same=(a,b)=>key(S(a))===key(S(b));
const put=(e,x,v)=>e.t==='v'?(e.s===x?v:e):map(e,k=>put(k,x,v));
const swap=(e,k,v)=>key(e)===k?v:map(e,c=>swap(c,k,v));
const vars=(e,o=new Set())=>{if(e.t==='v'){if(e.s!=='pi'&&e.s!=='e'&&e.s!=='inf')o.add(e.s)}else kids(e).forEach(k=>vars(k,o));return o};

/* ---------- simplify ---------- */
const TRIG={sin:1,cos:1,tan:1},INV={asin:'sin',acos:'cos',atan:'tan'};
function ipow(q,n){if(n<0){if(!q.n)throw uerr(T('قسمة على صفر.','Division by zero.'));return ipow(Q(q.d,q.n),-n)}return Q(q.n**n,q.d**n)}
function root(n,k){ // n = out^k * inside
 let o=1;for(let p=2;p**k<=n&&p<2000;p++)while(n%p**k===0){n/=p**k;o*=p}return [o,n]}
const TV=[[0,Z,O],[30,HALF,'s3'],[45,'s2','s2'],[60,'s3',HALF],[90,O,Z]];
const tv=v=>v==='s2'?{t:'*',a:[HALF,P(Q(2),HALF)]}:v==='s3'?{t:'*',a:[HALF,P(Q(3),HALF)]}:v;
function angle(e){ // exact angle in degrees, or null
 if(DEG)return isN(e)&&e.d===1?e.n:null;
 if(isv(e,0))return 0;const c=S(M(e,P(PI,-1),Q(180)));return isInt(c)?c.n:null}
function trigExact(f,e){const a=angle(e);if(a===null)return null;const m=((a%360)+360)%360,sn=x=>{const s=x>180?-1:1;x%=180;if(x>90)x=180-x;const r=TV.find(z=>z[0]===x);return r&&S(M(Q(s),tv(r[1])))};
 const s=sn(m),c=sn((m+90)%360);if(!s||!c)return null;if(f==='sin')return s;if(f==='cos')return c;return isv(c,0)?null:div(s,c)}
function invExact(f,e){ // asin(1/2) -> 30 or pi/6
 for(const a of f==='acos'?[0,30,45,60,90,120,135,150,180]:[0,30,45,60,90,-30,-45,-60,-90]){const x=DEG?Q(a):S(M(Q(a,180),PI)),v=trigExact(INV[f],x);if(v&&key(v)===key(e))return x}return null}
function S(e){
 if(e.s1)return e;let r=S0(e);r.s1=1;return r}
function S0(e){
 if(e.t==='n'||e.t==='v')return e;
 if(e.t==='+'){const m=new Map();let c=Z;const go=x=>{x=S(x);if(x.t==='+')return x.a.forEach(go);if(isN(x)){c=qa(c,x);return}
   const [q,b]=coef(x),k=key(b),o=m.get(k);m.set(k,[o?qa(o[0],q):q,b])};e.a.forEach(go);
  const L=[...m.values()].filter(([q])=>q.n).map(([q,b])=>isv(q,1)?b:b.t==='*'?{t:'*',a:[q,...b.a]}:{t:'*',a:[q,b]});L.sort((a,b)=>rank(b)-rank(a)||(coef(a)[0].n<0)-(coef(b)[0].n<0)||(key(a)<key(b)?-1:1));if(c.n)L.push(c);
  return L.length>1?{t:'+',a:L}:L[0]||Z}
 if(e.t==='*'){let c=O;const m=new Map();const go=x=>{x=S(x);if(x.t==='*')return x.a.forEach(go);if(isN(x)){c=qm(c,x);return}
   let b=x,p=O;if(x.t==='^'){b=x.b;p=x.e}const k=key(b),o=m.get(k);m.set(k,[b,o?add(o[1],p):p])};e.a.forEach(go);
  if(!c.n)return Z;let L=[];
  for(const [b,p] of m.values()){const x=S(P(b,p));if(isN(x))c=qm(c,x);else if(x.t==='*')for(const y of x.a)isN(y)?c=qm(c,y):L.push(y);else L.push(x)}
  // numeric roots: sqrt(2)*sqrt(3) -> sqrt(6)
  for(const h of [2,3]){const R=L.filter(y=>y.t==='^'&&isInt(y.b)&&y.b.n>0&&isN(y.e)&&y.e.n===1&&y.e.d===h);if(R.length>1){L=L.filter(y=>!R.includes(y));const x=S(P(Q(R.reduce((n,y)=>n*y.b.n,1)),Q(1,h)));for(const y of x.t==='*'?x.a:[x])isN(y)?c=qm(c,y):L.push(y)}}
  L.sort((a,b)=>order(a)-order(b)||(key(a)<key(b)?-1:1));
  if(!L.length)return c;if(L.length===1&&L[0].t==='+'&&!isv(c,1))return S({t:'+',a:L[0].a.map(y=>M(c,y))});
  if(!isv(c,1))L.unshift(c);return L.length>1?{t:'*',a:L}:L[0]}
 if(e.t==='^'){let b=S(e.b),p=S(e.e);if(isv(p,0)){if(isv(b,0))throw uerr(T('الصيغة 0^0 غير معرّفة.','0^0 is undefined.'));return O}if(isv(p,1))return b;
  if(isN(b)){if(!b.n){if(isN(p)&&p.n<0)throw uerr(T('قسمة على صفر.','Division by zero.'));if(isN(p))return Z}
   if(isv(b,1))return O;
   if(isInt(p)&&Math.abs(p.n)<=64){try{return ipow(b,p.n)}catch(x){if(x.user)throw x}}
   else if(isN(p)&&p.d<=6&&Math.abs(p.n)<=12&&(b.n>0||p.d%2)){const sg=b.n<0&&p.n%2?-1:1,q=ipow(Q(Math.abs(b.n),b.d),p.n);
    // rational power: take out what comes out, no root left in the denominator
    const [o,i]=root(q.n*q.d**(p.d-1),p.d);const c=Q(sg*o,q.d);if(i===1)return c;const g={t:'^',b:Q(i),e:Q(1,p.d)};g.s1=1;return isv(c,1)?g:{t:'*',a:[c,g]}}}
  if(b.t==='^'&&(isInt(p)||isN(b.e)&&isN(p)&&b.e.d%2===0||b.b.s==='e'))return S(P(b.b,M(b.e,p)));
  if(b.t==='^'&&isInt(b.e)&&b.e.n%2===0&&isN(p)&&p.d===2)return S(P(F('abs',b.b),M(b.e,p)));
  if(b.t==='*'&&isInt(p))return S({t:'*',a:b.a.map(y=>P(y,p))});
  if(b.t==='*'&&isN(p)&&isN(b.a[0])&&b.a[0].n>0)return S(M(P(b.a[0],p),{t:'^',b:S({t:'*',a:b.a.slice(1)}),e:p,s1:1}));
  if(b.s==='e'&&p.t==='f'&&p.f==='ln')return p.x;
  if(b.s==='e'&&p.t==='*'){const l=p.a.find(y=>y.t==='f'&&y.f==='ln');if(l&&p.a.length===2&&isN(p.a[0]))return S(P(l.x,p.a[0]))}
  return {t:'^',b,e:p}}
 // functions
 const x=S(e.x),f=e.f,[c]=coef(x);
 if(f==='sqrt')return S(P(x,HALF));if(f==='exp')return S(P(E,x));
 if(f==='sec')return S(P(F('cos',x),-1));if(f==='csc')return S(P(F('sin',x),-1));if(f==='cot')return S(M(F('cos',x),P(F('sin',x),-1)));
 if(TRIG[f]){const r=trigExact(f,x);if(r)return r;if(INV['a'+f]&&x.t==='f'&&INV[x.f]===f)return x.x;if(c.n<0&&x.t!=='+')return f==='cos'?S(F('cos',neg(x))):neg(F(f,neg(x)))}
 if(INV[f]){const r=invExact(f,x);if(r)return r}
 if(f==='ln'){if(isv(x,1))return Z;if(x.s==='e')return O;if(x.t==='^'&&x.b.s==='e')return x.e}
 if(f==='log'){if(isv(x,1))return Z;if(isInt(x)&&x.n>0){const l=Math.round(Math.log10(x.n));if(10**l===x.n)return Q(l)}if(isN(x)&&x.n===1){const l=Math.round(Math.log10(x.d));if(10**l===x.d)return Q(-l)}if(x.t==='^'&&isv(x.b,10))return x.e}
 if(f==='abs'){if(isN(x))return Q(Math.abs(x.n),x.d);if(x.t==='^'&&isInt(x.e)&&x.e.n%2===0)return x;if(c.n<0&&x.t!=='+')return S(F('abs',neg(x)));if(!vars(x).size)return N(x)<0?neg(x):x;if(x.t==='+'&&x.a.every(t=>{const [q,b]=coef(t);return q.n>0&&(isN(b)||b.t==='^'&&isInt(b.e)&&b.e.n%2===0||b.t==='^'&&b.b.s==='e')}))return x}
 if(f==='fact'&&isInt(x)&&x.n>=0&&x.n<=18){let r=1;for(let i=2;i<=x.n;i++)r*=i;return Q(r)}
 return {t:'f',f,x}}
const coef=e=>e.t==='n'?[e,O]:e.t==='*'&&isN(e.a[0])?[e.a[0],e.a.length>2?{t:'*',a:e.a.slice(1)}:e.a[1]]:[O,e];
const order=e=>e.t==='^'?order(e.b)+(isN(e.b)?0:.1):e.t==='n'?0:e.s==='pi'?.5:e.t==='v'?(e.s==='e'?3:1):e.t==='f'?4:2.5;
const rank=e=>e.t==='v'?(e.s==='pi'||e.s==='e'?0:1):e.t==='^'?(isN(e.e)?rank(e.b)*e.e.n/e.e.d:.5):e.t==='*'?e.a.reduce((n,x)=>n+rank(x),0):e.t==='f'?.3:0;
function X(e){ // multiply everything out
 e=S(map(e,X));
 if(e.t==='^'&&e.b.t==='+'&&isInt(e.e)&&e.e.n>1&&e.e.n<=8){let r=e.b;for(let i=1;i<e.e.n;i++)r=dist(r,e.b);return r}
 if(e.t==='*'){let r=O;for(const x of e.a)r=dist(r,x.t==='^'&&x.b.t==='+'?X(x):x);return r}
 return e}
const dist=(a,b)=>S({t:'+',a:(a.t==='+'?a.a:[a]).flatMap(x=>(b.t==='+'?b.a:[b]).map(y=>M(x,y)))});
function poly(e,x){ // [c0,c1,...] or null
 e=X(e);const c=[];for(const t of e.t==='+'?e.a:[e]){let d=0,r=[];for(const f of t.t==='*'?t.a:[t]){if(!has(f,x))r.push(f);else if(f.t==='v')d++;else if(f.t==='^'&&f.b.s===x&&isInt(f.e)&&f.e.n>0)d+=f.e.n;else return null}
  if(d>40)return null;c[d]=add(c[d]||Z,r.length?M(...r):O)}
 for(let i=0;i<c.length;i++)c[i]=c[i]||Z;while(c.length>1&&isv(c.at(-1),0))c.pop();return c.length?c:[Z]}
const unpoly=(c,x)=>S({t:'+',a:c.map((k,i)=>M(k,P(V(x),i||Z))).concat(Z)});
function frac(e){ // one fraction: [numerator, denominator]
 e=S(e);if(isN(e))return [Q(e.n),Q(e.d)];
 if(e.t==='+'){let [n,d]=frac(e.a[0]);for(const t of e.a.slice(1)){const [n2,d2]=frac(t);if(same(d,d2))n=add(n,n2);else if(isInt(d)&&isInt(d2)){const l=d.n*d2.n/gcd(d.n,d2.n);n=add(M(n,Q(l/d.n)),M(n2,Q(l/d2.n)));d=Q(l)}
   else{n=add(M(n,d2),M(n2,d));d=mul(d,d2)}}return [n,d]}
 if(e.t==='*'){let n=O,d=O;for(const t of e.a){const [a,b]=frac(t);n=mul(n,a);d=mul(d,b)}return [n,d]}
 if(e.t==='^'&&isInt(e.e)){const [a,b]=frac(e.b);return e.e.n<0?[S(P(b,-e.e.n)),S(P(a,-e.e.n))]:[S(P(a,e.e)),S(P(b,e.e))]}
 if(e.t==='^'&&isN(e.e)&&e.e.n<0)return [O,S(P(e.b,neg(e.e)))];
 return [e,O]}
/* polynomials with exact number coefficients */
const nums=c=>c&&c.every(isN);
function pdiv(a,b){a=a.slice();const q=[];while(a.length>=b.length&&!(a.length===1&&!a[0].n)){const k=qm(a.at(-1),ipow(b.at(-1),-1)),s=a.length-b.length;q[s]=k;for(let i=0;i<b.length;i++)a[s+i]=qa(a[s+i],qm(Q(-k.n,k.d),b[i]));a.pop();while(a.length>1&&!a.at(-1).n)a.pop()}
 for(let i=0;i<q.length;i++)q[i]=q[i]||Z;return [q.length?q:[Z],a.length?a:[Z]]}
function pgcd(a,b){while(b.length>1||b[0].n){const r=pdiv(a,b)[1];a=b;b=r}const l=ipow(a.at(-1),-1);return a.map(k=>qm(k,l))}
const pev=(c,r)=>c.reduceRight((s,k)=>qa(qm(s,r),k),Z);
function ratRoot(c){ // one rational root, or null
 if(!c[0].n)return Z;const l=c.reduce((m,k)=>m*k.d/gcd(m,k.d),1),a=Math.abs(c[0].n*l/c[0].d),b=Math.abs(c.at(-1).n*l/c.at(-1).d);if(a>1e6||b>1e4)return null;
 for(let p=1;p<=a;p++)if(a%p===0)for(let q=1;q<=b;q++)if(b%q===0)for(const s of [1,-1]){const r=Q(s*p,q);try{if(!pev(c,r).n)return r}catch(x){}}
 return null}
function factorPoly(c){ // {k, roots:[r...], rest:[coef]|null}
 const roots=[];let r;while(c.length>1&&(r=ratRoot(c))){roots.push(r);c=pdiv(c,[Q(-r.n,r.d),O])[0]}return {roots,rest:c}}
function cancel(e,x){ // reduce a rational function
 const [n,d]=frac(e),a=poly(n,x),b=poly(d,x);if(!nums(a)||!nums(b)||b.length<2)return S(e);const g=pgcd(a,b);if(g.length<2)return S(e);return div(unpoly(pdiv(a,g)[0],x),unpoly(pdiv(b,g)[0],x))}
function factored(e,x){const c=poly(e,x);if(!nums(c)||c.length<3)return null;let {roots,rest}=factorPoly(c),k=rest.length===1?rest[0]:O;const L=[],seen=new Map();
 for(const r of roots){let f=[Q(-r.n),Q(r.d)];k=qm(k,Q(1,r.d));const s=key(unpoly(f,x));seen.set(s,[(seen.get(s)?.[0]||0)+1,unpoly(f,x)])}
 for(const [n,f] of seen.values())L.push(n>1?P(f,n):f);
 if(rest.length>1){const l=rest.reduce((m,q)=>m*q.d/gcd(m,q.d),1),g=rest.reduce((m,q)=>gcd(m,q.n*l/q.d),0)*(rest.at(-1).n<0?-1:1);k=qm(k,Q(g,l));L.push(unpoly(rest.map(q=>qm(q,Q(l,g))),x))}
 if(!roots.length&&isv(k,1))return null;return {t:'*',a:isv(k,1)&&L.length?L:[k,...L]}}

/* ---------- numbers out ---------- */
function N(e,env={}){switch(e.t){case'n':return e.n/e.d;case'v':return e.s in env?env[e.s]:e.s==='pi'?Math.PI:e.s==='e'?Math.E:e.s==='inf'?Infinity:NaN;
 case'+':return e.a.reduce((s,x)=>s+N(x,env),0);case'*':return e.a.reduce((s,x)=>s*N(x,env),1);
 case'^':{const b=N(e.b,env);if(b<0&&isN(e.e)&&e.e.d%2)return (e.e.n%2?-1:1)*(-b)**(e.e.n/e.e.d);return b**N(e.e,env)}}
 const x=N(e.x,env),r=DEG?Math.PI/180:1;switch(e.f){case'sin':return Math.sin(x*r);case'cos':return Math.cos(x*r);case'tan':return Math.tan(x*r);case'sec':return 1/Math.cos(x*r);case'csc':return 1/Math.sin(x*r);case'cot':return 1/Math.tan(x*r);
  case'asin':return Math.asin(x)/r;case'acos':return Math.acos(x)/r;case'atan':return Math.atan(x)/r;case'sinh':return Math.sinh(x);case'cosh':return Math.cosh(x);case'tanh':return Math.tanh(x);
  case'ln':return Math.log(x);case'log':return Math.log10(x);case'exp':return Math.exp(x);case'sqrt':return Math.sqrt(x);case'abs':return Math.abs(x);
  case'fact':{if(x<0||x%1)return NaN;let p=1;for(let i=2;i<=x&&i<200;i++)p*=i;return p}}return NaN}
function num(v,sig=6){if(!isFinite(v))return String(v);const a=Math.abs(v);if(a&&a<1e-12)v=0;
 if(ENG&&v){const x=Math.floor(Math.log10(Math.abs(v))/3)*3;return +(v/10**x).toPrecision(sig)+(x?'\\times10^{'+x+'}':'')}
 if(v&&(a>=1e10||a<1e-4)){const x=Math.floor(Math.log10(a));return +(v/10**x).toPrecision(sig)+'\\times10^{'+x+'}'}
 return String(+v.toPrecision(Math.max(sig,Math.min(12,Math.floor(Math.log10(a||1))+1))))}
const GREEK=/^(alpha|beta|gamma|delta|theta|lambda|mu|rho|sigma|tau|phi|omega|epsilon)$/;
const name=s=>{if(s==='pi')return '\\pi';if(s==='inf')return '\\infty';if(s==='Delta')return '\\Delta';if(GREEK.test(s))return '\\'+s;const m=s.match(/^([A-Za-z])_?(\w+)$/);return m?`${m[1]}_{${m[2]}}`:s};
const terminates=d=>{while(d%2===0)d/=2;while(d%5===0)d/=5;return d===1};
function tx(e,p=0){ // p: 1 inside a product, 2 base of a power
 const w=(s,q)=>p>=q?`\\left(${s}\\right)`:s;
 if(e.t==='n'){if(e.d===1)return e.n<0&&p?`\\left(${e.n}\\right)`:Math.abs(e.n)>=1e12?num(e.n):String(e.n);if(DEC)return w(num(e.n/e.d),e.n<0?1:9);const s=`${e.n<0?'-':''}\\frac{${Math.abs(e.n)}}{${e.d}}`;return w(s,e.n<0?1:2)}
 if(e.t==='v')return name(e.s);
 if(e.t==='+')return w(e.a.map((x,i)=>{let s=tx(x);if(x.t==='+')s=`\\left(${s}\\right)`;return i&&!/^-/.test(s)?'+'+s:s}).join(''),1);
 if(e.t==='*'){let n=[],d=[],c='';for(const x of e.a)if(x.t==='^'&&isN(x.e)&&x.e.n<0)d.push(x.e.n===-1&&x.e.d===1?x.b:P(x.b,Q(-x.e.n,x.e.d)));else n.push(x);
  let sg='';if(n[0]&&isN(n[0])&&n[0].n<0&&(n.length>1||d.length)){sg='-';n[0]=Q(-n[0].n,n[0].d);if(isv(n[0],1)&&(n.length>1||d.length))n.shift()}
  if(!DEC&&n[0]&&isN(n[0])&&n[0].d>1&&(n.length>1||d.length)&&(d.length||e.s1)){d.unshift(Q(n[0].d));n[0]=Q(n[0].n);if(isv(n[0],1)&&n.length>1)n.shift()}
  const pr=L=>{if(!L.length)return '1';if(L.length===1)return tx(L[0]);let s='';L.forEach((x,i)=>{const y=tx(x,1);s+=i&&(/^[\d]/.test(y)||x.t==='n'||/^\\frac/.test(y)&&L[i-1].t==='n'||L[i-1].t==='f'&&(x.t==='v'||x.t==='^'&&x.b.t==='v'))?'\\cdot '+y:(i&&/[a-z]$/.test(s)&&/^[a-z]/i.test(y)&&/\\[a-z]+$/i.test(s)?' ':'')+y});return s};
  c=d.length?`\\frac{${pr(n)}}{${pr(d)}}`:n.length===1?tx(n[0],sg?1:p):pr(n);return sg?w(sg+c,1):p>=2?w(c,2):c}
 if(e.t==='^'){if(isN(e.e)&&e.e.n<0)return w(`\\frac{1}{${isv(e.e,-1)?tx(e.b):tx(P(e.b,Q(-e.e.n,e.e.d)))}}`,2);
  if(isN(e.e)&&e.e.n===1&&(e.e.d>1&&!DEC||e.e.d===2)||isN(e.e)&&e.e.d>1&&isN(e.b)){const i=e.e.n===1?tx(e.b):tx(P(e.b,Q(e.e.n)));return w(`\\sqrt${e.e.d>2?`[${e.e.d}]`:''}{${i}}`,2)}
  if(e.b.t==='f'&&isInt(e.e)&&e.b.f!=='abs'&&e.b.f!=='sqrt'&&e.b.f!=='fact')return w(fx(e.b,`^{${tx(e.e)}}`),2);
  return w(`${tx(e.b,2)}^{${tx(e.e)}}`,2)}
 return p>=2&&e.f!=='abs'?w(fx(e),2):fx(e)}
const FT={sin:'\\sin',cos:'\\cos',tan:'\\tan',sec:'\\sec',csc:'\\csc',cot:'\\cot',asin:'\\sin^{-1}',acos:'\\cos^{-1}',atan:'\\tan^{-1}',sinh:'\\sinh',cosh:'\\cosh',tanh:'\\tanh',ln:'\\ln',log:'\\log',exp:'\\exp'};
function fx(e,up=''){if(e.f==='abs')return `\\left|${tx(e.x)}\\right|`;if(e.f==='sqrt')return `\\sqrt{${tx(e.x)}}`;if(e.f==='fact')return tx(e.x,2)+'!';
 const simple=e.x.t==='v'||(isN(e.x)&&e.x.n>=0&&e.x.d===1);return `${FT[e.f]||'\\operatorname{'+e.f+'}'}${up}${simple?' '+tx(e.x)+(DEG&&TRIG[e.f]&&isN(e.x)?'^{\\circ}':''):`\\left(${tx(e.x)}\\right)`}`}
function str(e,p=0){ // plain text that parse() reads back
 const w=(s,q)=>p>=q?`(${s})`:s;if(e.t==='n')return e.d===1?w(String(e.n),e.n<0?1:9):DEC&&terminates(e.d)?w(String(e.n/e.d),e.n<0?1:9):w(e.n+'/'+e.d,1);if(e.t==='v')return e.s==='inf'?'infinity':e.s;
 if(e.t==='+')return w(e.a.map((x,i)=>{const s=str(x);return i&&!/^-/.test(s)?'+'+s:s}).join(''),1);
 if(e.t==='*'){const n=[],d=[];let sg='';e.a.forEach((x,i)=>{if(x.t==='^'&&isN(x.e)&&x.e.n<0)d.push(isv(x.e,-1)?x.b:P(x.b,Q(-x.e.n,x.e.d)));else if(!i&&isv(x,-1))sg='-';else n.push(x)});
  const j=L=>L.map((x,i)=>i===0&&isN(x)&&L.length&&x.d===1?String(x.n):str(x,1)).join('*');return w(sg+(n.length?j(n):'1')+(d.length?'/'+(d.length>1||d[0].t==='*'?`(${j(d)})`:str(d[0],1)):''),sg||d.length||p>1?1:2)}
 if(e.t==='^')return isN(e.e)&&e.e.n===1&&e.e.d===2?`sqrt(${str(e.b)})`:w(`${str(e.b,2)}^${str(e.e,2)}`,2);
 return `${e.f==='fact'?'factorial':e.f}(${str(e.x)})`}
const approx=e=>{if(isInt(e)||isN(e)&&DEC)return '';if(isN(e)&&terminates(e.d)&&e.d<1e4)return ' = '+num(e.n/e.d,10);const v=N(e);return isFinite(v)?` \\approx ${num(v)}`:''};
const full=e=>tx(e)+approx(e);

/* ---------- reading ---------- */
const AR='٠١٢٣٤٥٦٧٨٩';
const norm=s=>s.replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/٫/g,'.').replace(/[×✕·•⋅]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/√/g,'sqrt').replace(/π/g,'pi').replace(/²/g,'^2').replace(/³/g,'^3').replace(/،/g,',').replace(/→/g,'->').replace(/∞|\binfinity\b/gi,'inf')
 .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/[θΘ]/g,'theta').replace(/α/g,'alpha').replace(/β/g,'beta').replace(/γ/g,'gamma').replace(/ω/g,'omega').replace(/σ/g,'sigma').replace(/τ/g,'tau').replace(/ρ/g,'rho').replace(/[μµ]/g,'mu').replace(/λ/g,'lambda').replace(/[φϕ]/g,'phi').replace(/Δ/g,'Delta').replace(/δ/g,'delta').replace(/ε/g,'epsilon').replace(/\*\*/g,'^').trim();
const FNS=['arcsin','arccos','arctan','asin','acos','atan','sinh','cosh','tanh','sin','cos','tan','sec','csc','cot','log10','log','ln','exp','sqrt','abs','factorial'];
const WORDS=[...FNS,'Delta','alpha','beta','gamma','delta','theta','lambda','mu','rho','sigma','tau','phi','omega','epsilon','pi','inf'];
const FIX={arcsin:'asin',arccos:'acos',arctan:'atan',log10:'log',factorial:'fact'};
function lex(s){const o=[];let i=0;while(i<s.length){const c=s[i];if(/\s/.test(c)){i++;continue}
  let m=/^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(s.slice(i));if(m){if(m[2]&&!/^\d*\.?\d*e[-+]?\d+(?![\d.]*[a-z(])/i.test(s.slice(i)))m[0]=m[1];o.push({k:'n',v:m[0]});i+=m[0].length;continue}
  if(/[A-Za-z]/.test(c)){const w=WORDS.find(w=>s.startsWith(w,i));if(w){o.push(FNS.includes(w)?{k:'f',v:FIX[w]||w}:{k:'v',v:w});i+=w.length;continue}
   m=/^[A-Za-z](_\w+|\d+)?/.exec(s.slice(i));o.push({k:'v',v:m[0]});i+=m[0].length;continue}
  if('+-*/^()|!'.includes(c)){o.push({k:c});i++;continue}
  if(c==='['||c==='{'){o.push({k:'('});i++;continue}if(c===']'||c==='}'){o.push({k:')'});i++;continue}
  if(c==='°'){i++;continue}if(c==='%'){o.push({k:'%'});i++;continue}
  throw uerr(T('ما فهمت الرمز: ','I do not understand this symbol: ')+c)}return o}
function decQ(s){if(/[.e]/i.test(s)){DEC=true;const v=Number(s),m=String(v).match(/^(\d*)\.?(\d*)(?:e([-+]\d+))?$/);const k=m[2].length-(+m[3]||0);return k>=0?Q(Number(m[1]+m[2]),10**k):Q(v)}return Q(Number(s))}
function parse(s){
 const L=lex(s);let i=0,bars=0;const pk=()=>L[i]?.k,bad=()=>uerr(T('الكتابة ناقصة أو بيها غلط. تأكد من الأقواس والإشارات.','Something is missing. Check the brackets and signs.'));
 const sum=()=>{let a=[],s=1;if(pk()==='+')i++;for(;;){while(pk()==='-'||pk()==='+'){if(pk()==='-')s=-s;i++}const t=prod();a.push(s<0?ng(t):t);if(pk()==='+'){s=1;i++}else if(pk()==='-'){s=-1;i++}else break}return a.length>1?{t:'+',a}:a[0]};
 const ng=t=>isN(t)?Q(-t.n,t.d):t.t==='*'&&isN(t.a[0])?{t:'*',a:[Q(-t.a[0].n,t.a[0].d),...t.a.slice(1)]}:t.t==='*'?{t:'*',a:[NEG,...t.a]}:M(NEG,t);
 const starts=()=>['n','v','f','('].includes(pk())||pk()==='|'&&!bars;
 const un=()=>{if(pk()==='-'){i++;return ng(un())}if(pk()==='+'){i++;return un()}return pow()};
 const prod=()=>{let a=[un()];for(;;){if(pk()==='*'){i++;a.push(un())}else if(pk()==='/'){i++;const d=un();a.push(P(d,-1))}else if(starts())a.push(pow());else break}return a.length>1?{t:'*',a}:a[0]};
 const pow=()=>{let b=atom();for(;;){if(pk()==='!'){i++;b=F('fact',b)}else if(pk()==='%'){i++;b=M(b,Q(1,100))}else break}if(pk()==='^'){i++;const e=un();return P(b,e)}return b};
 const arg=()=>{if(pk()==='(')return atom();const a=[pk()==='-'?un():pow()];while(['n','v','('].includes(pk()))a.push(pow());return a.length>1?{t:'*',a}:a[0]}; // sin 2x
 const atom=()=>{const t=L[i++];if(!t)throw bad();if(t.k==='n')return decQ(t.v);if(t.k==='v')return V(t.v);
  if(t.k==='('){const b=bars;bars=0;const e=sum();bars=b;if(pk()!==')'&&i<L.length)throw bad();i++;return e}
  if(t.k==='|'){bars++;const e=sum();bars--;if(pk()!=='|')throw bad();i++;return F('abs',e)}
  if(t.k==='f'){let p=null;if(pk()==='^'){i++;p=un()}if(p&&isv(p,-1)&&TRIG[t.v])return F('a'+t.v,arg());const e=F(t.v,arg());return p?P(e,p):e}
  throw bad()};
 if(!L.length)throw bad();const e=sum();if(i<L.length)throw bad();return e}

/* ---------- steps ---------- */
const st=(t,m)=>({t,m});
const line=(a,b,op='=')=>`${tx(a)} ${op} ${tx(b)}`;

/* arithmetic, one operation level at a time */
function arith(e,out){
 const rec=x=>x.t==='^'&&isv(x.e,-1)&&isN(x.b),plain=x=>isN(x)||rec(x); // 1/5 is read as part of the division
 const cls=x=>x.t==='+'?4:x.t==='*'||x.t==='^'&&isv(x.e,-1)?3:x.t==='^'?2:1;
 const again=(x,lv)=>{ // reduce the deepest ready operations of the strongest kind
  if(plain(x)||x.t==='v')return x;const k=kids(x);if(k.every(plain)&&cls(x)===lv)return S(x);return map(x,y=>again(y,lv))};
 const ready=(x,o)=>{if(plain(x)||x.t==='v')return o;if(kids(x).every(plain))o.add(cls(x));else kids(x).forEach(y=>ready(y,o));return o};
 const why={1:T('نحسب الدوال:','Work out the functions:'),2:T('نحسب الأسس والجذور:','Work out the powers and roots:'),3:T('نضرب ونقسم:','Multiply and divide:'),4:T('نجمع ونطرح:','Add and subtract:')};
 let cur=e;for(let i=0;i<14&&!isN(cur);i++){const r=[...ready(cur,new Set())].sort();let nx=null,lv;
  for(lv of r){const y=again(cur,lv);if(key(y)!==key(cur)||tx(y)!==tx(cur)){nx=y;break}}
  if(!nx)break;if(tx(nx)!==tx(cur))out.push(st(why[lv],tx(nx)));cur=nx}
 return S(cur)}

/* derivative with the rule for every part */
const D=(e,x)=>{const o=[];return dv(S(e),x,o)};
const ddx=(x,e)=>`\\frac{d}{d${name(x)}}\\left(${tx(e)}\\right)`;
const DF={sin:u=>F('cos',u),cos:u=>M(NEG,F('sin',u)),tan:u=>P(F('cos',u),-2),asin:u=>P(A(O,M(NEG,P(u,2))),Q(-1,2)),acos:u=>M(NEG,P(A(O,M(NEG,P(u,2))),Q(-1,2))),atan:u=>P(A(O,P(u,2)),-1),
 ln:u=>P(u,-1),log:u=>P(M(u,F('ln',Q(10))),-1),abs:u=>M(u,P(F('abs',u),-1)),sinh:u=>F('cosh',u),cosh:u=>F('sinh',u),tanh:u=>P(F('cosh',u),-2)};
function dv(e,x,o){
 const X0=V(x);if(!has(e,x))return Z;if(e.t==='v')return O;
 const say=(t,m,r)=>{o.push(st(t,m));return r};
 if(e.t==='+'){const L=e.a.filter(t=>has(t,x)),l=linear(e,x);if(l)return say(T('مشتقة مقدار خطي هي معامل المتغير:','The derivative of a linear expression is the coefficient:'),`${ddx(x,e)} = ${tx(l[1])}`,l[1]);if(e.a.length>1)o.push(st(T('مشتقة المجموع: نشتق كل حد لوحده، ومشتقة الثابت صفر.','Sum rule: differentiate each term; the derivative of a constant is zero.'),e.a.map((t,i)=>{const s=ddx(x,t);return i?'+'+s:s}).join('')));return add(...L.map(t=>dv(t,x,o)))}
 if(e.t==='*'){const k=e.a.filter(t=>!has(t,x)),v=e.a.filter(t=>has(t,x));
  if(v.length===1){const c=k.length>1?S({t:'*',a:k}):k[0],u=v[0];const n=u.t==='v'?1:u.t==='^'&&u.b.s===x&&isN(u.e)?u.e:null;
   if(n)return say(n===1?T('مشتقة الحد الخطي هي معامله:','The derivative of a linear term is its coefficient:'):T('قاعدة القوة: ننزّل الأس ونطرح منه 1:','Power rule: bring the power down and subtract 1 from it:'),`${ddx(x,e)} = ${tx(n===1?c:S(M(c,n,P(X0,add(n,NEG)))))}`,n===1?c:S(M(c,n,P(X0,add(n,NEG)))));
   const r=S(M(c,dv(u,x,o)));return say(T('الثابت المضروب يبقى مثل ما هو:','A constant factor stays as it is:'),`${ddx(x,e)} = ${tx(r)}`,r)}
  const isD=t=>t.t==='^'&&isN(t.e)&&t.e.n<0,dn=v.filter(isD);
  if(dn.length&&dn.length<v.length){const u=S({t:'*',a:e.a.filter(t=>!isD(t)||!has(t,x)).concat(O)}),w=S({t:'*',a:dn.map(t=>P(t.b,neg(t.e))).concat(O)});
   o.push(st(T('قاعدة القسمة:','Quotient rule:'),"\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}"),st('',`u = ${tx(u)},\\quad v = ${tx(w)}`));
   const du=dv(u,x,o),dw=dv(w,x,o);o.push(st(T('نعوّض بالقاعدة:','Substitute into the rule:'),`\\frac{${tx(du,1)}\\cdot ${tx(w,1)} - ${tx(u,1)}\\cdot ${tx(dw,1)}}{${tx(P(w,2))}}`));return div(sub(M(du,w),M(u,dw)),P(w,2))}
  const u=S({t:'*',a:[...k,v[0]].concat(O)}),w=S({t:'*',a:v.slice(1).concat(O)});
  o.push(st(T('قاعدة الضرب:','Product rule:'),"(uv)' = u'v + uv'"),st('',`u = ${tx(u)},\\quad v = ${tx(w)}`));
  const du=dv(u,x,o),dw=dv(w,x,o);o.push(st(T('نعوّض بالقاعدة:','Substitute into the rule:'),`${tx(du,1)}\\cdot ${tx(w,1)} + ${tx(u,1)}\\cdot ${tx(dw,1)}`));return add(M(du,w),M(u,dw))}
 if(e.t==='^'){
  if(!has(e.e,x)){const r=M(e.e,P(e.b,add(e.e,NEG)));if(e.b.s===x)return say(T('قاعدة القوة: ننزّل الأس ونطرح منه 1:','Power rule: bring the power down and subtract 1 from it:'),`${ddx(x,e)} = ${tx(S(r))}`,S(r));
   o.push(st(T('قاعدة السلسلة: القوة برّا والدالة جوّا.','Chain rule: a power outside, a function inside.'),`u = ${tx(e.b)}`));const d=dv(e.b,x,o),z=S(M(r,d));return say(T('ننزّل الأس، نطرح منه 1، ونضرب بمشتقة الداخل:','Bring the power down, subtract 1, and multiply by the inside derivative:'),`${ddx(x,e)} = ${tx(S(r),1)}\\cdot ${tx(d,1)} = ${tx(z)}`,z)}
  if(!has(e.b,x)){const l=S(F('ln',e.b));if(e.e.s===x){const z=S(M(e,l));return say(T('مشتقة الدالة الأسية:','Derivative of an exponential:'),`${ddx(x,e)} = ${tx(z)}`,z)}
   const d=dv(e.e,x,o),z=S(M(e,l,d));return say(T('قاعدة السلسلة للدالة الأسية: نفس الدالة ضرب مشتقة الأس:','Chain rule for an exponential: the same function times the derivative of the power:'),`${ddx(x,e)} = ${tx(e)}\\cdot ${isv(l,1)?'':tx(l,1)+'\\cdot '}${tx(d,1)}`,z)}
  const g=S(M(e.e,F('ln',e.b)));o.push(st(T('الأس والأساس بيهم المتغير، نستخدم اللوغاريتم:','The variable is in both the base and the power, so use the logarithm:'),`${tx(e)} = e^{${tx(g)}}`));return S(M(e,dv(g,x,o)))}
 const f=DF[e.f];if(!f)throw uerr(T('ما أعرف أشتق الدالة ','I cannot differentiate ')+e.f);const r=S(f(e.x));
 if(e.x.s===x)return say(T('مشتقة دالة أساسية:','A standard derivative:'),`${ddx(x,e)} = ${tx(r)}`,r);
 o.push(st(T('قاعدة السلسلة: مشتقة الخارج ضرب مشتقة الداخل.','Chain rule: outside derivative times inside derivative.'),`u = ${tx(e.x)}`));const d=dv(e.x,x,o),z=S(M(r,d));return say('',`${ddx(x,e)} = ${tx(r,1)}\\cdot ${tx(d,1)} = ${tx(z)}`,z)}

/* integral */
const int=(e,x)=>`\\int ${tx(e,e.t==='+'?1:0)}\\,d${name(x)}`;
function linear(e,x){const c=poly(e,x);return c&&c.length===2&&!has(c[0],x)&&!has(c[1],x)?c:null}
function I(e,x,o,dep=0){
 if(dep>9)return null;e=S(e);const X0=V(x),done=(t,r)=>{r=S(r);o.push(st(t,`${int(e,x)} = ${tx(r)}`));return r};
 if(!has(e,x))return isv(e,0)?Z:done(T('تكامل الثابت:','Integral of a constant:'),M(e,X0));
 if(e.t==='+'){o.push(st(T('نكامل كل حد لوحده:','Integrate each term:'),e.a.map((t,i)=>(i?'+':'')+int(t,x)).join('')));const r=[];for(const t of e.a){const y=I(t,x,o,dep+1);if(!y)return null;r.push(y)}return add(...r)}
 if(e.t==='*'){const k=e.a.filter(t=>!has(t,x)),v=e.a.filter(t=>has(t,x));if(k.length){const c=S({t:'*',a:k.concat(O)}),b=S({t:'*',a:v.concat(O)});if(b.t!=='v')o.push(st(T('نطلّع الثابت خارج التكامل:','Take the constant outside:'),`${int(e,x)} = ${isv(c,-1)?'-':tx(c,1)}${int(b,x)}`));const r=I(b,x,o,dep+1);return r&&X(M(c,r)).t!=='+'?S(M(c,r)):r&&S(M(c,r))}}
 // table
 if(e.s===x)return done(T('قاعدة القوة: نزيد الأس 1 ونقسم عليه:','Power rule: add 1 to the power and divide by it:'),M(HALF,P(X0,2)));
 if(e.t==='^'&&!has(e.e,x)){const l=linear(e.b,x);if(l){const a=l[1];if(isv(e.e,-1))return done(T('تكامل المقلوب هو اللوغاريتم الطبيعي:','The integral of a reciprocal is the natural log:'),M(P(a,-1),F('ln',F('abs',e.b))));
   const n=add(e.e,O);return done(T('قاعدة القوة: نزيد الأس 1 ونقسم عليه:','Power rule: add 1 to the power and divide by it:')+(isv(a,1)?'':T(' ونقسم على معامل x.',' and divide by the coefficient of x.')),M(P(M(a,n),-1),P(e.b,n)))}
  if(e.b.t==='f'&&isv(e.e,-2)&&e.b.f==='cos'){const l=linear(e.b.x,x);if(l)return done(T('تكامل أساسي:','A standard integral:'),M(P(l[1],-1),F('tan',e.b.x)))}
  if(e.b.t==='f'&&isv(e.e,-2)&&e.b.f==='sin'){const l=linear(e.b.x,x);if(l)return done(T('تكامل أساسي:','A standard integral:'),M(NEG,P(l[1],-1),F('cos',e.b.x),P(F('sin',e.b.x),-1)))}
  if(e.b.t==='f'&&isInt(e.e)&&e.e.n>1&&e.e.n<=8&&(e.b.f==='sin'||e.b.f==='cos')&&linear(e.b.x,x)){const n=e.e.n,u=e.b.x,s=e.b.f==='sin'?-1:1;
   if(n%2===0){const h=S(M(HALF,A(O,M(Q(s),F('cos',M(Q(2),u)))))),r=X(P(h,n/2));o.push(st(T('نستخدم متطابقة ضعف الزاوية:','Use the double-angle identity:'),`${tx(e)} = ${tx(r)}`));return I(r,x,o,dep+1)}
   const co=e.b.f==='sin'?'cos':'sin',a=linear(u,x)[1],w=V('w'),b=X(P(A(O,M(NEG,P(w,2))),(n-1)/2));o.push(st(T('نفصل عامل واحد ونستخدم sin²+cos²=1، ثم نعوّض:','Split off one factor, use sin²+cos²=1, then substitute:'),`w = ${tx(F(co,u))}`));const r=I(b,'w',o,dep+1);return r&&S(put(S(M(Q(s),P(a,-1),r)),'w',F(co,u)))}
  if(e.b.t==='f'&&e.b.f==='tan'&&isv(e.e,2)&&linear(e.b.x,x)){const r=A(P(F('cos',e.b.x),-2),NEG);o.push(st(T('نستخدم المتطابقة:','Use the identity:'),`${tx(e)} = \\sec^2\\left(${tx(e.b.x)}\\right)-1`));return I(S(r),x,o,dep+1)}
  const c=poly(e.b,x);if(c&&c.length===3&&isv(c[1],0)&&nums(c)){const [k,,a]=c;
   if(isv(e.e,-1)&&k.n*a.n>0){const r=S(P(M(a,P(k,-1)),HALF)),z=S(P(M(a,k),Q(-1,2)));return done(T('تكامل أساسي (معكوس الظل):','A standard integral (inverse tangent):'),M(Q(Math.sign(k.n)),z,F('atan',M(r,X0))))}
   if(isN(e.e)&&e.e.n===-1&&e.e.d===2&&k.n>0&&a.n<0){const r=S(P(M(neg(a),P(k,-1)),HALF));return done(T('تكامل أساسي (معكوس الجيب):','A standard integral (inverse sine):'),M(P(neg(a),Q(-1,2)),F('asin',M(r,X0))))}}}
 if(e.t==='^'&&!has(e.b,x)){const l=linear(e.e,x);if(l)return done(T('تكامل الدالة الأسية: نفس الدالة مقسومة على معامل x:','Integral of an exponential: the same function over the coefficient of x:'),M(e,P(M(l[1],F('ln',e.b)),-1)))}
 if(e.t==='f'){const l=linear(e.x,x),a=l&&P(l[1],-1);if(l){const u=e.x,R={sin:M(NEG,F('cos',u)),cos:F('sin',u),tan:M(NEG,F('ln',F('abs',F('cos',u)))),sinh:F('cosh',u),cosh:F('sinh',u)}[e.f];if(R)return done(isv(l[1],1)?T('تكامل أساسي:','A standard integral:'):T('تكامل أساسي، ونقسم على معامل x:','A standard integral, divided by the coefficient of x:'),M(a,R))}
  if(e.f==='log'){o.push(st(T('نحوّل إلى اللوغاريتم الطبيعي:','Change to the natural log:'),`${tx(e)} = \\frac{${tx(F('ln',e.x))}}{\\ln 10}`));return I(M(F('ln',e.x),P(F('ln',Q(10)),-1)),x,o,dep+1)}}
 // one over sin or cos to the first power
 if(e.t==='^'&&isv(e.e,-1)&&e.b.t==='f'&&TRIG[e.b.f]&&linear(e.b.x,x)){const u=e.b.x,a=P(linear(u,x)[1],-1),L=z=>F('ln',F('abs',z));
  if(e.b.f==='cos')return done(T('تكامل أساسي (القاطع):','A standard integral (secant):'),M(a,L(A(P(F('cos',u),-1),F('tan',u)))));if(e.b.f==='sin')return done(T('تكامل أساسي (قاطع التمام):','A standard integral (cosecant):'),M(NEG,a,L(A(P(F('sin',u),-1),M(F('cos',u),P(F('sin',u),-1))))))}
 // substitution
 const rat=(()=>{const [n,d]=frac(e),a=poly(n,x),b=poly(d,x);return nums(a)&&nums(b)&&b.length>1&&[a.length,b.length]})();
 if(!has(e,'u')&&!(rat&&rat[0]>=rat[1])){const C=new Map(),walk=y=>{if(!has(y,x))return;if(y.t!=='v'&&key(y)!==key(e)&&!(y.t==='^'&&isN(y.e)&&y.e.n<0))C.set(key(y),y);kids(y).forEach(walk)};walk(e);
  const u=V('u');for(const g of [...C.values()].sort((a,b)=>key(b).length-key(a).length)){if(rat&&linear(g,x))continue;
   let dg;try{dg=D(g,x)}catch(q){continue}if(isv(dg,0)||!has(dg,x)&&g.t!=='f'&&g.t==='*')continue;
   let r=S(swap(S(M(e,P(dg,-1))),key(S(g)),u));if(has(r,x)){const c2=cancel(r,x);r=has(c2,x)?r:c2}
   if(has(r,x)){const l=linear(g,x);if(l&&g.t==='+')r=X(put(S(swap(S(M(e,P(dg,-1))),key(S(g)),u)),x,S(M(A(u,M(NEG,l[0])),P(l[1],-1)))));else continue;if(has(r,x))continue}
   const o2=[],y=I(r,'u',o2,dep+3);if(!y)continue;
   o.push(st(T('نستخدم التعويض:','Use substitution:'),`u = ${tx(g)},\\quad du = ${tx(dg,dg.t==='+'?1:0)}\\,d${name(x)}`),st(T('يصير التكامل:','The integral becomes:'),int(r,'u')),...o2);const z=S(put(y,'u',g));o.push(st(T('نرجّع u إلى قيمته:','Put u back:'),tx(z)));return z}}
 // rational functions
 {const [n,d]=frac(e),a=poly(n,x),b=poly(d,x);if(nums(a)&&nums(b)&&b.length>1){
  if(a.length>=b.length){const [q,r]=pdiv(a,b);const s=add(unpoly(q,x),M(unpoly(r,x),P(d,-1)));o.push(st(T('درجة البسط مو أقل من المقام، نقسم قسمة طويلة:','The top degree is not smaller, so use long division:'),`${tx(e)} = ${tx(s)}`));return I(s,x,o,dep+1)}
  const {roots,rest}=factorPoly(b);const m=new Map();for(const r of roots)m.set(key(r),[r,(m.get(key(r))?.[1]||0)+1]);
  if(roots.length&&(roots.length>1||rest.length>1)){ // partial fractions: solve for the constants numerically exact
   const T0=[];for(const [r,k] of m.values())for(let j=1;j<=k;j++){const f=[Q(-r.n,r.d),O];let p=b;for(let i=0;i<j;i++)p=pdiv(p,f)[0];T0.push([p,S(P(unpoly(f,x),-j))])}
   if(rest.length===3){let p=b;p=pdiv(b,rest)[0];T0.push([p,S(P(unpoly(rest,x),-1))],[[Z,...p],S(M(X0,P(unpoly(rest,x),-1)))])}
   if(T0.length===b.length-1){const n1=b.length-1,Mx=Array.from({length:n1},(_,i)=>T0.map(t=>t[0][i]||Z).concat(a[i]||Z)),sol=gauss(Mx);
    if(sol){const s=S({t:'+',a:sol.map((c,i)=>M(c,T0[i][1]))});o.push(st(T('نجزّئ الكسر إلى كسور أبسط:','Split into partial fractions:'),`${tx(e)} = ${tx(s)}`));return I(s,x,o,dep+1)}}}
  if(b.length===3&&roots.length===0&&a.length<=2){const [c,B,A2]=b,h=S(M(B,P(M(Q(2),A2),-1))),kk=S(A(c,M(NEG,P(B,2),P(M(Q(4),A2),-1))));
   if(N(kk)*N(A2)>0){const p=a[1]||Z,q=a[0],c1=S(M(p,P(M(Q(2),A2),-1))),c2=S(A(q,M(NEG,p,h))),rt=S(P(M(kk,A2),HALF));const r=S(A(M(c1,F('ln',d)),M(c2,P(rt,-1),F('atan',M(A2,A(X0,h),P(rt,-1))))));
    o.push(st(T('نكمل المربع بالمقام:','Complete the square in the denominator:'),`${tx(d)} = ${isv(A2,1)?'':tx(A2)}\\left(${tx(S(A(X0,h)))}\\right)^2 + ${tx(kk)}`));return done(T('فيطلع لوغاريتم ومعكوس ظل:','This gives a logarithm and an inverse tangent:'),r)}}}}
 // parts
 {const f=e.t==='*'?e.a:[e];const w=t=>t.t==='f'&&(t.f==='ln'||INV[t.f])?0:t.t==='^'&&t.b.t==='f'&&t.b.f==='ln'&&isInt(t.e)&&t.e.n>0?0:poly(t,x)?1:3;const L=f.slice().sort((a,b)=>w(a)-w(b)),u=L[0];
  if(w(u)===0||L.length>1&&w(u)===1){const v0=S({t:'*',a:L.slice(1).concat(O)}),o2=[],v=has(v0,x)?I(v0,x,o2,dep+4):S(M(v0,X0));
   if(v){const du=D(u,x);o.push(st(T('نستخدم التكامل بالتجزئة:','Integrate by parts:'),`\\int u\\,dv = uv - \\int v\\,du`),st('',`u = ${tx(u)},\\; dv = ${isv(v0,1)?'':tx(v0,1)}\\,d${name(x)} \\;\\Rightarrow\\; du = ${tx(du,1)}\\,d${name(x)},\\; v = ${tx(v)}`));
    const r=S(M(v,du));o.push(st(T('نعوّض بالقانون:','Substitute into the formula:'),`${tx(S(M(u,v)))} - ${int(r,x)}`));const y=I(r,x,o,dep+1);if(y)return sub(M(u,v),y)}}
  // e^(ax) sin(bx)
  const ex=f.find(t=>t.t==='^'&&t.b.s==='e'&&linear(t.e,x)),tr=f.find(t=>t.t==='f'&&(t.f==='sin'||t.f==='cos')&&linear(t.x,x));
  if(f.length===2&&ex&&tr){const a=linear(ex.e,x)[1],b=linear(tr.x,x)[1],s=F('sin',tr.x),c=F('cos',tr.x);return done(T('نطبّق التجزئة مرتين فيرجع نفس التكامل، ونحل إله:','Integrating by parts twice returns the same integral, so solve for it:'),M(ex,P(A(P(a,2),P(b,2)),-1),tr.f==='sin'?A(M(a,s),M(NEG,b,c)):A(M(a,c),M(b,s))))}}
 const y=X(e);if(key(y)!==key(e)){o.push(st(T('نفتح الأقواس أولاً:','Expand first:'),`${tx(e)} = ${tx(y)}`));return I(y,x,o,dep+1)}
 return null}
function gauss(m){m=m.map(r=>r.slice());const n=m.length;for(let i=0;i<n;i++){const p=m.findIndex((r,j)=>j>=i&&r[i].n);if(p<0)return null;[m[i],m[p]]=[m[p],m[i]];const k=ipow(m[i][i],-1);m[i]=m[i].map(q=>qm(q,k));for(let j=0;j<n;j++)if(j!==i&&m[j][i].n){const f=m[j][i];m[j]=m[j].map((q,c)=>qa(q,qm(Q(-f.n,f.d),m[i][c])))}}return m.map(r=>r[n])}
function quad(f,a,b){ // numeric integral, adaptive Simpson
 const s=(a,b,fa,fm,fb,w,t,d)=>{const m=(a+b)/2,l=f((a+m)/2),r=f((m+b)/2),L=(m-a)/6*(fa+4*l+fm),R=(b-m)/6*(fm+4*r+fb);return d<=0||Math.abs(L+R-w)<15*t?L+R+(L+R-w)/15:s(a,m,fa,l,fm,L,t/2,d-1)+s(m,b,fm,r,fb,R,t/2,d-1)};
 let tot=0;const n=8;for(let i=0;i<n;i++){const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n,fa=f(p),fb=f(q),fm=f((p+q)/2);tot+=s(p,q,fa,fm,fb,(q-p)/6*(fa+4*fm+fb),1e-10,16)}return tot}

/* limits */
function lim(e,x,a,o,side=0,dep=0){
 const X0=V(x),inf=a.s==='inf'||(a.t==='*'&&a.a.some(t=>t.s==='inf')),sg=inf&&N(a)<0?-1:1,L=y=>`\\lim_{${name(x)}\\to ${tx(a)}${side?side>0?'^+':'^-':''}} ${tx(y,y.t==='+'?1:0)}`;
 const nv=(y,h)=>N(y,{[x]:inf?sg/h:N(a)+h});
 const tend=y=>{ // where one part goes, by looking very close (from both sides)
  const g=s=>{const p=nv(y,s*1e-3),q=nv(y,s*1e-5);if(Math.abs(q)>1e3&&Math.abs(q)>Math.abs(p)*1.5||!isFinite(q)&&q===q)return q>0?Infinity:-Infinity;if(Math.abs(q)<1e-2&&Math.abs(q)<Math.abs(p)*.7)return 0;return q};
  if(inf)return g(1);const r=side>=0?g(1):null,l=side<=0?g(-1):null;return r===null?l:l===null?r:l!==l?r:r!==r?l:Math.abs(r)===Infinity&&r!==l?NaN:r};
 if(!inf){let v=null;try{v=S(put(e,x,a));if(!isFinite(N(v)))v=null}catch(q){}if(v){o.push(st(dep?T('نعوّض:','Substitute:'):T('التعويض المباشر يشتغل، الدالة معرّفة عند هاي النقطة:','Direct substitution works, the function is defined there:'),`${L(e)} = ${full(v)}`));return v}}
 e=S(e);if(!has(e,x))return e;const I0=s=>s>0?V('inf'):M(NEG,V('inf'));
 const [n,d]=frac(e);
 if(inf){const p=poly(n,x),q=poly(d,x);if(nums(p)&&nums(q)){const dp=p.length-1,dq=q.length-1;
   if(dq>0){o.push(st(T(`نقسم البسط والمقام على أعلى قوة للمقام، ${x}^${dq}. كل حد بيه ${x} بالمقام يروح للصفر.`,`Divide top and bottom by the highest power in the denominator, ${x}^${dq}. Every term with ${x} below goes to zero.`),L(e)));
    const r=dp<dq?Z:dp===dq?div(p[dp],q[dq]):I0(N(p[dp])*N(q[dq])*sg**(dp-dq));o.push(st(dp<dq?T('درجة البسط أصغر من المقام:','The top degree is smaller:'):dp===dq?T('الدرجتين متساوية، فالنتيجة نسبة المعاملين:','The degrees are equal, so take the ratio of the leading coefficients:'):T('درجة البسط أكبر من المقام:','The top degree is larger:'),`${L(e)} = ${tx(r)}`));return r}
   const r=I0(N(p[dp])*sg**dp);o.push(st(T('الحد صاحب أعلى أس هو اللي يسيطر:','The highest power dominates:'),`${L(e)} = ${tx(r)}`));return r}}
 // 1^inf, 0^0
 if(e.t==='^'&&has(e.e,x)&&has(e.b,x)){const g=S(M(e.e,F('ln',e.b)));o.push(st(T('نأخذ اللوغاريتم: نحسب غاية الأس.','Take the logarithm: find the limit of the exponent.'),`${tx(e)} = e^{${tx(g)}}`));const r=lim(g,x,a,o,side,dep+1);if(r===null)return null;const z=r.s==='inf'?r:N(r)===-Infinity?Z:S(P(E,r));o.push(st(T('إذن:','So:'),`${L(e)} = ${tx(z)}`));return z}
 if(d.t!=='n'||has(n,x)){let N1=n,D1=d;let tn=tend(n),td=isN(d)?1:tend(d);
  if(isN(d)&&n.t==='*'){const z=n.a.filter(t=>tend(t)===0),w=n.a.filter(t=>Math.abs(tend(t))===Infinity);if(z.length&&w.length){const flip=w.some(t=>t.t==='f'&&t.f==='ln')?z:w;D1=S({t:'*',a:flip.map(t=>P(t,-1)).concat(O)});N1=S({t:'*',a:n.a.filter(t=>!flip.includes(t)).concat(O)});tn=tend(N1);td=tend(D1);o.push(st(T('الشكل 0·∞، نكتبه ككسر:','The form is 0·∞, so write it as a fraction:'),`\\frac{${tx(N1)}}{${tx(D1)}}`))}}
  const zz=tn===0&&td===0,ii=Math.abs(tn)===Infinity&&Math.abs(td)===Infinity;
  if(zz||ii){o.push(st(T('التعويض المباشر يعطي صيغة غير محددة:','Direct substitution gives an indeterminate form:'),zz?'\\frac{0}{0}':'\\frac{\\infty}{\\infty}'));
   const c=zz&&cancel(e,x);if(c&&key(c)!==key(e)){const f1=factored(n,x)||n,f2=factored(d,x)||d;o.push(st(T('نحلل ونختصر العامل المشترك:','Factor and cancel the common factor:'),`\\frac{${tx(f1)}}{${tx(f2)}} = ${tx(c)}`));return lim(c,x,a,o,side,dep+1)}
   if(dep<5){const dn=D(N1,x),dd=D(D1,x),r=cancel(S(M(dn,P(dd,-1))),x);o.push(st(T('قاعدة لوبيتال: نشتق البسط والمقام كل واحد لوحده:',"L'Hôpital's rule: differentiate top and bottom separately:"),`${L(e)} = \\lim_{${name(x)}\\to ${tx(a)}} \\frac{${tx(dn)}}{${tx(dd)}}`));return lim(r,x,a,o,side,dep+1)}}
  if(td===0&&tn){const l=tend(e);if(l!==l){o.push(st(T('الغاية من اليمين ما تساوي الغاية من اليسار، فالغاية غير موجودة.','The left and right limits differ, so the limit does not exist.'),''));return V('DNE')}const r=I0(l);o.push(st(T('المقام يروح للصفر والبسط لا:','The denominator goes to zero but the top does not:'),`${L(e)} = ${tx(r)}`));return r}}
 const v=tend(e);if(v!==v||v===undefined)return null;if(Math.abs(v)===Infinity||v===0){const r=v?I0(v):Z;o.push(st('',`${L(e)} = ${tx(r)}`));return r}
 if(e.t==='+'&&isv(d,1)===false){const y=div(n,d);if(key(y)!==key(e))return lim(y,x,a,o,side,dep+1)}
 const q1=nv(e,1e-4),q2=nv(e,1e-6);if(Math.abs(q1-q2)>1e-3*Math.max(1,Math.abs(q2)))return null;
 o.push(st(T('حسبناها عددياً بالاقتراب من النقطة:','Found numerically by getting very close to the point:'),`${L(e)} \\approx ${num(+q2.toFixed(5))}`));return Q(Math.round(q2*1e5),1e5)}

/* ---------- equations ---------- */
const eq=(a,b)=>`${tx(a)} = ${tx(b)}`;
const real=(e,x)=>{const v=N(e,{k:0});return v===v&&isFinite(v)};
function isolate(L,R,x,o,dep=0){ // x appears once, in L. Returns a list of solutions.
 for(let g=0;g<24;g++){
  if(L.t==='v')return [R];
  if(L.t==='+'){const m=L.a.filter(t=>!has(t,x)),l=L.a.filter(t=>has(t,x));if(!m.length)return null;R=sub(R,{t:'+',a:m});L=l.length>1?{t:'+',a:l}:l[0];o.push(st(T('ننقل '+(m.length>1?'الحدود الثابتة':'الحد الثابت')+' للطرف الثاني بعكس الإشارة:','Move the constant to the other side with the opposite sign:'),eq(L,R)));continue}
  if(L.t==='*'){const m=L.a.filter(t=>!has(t,x)),l=L.a.filter(t=>has(t,x));if(!m.length)return null;const c=S({t:'*',a:m}),y=l.length>1?{t:'*',a:l}:l[0];
   const [cn,cd]=frac(c);if(isN(c)&&cd.n>1&&Math.abs(cn.n)!==1&&!DEC){R=mul(R,cd);L=mul(cn,y);o.push(st(T('نضرب الطرفين بـ ','Multiply both sides by ')+str(cd)+T(' حتى نتخلص من الكسر:',' to clear the fraction:'),eq(L,R)));continue}
   R=div(R,c);L=y;o.push(st(isv(cn,1)?T('نضرب الطرفين بـ ','Multiply both sides by ')+str(cd):T('نقسم الطرفين على ','Divide both sides by ')+str(c),eq(L,R)));continue}
  if(L.t==='^'&&has(L.b,x)&&isN(L.e)){const p=L.e;L=L.b;
   if(p.n<0){if(isv(S(R),0)){o.push(st(T('مقلوب عدد ما يصير صفر، فماكو حل.','A reciprocal is never zero, so there is no solution.'),''));return []}
    R=S(P(R,-1));o.push(st(T('نقلب الطرفين:','Take the reciprocal of both sides:'),eq(isv(p,-1)?L:P(L,neg(p)),R)));if(!isv(p,-1))L=P(L,neg(p));continue}
   if(p.d>1&&p.n===1){if(p.d%2===0&&!vars(R).size&&N(R)<0){o.push(st(T('الجذر الزوجي ما يصير سالب، فماكو حل حقيقي.','An even root cannot be negative, so there is no real solution.'),''));return []}R=X(S(P(R,p.d)));o.push(st(p.d===2?T('نربّع الطرفين:','Square both sides:'):T('نرفع الطرفين للقوة '+p.d+':','Raise both sides to the power '+p.d+':'),eq(L,R)));continue}
   if(p.d>1){R=S(P(R,Q(p.d,p.n)));o.push(st(T('نرفع الطرفين للمقلوب:','Raise both sides to the reciprocal power:'),eq(L,R)));continue}
   if(p.n%2===0){if(!vars(R).size&&N(R)<0){o.push(st(T('القوة الزوجية ما تطلع سالبة، فماكو حل حقيقي.','An even power is never negative, so there is no real solution.'),''));return []}
    const r=S(P(R,Q(1,p.n)));if(isv(r,0)){R=r;o.push(st(T('نأخذ الجذر:','Take the root:'),eq(L,R)));continue}
    o.push(st(T('نأخذ الجذر للطرفين (موجب وسالب):','Take the root of both sides (plus and minus):'),`${tx(L)} = \\pm ${tx(r)}`));return both(L,[r,neg(r)],x,o,dep)}
   R=S(!vars(R).size&&N(R)<0?neg(P(neg(R),Q(1,p.n))):P(R,Q(1,p.n)));o.push(st(T('نأخذ الجذر للطرفين:','Take the root of both sides:'),eq(L,R)));continue}
  if(L.t==='^'&&!has(L.b,x)){if(!vars(R).size&&N(R)<=0&&N(L.b)>0){o.push(st(T('الدالة الأسية دائماً موجبة، فماكو حل.','An exponential is always positive, so there is no solution.'),''));return []}
   const b=L.b;if(b.s!=='e'&&isN(b)&&isN(S(R))){const k=Math.round(Math.log(N(R))/Math.log(N(b)));if(Math.abs(k)<60&&Math.abs(N(b)**k/N(R)-1)<1e-12){o.push(st(T('نكتب الطرف الثاني كقوة لنفس الأساس:','Write the other side as a power of the same base:'),`${tx(L)} = ${tx(b,2)}^{${k}}`));L=L.e;R=Q(k);o.push(st(T('الأساس نفسه، فالأسس متساوية:','Same base, so the powers are equal:'),eq(L,R)));continue}}
   L=L.e;R=S(b.s==='e'?F('ln',R):M(F('ln',R),P(F('ln',b),-1)));o.push(st(T('نأخذ اللوغاريتم الطبيعي للطرفين:','Take the natural log of both sides:'),eq(L,R)));continue}
  if(L.t==='f'){const f=L.f,u=L.x;
   if(f==='ln'||f==='log'){R=S(P(f==='ln'?E:Q(10),R));L=u;o.push(st(T('نحوّل اللوغاريتم إلى أس:','Turn the logarithm into a power:'),eq(L,R)));continue}
   if(f==='abs'){if(!vars(R).size&&N(R)<0){o.push(st(T('القيمة المطلقة ما تصير سالبة، فماكو حل.','An absolute value is never negative, so there is no solution.'),''));return []}o.push(st(T('القيمة المطلقة تعطي حالتين:','The absolute value gives two cases:'),`${tx(u)} = \\pm ${tx(R)}`));return both(u,isv(S(R),0)?[Z]:[R,neg(R)],x,o,dep)}
   if(INV[f]){R=S(F(INV[f],R));L=u;o.push(st(T('نأخذ الدالة العكسية للطرفين:','Apply the inverse function to both sides:'),eq(L,R)));continue}
   if(TRIG[f]){if(f!=='tan'&&!vars(R).size&&Math.abs(N(R))>1+1e-12){o.push(st(T('قيمة sin و cos بين -1 و 1، فماكو حل.','sin and cos stay between -1 and 1, so there is no solution.'),''));return []}
    const a=S(F('a'+f,R)),H=DEG?Q(180):PI,W=S(M(Q(2),H)),k=V('k');o.push(st(T('نأخذ الدالة العكسية:','Apply the inverse function:'),`${FT['a'+f]}\\left(${tx(R)}\\right) = ${full(a)}${DEG?'^{\\circ}':''}`));
    let B=f==='tan'?[add(a,M(H,k))]:f==='sin'?[add(a,M(W,k)),add(H,M(NEG,a),M(W,k))]:[add(a,M(W,k)),add(M(NEG,a),M(W,k))];if(B[1]){const z=N(put(sub(B[0],B[1]),'k',Z))/N(W);if(Math.abs(z-Math.round(z))<1e-9)B=[B[0]]}
    o.push(st(T('كل الحلول، والعدد k أي عدد صحيح:','All solutions, where k is any whole number:'),B.map(b=>eq(u,b)).join(',\\quad ')));return both(u,B,x,o,dep)}}
  return null}
 return null}
function both(L,Rs,x,o,dep){let r=[];for(const R of Rs){if(L.t==='v'){r.push(R);continue}const y=isolate(L,R,x,o,dep+1);if(!y)return null;r=r.concat(y)}return r}
function uniq(r){const s=new Set();return r.filter(e=>{const k=key(S(e));if(s.has(k))return false;s.add(k);return true})}
function polySolve(c,x,o){ // c numbers or trees; returns roots
 const n=c.length-1,f=unpoly(c,x);
 if(n===0){return isv(c[0],0)?'all':[]}
 if(n===1){const r=div(neg(c[0]),c[1]);if(!isv(c[0],0)){o.push(st(T('ننقل الثابت للطرف الثاني:','Move the constant to the other side:'),eq(S(M(c[1],V(x))),neg(c[0]))))}if(!isv(c[1],1))o.push(st(T('نقسم الطرفين على ','Divide both sides by ')+str(c[1])+':',eq(V(x),r)+approx(r)));return [r]}
 if(n===2){const [C0,B,A1]=c,num3=nums(c);
  if(num3&&isv(B,0)||num3&&isv(C0,0)){}
  if(num3){const fz=factored(f,x),rt=factorPoly(c).roots;if(rt.length===2&&fz){o.push(st(T('نحلل إلى عوامل:','Factor:'),`${tx(fz)} = 0`));const u=uniq(rt);o.push(st(T('حاصل الضرب صفر، فواحد من العوامل صفر:','The product is zero, so one factor is zero:'),u.map(r=>`${name(x)} = ${tx(r)}`).join('\\quad '+T('\\text{أو}','\\text{or}')+'\\quad ')));return u}}
  const d=X(A(P(B,2),M(Q(-4),A1,C0)));o.push(st(T('معادلة تربيعية، نحدد المعاملات:','A quadratic equation; read the coefficients:'),`a = ${tx(A1)},\\quad b = ${tx(B)},\\quad c = ${tx(C0)}`),st(T('نحسب المميّز:','Find the discriminant:'),`\\Delta = b^2-4ac = ${tx(B,2)}^2 - 4\\cdot ${tx(A1,1)}\\cdot ${tx(C0,1)} = ${tx(d)}`));
  const D0=num3?N(d):NaN,cx=D0<0;if(cx)o.push(st(T('المميّز سالب: ماكو حل حقيقي، الحلول عقدية (i² = −1).','The discriminant is negative: no real solution, the roots are complex (i² = −1).'),''));
  o.push(st(T('نعوّض بالقانون العام (الدستور):','Substitute into the quadratic formula:'),`${name(x)} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} = \\frac{${tx(neg(B))} \\pm \\sqrt{${tx(d)}}}{${tx(S(M(Q(2),A1)))}}`));
  const h=div(neg(B),M(Q(2),A1)),s=S(M(P(cx?neg(d):d,HALF),P(M(Q(2),A1),-1)));if(cx)return Object.assign([],{cx:[h,s]});return uniq([add(h,s),sub(h,s)])}
 if(nums(c)){let {roots,rest}=factorPoly(c);
  if(roots.length){const u=uniq(roots);o.push(st(T('نجرّب قواسم الحد الثابت فنلگي جذور نسبية:','Try divisors of the constant term to find rational roots:'),u.map(r=>`${name(x)} = ${tx(r)}`).join(',\\quad ')),st(T('نقسم ونحلل:','Divide and factor:'),`${tx(factored(f,x)||f)} = 0`));
   if(rest.length>1){const r=polySolve(rest,x,o);return uniq(u.concat(r))}return u}
  if(n%2===0&&c.every((k,i)=>i%2===0||!k.n)){const t=c.filter((_,i)=>i%2===0);o.push(st(T('كل الأسس زوجية، نعوّض:','All powers are even, so substitute:'),`t = ${name(x)}^2 \\;\\Rightarrow\\; ${tx(unpoly(t,'t'))} = 0`));const r=polySolve(t,'t',o);if(Array.isArray(r)){let z=[];for(const v of r){o.push(st(T('نرجع إلى المتغير:','Go back to the variable:'),`${name(x)}^2 = ${tx(v)}`));const y=isolate(P(V(x),2),v,x,o);z=z.concat(y||[])}return uniq(z)}}
  const m=c.findIndex(k=>k.n);if(c.filter(k=>k.n).length===2&&m===0){const r=isolate(S(M(c[n],P(V(x),n))),neg(c[0]),x,o);if(r)return r}}
 return null}
const swapTrig=y=>y.t==='f'&&TRIG[y.f]?O:map(y,swapTrig);
function numeric(g,x,o){ // last resort: scan for sign changes and bisect
 const f=v=>N(g,{[x]:v}),r=[];let a=null,fa;for(let i=-4000;i<=4000;i++){const s=i/4000,b=s*Math.abs(s)*(DEG?720:200),fb=f(b);if(fb===0)r.push(b);else if(a!==null&&fa*fb<0){let l=a,h=b,fl=fa;for(let j=0;j<80;j++){const m=(l+h)/2,fm=f(m);if(fm*fl<=0)h=m;else{l=m;fl=fm}}const m=(l+h)/2;if(Math.abs(f(m))<1e-6*Math.max(1,Math.abs(fa),Math.abs(fb)))r.push(m)}a=b;fa=fb}
 let u=r.filter((v,i)=>r.findIndex(w=>Math.abs(w-v)<1e-7*Math.max(1,Math.abs(v)))===i).sort((p,q)=>Math.abs(p)-Math.abs(q));
 const per=/sin|cos|tan/.test(key(g))&&!vars(S(swapTrig(g))).has(x);u=per?u.filter(v=>v>-1e-9&&v<(DEG?360:2*Math.PI)-1e-9):u.slice(0,6);
 if(!u.length)return null;if(per)o.push(st(DEG?T('المعادلة دورية، فنعرض الحلول من 0 إلى 360 درجة وتتكرر بعدها.','The equation is periodic: these are the solutions from 0 to 360 degrees, and they repeat.'):T('المعادلة دورية، فنعرض الحلول من 0 إلى 2π وتتكرر بعدها.','The equation is periodic: these are the solutions from 0 to 2π, and they repeat.'),''));o.push(st(T('هاي المعادلة ما إلها طريقة جبرية بسيطة، فنحلها عددياً (تنصيف الفترة):','This equation has no simple algebraic method, so solve it numerically (bisection):'),u.map(v=>`${name(x)} \\approx ${num(v,8)}`).join(',\\quad ')));DEC=true;return u.map(v=>{const p=10**Math.max(0,9-Math.ceil(Math.log10(Math.abs(v)+1)));return Q(Math.round(v*p),p)})}
function solveEq(L,R,x,o){
 const Ls=S(L),Rs=S(R),G=sub(Ls,Rs);let r=null;
 const clean=(r,cx)=>{if(!Array.isArray(r))return r;const ok=r.filter(v=>{if([...vars(v)].some(z=>z!=='k'))return true;const n=N(v,{k:0});if(n!==n)return false;const a=N(L,{[x]:n}),b=N(R,{[x]:n});return Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a),Math.abs(b))});
  const bad=r.filter(v=>!ok.includes(v));if(bad.length)o.push(st(T('نتأكد بالتعويض: هذا الحل ما يحقق المعادلة الأصلية، فنرفضه:','Check by substitution: this value does not satisfy the original equation, so reject it:'),bad.map(v=>`${name(x)} = ${tx(v)}`).join(',\\quad ')));return Object.assign(ok,{cx:r.cx})};
 if(tx(Ls)!==tx(L)||tx(Rs)!==tx(R))o.push(st(T('نبسّط الطرفين:','Simplify both sides:'),eq(Ls,Rs)));
 if(!has(G,x)){const z=isv(G,0)||Math.abs(N(G))<1e-12;return z?'all':[]}
 if(count(Ls,x)+count(Rs,x)===1){const o2=[];r=has(Ls,x)?isolate(Ls,Rs,x,o2):isolate(Rs,Ls,x,o2);if(r){o.push(...o2);return clean(r)}}
 // move everything and clear denominators
 const [n,d]=frac(G),p=poly(n,x);
 if(p){if(has(d,x))o.push(st(T('نضرب الطرفين بالمقام المشترك (بشرط ما يساوي صفر):','Multiply both sides by the common denominator (which must not be zero):'),`${tx(X(n))} = 0,\\quad ${tx(d)} \\ne 0`));
  else if(!isv(d,1)&&!DEC)o.push(st(T('نضرب بالمقام المشترك ','Multiply by the common denominator ')+str(d)+T(' حتى نتخلص من الكسور، وننقل الكل لطرف واحد:',' to clear the fractions, and bring everything to one side:'),`${tx(X(n))} = 0`));
  else{const l=poly(Ls,x),q=poly(Rs,x);if(p.length===2&&l&&q){const a=sub(l[1]||Z,q[1]||Z),b=sub(q[0],l[0]);if(tx(X(Ls))!==tx(Ls)||tx(X(Rs))!==tx(Rs))o.push(st(T('نفتح الأقواس:','Expand the brackets:'),eq(X(Ls),X(Rs))));o.push(st(T(`نجمع حدود ${x} بطرف والأعداد بالطرف الثاني:`,`Collect the ${x} terms on one side and the numbers on the other:`),eq(S(M(a,V(x))),b)));if(!isv(a,1))o.push(st(T('نقسم الطرفين على ','Divide both sides by ')+str(a)+':',eq(V(x),div(b,a))));return clean([div(b,a)])}
   if(!(isv(Rs,0)&&tx(X(n))===tx(Ls)))o.push(st(T('ننقل الكل لطرف واحد ونفتح الأقواس:','Bring everything to one side and expand:'),`${tx(X(n))} = 0`))}
  r=polySolve(p,x,o);if(r)return clean(r)}
 // the unknown is always inside the same piece: substitute
 {const C=new Map(),walk=y=>{if(!has(y,x))return;if(y.t==='f'||y.t==='^')C.set(key(y),y);kids(y).forEach(walk)};let H=G;
  if([...vars(G)].length===1){const cs=y=>y.t==='^'&&y.b.t==='f'&&y.b.f==='cos'&&isv(y.e,2)?A(O,M(NEG,P(F('sin',y.b.x),2))):map(y,cs),sn=y=>y.t==='^'&&y.b.t==='f'&&y.b.f==='sin'&&isv(y.e,2)?A(O,M(NEG,P(F('cos',y.b.x),2))):map(y,sn);const k=key(G);if(/sin/.test(k)&&/cos/.test(k)){const one=[S(cs(G)),S(sn(G))].find(g=>!(/sin/.test(key(g))&&/cos/.test(key(g))));if(one){H=one;o.push(st(T('نستخدم sin²+cos²=1:','Use sin²+cos²=1:'),`${tx(H)} = 0`))}}}
  // a^(2x) is (a^x)^2
  const ex=y=>{y=map(y,ex);if(y.t==='^'&&!has(y.b,x)){const l=linear(y.e,x);if(l&&nums(l)){let b=y.b,m=l[1];if(isInt(b)&&b.n>1)for(let q=2;q<b.n;q++){const k=Math.round(Math.log(b.n)/Math.log(q));if(q**k===b.n){b=Q(q);m=qm(m,Q(k));break}}if(isInt(m))return M(P(y.b,l[0]),{t:'^',b:{t:'^',b,e:V(x),s1:1},e:m,s1:1})}}return y};
  walk(H);const E1=ex(H);let tried=[...C.values()].map(g=>[H,g]);const ek=[...C.values()].find(g=>g.t==='^'&&!has(g.b,x));if(ek){const f=y=>y.t==='^'&&!has(y.b,x)&&y.e.s===x?y:kids(y).map(f).find(Boolean);const g=f(E1);if(g)tried.push([E1,g])}
  for(const [h,g] of tried){const rep=S(swap(h,key(g),V('t')));if(has(rep,x))continue;const c=poly(frac(rep)[0],'t');if(!c||c.length<2)continue;o.push(st(T('نعوّض حتى تصير أبسط:','Substitute to make it simpler:'),`t = ${tx(g)} \\;\\Rightarrow\\; ${tx(unpoly(c,'t'))} = 0`));const ts=polySolve(c,'t',o);if(!Array.isArray(ts))break;let z=[],ok=true;
   for(const v of ts){o.push(st(T('نرجع إلى المتغير:','Go back to the variable:'),eq(g,v)));const y=isolate(g,v,x,o);if(!y){ok=false;break}z=z.concat(y)}if(ok)return clean(uniq(z));break}}
 // log(a)+log(b)=c
 {const lg=G.t==='+'?G.a.filter(t=>has(t,x)):[];const f=lg.length>1&&lg.every(t=>{const [q,b]=coef(t);return isInt(q)&&b.t==='f'&&(b.f==='ln'||b.f==='log')})?coef(lg[0])[1].f:null;
  if(f&&lg.every(t=>coef(t)[1].f===f)){const c=neg(S({t:'+',a:G.a.filter(t=>!has(t,x)).concat(Z)})),y=S({t:'*',a:lg.map(t=>{const [q,b]=coef(t);return P(b.x,q)})});o.push(st(T('نجمع اللوغاريتمات بلوغاريتم واحد:','Combine the logarithms into one:'),eq(F(f,y),c)));const rr=S(P(f==='ln'?E:Q(10),c));o.push(st(T('نحوّل اللوغاريتم إلى أس:','Turn the logarithm into a power:'),eq(y,rr)));const z=solveEq(y,rr,x,o);return clean(z)}}
 // a square root next to the unknown
 {const f=y=>y.t==='^'&&isN(y.e)&&y.e.d===2&&has(y.b,x)?y:null;const T1=G.t==='+'?G.a:[G],i=T1.findIndex(t=>(t.t==='*'?t.a:[t]).some(f));
  if(i>=0){const a=T1[i],b=neg(S({t:'+',a:T1.filter((_,j)=>j!==i).concat(Z)}));o.push(st(T('نخلّي الجذر لوحده:','Isolate the root:'),eq(a,b)));const l=X(P(a,2)),q=X(P(b,2));if((key(l)+key(q)).length<400){o.push(st(T('نربّع الطرفين:','Square both sides:'),eq(l,q)));const o2=[];const z=solveEq(l,q,x,o2);if(z){o.push(...o2);return clean(z)}}}}
 return numeric(G,x,o)}
function solText(r,x){return r==='all'?T('\\text{كل قيمة تحقق المعادلة}','\\text{every value is a solution}'):r.cx?`${name(x)} = ${isv(r.cx[0],0)?'':tx(r.cx[0])} \\pm ${isv(S(r.cx[1]),1)?'':tx(S(r.cx[1]))}\\,i`:r.length?r.map(v=>`${name(x)} = ${tx(v)}${has(v,'k')?'':approx(v)}`).join(',\\quad '):T('\\text{ماكو حل حقيقي}','\\text{no real solution}')}
const solPlain=(r,x)=>r==='all'?'':r.length?(r.length===1?str(r[0]):r.map(v=>x+'='+str(v)).join(', ')):'';
function check(L,R,x,r,o){ // show the check for one clean number
 if(!Array.isArray(r)||!r.length||has(r[0],'k')||vars(sub(L,R)).size>1)return;const v=r.find(isN)||r[0],a=N(L,{[x]:N(v)}),b=N(R,{[x]:N(v)});if(isFinite(a)&&isFinite(b))o.push(st(T('التحقق بالتعويض بالمعادلة الأصلية:','Check in the original equation:'),`${name(x)} = ${tx(v)}:\\quad ${num(a)} ${Math.abs(a-b)<1e-9*Math.max(1,Math.abs(a))?'=':'\\approx'} ${num(b)}\\;\\checkmark`))}
function system(E0,o){
 const vs=[...new Set(E0.flatMap(([l,r])=>[...vars(A(l,r))]))].sort();const n=vs.length;if(E0.length<n)throw uerr(T(`عدد المجاهيل ${n} والمعادلات ${E0.length}. نحتاج معادلات أكثر.`,`There are ${n} unknowns but ${E0.length} equations. More equations are needed.`));
 const rows=E0.map(([l,r])=>{const g=sub(l,r);const row=vs.map(v=>{const c=poly(g,v);return c&&c.length<=2?(c[1]||Z):null});let k=g;for(const v of vs)k=put(k,v,Z);return row.concat(neg(S(k)))});
 const lin=rows.every(r=>r.every(q=>q&&isN(q)));
 if(lin){let m=rows;const show=r=>{const l=S({t:'+',a:vs.map((v,i)=>M(r[i],V(v))).concat(Z)});return eq(l,r[n])},no=i=>`(${i+1})`;
  o.push(st(T('نرتّب المعادلات ونرقّمها:','Arrange and number the equations:'),m.map((r,i)=>`${show(r)}\\quad ${no(i)}`).join('\\\\ ')));
  m=m.map(r=>r.slice());
  for(let i=0;i<n;i++){let p=-1;for(let j=i;j<m.length;j++)if(m[j][i].n&&(p<0||Math.abs(N(m[j][i]))===1&&Math.abs(N(m[p][i]))!==1))p=j;
   if(p<0){const bad=m.some(r=>r.slice(0,n).every(q=>!q.n)&&r[n].n);o.push(st(bad?T('المعادلات متناقضة، فماكو حل.','The equations contradict each other, so there is no solution.'):T('المعادلات مو مستقلة، فأكو عدد لا نهائي من الحلول.','The equations are not independent, so there are infinitely many solutions.'),''));return {}}
   if(p!==i){[m[i],m[p]]=[m[p],m[i]];if(i<n-1)o.push(st(T(`نبدّل المعادلتين (${i+1}) و (${p+1}).`,`Swap equations (${i+1}) and (${p+1}).`),''))}
   for(let j=i+1;j<m.length;j++)if(m[j][i].n){const f=qm(m[j][i],ipow(m[i][i],-1));m[j]=m[j].map((q,c)=>qa(q,qm(Q(-f.n,f.d),m[i][c])));const af=Q(Math.abs(f.n),f.d);o.push(st(T(`نحذف ${vs[i]} من المعادلة (${j+1}):`,`Eliminate ${vs[i]} from equation (${j+1}):`),`(${j+1}) ${f.n<0?'+':'-'} ${isv(af,1)?'':tx(af)+'\\times'}(${i+1}):\\quad ${show(m[j])}`))}}
  if(m.slice(n).some(r=>r[n].n)){o.push(st(T('المعادلات متناقضة، فماكو حل.','The equations contradict each other, so there is no solution.'),''));return {}}
  const sol={};for(let i=n-1;i>=0;i--){let k=m[i][n];const used=[];for(let j=i+1;j<n;j++)if(m[i][j].n){k=qa(k,qm(Q(-m[i][j].n,m[i][j].d),sol[vs[j]]));used.push(vs[j])}sol[vs[i]]=qm(k,ipow(m[i][i],-1));
   o.push(st(used.length?T(`نعوّض ${used.join(' و ')} بالمعادلة (${i+1}):`,`Put ${used.join(' and ')} into equation (${i+1}):`):T(`من المعادلة (${i+1}):`,`From equation (${i+1}):`),`${show(m[i])}${used.length?` \\;\\Rightarrow\\; ${tx(S(M(m[i][i],V(vs[i]))))} = ${tx(k)}`:''} \\;\\Rightarrow\\; ${name(vs[i])} = ${full(sol[vs[i]])}`))}
  return {sols:[sol],vs}}
 if(n===2&&E0.length===2){ // substitution
  for(const i of [0,1])for(const v of vs){const g=sub(...E0[i]),c=poly(g,v);if(!c||c.length!==2||!isN(c[1])&&true&&has(c[1],vs.find(w=>w!==v)))continue;const w=vs.find(z=>z!==v),ex=div(neg(c[0]),c[1]);
   o.push(st(T(`من المعادلة (${i+1}) نستخرج ${v}:`,`Get ${v} from equation (${i+1}):`),eq(V(v),ex)));const [l,r]=E0[1-i].map(z=>put(z,v,ex));o.push(st(T(`نعوّضها بالمعادلة (${2-i}):`,`Substitute into equation (${2-i}):`),eq(l,r)));
   const s=solveEq(l,r,w,o);if(!Array.isArray(s))return {};const sols=s.map(q=>({[w]:q,[v]:S(put(ex,w,q))}));if(sols.length)o.push(st(T(`نعوّض حتى نلگي ${v}:`,`Substitute back to find ${v}:`),sols.map(z=>`${name(w)}=${tx(z[w])} \\Rightarrow ${name(v)}=${full(z[v])}`).join('\\\\ ')));return {sols,vs}}}
 throw uerr(T('هاي المنظومة غير خطية وصعبة، ما گدرت أحلها.','This non-linear system is too hard for me.'))}
function inequality(L,op,R,x,o){
 const flip={'<':'>','>':'<','<=':'>=','>=':'<='},tex={'<':'<','>':'>','<=':'\\le','>=':'\\ge'},G=sub(L,R),c=poly(G,x);
 if(c&&c.length===2&&nums(c)){const r=div(neg(c[0]),c[1]);o.push(st(T('ننقل المتغير لطرف والأعداد للطرف الثاني:','Move the variable to one side and the numbers to the other:'),line(S(M(c[1],V(x))),neg(c[0]),tex[op])));const f=c[1].n<0;if(f)op=flip[op];if(!isv(c[1],1))o.push(st(f?T('نقسم على عدد سالب، فتنعكس إشارة المتباينة:','Divide by a negative number, so the sign flips:'):T('نقسم الطرفين:','Divide both sides:'),line(V(x),r,tex[op])));return line(V(x),r,tex[op])}
 const [n,d]=frac(G),zs=[];o.push(st(T('ننقل الكل لطرف واحد:','Bring everything to one side:'),line(cancel(G,x),Z,tex[op])));
 for(const [q,ex] of [[n,0],[d,1]]){if(!has(q,x))continue;const r=solveEq(q,Z,x,ex?[]:o);if(!Array.isArray(r))throw uerr(T('ما گدرت أحل هاي المتباينة.','I could not solve this inequality.'));for(const v of r)zs.push({v,n:N(v),ex})}
 zs.sort((a,b)=>a.n-b.n);const pts=zs.map(z=>z.n),test=[...(pts.length?[pts[0]-1]:[0]),...pts.map((p,i)=>i<pts.length-1?(p+pts[i+1])/2:p+1)],want=v=>op[0]==='<'?v<0:v>0,inc=op.length>1;
 const sg=test.map(t=>N(G,{[x]:t}));o.push(st(T('نقسّم خط الأعداد عند هاي النقاط ونفحص الإشارة بكل فترة:','Split the number line at these points and check the sign in each interval:'),test.map((t,i)=>`${name(x)}=${num(t,3)}:\\ ${sg[i]>0?'+':'-'}`).join(',\\quad ')));
 const out=[];test.forEach((_,i)=>{if(want(sg[i])){const a=zs[i-1],b=zs[i];out.push(`${a&&inc&&!a.ex?'[':'('}${a?tx(a.v):'-\\infty'},\\ ${b?tx(b.v):'\\infty'}${b&&inc&&!b.ex?']':')'}`)}});
 return out.length?`${name(x)} \\in ${out.join(' \\cup ')}`:T('\\text{ماكو حل}','\\text{no solution}')}

/* ---------- the question ---------- */
const strip=(s,w)=>{for(const x of w)s=s.replace(new RegExp(x,'ig'),' ');return s.replace(/^[\s:,]+|[\s:,]+$/g,'').trim()};
const word=(l)=>new RegExp('(^|\\s)('+l+')(?=[\\s(:]|$)','i');
const pickVar=(e,s)=>{const m=s&&(s.match(/(?:بالنسبة\s*(?:ل|الى|إلى)?|wrt|with respect to|\bfor)\s*([a-z])\b/i)||s.match(/\bd([a-z])\s*$/));if(m)return m[1];const v=[...vars(e)];return ['x','t','y','z','theta'].find(a=>v.includes(a))||v[0]||'x'};
const UNITS='kN|MN|N|MPa|kPa|GPa|Pa|km|cm|mm|m|kg|g|s|sec|min|h|hr|kJ|J|kW|W|m/s|km/h|m/s\\^2|m/s2|rad|deg';
const cut=s=>s.split(/=/);
function answer(o,m){o.push({...st(T('الجواب:','Answer:'),m),ans:1})}
function ode(y,x,g,n,o){ // y' = g(x), y'' = g(x), or separable y' = h(x) k(y)
 const Y=name(y),X_=name(x),hard=()=>uerr(T('هاي معادلة تفاضلية ما أگدر أحلها بعد. أحل النوع المباشر dy/dx = f(x) والنوع القابل للفصل.','I cannot solve this differential equation yet. I can do dy/dx = f(x) and separable equations.'));
 const head=`\\frac{d${n>1?'^2':''}${Y}}{d${X_}${n>1?'^2':''}} = ${tx(g)}`,anti=(f,v)=>{const s1=[];let r=null;try{r=I(f,v,s1)}catch(e){if(e.user)throw e}if(!r||!vfy(f,r,v))throw hard();r=S(r);o.push(...s1);return r};
 const kind=T('معادلة تفاضلية','Differential equation');
 if(!has(g,y)){const others=[...vars(g)].filter(v=>v!==x);
  o.push(st(T('معادلة تفاضلية، نكامل الطرفين','A differential equation, so integrate both sides')+(others.length?T(' ونعتبر ',', treating ')+others.join(', ')+T(' ثابت:',' as constant:'):':'),`${head}\\;\\Rightarrow\\; ${n>1?`\\frac{d${Y}}{d${X_}}`:Y} = ${int(g,x)}`));
  const F1=anti(g,x);if(n===1){answer(o,`${Y} = ${tx(F1)} + C`);return {kind,steps:o,ans:''}}
  o.push(st(T('التكامل الأول:','The first integral:'),`\\frac{d${Y}}{d${X_}} = ${tx(F1)} + C_1`));const F2=anti(F1,x);answer(o,`${Y} = ${tx(F2)} + C_1 ${X_} + C_2`);return {kind,steps:o,ans:''}}
 if(n>1)throw hard();const fs=g.t==='*'?g.a:[g],k=S(M(O,...fs.filter(f=>has(f,y)))),h=S(M(O,...fs.filter(f=>!has(f,y))));if(has(k,x))throw hard();
 const ik=S(P(k,NEG));o.push(st(T('نفصل المتغيرات، كل متغير بطرف:','Separate the variables, one on each side:'),`${tx(ik,ik.t==='+'?1:0)}\\,d${Y} = ${tx(h,h.t==='+'?1:0)}\\,d${X_}`),st(T('نكامل الطرفين:','Integrate both sides:'),`${int(ik,y)} = ${int(h,x)}`));
 const a=anti(ik,y),b=anti(h,x);if(tx(k)===Y){o.push(st(T('نتيجة التكامل:','After integrating:'),`${tx(a)} = ${tx(b)} + C_1`));answer(o,`${Y} = C\\,e^{${tx(b)}}`)}else answer(o,`${tx(a)} = ${tx(b)} + C`);return {kind,steps:o,ans:''}}
function solve(q,opt){
 DEG=!!opt.deg;ENG=!!opt.eng;DEC=false;T=opt.T||T;const s0=norm(q).replace(/\bans\b/gi,()=>opt.ans?`(${opt.ans})`:'0'),o=[];let s=s0,m;
 if(!s)throw uerr(T('اكتب سؤال أولاً.','Write a question first.'));
 const calc=()=>{DEG=false}; // calculus is always in radians
 // limit
 if(word('غاية|نهاية|limit|lim').test(s)||/^lim/.test(s)||/->/.test(s)){
  m=s.match(/([a-z]|theta)\s*->\s*([-+]?\s*(?:inf|[\w./*^()]+))\s*([-+](?=\s|$|\)))?/i);if(!m)throw uerr(T('اكتب الغاية هيج: غاية sin(x)/x عندما x->0','Write the limit like this: limit sin(x)/x as x->0'));calc();
  let e=strip(s.replace(m[0],' '),['غاية','نهاية','limit','lim','عندما','when','\\bas\\b','\\bof\\b']).replace(/^\(\s*\)/,'').trim();
  const x=m[1],f=parse(e);let at=m[2].trim();while((at.match(/\)/g)||[]).length>(at.match(/\(/g)||[]).length)at=at.slice(0,-1);const a=S(parse(at));if(a.t==='*'&&a.a.some(t=>t.s==='inf')||a.s==='inf'){}
  const r=lim(f,x,a,o,m[3]?m[3]==='+'?1:-1:0);if(!r)throw uerr(T('ما گدرت ألگي هاي الغاية.','I could not find this limit.'));const w=r.s==='DNE'?T('\\text{غير موجودة}','\\text{does not exist}'):full(r);
  answer(o,`\\lim_{${name(x)}\\to ${tx(a)}} ${tx(f,f.t==='+'?1:0)} = ${w}`);return {kind:T('غاية','Limit'),steps:o,ans:r.s==='DNE'?'':str(r)}}
 // differential equation: dy/dx = ...
 {const w=s.match(/^\s*d(\^?2)?\s*\/\s*d(theta|[a-z])(?:\^?2)?\s*\(?\s*([a-z])\s*\)?\s*=(.+)$/i),u=s.match(/^\s*d(\^?2)?\s*([a-z])\s*\/\s*d(theta|[a-z])(?:\^?2)?\s*=(.+)$/i),z=w?[w[1],w[2],w[3],w[4]]:u&&[u[1],u[3],u[2],u[4]];
  if(z&&z[3].trim()&&z[1]!==z[2]){calc();return ode(z[2],z[1],S(parse(z[3])),z[0]?2:1,o)}}
 // derivative
 const dm=s.match(/^\s*d(\^?2)?\s*\/\s*d([a-z])(\^?2)?\s*/),pm=/^(.*?)\s*('{1,2})$/.exec(s);
 if(dm||pm||word("اشتق|مشتقة|المشتقة|derivative|diff|differentiate").test(s)){calc();
  let e=pm?pm[1]:strip(dm?s.slice(dm[0].length):s,['المشتقة','مشتقة','اشتق','derivative of','derivative','differentiate','diff','بالنسبة\\s*(ل|الى|إلى)?\\s*[a-z]\\b','with respect to [a-z]','wrt [a-z]','\\bof\\b']);if(/=/.test(e))e=cut(e)[dm&&!/^\s*[a-z]\s*=/i.test(e)?0:1];
  const f=parse(e),x=dm?dm[2]:pickVar(f,s),n=dm&&dm[1]||pm&&pm[2].length>1?2:1;let y=S(f);if(tx(y)!==tx(f))o.push(st(T('نرتّب الدالة:','Tidy the function:'),`${tx(f)} = ${tx(y)}`));
  for(let i=0;i<n;i++){if(i)o.push(st(T('نشتق مرة ثانية:','Differentiate again:'),ddx(x,y)));y=tidy(dv(y,x,o),x)}
  numCheck(f,y,x,n);answer(o,`\\frac{d${n>1?'^2':''}}{d${name(x)}${n>1?'^2':''}}\\left(${tx(f)}\\right) = ${tx(y)}`);return {kind:T('مشتقة','Derivative'),steps:o,ans:str(y)}}
 // integral
 if(/∫/.test(s)||word('كامل|تكامل|integrate|integral|int').test(s)||/^int/.test(s)){calc();let a=null,b=null;
  m=s.match(/(?:من|from)\s*([^\s]+)\s*(?:الى|إلى|لـ|to)\s*([^\s]+)/i);if(m){a=m[1];b=m[2];s=s.replace(m[0],' ')}
  else if(m=s.match(/∫\s*\[([^;\]]+);([^\]]+)\]/)){a=m[1];b=m[2];s=s.replace(m[0],'∫')}
  const x1=(s.match(/\bd(theta|[a-z])\s*$/)||s.match(/[\d)\s]d(theta|[a-z])\s*$/)||s.match(/d(theta|[a-z])\s*$/)||[])[1];let e=strip(s,['∫','تكامل','كامل','integrate','integral of','integral','\\bint\\b','بالنسبة\\s*(ل|الى|إلى)?\\s*[a-z]\\b']);if(x1)e=e.replace(/d(theta|[a-z])\s*$/,'').trim();
  const f=parse(e||'1'),x=x1||pickVar(f,s),fs=S(f),lt=a?`_{${tx(S(parse(a)))}}^{${tx(S(parse(b)))}}`:'',head=`\\int${lt} ${tx(f,f.t==='+'?1:0)}\\,d${name(x)}`;if(tx(fs)!==tx(f))o.push(st(T('نبسّط الدالة:','Simplify the function:'),`${tx(f)} = ${tx(fs)}`));
  let y=null;const o1=[];try{y=I(fs,x,o1)}catch(z){if(z.user)throw z}
  if(y&&!vfy(fs,y,x))y=null;
  if(!y&&window.nerdamer){try{const w=S(parse(nerdamer(`integrate(${str(fs)},${x})`).toString().replace(/\blog\(/g,'ln(')));if(!/integrate/.test(key(w))&&vfy(fs,w,x)){y=w;o1.length=0;o1.push(st(T('نجد الدالة الأصلية (متحقَّق منها بالاشتقاق):','Find the antiderivative (checked by differentiating it):'),`${int(fs,x)} = ${tx(y)}`))}}catch(z){}}
  if(y)o.push(...o1);
  if(!a){if(!y)throw uerr(T('هذا التكامل ما إله حل بدوال معروفة، أو صعب عليّ. جرّب تكامل محدد (من … إلى …) حتى أحسبه عددياً.','This integral has no simple closed form, or is too hard for me. Add limits (from … to …) and I will work it out numerically.'));
   answer(o,`${head} = ${tx(y)} + C`);return {kind:T('تكامل','Integral'),steps:o,ans:str(y)}}
  const A0=S(parse(a)),B0=S(parse(b)),na=N(A0),nb=N(B0),g=v=>N(fs,{[x]:v});
  const sy=[...new Set([...vars(fs),...vars(A0),...vars(B0)])].filter(v=>v!==x);
  if(sy.length){const bad=()=>uerr(T('ما گدرت أحسب هذا التكامل بالرموز. انطي الرموز قيم وجرّب.','I could not work out this integral with symbols. Give the symbols values and try again.'));if(!y||A0.s==='inf'||B0.s==='inf')throw bad();
   const t={};sy.forEach((v,i)=>{t[v]=1.37+.41*i});const Fb=S(put(y,x,B0)),Fa=S(put(y,x,A0)),r=X(sub(Fb,Fa)),p=N(A0,t),q=N(B0,t),h=v=>N(fs,{...t,[x]:v}),w=quad(h,p,q),z=N(r,t); // checked with sample values for the symbols
   for(let i=0;i<=400;i++)if(!isFinite(h(p+(q-p)*i/400)))throw bad();if(!isFinite(z)||!(Math.abs(w-z)<1e-3*Math.max(1,Math.abs(w))))throw bad();
   o.push(st(T('نعوّض الحدود، الأعلى ناقص الأسفل:','Apply the limits, upper minus lower:'),`\\left[${tx(y)}\\right]${lt} = \\left(${tx(Fb)}\\right) - \\left(${tx(Fa)}\\right)`));answer(o,`${head} = ${tx(r)}`);return {kind:T('تكامل محدد','Definite integral'),steps:o,ans:str(r)}}
  if(isFinite(na)&&isFinite(nb)){for(let i=0;i<=400;i++){const v=na+(nb-na)*i/400;if(!isFinite(g(v))&&i&&i<400||Math.abs(g(v))>1e9)throw uerr(T('الدالة غير معرّفة داخل حدود التكامل، فالتكامل ما يتقارب بشكل عادي.','The function is undefined inside the limits, so this is not an ordinary integral.'))}}
  if(y){let Fa=null,Fb=null,o2=[];const at=(p)=>{if(isFinite(N(p)))return S(put(y,x,p));return lim(y,x,p,[],0)};Fb=at(B0);Fa=at(A0);
   if(Fa&&Fb&&isFinite(N(Fa))&&isFinite(N(Fb))){o.push(st(T('نعوّض الحدود، الأعلى ناقص الأسفل:','Apply the limits, upper minus lower:'),`\\left[${tx(y)}\\right]${lt} = \\left(${tx(Fb)}\\right) - \\left(${tx(Fa)}\\right)`));const r=X(sub(Fb,Fa));
    const chk=isFinite(na)&&isFinite(nb)?quad(g,na+(isFinite(g(na))?0:1e-9),nb-(isFinite(g(nb))?0:1e-9)):N(r);if(Math.abs(chk-N(r))<1e-3*Math.max(1,Math.abs(chk))){answer(o,`${head} = ${full(r)}`);return {kind:T('تكامل محدد','Definite integral'),steps:o,ans:str(r)}}o.pop()}
   else if(Fb&&Fa&&(!isFinite(N(Fb))||!isFinite(N(Fa)))){answer(o,`${head} = \\infty\\quad ${T('\\text{(يتباعد)}','\\text{(diverges)}')}`);return {kind:T('تكامل محدد','Definite integral'),steps:o,ans:''}}}
  if(!isFinite(na)||!isFinite(nb))throw uerr(T('ما گدرت أحسب هذا التكامل لحد اللانهاية.','I could not work out this integral to infinity.'));
  const v=quad(g,na,nb);if(!isFinite(v))throw uerr(T('ما گدرت أحسب هذا التكامل.','I could not work out this integral.'));o.push(st(T('ماكو صيغة بسيطة للدالة الأصلية، فنحسبه عددياً بطريقة سمبسون:','There is no simple antiderivative, so compute it numerically with Simpson’s rule:'),`${head} \\approx ${num(v,8)}`));answer(o,`${head} \\approx ${num(v,8)}`);return {kind:T('تكامل محدد (عددي)','Definite integral (numerical)'),steps:o,ans:String(v)}}
 // simplify, factor, expand
 if(word('بسط|بسّط|تبسيط|simplify').test(s)){const f=parse(strip(s,['بسّط','بسط','تبسيط','simplify']));return simp(f,o)}
 if(word('حلل|حلّل|تحليل|factor').test(s)){const f=parse(strip(s,['حلّل','حلل','تحليل','factor'])),x=pickVar(f),c=poly(f,x);if(!nums(c))throw uerr(T('أحلل كثيرات الحدود بمتغير واحد فقط.','I can only factor polynomials in one variable.'));
  if(tx(X(f))!==tx(f))o.push(st(T('نرتّب الحدود:','Arrange the terms:'),tx(X(f))));const y=factored(f,x);const rs=factorPoly(c).roots;if(rs.length)o.push(st(T('ندوّر على القيم اللي تخلي المقدار صفر:','Look for values that make it zero:'),uniq(rs).map(r=>`${name(x)} = ${tx(r)}`).join(',\\quad ')),st(T('كل قيمة r تعطي عامل (x − r):','Each value r gives a factor (x − r):'),tx(y)));
  answer(o,y?`${tx(f)} = ${tx(y)}`:`${tx(f)}\\quad ${T('\\text{ما يتحلل بأعداد نسبية}','\\text{does not factor over the rationals}')}`);return {kind:T('تحليل','Factor'),steps:o,ans:str(y||f)}}
 if(word('فك|افتح|expand').test(s)){const f=parse(strip(s,['فك','افتح','expand'])),y=X(f);answer(o,`${tx(f)} = ${tx(y)}`);o.unshift(st(T('نضرب كل حد بكل حد ونجمع الحدود المتشابهة:','Multiply every term by every term and collect like terms:'),tx(y)));return {kind:T('فك الأقواس','Expand'),steps:o,ans:str(y)}}
 // inequality
 if(m=s.match(/<=|>=|<|>/)){const e=strip(s,['حل المتباينة','حل','جد','solve']),i=e.indexOf(m[0]),L=parse(e.slice(0,i)),R=parse(e.slice(i+m[0].length)),x=pickVar(A(L,R));const w=inequality(L,m[0],R,x,o);answer(o,w);return {kind:T('متباينة','Inequality'),steps:o,ans:''}}
 // equations
 if(/=/.test(s)){
  const asked=word('حل|solve|جد|find').test(s),e=strip(s,['حل المعادلات','حل المعادلة','حل','جد قيمة','جد','solve','find','بالنسبة\\s*(ل|الى|إلى)?\\s*[a-z]\\b','\\bfor [a-z]\\b']),L=e.split(/[,;\n]|\s+و\s+|\s+and\s+/).map(x=>x.trim()).filter(Boolean);
  if(L.length===1&&/=\s*$/.test(L[0]))return calcNum(L[0].replace(/=\s*$/,''),o);
  const as={},laws=[];for(const p of L){const a=p.match(new RegExp('^\\s*([A-Za-z]\\w*)\\s*=\\s*([-+*/^().\\d\\s]*(?:pi|e)?[-+*/^().\\d\\s]*?)\\s*(?:'+UNITS+')?\\s*$'));if(a&&/\d|pi/.test(a[2])&&!(a[1] in as)&&lex(a[1]).length===1)as[a[1]]=a[2];else laws.push(p)}
  const pe=p=>{const c=cut(p);if(c.length!==2)throw uerr(T('كل معادلة لازم بيها علامة = وحدة.','Each equation needs exactly one = sign.'));return c.map(parse)};
  if(laws.length===1){const [l,r]=pe(laws[0]),vs=[...vars(A(l,r))],ks=Object.keys(as);
   if(ks.length&&L.length>1)return law(l,r,as,vs,o);
   if(!ks.length&&vs.length>=2){const w=s.match(/(?:بالنسبة\s*(?:ل|الى|إلى)?|\bfor|جد|find)\s*([a-z])\b/i);if(!w&&!asked)return {kind:T('قانون','Law'),form:{L:cut(laws[0])[0],R:cut(laws[0])[1],vars:vs},steps:[st(T('القانون:','Law:'),eq(l,r))],ans:''};
    const x=w&&vs.includes(w[1])?w[1]:pickVar(A(l,r)),z=solveEq(l,r,x,o);if(!z)throw uerr(T('ما گدرت أعزل هذا المتغير.','I could not isolate this variable.'));answer(o,solText(z,x));return {kind:T('معادلة','Equation'),steps:o,ans:solPlain(z,x)}}
   const x=vs[0]||'x',z=solveEq(l,r,x,o);if(!z)throw uerr(T('ما لگيت حل حقيقي لهاي المعادلة.','I found no real solution for this equation.'));if(!z.cx)check(l,r,x,z,o);answer(o,solText(z,x)+(Array.isArray(z)&&z.some(v=>has(v,'k'))?T(',\\quad k \\in \\mathbb{Z}',',\\quad k \\in \\mathbb{Z}'):''));return {kind:T('معادلة','Equation'),steps:o,ans:solPlain(z,x)}}
  if(!laws.length&&L.length===1){const [l,r]=pe(L[0]),x=[...vars(l)][0],z=S(r);if(tx(z)!==tx(r)||!x)arith(r,o);answer(o,`${name(x)} = ${full(z)}`);return {kind:T('حساب','Calculation'),steps:o,ans:str(z)}}
  const ps=L.map(pe),r=system(ps,o);if(!r.sols)return {kind:T('منظومة معادلات','System of equations'),steps:o,ans:''};
  const ok=r.sols.filter(z=>ps.every(([l,q])=>{const env=Object.fromEntries(Object.entries(z).map(([k,v])=>[k,N(v,{k:0})]));return Math.abs(N(l,env)-N(q,env))<1e-6*Math.max(1,Math.abs(N(q,env)))}));
  if(ok.length)o.push(st(T('التحقق: القيم تحقق كل المعادلات.','Check: these values satisfy every equation.'),'\\checkmark'));
  answer(o,ok.length?ok.map(z=>r.vs.map(v=>`${name(v)} = ${tx(z[v])}${approx(z[v])}`).join(',\\quad ')).join('\\\\ '):T('\\text{ماكو حل حقيقي}','\\text{no real solution}'));return {kind:T('منظومة معادلات','System of equations'),steps:o,ans:ok.length?r.vs.map(v=>v+'='+str(ok[0][v])).join(', '):''}}
 return calcNum(strip(s,['احسب','calculate','compute']),o)}
const vfy=(f,F1,x)=>{let n=0,d;try{d=D(F1,x)}catch(e){return false}const o={};[...vars(f)].filter(v=>v!==x).forEach((v,i)=>{o[v]=1.37+.41*i});for(const v of [.37,.83,1.71,2.63,-.59,-1.3,4.7,.12]){const a=N(f,{...o,[x]:v}),b=N(d,{...o,[x]:v});if(isFinite(a)&&isFinite(b)){if(Math.abs(a-b)>1e-6*Math.max(1,Math.abs(a)))return false;n++}}return n>0};
function numCheck(f,d,x,n){for(const v of [.41,1.27,2.3]){const h=1e-4,g=u=>N(f,{[x]:u}),a=n>1?(g(v+h)-2*g(v)+g(v-h))/h/h:(g(v+h)-g(v-h))/2/h,b=N(d,{[x]:v});if([a,b].every(isFinite)&&Math.abs(a-b)>1e-2*Math.max(1,Math.abs(a)))throw new Error('derivative check failed')}}
function tidy(e,x){const c=[S(e),cancel(e,x)];try{c.push(X(e))}catch(z){}try{const [n,d]=frac(e);if(!isv(d,1))c.push(div(X(n),d));const f=factored(e,x);if(f)c.push(f)}catch(z){}return c.sort((a,b)=>tx(a).length-tx(b).length)[0]}
function simp(f,o){const x=pickVar(f),c=[S(f)];const w=vars(f).size;if(w===1){const [n,d]=frac(f),y=cancel(f,x);if(key(y)!==key(S(f))){const a=factored(n,x),b=factored(d,x);if(a||b)o.push(st(T('نحلل البسط والمقام:','Factor the top and bottom:'),`\\frac{${tx(a||n)}}{${tx(b||d)}}`));o.push(st(T('نختصر العامل المشترك:','Cancel the common factor:'),tx(y)))}c.push(y)}
 try{const y=X(f);c.push(y);if(tx(y)!==tx(f)&&!o.length)o.push(st(T('نفتح الأقواس ونجمع الحدود المتشابهة:','Expand and collect like terms:'),tx(y)))}catch(z){}
 const y=c.sort((a,b)=>tx(a).length-tx(b).length)[0];answer(o,`${tx(f)} = ${full(y)}`);return {kind:T('تبسيط','Simplify'),steps:o,ans:str(y)}}
function law(l,r,as,vs,o){const u=vs.filter(v=>!(v in as));if(u.length!==1)throw uerr(u.length?T('باقي أكثر من مجهول: '+u.join(' ، ')+'. انطيني قيمهم إلا واحد.','More than one unknown: '+u.join(', ')+'. Give all their values except one.'):T('كل المتغيرات إلها قيم، شيل قيمة اللي تريد تحسبه.','Every variable has a value. Remove the value of the one you want to find.'));
 const x=u[0],vals=Object.entries(as).filter(([k])=>vs.includes(k)).map(([k,v])=>[k,parse(v)]);o.push(st(T('القانون:','Law:'),eq(l,r)),st(T('المعطيات:','Given:'),vals.map(([k,v])=>`${name(k)} = ${tx(v)}`).join(',\\quad ')));
 const o1=[];let z=null;
 let L=l,R=r;for(const [k,v] of vals){L=put(L,k,v);R=put(R,k,v)}o.push(st(T('نعوّض القيم بالقانون:','Substitute the values:'),eq(L,R)));
 z=solveEq(L,R,x,o1);if(!Array.isArray(z)||!z.length||z.cx)throw uerr(T('ما لگيت قيمة حقيقية لـ '+x+' بهاي القيم.','No real value of '+x+' fits these values.'));o.push(...o1);
 z=z.map(v=>S(put(v,'k',Z)));if(z.length>1&&z.some(v=>N(v)>0)){const p=z.filter(v=>N(v)>0);if(p.length<z.length)o.push(st(T('الكميات الهندسية موجبة، فنأخذ القيمة الموجبة:','Physical quantities are positive, so take the positive value:'),p.map(v=>`${name(x)} = ${tx(v)}`).join(',\\quad ')));z=p}
 if(DEG&&/sin|cos|tan/.test(key(A(l,r))))o.push(st(T('الزوايا محسوبة بالدرجات (DEG).','Angles are in degrees (DEG).'),''));
 answer(o,z.map(v=>DEC&&!isN(v)?`${name(x)} \\approx ${num(N(v))}`:`${name(x)} = ${full(v)}`).join(',\\quad '));return {kind:T('قانون','Law'),steps:o,ans:DEC||!isN(z[0])?String(+N(z[0]).toPrecision(12)):str(z[0])}}
/* plain numbers, and units through math.js */
const UN=new RegExp('(?:^|[\\d\\s)*/])(?:kN|MN|N|MPa|kPa|GPa|Pa|km|cm|mm|m|m2|m3|kg|g|ton|s|sec|min|h|hour|kJ|J|kW|W|L|inch|in|ft|lb|deg|rad|psi|bar)(?=$|[\\s^*/)\\d])');
function units(s,o){ // 5 kN / (20 mm * 30 mm) to MPa
 if(!window.math||!(/\bto\b/.test(s)||UN.test(s)&&/\d/.test(s)))return null;let v;const src=s.replace(/\bton\b/g,'tonne');try{v=math.evaluate(src)}catch(e){return null}if(!v||!v.units)return null;
 const [a,to]=src.split(/\bto\b/),f=u=>math.format(u,{precision:7}).replace('(kg m) / s^2','N').replace('kg / (m s^2)','Pa').replace('(kg m^2) / s^2','N m').replace('(kg m^2) / s^3','W').replace('kg / s^2','N / m'),un=t=>t.replace(/([\d.]+)e([-+]?\d+)/,'$1 × 10^$2'),L=t=>{const m=un(t).match(/^(-?[\d.]+)( × 10\^([-+]?\d+))?\s*(.*)$/);return m?`${m[1]}${m[3]?`\\times10^{${+m[3]}}`:''}\\ \\mathrm{${unitTex(m[4])}}`:`\\text{${t}}`};
 const found=[...new Set((a.match(/[\d.]+\s*[A-Za-z]+(?:\^\d)?/g)||[]).map(x=>x.trim()))];const conv=[];for(const w of found){try{const u=math.evaluate(w);if(u&&u.units){const b=u.toSI?u.toSI():u,t=f(b);if(L(t)!==L(f(u)))conv.push(`${L(f(u))} = ${L(t)}`)}}catch(e){}}
 o.push(st(T('السؤال:','Question:'),math.parse(a).toTex()));if(conv.length)o.push(st(T('نحوّل كل كمية إلى وحدات SI الأساسية:','Convert each quantity to base SI units:'),conv.join('\\\\ ')));
 if(/[-+*/(]/.test(a.trim().slice(1))){const b=math.evaluate(a);if(b.units){o.push(st(T('نحسب:','Work it out:'),L(f(b.toSI?b.toSI():b))))}}
 if(to){const one=math.evaluate('1 '+to.trim()),b=one.toSI?one.toSI():one;if(L(f(b))!==L(f(one)))o.push(st(T('معامل التحويل:','Conversion factor:'),`${L(f(one))} = ${L(f(b))}`))}
 answer(o,L(f(v)));return {kind:T('حساب بالوحدات','Calculation with units'),steps:o,ans:f(v)}}
const unitTex=u=>u.replace(/\^(-?\d+)/g,'^{$1}').replace(/\s*\*\s*/g,'\\cdot ').replace(/\s*\/\s*/g,'/').replace(/\s+/g,'\\,');
function calcNum(s,o){
 const u=units(s,o);if(u)return u;const f=parse(s);if(vars(f).size)return simp(f,o);
 const kind=T('حساب','Calculation')+(/sin|cos|tan/.test(key(f))?DEG?T(' (درجات)',' (degrees)'):T(' (راديان)',' (radians)'):'');
 let y;const o1=[];try{y=arith(f,o1)}catch(e){if(e.user)throw e;y=null}
 const v=N(f);if(!y||!isFinite(v)){if(!isFinite(v))throw uerr(T('النتيجة غير معرّفة بالأعداد الحقيقية.','The result is not defined in the real numbers.'));answer(o,`${tx(f)} = ${num(v,10)}`);return {kind,steps:o,ans:String(+v.toPrecision(12))}}
 if(o1.length&&o1.at(-1).m===tx(y)&&o1.length===1&&tx(f).length<14)o1.pop();o.push(...o1);
 answer(o,`${tx(f)} = ${ENG&&isN(y)?num(v):full(y)}`);return {kind,steps:o,ans:DEC?String(+v.toPrecision(12)):str(y)}}
window.EOMSOLVE={solve,parse,tx,norm,num};
})();
