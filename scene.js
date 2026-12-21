// Live background for the sign-in screen and the home header: an oil processing plant (CPF) at dusk
// with a burning flare, pipe racks, separators, columns, tanks and a fired heater.
// Everything is drawn on canvas (no images). The plant is drawn once; only fire, steam, lights and flow move.
(function(){
const TAU=Math.PI*2,still=matchMedia('(prefers-reduced-motion: reduce)');
const rnd=(a,b)=>a+Math.random()*(b-a);
// smooth wandering value in 0..1, used for wind and flicker
const wave=(t,k)=>.5+.25*Math.sin(t*1.7+k)+.15*Math.sin(t*4.3+k*2.1)+.1*Math.sin(t*9.1+k*3.7);

/* ---------- drawing the plant. Units: y goes up from the ground, 200 units = plant height ---------- */
const STEEL=['#16303f','#4f7484','#a9c4cd','#6d909e','#1c3a4a'],PALE=['#33505e','#8ea9b1','#e3ecec','#a8bfc5','#3b5966'],RUST=['#3a2a24','#86604a','#cfa07a','#94694f','#3f2e27'];
const RACK=[25,47,69]; // heights of the pipe-rack levels
function shade(c,x0,y0,x1,y1,tones){const g=c.createLinearGradient(x0,y0,x1,y1);[0,.25,.42,.68,1].forEach((p,i)=>g.addColorStop(p,tones[i]));return g}
function plant(c,W,lamps,vents){
 const line=(pts,w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,-y):c.moveTo(x,-y));c.stroke()};
 const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,-y-h,w,h)};
 const lamp=(x,y,r=1)=>lamps.push([x,y,r]);
 const rail=(x,y,w)=>{box(x,y-1.6,w,1.6,'#0f2733');line([[x,y+6],[x+w,y+6]],.7,'#8fb0bc');line([[x,y+3],[x+w,y+3]],.5,'#6d909e');for(let i=0;i<=w;i+=w/Math.max(2,Math.round(w/6)))line([[x+i,y],[x+i,y+6]],.6,'#8fb0bc')};
 const ladder=(x,a,b)=>{line([[x,a],[x,b]],.6,'#0f2733');line([[x+3,a],[x+3,b]],.6,'#0f2733');for(let y=a;y<b;y+=3)line([[x,y],[x+3,y]],.5,'#0f2733')};
 // upright vessel with domed ends
 const column=(x,r,h,tones,decks)=>{
  box(x-r*.8,0,r*1.6,8,'#132a37');c.fillStyle=shade(c,x-r,0,x+r,0,tones);
  c.beginPath();c.moveTo(x-r,-8);c.lineTo(x-r,-h+r*.6);c.ellipse(x,-h+r*.6,r,r*.6,0,Math.PI,TAU);c.lineTo(x+r,-8);c.closePath();c.fill();
  for(let y=26;y<h-r;y+=24)line([[x-r,y],[x+r,y]],.6,'#0f273366');
  ladder(x+r*.25,8,h-r);for(const d of decks){rail(x-r-5,d,r*2+10);lamp(x-r-3,d+8)}
  line([[x,h],[x,h+5]],2,tones[2]);
 };
 // lying drum with domed ends, on saddles
 const drum=(x,y,w,r,tones)=>{
  for(const k of [.2,.8]){c.fillStyle='#132a37';c.beginPath();c.moveTo(x+w*k-5,-y+r*1.45);c.lineTo(x+w*k+5,-y+r*1.45);c.lineTo(x+w*k+3.5,-y);c.lineTo(x+w*k-3.5,-y);c.fill()}
  c.fillStyle=shade(c,0,-y-r,0,-y+r,[tones[1],tones[2],tones[2],tones[3],tones[0]]);
  c.beginPath();c.moveTo(x+r*.6,-y-r);c.lineTo(x+w-r*.6,-y-r);c.ellipse(x+w-r*.6,-y,r*.6,r,0,-Math.PI/2,Math.PI/2);c.lineTo(x+r*.6,-y+r);c.ellipse(x+r*.6,-y,r*.6,r,0,Math.PI/2,Math.PI*1.5);c.fill();
  for(const k of [.06,.94])line([[x+w*k,y-r*.96],[x+w*k,y+r*.96]],.7,'#0f273388');
  for(const k of [.3,.5,.72]){line([[x+w*k,y+r-1],[x+w*k,y+r+6]],2.6,tones[3]);line([[x+w*k-3,y+r+6],[x+w*k+3,y+r+6]],1.6,tones[2])}
 };
 const frame=(x,w,levels)=>{const top=levels.at(-1);for(const k of [0,.5,1])line([[x+w*k,0],[x+w*k,top]],2.4,'#24495a');
  let p=0;for(const l of levels){line([[x,p],[x+w/2,l],[x+w,p]],.9,'#2f5a6c');line([[x-3,l],[x+w+3,l]],2.6,'#31596a');p=l}};
 const mods=[
  [104,x=>{ // two stacked three-phase separators on a steel structure
   frame(x+4,94,[56,98]);drum(x+6,75,90,12.5,PALE);drum(x+14,114,70,10,STEEL);rail(x+1,98,100);rail(x+1,56,100);
   line([[x+32,94],[x+32,100],[x+50,100],[x+50,128],[x+92,128],[x+92,58]],2.2,'#c9d8dc');ladder(x+97,0,98);lamp(x+3,64);lamp(x+99,106);lamp(x+50,64)}],
  [66,x=>{ // stabiliser columns with overhead line
   column(x+20,10,172,PALE,[70,112,150]);column(x+48,8,128,STEEL,[60,104]);
   line([[x+20,177],[x+20,181],[x+35,181],[x+35,138],[x+48,138],[x+48,132]],2.4,'#d5e2e5')}],
  [98,x=>{ // storage tank
   const h=84,r=44,m=x+48;c.fillStyle=shade(c,m-r,0,m+r,0,PALE);c.fillRect(m-r,-h,r*2,h);
   c.fillStyle='#7f9aa4';c.beginPath();c.moveTo(m-r,-h);c.quadraticCurveTo(m,-h-15,m+r,-h);c.fill();
   for(let y=17;y<h;y+=17)line([[m-r,y],[m+r,y]],.5,'#0f273344');
   box(m-r,h-18,r*2,5,'#f2b632cc');line([[m-r+6,4],[m+r-8,h]],2.2,'#24495a');line([[m-r+6,10],[m+r-8,h+6]],.8,'#24495a');rail(m-r,h,r*2);lamp(m+r-6,h+9);lamp(m-r+4,h+9)}],
  [62,x=>{ // fired heater with its stack
   box(x+6,18,44,40,shade(c,x+6,0,x+50,0,RUST));for(const k of [8,20,34,46])box(x+k,0,2.5,18,'#1b3442');
   for(let i=0;i<5;i++)box(x+11+i*8,24,3.5,5,'#ffb347');
   c.fillStyle='#5b4338';c.beginPath();c.moveTo(x+6,-58);c.lineTo(x+22,-76);c.lineTo(x+34,-76);c.lineTo(x+50,-58);c.fill();
   box(x+23,74,10,74,shade(c,x+23,0,x+33,0,RUST));box(x+22,136,12,4,'#e9eef0');box(x+22,126,12,4,'#c2413a');rail(x+14,100,28);lamp(x+14,108);vents.push([x+28,150])}],
  [74,x=>{ // LPG sphere
   const m=x+36,y=70,r=28;for(const k of [-24,-12,0,12,24])line([[m+k,0],[m+k,y-r*.55]],2,'#2b5364');line([[m-24,6],[m,36],[m+24,6]],.8,'#2b5364');
   const g=c.createRadialGradient(m-9,-y-11,2,m,-y,r);g.addColorStop(0,'#f3f8f8');g.addColorStop(.45,'#aac2c9');g.addColorStop(1,'#2c4a58');c.fillStyle=g;c.beginPath();c.arc(m,-y,r,0,TAU);c.fill();
   line([[m-r,y],[m+r,y]],.7,'#0f273366');rail(m-8,y+r,16);lamp(m+9,y+r+8)}],
  [90,x=>{ // air coolers over a gas scrubber
   frame(x+4,80,[62,88]);for(let i=0;i<4;i++){c.fillStyle='#1c3a4a';c.beginPath();c.moveTo(x+6+i*20,-90);c.lineTo(x+22+i*20,-90);c.lineTo(x+19+i*20,-96);c.lineTo(x+9+i*20,-96);c.fill()}
   box(x+2,96,84,9,shade(c,0,-105,0,-96,PALE));for(let i=0;i<28;i++)line([[x+4+i*3,97],[x+4+i*3,104]],.4,'#33505e');
   rail(x+1,62,86);drum(x+14,30,56,11,PALE);lamp(x+3,70);lamp(x+84,70)}]
 ];
 const run=(from,seq)=>{let x=from,i=seq;while(x<W+20){const [w,f]=mods[i%mods.length];f(x);x+=w+10;i++}};
 // far units, faded by haze
 const n=lamps.length;c.save();c.globalAlpha=.3;c.scale(.62,.62);const w0=W;W=W/.62;run(-60,2);W=w0;c.restore();lamps.length=n;vents.length=0;
 // main units stand further back, on higher ground, so the pipe rack in front does not hide them
 const g=c.createLinearGradient(0,-36,0,0);g.addColorStop(0,'#2b4a55');g.addColorStop(1,'#122c38');c.fillStyle=g;c.fillRect(-5,-36,W+10,36);
 c.save();c.translate(0,-34);c.scale(.9,.9);W=w0/.9;run(-22,0);W=w0;c.restore();
 for(const l of [lamps,vents])for(const p of l){p[0]*=.9;p[1]=p[1]*.9+34}
 // pipe rack across the front: three levels of large pipes on heavy steel bents
 const pipe=(y,d,tones)=>{c.fillStyle=shade(c,0,-y-d/2,0,-y+d/2,[tones[1],tones[2],tones[2],tones[1],tones[0]]);c.fillRect(-5,-y-d/2,W+10,d)};
 const RED=['#6b1f18','#c5402f','#f08a72'],YEL=['#7a5510','#e0a21f','#ffdc80'],BLU=['#123f55','#2f86a3','#8fd3e6'],GRN=['#1d4a33','#3c8f62','#93d6ae'],SIL=['#4d656f','#b4c6cc','#ffffff'];
 for(const y of RACK)box(-5,y-2.6,W+10,2.6,'#0f2733');
 for(const [y,d,t] of [[28.5,7,SIL],[36,4.5,RED],[50.5,7,YEL],[58,4.5,BLU],[73.5,9,SIL],[82,4.5,GRN]])pipe(y,d,t);
 for(let x=20;x<W;x+=26)for(const [y,d] of [[28.5,7],[73.5,9]])box(x,y-d/2,1,d,'#4d656f'); // insulation joints
 for(let x=150;x<W;x+=330){ // expansion loop on the top level, valve with a red handwheel below
  c.lineJoin='round';for(const [w,col] of [[7,'#5d757f'],[5.4,'#b4c6cc'],[2,'#ffffff']])line([[x,74],[x,100],[x+34,100],[x+34,74]],w,col);
  box(x+61,46,3,9,'#24495a');box(x+72,46,3,9,'#24495a');c.fillStyle='#c5402f';c.beginPath();c.moveTo(x+64,-54);c.lineTo(x+72,-47);c.lineTo(x+72,-54);c.lineTo(x+64,-47);c.fill();line([[x+68,50],[x+68,62]],1.6,'#24495a');line([[x+62,62],[x+74,62]],2.4,'#c5402f')}
 for(let x=14,i=0;x<W+30;x+=78,i++){
  line([[x+13,0],[x+13,69]],3,'#1c3a4a'); // rear column of the bent
  for(const y of RACK){box(x-8,y-4,32,4,'#dfe8ea');box(x-8,y-4,32,1.2,'#6d8a96')}
  line([[x,12],[x+13,22]],1.6,'#9fb6bf');for(const y of [24,46])line([[x,y],[x+13,y+18]],1.6,'#9fb6bf');
  box(x-3,0,6,90,'#dfe8ea');box(x+1.2,0,1.8,90,'#7c98a3');box(x-6,0,12,3,'#7c98a3');if(i%2)lamp(x,95,1.1)}
}

/* ---------- soft round sprites for fire, steam and lights ---------- */
function blob(stops){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);stops.forEach(([p,col])=>g.addColorStop(p,col));x.fillStyle=g;x.fillRect(0,0,64,64);return c}
let SPR=null;
const sprites=()=>SPR||(SPR={
 fire:[blob([[0,'rgba(255,244,196,.75)'],[.4,'rgba(255,206,92,.4)'],[1,'rgba(255,150,30,0)']]),blob([[0,'rgba(255,190,70,.6)'],[.5,'rgba(255,130,25,.3)'],[1,'rgba(255,90,10,0)']]),blob([[0,'rgba(250,110,25,.45)'],[.5,'rgba(220,60,15,.2)'],[1,'rgba(170,30,10,0)']])],
 glow:blob([[0,'rgba(255,170,70,.55)'],[.3,'rgba(255,130,45,.2)'],[1,'rgba(255,110,30,0)']]),
 steam:blob([[0,'rgba(226,238,242,.3)'],[1,'rgba(226,238,242,0)']]),
 smoke:blob([[0,'rgba(10,18,26,.32)'],[1,'rgba(10,18,26,0)']]),
 lamp:blob([[0,'rgba(255,248,220,1)'],[.14,'rgba(255,226,150,.8)'],[.4,'rgba(255,200,110,.18)'],[1,'rgba(255,190,90,0)']]),
 red:blob([[0,'rgba(255,190,180,1)'],[.2,'rgba(255,60,45,.8)'],[1,'rgba(255,40,30,0)']])});

/* ---------- one scene inside a host element ---------- */
function scene(host,plan){
 const back=document.createElement('canvas'),front=document.createElement('canvas'),b=back.getContext('2d'),f=front.getContext('2d');
 for(const c of [back,front]){c.className='scene';c.setAttribute('aria-hidden','true')}host.prepend(back,front);
 let W=0,H=0,P=null,dpr=1,lamps=[],vents=[],fire=[],puffs=[],seen=false,raf=0,last=0;
 function build(){
  const r=host.getBoundingClientRect();if(!r.width||!r.height)return;
  W=r.width;H=r.height;P=plan(W,H,r);dpr=Math.min(devicePixelRatio||1,2);
  for(const c of [back,front]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
  for(const c of [b,f])c.setTransform(P.flip?-dpr:dpr,0,0,dpr,P.flip?W*dpr:0,0); // everything below is planned with the flare on the right
  const g=b.createLinearGradient(0,0,0,H);[['0','#06182a'],['.4','#0a3a57'],['.78','#17617a'],['1','#2c7a8c']].forEach(([p,c])=>g.addColorStop(+p,c));b.fillStyle=g;b.fillRect(0,0,W,H);
  const gy=H-P.ground,s=P.h/200,d=b.createLinearGradient(0,gy-P.h*1.1,0,gy);[[0,'rgba(70,92,120,0)'],[.4,'rgba(92,96,122,.6)'],[.72,'rgba(184,116,104,.85)'],[1,'rgba(250,176,104,.95)']].forEach(([p,c])=>d.addColorStop(p,c));b.fillStyle=d;b.fillRect(0,gy-P.h*1.1,W,P.h*1.1);
  const L=[];vents=[];b.save();b.translate(0,gy);b.scale(s,s);b.lineCap='butt';b.lineJoin='round';plant(b,W/s,L,vents);b.restore();
  lamps=L.map(([x,y,r])=>[x*s,gy-y*s,r*Math.max(7,13*s)]);vents=vents.map(([x,y])=>[x*s,gy-y*s]);
  const e=b.createLinearGradient(0,gy,0,H);e.addColorStop(0,'#173542');e.addColorStop(1,'#0a1d28');b.fillStyle=e;b.fillRect(0,gy,W,P.ground);
  flare(gy);
  b.globalCompositeOperation='lighter';b.globalAlpha=.8;for(const [x,y,r] of lamps)b.drawImage(sprites().lamp,x-r,y-r,r*2,r*2);b.globalAlpha=1;b.globalCompositeOperation='source-over';
  fire=[];puffs=[];for(let i=0;i<45;i++)step(1/30,i/30);paint(5);
 }
 function flare(gy){ // braced steel tower, wide at the base, with the big gas riser in the middle
  const {x,y,w}=P.tip,top=y+w*1.5,h=gy-top,half=k=>w*(.36+.34*k),at=k=>top+h*k; // k: 0 at the top of the steel, 1 at the ground
  const n=Math.max(4,Math.round(h/(w*1.25))),paint=i=>i%2?'#e8eef0':'#d2473a'; // red and white warning bands
  const seg=(x0,y0,x1,y1,lw,col)=>{b.lineWidth=lw;b.strokeStyle=col;b.beginPath();b.moveTo(x0,y0);b.lineTo(x1,y1);b.stroke()};
  b.lineCap='round';
  for(let i=0;i<n;i++){const k0=i/n,k1=(i+1)/n,a=half(k0),c=half(k1);seg(x-a,at(k0),x+c,at(k1),w*.055,'#7f9eab');seg(x+a,at(k0),x-c,at(k1),w*.055,'#7f9eab')}
  // riser pipe with flanges, fed from the pipe rack at the bottom
  const r=w*.21,s=P.h/200,fy=gy-73.5*s,m=Math.max(r*1.2,9*s);
  b.fillStyle=shade(b,0,fy-m/2,0,fy+m/2,[PALE[1],PALE[2],PALE[2],PALE[3],PALE[0]]);b.fillRect(x-w*2.6,fy-m/2,w*2.6,m);b.fillStyle='#24495a';for(const k of [2.6,1.5])b.fillRect(x-w*k,fy-m*.75,w*.09,m*1.5);
  b.fillStyle=shade(b,x-r,0,x+r,0,PALE);b.fillRect(x-r,y,r*2,gy-y);
  b.fillStyle='#3b5966';for(let i=1;i<n;i++)b.fillRect(x-r*1.3,at(i/n)-w*.05,r*2.6,w*.1);
  for(let i=0;i<n;i++){const k0=i/n,k1=(i+1)/n,a=half(k0),c=half(k1);for(const sd of [-1,1])seg(x+sd*a,at(k0),x+sd*c,at(k1),w*.12,paint(i));seg(x-a,at(k0),x+a,at(k0),w*.07,paint(i))}
  // platform with a handrail under the tip
  const p=w*.62;seg(x-p,top,x+p,top,w*.1,'#c9d8dc');seg(x-p,top-w*.36,x+p,top-w*.36,w*.045,'#c9d8dc');for(const k of [-1,-.5,.5,1])seg(x+p*k,top,x+p*k,top-w*.36,w*.045,'#c9d8dc');
  // burner tip with its wind shield, glowing at the rim
  b.fillStyle=shade(b,x-r*1.5,0,x+r*1.5,0,STEEL);b.beginPath();b.moveTo(x-r*1.65,y);b.lineTo(x+r*1.65,y);b.lineTo(x+r*1.25,y+w*.8);b.lineTo(x-r*1.25,y+w*.8);b.fill();
  b.fillStyle='#ff9d45';b.fillRect(x-r*1.65,y,r*3.3,w*.09);b.lineCap='butt';
 }
 function step(dt,t){
  const {x,y,f:F}=P.tip,wind=-(.35+1.1*wave(t*.6,1))*F;
  for(let i=0;i<3;i++)fire.push({x:x+rnd(-.1,.1)*F,y:y-rnd(0,.1)*F,vx:rnd(-.3,.3)*F,vy:-rnd(1.6,3.3)*F,a:0,l:rnd(.4,1.15),r:rnd(.2,.4)*F,k:rnd(0,6)});
  if(Math.random()<dt*5)puffs.push({x:x+wind*.8,y:y-F*1.9,vx:wind*.7,vy:-F*.5,a:0,l:2.6,r:F*.35,s:'smoke'});
  for(const v of vents)if(Math.random()<dt*2.4)puffs.push({x:v[0],y:v[1],vx:wind*.22,vy:-P.h*.09,a:0,l:3.4,r:P.h*.028,s:'steam'});
  for(const p of fire){p.a+=dt;const q=p.a/p.l;p.vx+=(wind*(.5+q)*1.5-p.vx)*dt*2.2+Math.sin(t*9+p.a*7+p.k*.25)*F*dt*7;p.x+=p.vx*dt;p.y+=p.vy*dt}
  for(const p of puffs){p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
  fire=fire.filter(p=>p.a<p.l);puffs=puffs.filter(p=>p.a<p.l);
 }
 function paint(t){
  const S=sprites(),{x,y,f:F}=P.tip,gy=H-P.ground,s=P.h/200;f.clearRect(0,0,W,H);
  for(const p of puffs){const q=p.a/p.l,r=p.r*(1+q*3.4);f.globalAlpha=Math.sin(Math.PI*Math.min(1,q))*.7;f.drawImage(S[p.s],p.x-r,p.y-r,r*2,r*2)}
  f.globalCompositeOperation='lighter';
  const fl=.7+.3*wave(t*2.2,4),g=F*4.2;f.globalAlpha=fl;f.drawImage(S.glow,x-F*.3-g,y-F*.7-g,g*2,g*2);
  f.globalAlpha=fl*.34;f.drawImage(S.glow,x-P.h*1.1,gy-P.h*.9,P.h*2.2,P.h*1.3); // firelight on the plant
  for(const p of fire){const q=p.a/p.l,r=p.r*(q<.25?.5+q*2.4:1.1-(q-.25)*1.15),i=q<.24?0:q<.58?1:2;f.globalAlpha=Math.min(.8,(1-q)*1.3);f.drawImage(S.fire[i],p.x-r,p.y-r*1.25,r*2,r*2.5)}
  // flow moving along the pipe rack
  f.lineCap='round';for(const [py,sp,col] of [[75.5,34,'255,255,255'],[52,-26,'255,250,220'],[30,22,'255,255,255']]){
   const gap=120*s,o=((t*sp*s)%gap+gap)%gap;f.lineWidth=1.8*s;f.strokeStyle=`rgba(${col},.75)`;f.globalAlpha=1;f.beginPath();for(let k=o-gap;k<W;k+=gap){f.moveTo(k,gy-(py+.4)*s);f.lineTo(k+18*s,gy-(py+.4)*s)}f.stroke()}
  // a few work lights waver, aircraft-warning lights blink on the flare tower
  lamps.forEach(([lx,ly,r],i)=>{if(i%4)return;f.globalAlpha=.45*wave(t*.9,i*1.3);f.drawImage(S.lamp,lx-r*1.3,ly-r*1.3,r*2.6,r*2.6)});
  const on=Math.max(0,Math.sin(t*2.4)),rr=Math.max(5,Math.min(12,P.tip.w*.4));f.globalAlpha=.15+.85*on;for(const k of [.12,.5])f.drawImage(S.red,x+P.tip.w*(.36+.34*k)-rr,y+(gy-y)*k-rr,rr*2,rr*2);
  f.globalAlpha=1;f.globalCompositeOperation='source-over';
 }
 const live=()=>seen&&!document.hidden&&!still.matches&&P;
 function tick(now){raf=0;if(!live())return;raf=requestAnimationFrame(tick);
  if(now-last<31)return; // about 30 frames a second is enough and saves battery
  if(document.querySelector('[role=dialog]:not(.hide)')||(host.id!=='login'&&!document.getElementById('login').classList.contains('hide')))return; // covered by another screen
  const dt=Math.min(.05,(now-last)/1000);last=now;step(dt,now/1000);paint(now/1000)}
 const wake=()=>{if(live()&&!raf)raf=requestAnimationFrame(tick)};
 let rt=0;const again=()=>{clearTimeout(rt);rt=setTimeout(()=>{build();wake()},80)};
 new ResizeObserver(()=>{const r=host.getBoundingClientRect();if(r.width&&(Math.abs(r.width-W)>1||Math.abs(r.height-H)>1)){if(P)again();else{build();wake()}}}).observe(host);
 new IntersectionObserver(es=>{seen=es.at(-1).isIntersecting;wake()}).observe(host);
 document.addEventListener('visibilitychange',wake);document.addEventListener('eom-lang',again);still.addEventListener('change',again);
 document.fonts?.ready.then(again);
}

const rtl=()=>document.documentElement.dir==='rtl',$=id=>document.getElementById(id);
// sign-in: a tall flare on the side away from the field labels, its flame beside the app icon; the plant fills the space under the button
scene($('login'),(W,H,r)=>{
 const img=$('lf').querySelector('img').getBoundingClientRect(),btn=$('lb').getBoundingClientRect(),ground=Math.max(16,H*.028);
 const h=Math.max(130,Math.min(320,(H-(btn.bottom-r.top)-ground)*.98));
 return {flip:rtl(),ground,h,tip:{x:Math.min(W-42,W/2+300),y:Math.max(134,img.bottom-r.top-6),w:Math.min(56,W*.1),f:Math.min(56,W*.13)}};
});
// home header: the flare stands on the side away from the title
scene(document.querySelector('header'),(W,H)=>({flip:rtl(),ground:24,h:Math.min(78,H*.45),tip:{x:W-Math.max(46,(W-720)/2+46),y:H-24-Math.min(90,H*.46),w:24,f:26}}));
})();
