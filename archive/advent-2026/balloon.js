/* Balloon: a line drawing of John and Brandi rising in a hot air balloon.
   window.Balloon.mount(el,{onDrawn,onFire,onAway,onGone,onKiss,fireAt,awayAt,awayMs}) draws it on stroke by stroke, lights the burner, then lifts it off the top of the page; the three timings are ms after the drawing finishes. Returns {destroy,drawMs,goneMs}. Balloon.drawMs() gives the drawing time without mounting. */
(function(){
const INNER=`<g id="envelope">
 <path d="M300,90 C420,90 490,190 490,300 C490,420 380,500 345,560 L255,560 C220,500 110,420 110,300 C110,190 180,90 300,90 Z" stroke-width="4"/>
  <path d="M300,90 C260,130 234,230 237,300 C239,400 274,500 285,560" stroke="#ff5c7a"/>
 <path d="M300,90 C220,130 170,230 175,300 C178,400 248,500 270,560" stroke="#ffb14a"/>
 <path d="M300,90 C340,130 366,230 363,300 C361,400 326,500 315,560" stroke="#49d08a"/>
 <path d="M300,90 C380,130 430,230 425,300 C422,400 352,500 330,560" stroke="#4aa8ff"/>
  <path d="M110,300 Q300,350 490,300" stroke="#ffcf5c" stroke-width="2.5"/>
 <path d="M150,410 Q300,455 450,410" stroke="#ffcf5c" stroke-width="2.5"/>
  <path d="M255,560 L248,592 L352,592 L345,560"/>
</g>
<g id="ropes" stroke-width="2.2">
 <path d="M247,592 L231,714"/><path d="M255,592 L239,714"/>
 <path d="M353,592 L369,714"/><path d="M345,592 L361,714"/>
</g>
<g id="people">
 <clipPath id="balClip"><rect x="0" y="0" width="600" height="716"/></clipPath>
 <g id="figs" clip-path="url(#balClip)"></g>
</g>
<g id="basket">
 <path d="M232,714 L368,714 L378,804 Q300,818 222,804 Z" stroke-width="4"/>
 <path d="M234,738 Q300,750 366,738 M236,762 Q300,774 364,762 M238,786 Q300,798 362,786" stroke-width="2"/>
 <path d="M262,714 L256,806 M300,716 L300,812 M338,714 L344,806" stroke-width="2" stroke-dasharray="10 8"/>
</g>
<g id="smooch"></g>
<g id="clouds" stroke-width="2.5">
 <path transform="translate(0,50)" d="M70,700 c-10,-25 30,-40 45,-18 c10,-25 55,-20 55,8 c25,-2 30,30 2,32 L75,724 c-25,0 -25,-26 -5,-24 z"/>
 <path transform="translate(40,40)" d="M400,790 c-8,-20 28,-32 40,-14 c12,-24 60,-18 56,10 c26,0 26,32 0,32 L402,818 c-24,0 -24,-28 -2,-28 z"/>
 <path d="M150,850 c-6,-16 22,-26 32,-12 c10,-18 46,-14 44,8 c20,0 20,26 0,26 L152,872 c-18,0 -18,-22 -2,-22 z"/>
</g>
<g id="birds" stroke-width="2">
 <path d="M500,200 q10,-8 20,0 q10,-8 20,0"/><path d="M540,240 q7,-6 14,0 q7,-6 14,0"/>
</g>
`;
/* burner and flame, lit a few seconds after the drawing finishes */
const FLAME=`<g id="flame"><circle class="fl-glow" cx="300" cy="566" r="54" fill="#ffcf5c" opacity=".16"/><g class="fl"><path d="M300,600 C281,580 285,554 300,530 C315,554 319,580 300,600 Z" fill="#ffcf5c" opacity=".9"/><path d="M300,598 C290,584 292,566 300,550 C308,566 310,584 300,598 Z" fill="#ff8a3c"/><path d="M300,596 C296,588 296,578 300,570 C304,578 304,588 300,596 Z" fill="#fff3c4"/></g><rect x="288" y="598" width="24" height="11" rx="3" fill="#0e1130" stroke="#f3efff" stroke-width="2.5"/></g>`;
const SVG=`<svg class="bal" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" fill="none" stroke="#f3efff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g class="bal-lift"><g class="bal-rise"><g class="bal-sway">${INNER.replace(/<g id="(clouds|birds)"[\s\S]*?<\/g>\n?/g,'').replace('<g id="people">',FLAME+'<g id="people">')}</g></g></g>${INNER.match(/<g id="clouds"[\s\S]*?<\/g>/)[0]}${INNER.match(/<g id="birds"[\s\S]*?<\/g>/)[0]}</svg>`;

/* ---- the stick figure rig from the flight tracker, drawn as SVG ---- */
const PI=Math.PI,LEN={torso:42,ua:22,fa:20,th:26,sh:26,head:12};
function pose(){return {x:0,y:0,s:1,rot:0,flip:1,lean:0,head:0,ua:[0.15,-0.15],fa:[0.25,-0.25],th:[0.1,-0.1],sh:[0.1,-0.1],eyes:'open',mouth:'smile',color:'#f5f2ff',hair:false};}
function idle(t,p){p.lean=0.03*Math.sin(t*2);p.head=0.06*Math.sin(t*1.3);p.ua=[0.15+0.05*Math.sin(t*2),-0.15-0.05*Math.sin(t*2)];p.fa=[0.3,-0.3];if(t%4<0.15)p.eyes='closed';return p;}
const f2=n=>Math.round(n*100)/100;
function figSVG(p){return figParts(p).svg;}
function figParts(p){const D=(a,l)=>[Math.sin(a)*l,Math.cos(a)*l];let back='',front='';
  const seg=(x,y,a,l,b)=>{const[dx,dy]=D(a,l);const o=`M${f2(x)},${f2(y)}L${f2(x+dx)},${f2(y+dy)}`;if(b)back+=o;else front+=o;return[x+dx,y+dy];};
  const sx=Math.sin(p.lean)*LEN.torso,sy=-Math.cos(p.lean)*LEN.torso;
  let k=seg(sx,sy,p.ua[1],LEN.ua,1);seg(k[0],k[1],p.fa[1],LEN.fa,1);
  k=seg(0,0,p.th[1],LEN.th,1);k=seg(k[0],k[1],p.sh[1],LEN.sh,1);seg(k[0],k[1],p.sh[1]+PI/2,9,1);
  k=seg(0,0,p.th[0],LEN.th);k=seg(k[0],k[1],p.sh[0],LEN.sh);seg(k[0],k[1],p.sh[0]+PI/2,9);
  front+=`M0,0L${f2(sx)},${f2(sy)}`;
  k=seg(sx,sy,p.ua[0],LEN.ua);seg(k[0],k[1],p.fa[0],LEN.fa);
  const ha=p.lean+p.head,hx=sx+Math.sin(ha)*(6+LEN.head),hy=sy-Math.cos(ha)*(6+LEN.head);
  const hair=p.hair?'<path d="M-4,-12Q-16,-10 -14,6M2,-12Q-12,-14 -20,0M-11,-2Q-22,8 -16,22"/>':'';
  const eyes=p.eyes==='closed'?'<path d="M0,-3L4,-3M6,-3L10,-3"/>':`<circle cx="2" cy="-3.5" r="${p.eyes==='wide'?2.4:1.7}" fill="${p.color}" stroke="none"/><circle cx="8" cy="-3.5" r="${p.eyes==='wide'?2.4:1.7}" fill="${p.color}" stroke="none"/>`;
  const mouth=p.mouth==='smile'?'<path d="M8.56,3.82A4,4 0 0 1 1.44,3.82"/>':p.mouth==='big'?'<path d="M9.94,2.78A5,5 0 0 1 0.06,2.78Z"/>':p.mouth==='o'?'<circle cx="6" cy="4" r="2"/>':'<path d="M2,4L9,4"/>';
  const head=[p.x+hx*p.s*p.flip,p.y+hy*p.s];
  return {head,svg:`<g transform="translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(p.rot*180/PI)}) scale(${f2(p.s*p.flip)} ${f2(p.s)})" stroke="${p.color}" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">`+
    `<path d="${back}" opacity=".7"/><path d="${front}"/><circle cx="${f2(hx)}" cy="${f2(hy)}" r="${LEN.head}" fill="#0e1130"/>`+
    `<g transform="translate(${f2(hx)} ${f2(hy)}) rotate(${f2(ha*180/PI)})" stroke-width="2.4">${hair}${eyes}${mouth}</g></g>`};}
const CORAL='#ff6f91',GOLD='#ffcf5c';
const pr=k=>{let x=Math.sin(k*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
function baseJohn(t){const p=pose();idle(t,p);p.x=266;p.y=742;p.s=1.9;p.flip=1;p.mouth='big';p.head+=0.12;p.ua[0]=1.4;p.fa[0]=1.85;p.ua[1]=-2.8;p.fa[1]=-2.8-0.5*Math.sin(t*9);return p;}
function baseBrandi(t){const p=pose();idle(t+1.7,p);p.x=328;p.y=742;p.s=1.9;p.flip=-1;p.color=CORAL;p.hair=true;p.mouth='big';p.head+=0.12;p.ua[0]=0.55;p.fa[0]=0.75;p.ua[1]=-2.8;p.fa[1]=-2.8-0.5*Math.sin(t*9+2.1);return p;}
/* Pick lean and head angle so John's head centre lands on T (viewBox units) */
function aimJohn(p,T){let best=null;for(let i=0;i<=48;i++){const lean=i/48*1.25;const sx=p.x+Math.sin(lean)*LEN.torso*p.s,sy=p.y-Math.cos(lean)*LEN.torso*p.s;const dx=T[0]-sx,dy=T[1]-sy;const d=Math.abs(Math.hypot(dx,dy)-(6+LEN.head)*p.s);if(best===null||d<best.d)best={d,lean,ha:Math.atan2(dx,-dy)};}p.lean=best.lean;p.head=best.ha-best.lean;}
const PAUSE=1.6,FLURRY=4.4,CYCLE=PAUSE+FLURRY,KISS=0.46;
function scene(tt,ft,st){/* ft: seconds since the figures appeared; st: particle state */
  const jb=baseJohn(tt),bb=baseBrandi(tt);
  if(!(ft>=0)||(ft%CYCLE)<PAUSE){bb.ua[0]=1.1;bb.fa[0]=1.3;const B=figParts(bb),J=figParts(jb);return {svg:B.svg+J.svg,kiss:null};}
  const kt=(ft%CYCLE)-PAUSE;const k=Math.floor(ft/CYCLE)*100+Math.floor(kt/KISS);const u=(kt%KISS)/KISS;const w=u<.5?ease(u*2):ease((1-u)*2);
  /* Brandi: leaning back, eyes shut, beaming, arms fluttering */
  const fl=Math.sin(tt*14);bb.lean=-0.15+0.03*fl; /* a gentle lean back, inside the basket */bb.head=-0.3;bb.eyes='closed';bb.mouth='big';
  bb.ua=[2.1+0.25*fl,-(2.3+0.25*Math.sin(tt*14+1.3))];bb.fa=[bb.ua[0]+0.5,bb.ua[1]-0.5];bb.x+=1.5*Math.sin(tt*20);
  const B=figParts(bb);
  /* the kiss lands somewhere on her face, forehead to chin, on John's side */
  const phi=PI*(0.62+0.72*pr(k));const R=2*LEN.head*jb.s;const T=[B.head[0]+Math.cos(phi)*R,B.head[1]+Math.sin(phi)*R];
  const rest={lean:0.3,head:0.25};aimJohn(jb,T);jb.lean=rest.lean+(jb.lean-rest.lean)*w;jb.head=rest.head+(jb.head-rest.head)*w;
  jb.eyes='closed';jb.mouth=w>0.35?'o':'big';jb.ua=[1.15,1.0];jb.fa=[2.25,2.1];/* both hands on her face */
  const J=figParts(jb);
  let kiss=null;if(u>=0.5&&st.lastK!==k){st.lastK=k;const c=[(J.head[0]+B.head[0])/2,(J.head[1]+B.head[1])/2];kiss={at:[(c[0]+T[0])/2,(c[1]+T[1])/2],phi};}
  return {svg:B.svg+J.svg,kiss};}
/* smooch marks and hearts */
const LIPS='<path d="M-8,0 C-6,-7 -2,-7 0,-3 C2,-7 6,-7 8,0 C6,7 -6,7 -8,0 Z" fill="'+CORAL+'" stroke="none"/><path d="M-7,0 L7,0" stroke="#0e1130" stroke-width="1.6"/>';
const HEART='<path d="M0,3 c-5,-8 -16,-4 -12,5 c2,6 12,12 12,12 c0,0 10,-6 12,-12 c4,-9 -7,-13 -12,-5 z" stroke="none"/>';
function spawn(st,kiss){const [x,y]=kiss.at;const ang=kiss.phi+(pr(st.n++)-0.5)*1.4;const sp=120+pr(st.n++)*90;
  st.ps.push({kind:'lips',x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp-30,rot:(pr(st.n++)-0.5)*60,vr:(pr(st.n++)-0.5)*240,life:0,max:1.25,sc:1.4+pr(st.n++)*0.6});
  for(let i=0;i<2;i++)st.ps.push({kind:'heart',x:x+(pr(st.n++)-0.5)*20,y,vx:(pr(st.n++)-0.5)*50,vy:-50-pr(st.n++)*60,rot:(pr(st.n++)-0.5)*40,vr:(pr(st.n++)-0.5)*60,life:0,max:1.7,sc:0.45+pr(st.n++)*0.5,col:pr(st.n++)<0.3?GOLD:CORAL});}
function particles(st,dt){let out='';st.ps=st.ps.filter(q=>q.life<q.max);for(const q of st.ps){q.life+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.rot+=q.vr*dt;
  if(q.kind==='lips'){q.vx*=Math.pow(0.12,dt);q.vy=q.vy*Math.pow(0.12,dt)-40*dt;}else{q.vx*=Math.pow(0.5,dt);q.vy-=10*dt;q.x+=Math.sin(q.life*6+q.rot)*12*dt;}
  const a=q.life<0.1?q.life/0.1:Math.max(0,1-(q.life-q.max*0.55)/(q.max*0.45));
  out+=`<g transform="translate(${f2(q.x)} ${f2(q.y)}) rotate(${f2(q.rot)}) scale(${f2(q.sc)})" opacity="${f2(a)}" fill="${q.col||CORAL}">${q.kind==='lips'?LIPS:HEART}</g>`;}
  return out;}
const CSS=`.bal{display:block;width:100%;height:100%;overflow:visible}
.bal-go .bal-rise{animation:bal-rise 14s ease-in-out infinite alternate}
.bal-go .bal-sway{transform-origin:300px 300px;animation:bal-sway 7s ease-in-out infinite alternate}
.bal-go #clouds{animation:bal-clouds 16s linear infinite}
.bal-go #birds{animation:bal-birds 22s linear infinite}
#flame{opacity:0;transition:opacity 1.6s}
.bal-fire #flame{opacity:1}
.bal-fire .fl{transform-origin:300px 600px;animation:bal-flick .14s ease-in-out infinite alternate}
.bal-fire .fl-glow{transform-origin:300px 566px;animation:bal-glow .9s ease-in-out infinite alternate}
.bal-away .bal-lift{animation:bal-away 16s cubic-bezier(.45,0,.85,1) forwards}
.bal-away #clouds{animation-duration:6s}
@keyframes bal-rise{from{transform:translateY(26px)}to{transform:translateY(-54px)}}
@keyframes bal-sway{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}
@keyframes bal-clouds{0%{transform:translateY(-40px);opacity:0}12%{opacity:1}88%{opacity:1}100%{transform:translateY(160px);opacity:0}}
@keyframes bal-birds{from{transform:translate(0,0)}to{transform:translate(-140px,60px)}}
@keyframes bal-flick{from{transform:scale(.92,.86)}to{transform:scale(1.06,1.12)}}
@keyframes bal-glow{from{transform:scale(.9);opacity:.1}to{transform:scale(1.15);opacity:.22}}
@keyframes bal-away{from{transform:translateY(0)}to{transform:translateY(-1250px)}}`;
if(!document.getElementById('bal-css')){const st=document.createElement('style');st.id='bal-css';st.textContent=CSS;document.head.appendChild(st);}
const ORDER=['envelope','ropes','people','basket','clouds','birds'];
function mount(el,opts){opts=opts||{};el.innerHTML=SVG;const svg=el.querySelector('svg');
  let t=200;const timers=[];const figs=svg.querySelector('#figs'),sm=svg.querySelector('#smooch');figs.style.opacity=0;const t0=performance.now();let raf=0,figsAt=Infinity,last=0;const st={ps:[],n:1,lastK:null};
  (function frame(){const tt=(performance.now()-t0)/1000;const dt=Math.min(0.05,tt-last);last=tt;const sc=scene(tt,tt-figsAt,st);figs.innerHTML=sc.svg;if(sc.kiss){spawn(st,sc.kiss);if(opts.onKiss)try{opts.onKiss(st.n);}catch(e){}}sm.innerHTML=particles(st,dt);raf=requestAnimationFrame(frame);})();
  for(const id of ORDER){const g=svg.querySelector('#'+id);if(!g)continue;
    if(id==='people'){const at=t;timers.push(setTimeout(()=>{figs.style.transition='opacity .9s';figs.style.opacity=1;figsAt=(performance.now()-t0)/1000+1.2;},at));t+=900;}
    for(const s of g.querySelectorAll('path,circle')){if(s.closest('#figs'))continue;
      if(s.getAttribute('fill')&&s.getAttribute('fill')!=='none'){s.style.opacity=0;const at=t;timers.push(setTimeout(()=>{s.style.transition='opacity .4s';s.style.opacity=1;},at));t+=60;continue;}
      const L=s.getTotalLength();s.style.strokeDasharray=L+' '+L;s.style.strokeDashoffset=L;s.style.visibility='hidden';
      const ms=Math.min(1400,Math.max(220,L*1.6));const at=t;
      timers.push(setTimeout(()=>{s.style.visibility='';s.style.transition='stroke-dashoffset '+ms+'ms ease-in-out';s.style.strokeDashoffset=0;},at));
      t+=ms*(id==='envelope'?0.55:0.35);}}
  const drawn=t+300,FIRE=drawn+(opts.fireAt==null?3200:opts.fireAt),AWAY=drawn+(opts.awayAt==null?5800:opts.awayAt),awayMs=opts.awayMs||16000,GONE=AWAY+awayMs+200;
  svg.querySelector('.bal-lift').style.animationDuration=awayMs+'ms';
  timers.push(setTimeout(()=>{svg.classList.add('bal-go');if(opts.onDrawn)opts.onDrawn();},drawn));
  timers.push(setTimeout(()=>{svg.classList.add('bal-fire');if(opts.onFire)opts.onFire();},FIRE));
  timers.push(setTimeout(()=>{svg.classList.add('bal-away');if(opts.onAway)opts.onAway();},AWAY));
  timers.push(setTimeout(()=>{if(opts.onGone)opts.onGone();},GONE));
  return {destroy(){timers.forEach(clearTimeout);cancelAnimationFrame(raf);el.innerHTML='';},drawMs:drawn,goneMs:GONE};}
/* Enso: one round brushstroke. 'cw' when drawn clockwise, 'ccw' the other way, false otherwise. */
function isEnso(p){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const w=x1-x0,h=y1-y0;if(w<60||h<60||w/h<.6||w/h>1.65)return false;
  const first=p[0],last=p[p.length-1];if(Math.hypot(first[0]-last[0],first[1]-last[1])>.75*Math.max(w,h))return false;
  const cx=xs.reduce((a,b)=>a+b)/p.length,cy=ys.reduce((a,b)=>a+b)/p.length;const d=p.map(q=>Math.hypot(q[0]-cx,q[1]-cy));const m=d.reduce((a,b)=>a+b)/d.length;const sd=Math.sqrt(d.reduce((a,b)=>a+(b-m)*(b-m),0)/d.length);if(sd/m>.22||Math.min(...d)/m<.5)return false;
  let turn=0;for(let i=2;i<p.length;i++){const a1=Math.atan2(p[i-1][1]-p[i-2][1],p[i-1][0]-p[i-2][0]),a2=Math.atan2(p[i][1]-p[i-1][1],p[i][0]-p[i-1][0]);let dd=a2-a1;while(dd>Math.PI)dd-=2*Math.PI;while(dd<-Math.PI)dd+=2*Math.PI;turn+=dd;}
  if(Math.abs(turn)<4.6||Math.abs(turn)>8.2)return false;return turn>0?'cw':'ccw';}
function drawMs(){const el=document.createElement('div');el.style.cssText='position:absolute;left:-9999px;top:0;width:600px;height:900px';document.body.appendChild(el);const m=mount(el,{});const ms=m.drawMs;m.destroy();el.remove();return ms;}
window.Balloon={mount,SVG,isEnso,drawMs};
})();
