/* Civil Engineer handwriting reader: pen or finger strokes -> a maths expression.
   Runs fully on the device: a small neural network (lib/hw-model.bin) reads each symbol,
   then the layout code below works out fractions, powers, roots, limits and lines. */
(function(){
let W=null,CL=null,JUNK=0,REL=null,LM=null,TO=null;const S=32;

/* ---------- network ---------- */
function setModel(buf){
 const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));let p=4+n;W={};
 for(const [k,shape] of h.t){const c=shape[0],m=shape.slice(1).reduce((a,b)=>a*b,1),sc=new Float32Array(buf.slice(p,p+4*c));p+=4*c;const q=new Int8Array(buf,p,c*m);p+=c*m;const f=new Float32Array(c*m);for(let i=0;i<c;i++)for(let j=0;j<m;j++)f[i*m+j]=q[i*m+j]*sc[i];const b=new Float32Array(buf.slice(p,p+4*c));p+=4*c;W[k]={f,b,shape}}
 CL=h.classes;JUNK=CL.length;REL=h.rel;LM=h.lm;TO=CL.map(c=>CL.indexOf(SAME[c]||c))}
async function load(url){if(!W){const r=await fetch(url);if(!r.ok)throw new Error('model '+r.status);setModel(await r.arrayBuffer())}}
function conv(x,ci,n,w,k,st,pd){ // only visits non-zero inputs, most of the grid is empty
 const co=w.shape[0],m=Math.floor((n+2*pd-k)/st)+1,o=new Float32Array(co*m*m),F=w.f;
 for(let c=0;c<ci;c++)for(let y=0;y<n;y++)for(let i=0;i<n;i++){const v=x[(c*n+y)*n+i];if(!v)continue;
  for(let ky=0;ky<k;ky++){const Y=y+pd-ky;if(Y<0||Y%st)continue;const oy=Y/st;if(oy>=m)continue;for(let kx=0;kx<k;kx++){const X=i+pd-kx;if(X<0||X%st)continue;const ox=X/st;if(ox>=m)continue;
   let a=(c*k+ky)*k+kx;const d=oy*m+ox,s=ci*k*k,t=m*m;for(let q=0;q<co;q++)o[q*t+d]+=v*F[a+q*s]}}}
 for(let q=0,j=0;q<co;q++)for(let z=0;z<m*m;z++,j++){const v=o[j]+w.b[q];o[j]=v>0?v:0}
 return [o,co,m]}
function pool(x,c,n){const m=n/2,o=new Float32Array(c*m*m);for(let q=0;q<c;q++)for(let y=0;y<m;y++)for(let i=0;i<m;i++){const a=(q*n+2*y)*n+2*i;o[(q*m+y)*m+i]=Math.max(x[a],x[a+1],x[a+n],x[a+n+1])}return o}
function net(F,Z){
 let [a,c,n]=conv(F,5,S,W.c1,5,2,2);[a,c,n]=conv(a,c,n,W.c2,3,1,1);a=pool(a,c,n);n/=2;[a,c,n]=conv(a,c,n,W.c3,3,1,1);a=pool(a,c,n);
 const f=W.f1,h=f.shape[0],m=f.shape[1],y=f.b.slice();for(let j=0;j<m;j++){const v=j<a.length?a[j]:Z[j-a.length];if(v)for(let i=0;i<h;i++)y[i]+=v*f.f[i*m+j]}
 const g=W.f2,k=g.shape[0],o=new Float32Array(k);for(let i=0;i<k;i++){let s=g.b[i];for(let j=0;j<h;j++)if(y[j]>0)s+=y[j]*g.f[i*h+j];o[i]=s}
 let mx=-1e9,z=0;for(const v of o)mx=Math.max(mx,v);for(const v of o)z+=Math.exp(v-mx);const l=mx+Math.log(z);return o.map(v=>v-l)}
function raster(strokes,ctx){ // same picture the network was trained on: ink + 4 direction maps
 const F=new Float32Array(5*S*S);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of strokes)for(const [x,y] of s){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const w=x1-x0,h=y1-y0,m=Math.max(w,h,1e-6),sc=(S-7)/m,ox=(S-1-w*sc)/2,oy=(S-1-h*sc)/2;
 for(const s of strokes){const q=[];let px=(s[0][0]-x0)*sc+ox,py=(s[0][1]-y0)*sc+oy,acc=0;q.push([px,py]);
  for(let i=1;i<s.length;i++){const nx=(s[i][0]-x0)*sc+ox,ny=(s[i][1]-y0)*sc+oy;let d=Math.hypot(nx-px,ny-py);while(acc+d>=.5&&q.length<3999){const t=(.5-acc)/d;px+=(nx-px)*t;py+=(ny-py)*t;q.push([px,py]);d=Math.hypot(nx-px,ny-py);acc=0}acc+=d;px=nx;py=ny}
  const k=q.length;for(let i=0;i<k;i++){const a=q[Math.max(0,i-3)],b=q[Math.min(k-1,i+3)],u=b[0]-a[0],v=b[1]-a[1],r=u*u+v*v+1e-6,c2=(u*u-v*v)/r,s2=2*u*v/r,V=[1,Math.max(c2,0),Math.max(-c2,0),Math.max(s2,0),Math.max(-s2,0)],ix=Math.floor(q[i][0]),iy=Math.floor(q[i][1]),fx=q[i][0]-ix,fy=q[i][1]-iy;
   for(let e=0;e<4;e++){const X=ix+(e&1),Y=iy+(e>>1);if(X<0||Y<0||X>=S||Y>=S)continue;const g=(e&1?fx:1-fx)*(e>>1?fy:1-fy);for(let c=0;c<5;c++)F[(c*S+Y)*S+X]+=V[c]*g}}}
 for(let i=0;i<F.length;i++)F[i]=Math.min(F[i],2)/2;
 const l=Math.log2(m/ctx+1e-3);return [F,[(w-h)/m,Math.max(-4,Math.min(3,l))/3,Math.min(strokes.length,5)/5]]}

/* ---------- strokes -> symbols ---------- */
const box=ss=>{let b=[1e9,1e9,-1e9,-1e9];for(const s of ss)for(const [x,y] of s)b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)];return b};
const join=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
const gap=(a,b)=>Math.max(0,Math.max(a[0],b[0])-Math.min(a[2],b[2]))+Math.max(0,Math.max(a[1],b[1])-Math.min(a[3],b[3]));
const cx=b=>(b[0]+b[2])/2,cy=b=>(b[1]+b[3])/2,ht=b=>b[3]-b[1],wd=b=>b[2]-b[0];
// letters a student rarely needs are allowed, but digits, x, y and the common signs win a close call
const PRI={x:1.2,y:.7,'+':.7,'-':.5,'=':1,'(':.6,')':.6,'\\sqrt':.5,'\\int':.4,',':-.6,'*':-1,'!':-1.2,'\\prime':-1.5,'\\{':-2,'\\}':-2,'|':-.6,'\\epsilon':-1.2,'\\tau':-1,'\\gamma':-1,'\\partial':-.8,'\\delta':-.5,'\\mu':-.5,'\\rho':-.7,'\\phi':-.5,'\\%':-.8,'[':-.6,']':-.6,'\\sum':-.8,q:-.7,l:-.4,j:-.5};
const prior=c=>PRI[c]??(/^\d$/.test(c)?.9:/^[A-Z]$/.test(c)?-.8:0);
// written the same way, so read as one symbol; the line around it decides later
const SAME={X:'x',C:'c',S:'s',K:'k',V:'v',Z:'z',W:'w',U:'u',l:'1','|':'1',I:'1'};
// not part of any question the calculator solves, and easily taken for 0, d, 2 or a bracket
const BAN=new Set(['\\partial','\\{','\\}','\\epsilon']);
const merge=lp=>{const o=lp.slice();let u=0;for(let i=0;i<JUNK;i++)if(BAN.has(CL[i]))u+=Math.exp(o[i]);const up=-Math.log(Math.max(1-u,.02));for(let i=0;i<=JUNK;i++)o[i]=i<JUNK&&BAN.has(CL[i])?-30:o[i]+up;lp=o.slice();for(let i=0;i<JUNK;i++){const j=TO[i];if(j!==i)o[j]=Math.log(Math.exp(o[j])+Math.exp(lp[i]))}return o};
let cache=new Map();
const sig=s=>s.length+':'+s[0][0]+','+s[0][1]+','+s[s.length-1][0]+','+s[s.length-1][1]; // a stroke keeps its reading while others are added or erased
function read(ink,ids,sc){if(cache.size>6000)cache=new Map();const k=ids.map(i=>sig(ink[i])).join(';')+'|'+Math.round(Math.log2(sc)*8);let r=cache.get(k);if(!r){const [F,Z]=raster(ids.map(i=>ink[i]),sc);r=merge(net(F,Z));const b=box(ids.map(i=>ink[i])),z=Math.max(wd(b),ht(b))/sc,d=CL.indexOf('.'),m=CL.indexOf(','),dash=z>.07&&wd(b)>2.2*ht(b);if(dash){r[d]-=2;r[m]-=1}else if(z<.17){r[d]=Math.max(r[d]+2.5,-1);r[m]+=1}else if(z>.45){r[d]-=3;r[m]-=1}cache.set(k,r)}return r}
const top=(lp,n=1)=>{const o=[];for(let i=0;i<JUNK;i++)if(TO[i]===i)o.push([i,lp[i]+prior(CL[i])*.6]);o.sort((a,b)=>b[1]-a[1]);return n===1?o[0]:o.slice(0,n)};
function segment(ink){
 const n=ink.length,B=ink.map(s=>box([s])),d=B.map(b=>Math.max(wd(b),ht(b))).filter(v=>v>0).sort((a,b)=>a-b);
 const big=d.filter(v=>v>d[d.length-1]*.12),sc=big.length?(big[(big.length-1)>>1]+big[big.length>>1])/2:1;
 // a late stroke (the dot of an i, the bar of a t) goes back next to the symbol it belongs to
 const ord=[];for(let j=0;j<n;j++){let best=null;
  for(let i=0;i<ord.length-1;i++){const o=ord[i];if(gap(B[o],B[j])>.25*sc)continue;const p=top(read(ink,[o,j],sc)),q=read(ink,[o,j],sc)[JUNK];if(q>-1.2)continue;const alone=top(read(ink,[o],sc))[1]+top(read(ink,[j],sc))[1];const v=2*p[1]-alone;if(p[1]>-.7&&v>.3&&(!best||v>best[1]))best=[i,v]}
  best?ord.splice(best[0]+1,0,j):ord.push(j)}
 const V=[0],from=[null];for(let e=1;e<=n;e++){V[e]=-1e9;for(let k=1;k<=4&&k<=e;k++){const g=ord.slice(e-k,e);if(k>1){let ok=1;for(let a=1;a<k&&ok;a++)ok=Math.min(...g.slice(0,a).map(b=>gap(B[g[a]],B[b])))<=.9*sc;if(!ok)continue}
   const lp=read(ink,g,sc),v=V[e-k]+k*Math.max(top(lp)[1],-9)-.05;if(v>V[e]){V[e]=v;from[e]=[e-k,g,lp]}}}
 const out=[];for(let e=n;e>0;e=from[e][0])out.unshift({ids:from[e][1],b:box(from[e][1].map(i=>ink[i])),lp:from[e][2]});
 for(let k=0;k<out.length;k++){const q=out[k];if(q.ids.length>1||Math.max(wd(q.b),ht(q.b))>.3*sc||CL[top(q.lp)[0]]==='-')continue;
  const o=out.find(v=>v!==q&&v.ids.length===1&&/^[1,)(/2r]$/.test(CL[top(v.lp)[0]])&&ht(v.b)<1.1*sc&&q.b[3]<v.b[1]+.1*sc&&v.b[1]-q.b[3]<.6*sc&&Math.abs(cx(q.b)-cx(v.b))<.3*sc+wd(v.b)/2);
  if(o){o.ids=o.ids.concat(q.ids);o.lp=o.lp.slice();o.lp[CL.indexOf('i')]=.3;o.b=join(o.b,q.b);out.splice(k--,1)}}
 for(const s of out){const t=top(s.lp,14);s.c=CL[t[0][0]];s.alts=t.map(([i])=>CL[i]);s.p=c=>{const i=CL.indexOf(c);return i<0?-9:s.lp[i]+prior(c)*.6}}
 return {syms:out,sc}}

/* ---------- symbols -> structure ---------- */
const ASC=new Set([...'0123456789bdfhkltABCDEFGHIJKLMNPQRSTUVWXYZ()[]|/!','\\delta','\\lambda','\\theta','\\beta','\\Delta','\\{','\\}','\\%','\\partial']),DESC=new Set([...'gpqyj','\\mu','\\rho','\\phi','\\gamma']),TALL=new Set(['\\int','\\sum','\\sqrt']),OP=new Set([...'+-=<>*.,','\\pm','\\div','\\le','\\ge','\\ne','\\rightarrow','\\prime','\\infty']);
const typ=c=>ASC.has(c)?0:DESC.has(c)?1:TALL.has(c)?2:OP.has(c)?3:4
function rel(a,ta,b,tb){ // [same line, superscript, subscript]
 const ha=Math.max(ht(a),1e-3),s=Math.max(ha,.5*wd(a)),c=v=>Math.max(-3,Math.min(3,v)),x=[c((cy(b)-cy(a))/s),c((b[3]-a[3])/s),c((b[1]-a[1])/s),c((b[3]-a[1])/s),c((b[1]-a[3])/s),c(Math.log2(Math.max(ht(b),.3*wd(b),1e-3)/s)),c((b[0]-a[2])/s)];
 for(let k=0;k<5;k++)x.push(+(ta===k));for(let k=0;k<5;k++)x.push(+(tb===k));
 const [w1,b1,w2,b2]=REL,h=b1.length,y=[...b2];for(let i=0;i<h;i++){let v=b1[i];for(let j=0;j<17;j++)v+=w1[i*17+j]*x[j];if(v>0)for(let k=0;k<3;k++)y[k]+=v*w2[k*h+i]}
 const m=Math.max(...y),z=y.map(v=>Math.exp(v-m)),t=z[0]+z[1]+z[2];return z.map(v=>v/t)}
/* nodes: {k:'s',c,s,b} symbol, {k:'frac',n,d}, {k:'sqrt',x,i}, {k:'big',c,lo,hi}, {k:'lim',x}; any node can have .sup and .sub (lists) */
const is=(n,c)=>n.c===c&&(!n.k||n.k==='s');
function halves(t,N,em){ // what is above and below a horizontal bar, or null when it is just a minus
 const b=t.b,w=wd(b),m=.12*w+.05*em,In=n=>n!==t&&cx(n.b)>b[0]-m&&cx(n.b)<b[2]+m&&n.b[0]>b[0]-.35*w-.15*em&&n.b[2]<b[2]+.35*w+.15*em,up=N.filter(n=>In(n)&&cy(n.b)<cy(b)),dn=N.filter(n=>In(n)&&cy(n.b)>cy(b));
 const side=sg=>N.some(n=>n!==t&&!is(n,'\\sqrt')&&n.b[1]<b[1]+.1*em&&n.b[3]>b[1]-.1*em&&(sg>0?n.b[0]>=b[2]-.1*em&&n.b[0]-b[2]<1.2*em:n.b[2]<=b[0]+.1*em&&b[0]-n.b[2]<1.2*em)),far=(w>1.1*em||!side(1)||!side(-1)?1.5:.6)*em;
 if(up.some(n=>is(n,'\\int')&&ht(n.b)>1.5*em)&&w<em)return null;
 // follow each side only as far as it stays connected, so another line of work is not swallowed
 const grow=(l,sg)=>{const s=l.slice().sort((p,q)=>sg*(sg>0?p.b[1]-q.b[1]:p.b[3]-q.b[3])),r=[];let e=sg>0?b[3]:b[1];for(const n of s){const g=sg>0?n.b[1]-e:e-n.b[3];if(g>(r.length?.95*em:far))break;r.push(n);e=sg>0?Math.max(e,n.b[3]):Math.min(e,n.b[1])}return r};
 // a number that runs past the end of the bar still belongs to it as a whole
 const num=n=>n.k==='s'&&/^\d$/.test(n.c),more=(G,sg)=>{for(let g=1;g;){g=0;for(const n of N)if(num(n)&&!G.includes(n)&&sg*(cy(n.b)-b[1])>.2*em&&(sg>0?n.b[1]>b[1]-.1*em:n.b[3]<b[1]+.1*em)&&G.some(q=>num(q)&&Math.abs(cy(q.b)-cy(n.b))<.3*em&&Math.abs(ht(q.b)-ht(n.b))<.4*em&&Math.max(q.b[0]-n.b[2],n.b[0]-q.b[2])<.35*em)){G.push(n);g=1}}return G};
 const U=more(grow(up,-1),-1),D=more(grow(dn,1),1);return U.length&&D.length?[U,D]:null}
const bigOf=L=>L.map(s=>s.b).reduce(join);
function layout(L,em){ // L: symbols of one region -> list of nodes from left to right
 L=L.slice().sort((a,b)=>a.b[0]-b.b[0]);let N=L.map(s=>s.k?s:{k:'s',c:s.c,s,b:s.b,ty:typ(s.c)});
 const take=(f)=>{const r=N.filter(f);N=N.filter(x=>!r.includes(x));return r};
 // integral and sum limits; the first pass needs both, so a fraction next to the sign is not mistaken for a limit
 const limits=two=>{for(const t of N.filter(n=>n.k==='s'&&(n.c==='\\int'||n.c==='\\sum'))){const b=t.b,h=ht(b),mine=N.filter(v=>is(v,'-')&&v.b[0]>cx(b)&&cy(v.b)>b[1]+.24*h&&cy(v.b)<b[3]-.2*h).flatMap(v=>(halves(v,N,em)||[]).flat()),grab=(f)=>{const r=[];let e=t.c==='\\sum'?b[2]+.3*em:b[2]+(two?Math.max(.9*em,.2*h):.55*em);for(const n of N.slice().sort((p,q)=>p.b[0]-q.b[0])){if(n===t||n.k==='s'&&(n.c==='\\int')||mine.includes(n))continue;if(f(n)&&n.b[0]<e&&n.b[2]>b[0]-(t.c==='\\sum'?1.2:.6)*em){r.push(n);e=Math.max(e,n.b[2]+.28*em)}}return r};
  const small=n=>n.k==='s'&&ht(n.b)<.62*h;const hi=grab(n=>small(n)&&cy(n.b)<b[1]+.24*h),lo=grab(n=>small(n)&&cy(n.b)>b[3]-.2*h);if(two&&!(hi.length&&lo.length))continue;take(n=>n===t||hi.includes(n)||lo.includes(n));N.push({k:'big',c:t.c,s:t.s,b,hi:hi.length?layout(hi,em*.7):null,lo:lo.length?layout(lo,em*.7):null,ty:2})}};
 limits(true);
 // widest bars first, so an outer fraction owns the inner ones
 const bars=()=>N.filter(n=>is(n,'-')&&!n.no).sort((a,b)=>wd(b.b)-wd(a.b));
 const roots=()=>N.filter(n=>is(n,'\\sqrt')&&!n.no).sort((a,b)=>wd(b.b)-wd(a.b));
 for(let t;(t=[...bars(),...roots()].sort((a,b)=>wd(b.b)-wd(a.b))[0]);){const b=t.b,w=wd(b);
  if(t.c==='\\sqrt'){const x=N.filter(n=>n!==t&&cx(n.b)>b[0]+.12*w&&cx(n.b)<b[2]+.04*w&&cy(n.b)>b[1]-.05*ht(b)&&cy(n.b)<b[3]+.15*ht(b)&&!(n.b[0]<b[0]+.25*w&&n.b[3]<b[1]+.5*ht(b)&&ht(n.b)<.45*ht(b)));if(!x.length){t.no=1;continue}
   {const L1=x.slice().sort((p,q)=>p.b[2]-q.b[2]),z=L1.at(-1),R=N.filter(n=>n!==t&&!x.includes(n)&&n.b[0]>=cx(z.b)&&cy(n.b)>b[1]&&cy(n.b)<b[3]+.2*em).sort((p,q)=>p.b[0]-q.b[0]),n=R[0]; // the bar is often drawn too short, or runs over the dx
    if(n&&z.c==='d'&&R.length&&n.k==='s'&&typ(n.c)===4&&x.length>1)x.splice(x.indexOf(z),1);
    else if(n&&n.k==='s'&&typ(n.c)!==3&&n.b[0]<b[2]+.05*em&&cx(n.b)<b[2]+.4*em&&n.b[0]-z.b[2]<.35*em&&typ(z.c)!==3)x.push(n);
    for(let g=1;g;){g=0;for(const q of R)if(!x.includes(q)&&/^\d$/.test(q.c||'')&&x.some(v=>/^\d$/.test(v.c||'')&&Math.abs(cy(v.b)-cy(q.b))<.3*em&&Math.abs(ht(v.b)-ht(q.b))<.4*em&&q.b[0]-v.b[2]<.3*em&&q.b[0]>v.b[0])){x.push(q);g=1}}}
   const i=N.filter(n=>n!==t&&!x.includes(n)&&cx(n.b)<b[0]+.3*w&&n.b[2]>b[0]-.25*em&&cy(n.b)<cy(b)&&cy(n.b)>b[1]-.6*em&&ht(n.b)<.75*ht(b)&&n.b[3]<b[1]+.66*ht(b)&&/^\d$/.test(n.c||''));take(n=>n===t||x.includes(n)||i.includes(n));N.push({k:'sqrt',x:layout(x,em),i:i.length?layout(i,em):null,b:[b,...x.map(n=>n.b)].reduce(join),ty:0,s:t.s});continue}
  const ud=halves(t,N,em);if(!ud){t.no=1;continue}const [U,D]=ud;take(n=>n===t||U.includes(n)||D.includes(n));const up=layout(U,em),lo=layout(D,em),dee=(x,y)=>{if(is(x[0],'d')&&is(y[0],'0')&&!y[0].s.fix&&y.length>1&&y[1].k==='s'&&/^[a-z]$|^\\theta$/.test(y[1].c)){y[0].c='d';y[0].ty=typ('d')}};dee(up,lo);dee(lo,up);
  N.push({k:'frac',n:up,d:lo,b:[b,...U.map(n=>n.b),...D.map(n=>n.b)].reduce(join),y:cy(b),ty:0,s:t.s});N.sort((p,q)=>p.b[0]-q.b[0])}
 // limits written under "lim"
 for(const a of N.filter(n=>is(n,'\\rightarrow'))){const h=em,row=[a];let g=1;while(g){g=0;for(const n of N)if(!row.includes(n)&&Math.abs(cy(n.b)-cy(a.b))<.55*h&&row.some(r=>Math.max(n.b[0]-r.b[2],r.b[0]-n.b[2])<.55*h)){row.push(n);g=1}}
  const R=bigOf(row);let over=N.filter(n=>!row.includes(n)&&n.b[3]<cy(a.b)&&cx(n.b)>R[0]-1.2*h&&cx(n.b)<R[2]+h&&R[1]-n.b[3]<1.4*h);
  if(over.length<2){const lf=N.filter(n=>!row.includes(n)&&n.k==='s'&&n.b[2]<R[0]+.4*h&&cy(n.b)<cy(R)).slice(-3);if(lf.length<3||'1im'.split('').reduce((p,c,j)=>p+lf[j].s.p(c),0)/3<-2.2)continue;over=lf}
  take(n=>row.includes(n)||over.includes(n));N.push({k:'lim',x:layout(row,em*.7),b:[bigOf(over)[0],bigOf(over)[1],bigOf(over)[2],bigOf(over)[3]],ty:0,s:a.s,parts:over.map(o=>o.s)})}
 limits(false);
 N.sort((a,b)=>a.b[0]-b.b[0]);
 // a plus sign with nothing to add is a t; settled before the powers, because t can carry one
 for(let i=0;i<N.length;i++){const n=N[i],a=N[i-1],b=N[i+1];if(!is(n,'+')||n.s.fix||n.s.p('t')<-4.5)continue;const end=v=>v.k==='s'&&NOTNEXT.has(v.c);if(!a||!b||a.k==='big'||a.k==='s'&&(AFTER.has(a.c)||a.c==='d')||end(b)){n.c='t';n.ty=typ('t')}}
 // powers and indices
 const out=[];let base=null;const canBase=n=>n.k!=='big'&&n.k!=='lim'&&!(n.k==='s'&&(OP.has(n.c)&&n.c!=='\\infty'||n.c==='('||n.c==='['||n.c==='/')),bb=n=>n.k==='frac'?[n.b[0],n.b[1],n.b[2],n.b[3]]:n.b;
 for(let i=0;i<N.length;i++){const n=N[i];if(base){let r=rel(bb(base),base.ty,bb(n),n.ty);
   if(n.k==='s'&&(n.c==='.'||n.c===',')){const q=(cy(n.b)-base.b[1])/Math.max(ht(base.b),1e-3);r=[1,0,0];if(q<.12)r=[0,1,0]}
   if(n.k==='s'&&(n.c==='='||n.c==='\\le'||n.c==='\\ge'||n.c==='<'||n.c==='>'||n.c==='\\rightarrow'))r=[1,0,0];
   if(n.k==='frac'&&Math.abs(n.y-cy(base.b))<.3*Math.max(ht(base.b),.6*em))r=[1,0,0];
   if(n.k==='s'&&n.c==='-'&&!base.sup&&Math.abs(cy(n.b)-cy(base.b))<.3*ht(base.b))r=[1,0,0];
   const ls=base.sup&&base.sup.at(-1);
   if(ls&&(n.b[0]-ls.b[2])<1.1*em){const mid=cy(base.b),q=Math.abs(cy(n.b)-cy(ls.b)),p=Math.abs(cy(n.b)-mid);if(n.k==='s'&&typ(n.c)===3&&n.c!=='.'&&n.c!==',')r=q<p*.8?[0,1,0]:[1,0,0];else if(r[1]>.12&&typ(ls.c)!==3&&rel(ls.b,ls.ty,n.b,n.ty)[0]>.75&&n.b[3]<base.b[3]-.25*ht(base.b))r=[0,1,0];else if(r[1]>.12&&typ(ls.c)===3&&n.b[3]<base.b[3]-.25*ht(base.b))r=[0,1,0]}
   else if(n.k==='s'&&/^\d$/.test(n.c)&&base.k==='s'&&(typ(base.c)===4||typ(base.c)===1||base.c===')')&&r[1]>.18)r=[0,1,0]; // x2 is never written, x squared is
   const st=base.k==='s'&&/^\d$|^\)$|^\]$/.test(base.c)||base.k!=='s'; // numbers and brackets take powers, never an index
   const k=r[1]>.5?1:r[2]>(st?2:.62)?2:0;
   if(k){(k===1?base.sup||(base.sup=[]):base.sub||(base.sub=[])).push(n);continue}
   }
  out.push(n);if(canBase(n))base=n;else if(!(n.k==='s'&&(n.c==='.'||n.c===',')))base=null}
 for(const n of out){if(n.sup)n.sup=fixLine(n.sup,em);if(n.sub)n.sub=fixLine(n.sub,em)}
 return fixLine(out,em)}
/* a line of nodes: settle look-alikes from their neighbours, find sin, cos, log ... */
const WORDS=['sin','cos','tan','log','lim','exp','ln','sec','cot','csc','inf'],LOOK={s:['5','S'],i:['1','j'],n:['h','r','m'],c:['(','C'],o:['0'],t:['+','7','f'],a:['9','\\alpha','d'],l:['1','|'],g:['9','q','y','8'],m:['n'],e:['c'],x:['X'],p:['P','\\rho']};
const KEEP=new Set(['-','=','\\sqrt','\\int','\\sum','\\rightarrow']);
const AFTER=new Set([...'+-*/=<>(,[','\\div','\\pm','\\le','\\ge','\\rightarrow']),NOTNEXT=new Set([...'+*/=<>),]!','\\div','\\le','\\ge','\\rightarrow']);
const odd=(a,b)=>{ // two neighbours that no written question has, such as "+ )" or a plus sign at the end
 const A=a>JUNK?'':CL[a]||'x',B=b>JUNK?'':CL[b]||'x';
 if(!A)return NOTNEXT.has(B)?B==='+'?-2:-4:0;
 if(!B)return AFTER.has(A)&&A!=='='&&A!=='-'?-4:0;
 return AFTER.has(A)&&NOTNEXT.has(B)?-4:A==='.'&&(NOTNEXT.has(B)||/[a-z]/.test(B))?-2:0};
function context(L){ // best reading of the whole line: how each symbol looks + what usually follows what
 const E=JUNK+1,K=JUNK+2,lam=api.lam,op=L.map(n=>n.k!=='s'?[[JUNK,0]]:n.s.fix||KEEP.has(n.c)?[[TO[CL.indexOf(n.c)],0]]:top(n.s.lp,8).filter(([i])=>!KEEP.has(CL[i])));
 let prev=[[E,0,null]];for(const o of op)prev=o.map(([i,v])=>{let b=null;for(const p of prev){const s=p[1]+lam*LM[p[0]*K+i]/10+odd(p[0],i);if(!b||s>b[1])b=[p,s]}return [i,b[1]+v,b[0]]});
 let b=null;for(const p of prev){const s=p[1]+lam*LM[p[0]*K+E]/10+odd(p[0],E);if(!b||s>b[1])b=[p,s]}
 for(let i=L.length-1,p=b[0];i>=0;i--,p=p[2]){const n=L[i];if(n.k==='s'&&!n.s.fix){n.c=CL[p[0]];n.ty=typ(n.c)}}}
function brackets(L){ // every bracket needs its partner: change the one symbol that costs least to get there
 for(let turn=0;turn<3;turn++){const op=[],lone=[];L.forEach((n,i)=>{if(n.k!=='s')return;if(n.c==='(')op.push(i);else if(n.c===')')op.length?op.pop():lone.push(i)});
  const bad=lone[0]??op.at(-1);if(bad==null)return;const need=lone.length?'(':')',cur=L[bad],best=[];
  const alt=n=>top(n.s.lp,8).map(([i,v])=>[CL[i],v]).find(([c])=>c!=='('&&c!==')'&&c!=='['&&c!==']'&&!KEEP.has(c));
  if(!cur.s.fix&&cur.c!==need){const a=alt(cur);if(a)best.push([cur.s.p(cur.c)-a[1],cur,a[0]])}
  L.forEach((n,i)=>{if(n.k!=='s'||n.s.fix||n.w||n.sub||KEEP.has(n.c)||n.c==='('||n.c===')'||(lone.length?i>=bad-1:i<=bad+1))return;best.push([n.s.p(n.c)-n.s.p(need)-.7,n,need])});
  best.sort((a,b)=>a[0]-b[0]);if(!best.length||best[0][0]>5)return;best[0][1].c=best[0][2];best[0][1].ty=typ(best[0][2])}}
function fixLine(L,em){
 L=L.slice();context(L);brackets(L);const dig=n=>n&&n.k==='s'&&/^\d$/.test(n.c),let1=n=>n&&n.k==='s'&&/^[a-zA-Z]$|^\\[a-z]/.test(n.c)&&!OP.has(n.c),set=(n,c)=>{n.c=c;n.ty=typ(c)};
 for(let i=0;i<L.length;i++)if(!L[i].w)for(const w of WORDS){const g=L.slice(i,i+w.length);if(g.length<w.length||g.some((n,j)=>n.k!=='s'||n.w||n.s.fix||(j<w.length-1&&(n.sup||n.sub))))continue;
   let p=0;for(let j=0;j<w.length;j++){const c=w[j],q=g[j].s.p(c==='o'?'0':c);p+=Math.max(q,...(LOOK[c]||[]).map(a=>g[j].s.p(a)-1.6))}
   let cl=1;for(let j=1;j<w.length;j++)if(g[j].b[0]-g[j-1].b[2]>.9*em)cl=0;
   if(cl&&p/w.length>-1.9){L.splice(i,w.length,{k:'w',w,b:bigOf(g),parts:g.map(n=>n.s),s:g[0].s,ty:0,sup:g.at(-1).sup,sub:g.at(-1).sub});break}}
 if(L.length===1&&L[0].k==='s'&&!L[0].s.fix&&/^[sS]$/.test(L[0].c)&&L[0].s.p('5')>-4)set(L[0],'5');
 if(L.length>1&&L.length<4){const z=L.slice(-2);if(z.every(n=>n.k==='s'&&n.c==='0'&&!n.s.fix&&!n.sup&&!n.sub)&&(L.length===2||/^[-+]$|rightarrow/.test(L[0].c)))L.splice(-2,2,{k:'w',w:'inf',b:bigOf(z),parts:z.map(n=>n.s),s:z[0].s,ty:3})}
 L.forEach((n,i)=>{const a=L[i-1],b=L[i+1];if(is(n,'0')&&!n.s.fix&&!dig(a)&&!(a&&is(a,'.'))&&b&&b.k==='s'&&/^[a-z]$|^\\theta$/.test(b.c)&&n.s.p('d')>-7)set(n,'d')}); // 0x is dx
 const up={};for(const n of L)if(n.k==='s'&&/^[a-zA-Z]$/.test(n.c)&&!n.s.fix){const l=n.c.toLowerCase();if('ckopsuvwxz'.includes(l))(up[l]=up[l]||[]).push(n)}
 for(const l in up){const c=l==='x'?'x':up[l].filter(n=>n.c===l).length*2>=up[l].length?l:l.toUpperCase();for(const n of up[l])set(n,c)}
 for(let i=0;i<L.length;i++){const n=L[i],a=L[i-1],b=L[i+1];if(n.k!=='s'||n.s.fix)continue;const num=dig(a)||dig(b)||a?.c==='.'&&a.k==='s';
  if('l|I'.includes(n.c)||n.c==='/'&&(!a||!b||a.k==='s'&&/^[+\-=(]$/.test(a.c))){const bars=L.filter(m=>m.k==='s'&&m.c==='|').length;if(n.c==='|'&&bars===2&&!num)continue;if(n.c==='I'&&!num)continue;if(n.s.p('1')>-6||n.c!=='I')set(n,'1')}
  else if(num&&!dig(n)){const f={s:'5',S:'5',z:'2',Z:'2',g:'9',q:'9',b:'6',B:'8',D:'0'}[n.c];if(f&&n.s.p(f)>n.s.p(n.c)-2.5&&!(b&&b.k==='s'&&(b.c==='='||b.c==='(')))set(n,f)}
  if(n.c==='.'||n.c===','||n.c==='*'){const r=a||b;if(r){const h=Math.max(ht(r.b),.5*em),q=(cy(n.b)-r.b[1])/h;if(n.c!=='*'&&q>.25&&q<.68&&a&&b&&Math.max(ht(n.b),wd(n.b))<.3*em)set(n,'*');else if(n.c==='.'&&!(dig(a)&&dig(b)||!a&&dig(b)))n.c=a&&b&&!dig(a)?'*':n.c}}
  if(n.c==='x'&&dig(a)&&dig(b)&&!n.sup)set(n,'*');
 }
 return L}

/* ---------- structure -> text for the solver, and TeX for the screen ---------- */
const TXT={'\\pi':'pi','\\theta':'theta','\\alpha':'alpha','\\beta':'beta','\\sigma':'sigma','\\omega':'omega','\\mu':'mu','\\lambda':'lambda','\\phi':'phi','\\delta':'delta','\\Delta':'Delta','\\rho':'rho','\\tau':'tau','\\gamma':'gamma','\\epsilon':'epsilon','\\infty':'inf','\\rightarrow':'->','\\pm':'+','\\le':'<=','\\ge':'>=','\\ne':'!=','\\div':'/','\\partial':'d','\\prime':"'",'\\%':'%','\\{':'(','\\}':')','[':'(',']':')','\\sum':'','\\sqrt':'sqrt','\\int':'∫'};
const plain=L=>(L||[]).map(n=>n.k==='s'?TXT[n.c]??n.c:n.k==='w'?n.w:'?').join('');
function text(L){let o='';for(let i=0;i<L.length;i++){const n=L[i];let t;
  if(n.k==='frac'){const a=plain(n.n),b=plain(n.d),m=/^d([a-z]|theta)$/.exec(b);if(m&&a==='d'&&!n.n[0].sup){o+=`d/d${m[1]} `;continue}
   if(m&&a[0]==='d'&&n.n[0].sup&&plain(n.n[0].sup)==='2'){o+=`d^2/d${m[1]}^2 `;continue}
   if(m&&a[0]==='d'&&n.n.length>1){o+=`d/d${m[1]} (${text(n.n.slice(1))})`;continue}
   t=`((${text(n.n)})/(${text(n.d)}))`}
  else if(n.k==='sqrt')t=n.i?`((${text(n.x)})^(1/(${text(n.i)})))`:`sqrt(${text(n.x)})`;
  else if(n.k==='big'){t=n.c==='\\int'?(n.lo&&n.hi?`∫ [${text(n.lo)};${text(n.hi)}] `:'∫ '):'';o+=t;continue}
  else if(n.k==='lim'){o+=`lim ${text(n.x)} `;continue}
  else if(n.k==='w'){t=n.w==='inf'?'inf':n.w;if(n.sub&&n.w==='log'&&plain(n.sub)!=='10'){o+=`(1/log(${text(n.sub)}))*log`;continue}o+=t+(n.sup?`^(${text(n.sup)})`:'')+' ';continue}
  else{t=TXT[n.c]??n.c;if(n.sub){const s=plain(n.sub);t+=/^\w+$/.test(s)?'_'+s:''}if(/^[a-z]{2,}/.test(t)||/_/.test(t))t+=' '}
  if(n.sup){const s=plain(n.sup);if(/^'+$/.test(s))t+=s;else t=t.trimEnd()+`^(${text(n.sup)})`}
  o+=t}
 return o.replace(/ {2,}/g,' ').trim()}
function tex(L,id){return L.map(n=>{const g=(s,t)=>s?`\\htmlData{hw=${id(s)}}{${t}}`:t;let t;
  if(n.k==='frac')t=`\\frac{${tex(n.n,id)}}{${tex(n.d,id)}}`;else if(n.k==='sqrt')t=`\\sqrt${n.i?`[${tex(n.i,id)}]`:''}{${tex(n.x,id)}}`;
  else if(n.k==='big')t=g(n.s,n.c)+(n.lo?`_{${tex(n.lo,id)}}`:'')+(n.hi?`^{${tex(n.hi,id)}}`:'');else if(n.k==='lim')t=`\\lim_{${tex(n.x,id)}}`;
  else if(n.k==='w')t=n.w==='inf'?'\\infty':'\\'+n.w;else t=g(n.s,n.c==='*'?'\\cdot ':n.c==='/'?'/':n.c);
  if(n.k==='s'&&'=+-<>*'.includes(n.c)||['\\le','\\ge','\\pm','\\rightarrow'].includes(n.c))t='{}'+t+'{}';
  if(n.k!=='big'){if(n.sub)t=`{${t}}_{${tex(n.sub,id)}}`;if(n.sup)t=plain(n.sup).match(/^'+$/)?t+plain(n.sup):`{${t}}^{${tex(n.sup,id)}}`}return t}).join(' ')}

/* separate lines of work: symbols chained by overlapping heights are one line */
function lines(S0,em){
 const L=S0.map(s=>({s,b:s.b})),used=new Set(),U=L.map((_,i)=>i),f=i=>U[i]===i?i:(U[i]=f(U[i])),un=(i,j)=>{U[f(i)]=f(j)};
 for(let i=0;i<L.length;i++)for(let j=0;j<i;j++){const a=L[i].b,b=L[j].b,ov=Math.min(a[3],b[3])-Math.max(a[1],b[1]),mn=Math.min(ht(a),ht(b)),dx=Math.max(a[0],b[0])-Math.min(a[2],b[2]),dy=-ov,flat=ht(a)<.3*em||ht(b)<.3*em;
  if((ov>.35*mn||flat&&ov>-.35*em)&&dx<6*em)un(i,j);else if(dy<.5*em&&dx<.25*em||dy<.25*em&&dx<.8*em&&(cy(a)-cy(b))*(cx(a)-cx(b))<0)un(i,j)}
 L.forEach((l,i)=>{if(!is(l.s,'-'))return;const h=halves(l.s,S0,em);if(h)for(const n of h.flat())un(i,S0.indexOf(n))});
 const G=new Map();L.forEach((l,i)=>{const r=f(i);G.set(r,(G.get(r)||[]).concat(l.s))});const R=[...G.values()].map(g=>({g,b:g.map(s=>s.b).reduce(join)})).sort((a,b)=>cy(a.b)-cy(b.b));
 // join pieces whose heights overlap: they are parts of the same line
 const O=[];for(const r of R){const p=O.at(-1);if(p&&(Math.min(p.b[3],r.b[3])-Math.max(p.b[1],r.b[1])>.3*Math.min(ht(p.b),ht(r.b))||r.b[1]-p.b[3]<.55*em&&(ht(r.b)<.5*em||ht(p.b)<.5*em||r.g.some(s=>s.c==='\\rightarrow')))){p.g.push(...r.g);p.b=join(p.b,r.b)}else O.push(r)}
 return O.map(o=>o.g)}

/* ink: [[[x,y],...],...]; fixes: Map of "stroke ids" -> symbol chosen by the student */
function recognize(ink,fixes){
 ink=ink.filter(s=>s.length);if(!ink.length)return {text:'',tex:'',syms:[]};
 const {syms,sc}=segment(ink);for(const s of syms){const f=fixes&&fixes.get(s.ids.slice().sort((a,b)=>a-b).join());if(f){s.c=f;s.fix=1}}
 const hs=syms.filter(s=>typ(s.c)!==3&&!TALL.has(s.c)).map(s=>ht(s.b)).sort((a,b)=>a-b),em=hs.length?hs[Math.floor(hs.length*.6)]:sc;
 const id=s=>syms.indexOf(s),R=lines(syms,em).map(g=>layout(g,em)),t=R.map(text).filter(Boolean);
 return {text:t.join(t.length>1?', ':''),tex:R.map(r=>tex(r,id)).join('\\\\ '),syms,lines:R}}
const api={lam:.35,load,setModel,recognize,clear:()=>{cache=new Map()}};
if(typeof window!=='undefined'){window.EOMHW=api;return}
// as a worker: keeps the pad smooth while reading
self.onmessage=async({data:{n,ink,fixes}})=>{try{await load('lib/hw-model.bin');const r=recognize(ink,new Map(fixes));self.postMessage({n,text:r.text,tex:r.tex,syms:r.syms.map(s=>({ids:s.ids,b:s.b,c:s.c,alts:s.alts}))})}catch(e){self.postMessage({n,error:String(e&&e.message||e)})}};
})();
