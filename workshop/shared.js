/* The workshop's shared pieces. Everything the five toys have in common lives here, under window.WS:
     WS.Stage(el, opts)        a canvas that fills its box, pointer events, a frame loop, timers, teardown
     WS.Dancers                John and Brandi, the site's own stick figures, dancing a looping partner phrase;
                               key poses, joints, outlines and a stand-in "video" frame, or the real video when it exists
     WS.Release.play(stage,..) the shared ending: the toy's last picture becomes the dance, the music box plays, the
                               dancers (dressed as in the card photo) glide into the photo's pose and become the photo,
                               gold script writes Merry Christmas, signed Brandi & John, with a quiet replay
     WS.Ladder(stage, diff, h) the help ladder: gentle nudge, stronger nudge, then the toy helps itself
     WS.sound                  Web Audio tones, honoring the calendar's sound toggle; WS.media unlocks sound on first touch
     WS.register(id, module)   how a toy joins the bench
   The real dance video goes at media/card/dance.mp4 (see WS.VIDEO_SRC). Until it is there, the rig stands in.
   The card photo is media/card/photo.jpg (WS.PHOTO_SRC); PHOTO_POSE is measured off it, so a new photo needs new numbers. */
(function(){
'use strict';
const WS=window.WS={};
WS.VIDEO_SRC='media/card/dance.mp4';
WS.NIGHT='#0e1130';WS.NIGHT2='#1a1e4d';WS.INK='#f5f2ff';WS.MUTED='#aaa7cc';WS.GOLD='#ffcf5c';WS.GOLD2='#ffd66b';WS.CORAL='#ff6f91';
WS.JEWELS=['#b3243f','#1f7a4d','#3a3f86','#c48a1c','#ff6f91','#4da3ff'];
WS.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
WS.clamp=clamp;WS.lerp=lerp;WS.ease=ease;
const PI=Math.PI;
/* ---------- sound: the calendar's toggle, read from the same localStorage it saves to ---------- */
function soundOn(){try{const s=JSON.parse(localStorage.getItem('advent-2026')||'null');if(s&&'sound' in s)return !!s.sound;}catch(e){}return true;}
let AC=null;
const sound=WS.sound={
  on:soundOn,
  ctx(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}return AC;},
  unlock(){const c=this.ctx();if(c&&c.state==='suspended')c.resume().catch(()=>{});},
  /* one tone: f Hz, starting t0 s from now, dur s, with a soft attack; g0 is the peak gain */
  tone(f,t0,dur,type,g0,dest){if(!soundOn())return;const c=this.ctx();if(!c)return;try{const t=c.currentTime+(t0||0);const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.value=f;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(g0||.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(dest||c.destination);o.start(t);o.stop(t+dur+.05);}catch(e){}},
  /* a music-box note: a bright strike that rings and fades */
  box(f,t0,dur,g0){if(!soundOn())return;const c=this.ctx();if(!c)return;try{const t=c.currentTime+(t0||0),d=dur||1.2;
    for(const [m,gg,ty] of [[1,1,'sine'],[3,.18,'sine'],[5.4,.05,'triangle']]){const o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.value=f*m;const peak=(g0||.16)*gg;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.006);g.gain.exponentialRampToValueAtTime(peak*.4,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+d/(m>1?2:1));o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.05);}}catch(e){}},
  chime(){this.tone(880,0,.5);this.tone(1320,.12,.6);},
  tick(i){this.box([523,587,659,698,784,880,988,1047][(i||0)%8],0,.5,.08);},
  snap(){this.tone(900,0,.08,'square',.05);},
  thud(){this.tone(140,0,.25,'sine',.2);},
  /* a held tone whose pitch and level follow a value; returns {set(level 0..1, pitch), stop()} */
  drone(base){if(!soundOn())return {set(){},stop(){}};const c=this.ctx();if(!c)return {set(){},stop(){}};
    const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='triangle';o.frequency.value=base||110;f.type='lowpass';f.frequency.value=600;g.gain.value=.0001;o.connect(f).connect(g).connect(c.destination);o.start();
    let dead=false;return {set(level,pitch){if(dead)return;const t=c.currentTime;g.gain.setTargetAtTime(clamp(level,0,1)*.09+.0001,t,.08);if(pitch)o.frequency.setTargetAtTime(pitch,t,.08);f.frequency.setTargetAtTime(400+level*1400,t,.1);},
      stop(){if(dead)return;dead=true;const t=c.currentTime;g.gain.setTargetAtTime(.0001,t,.12);setTimeout(()=>{try{o.stop();}catch(e){}},600);}};}
};
/* ---------- media unlock: browsers allow sound only from a touch, so the first touch in a toy primes everything ---------- */
const media=WS.media={unlocked:false,video:null,
  unlock(){if(this.unlocked)return;this.unlocked=true;sound.unlock();const v=this.video;if(v&&!v.__primed){v.__primed=true;v.muted=false;const p=v.play();if(p&&p.then)p.then(()=>{v.pause();v.currentTime=0;}).catch(()=>{v.__primed=false;});}}};
/* ---------- the dancers ---------- */
/* The stick-figure rig from the balloon (and the flight tracker before it): hip at the origin, torso up, four limbs of two
   segments, a round head. Angles are from straight down, positive toward +x; flip mirrors a figure. */
const LEN={torso:42,ua:22,fa:20,th:26,sh:26,head:12,neck:6};
function basePose(){return {x:0,y:0,s:1,flip:1,lean:0,head:0,ua:[.15,-.15],fa:[.25,-.25],th:[.1,-.1],sh:[.1,-.1],spin:0,color:WS.INK,hair:false,mouth:'smile',eyes:'open'};}
/* joints in figure space (before x/y/s/flip): hip, shoulder, head, and for each side [front,back]: elbow, hand, knee, foot */
function figJoints(p){const D=(a,l)=>[Math.sin(a)*l,Math.cos(a)*l];const J={hip:[0,0]};const sx=Math.sin(p.lean)*LEN.torso,sy=-Math.cos(p.lean)*LEN.torso;J.sh=[sx,sy];
  const ha=p.lean+p.head;J.head=[sx+Math.sin(ha)*(LEN.neck+LEN.head),sy-Math.cos(ha)*(LEN.neck+LEN.head)];J.headA=ha;
  J.elbow=[];J.hand=[];J.knee=[];J.foot=[];for(let i=0;i<2;i++){let d=D(p.ua[i],LEN.ua);const e=[sx+d[0],sy+d[1]];d=D(p.fa[i],LEN.fa);J.elbow[i]=e;J.hand[i]=[e[0]+d[0],e[1]+d[1]];
    d=D(p.th[i],LEN.th);const k=[d[0],d[1]];d=D(p.sh[i],LEN.sh);J.knee[i]=k;J.foot[i]=[k[0]+d[0],k[1]+d[1]];}
  return J;}
/* figure space to frame space; spin squeezes the figure sideways as she turns */
function toFrame(p,q){const sq=p.spin?Math.cos(p.spin*2*PI):1;return [p.x+q[0]*p.s*p.flip*sq,p.y+q[1]*p.s];}
/* polylines of one figure in frame space: [{pts,w,back}] where w is a line-weight factor */
function figLines(p){const J=figJoints(p),T=q=>toFrame(p,q);const L=[];
  L.push({pts:[T(J.sh),T(J.elbow[1]),T(J.hand[1])],w:1,back:true});L.push({pts:[T(J.hip),T(J.knee[1]),T(J.foot[1])],w:1,back:true});
  L.push({pts:[T(J.hip),T(J.sh)],w:1.15});L.push({pts:[T(J.hip),T(J.knee[0]),T(J.foot[0])],w:1});L.push({pts:[T(J.sh),T(J.elbow[0]),T(J.hand[0])],w:1});
  return L;}
function headOf(p){const J=figJoints(p);return {c:toFrame(p,J.head),r:LEN.head*p.s,a:J.headA,J};}
/* ---- the dance: key poses for both, looping. Brandi stands left facing right, John right facing left, as in their card photo.
   (The keys below were written the other way round; the line after them mirrors the whole phrase.) ---- */
/* Each key: time in seconds and the two poses. Angles: ua/fa/th/sh = [front, back] from straight down, + toward facing. */
const FLOOR_Y=0; /* the hip height is the reference; feet reach about 52 units below it */
function J(o){return Object.assign(basePose(),{x:-30,y:0,s:1,flip:1,color:WS.INK},o);}
function Bp(o){return Object.assign(basePose(),{x:30,y:0,s:.95,flip:-1,color:WS.CORAL,hair:true,mouth:'big'},o);}
const KEYS=[
 {t:0,  name:'frame',  j:J({lean:.04,head:.1, ua:[1.25,-.5],fa:[2.05,-.9],th:[.1,-.15],sh:[.1,-.1]}),
                        b:Bp({lean:-.04,head:.12,ua:[1.25,-.55],fa:[2.0,-.85],th:[.1,-.15],sh:[.12,-.1]})},
 {t:.9, name:'step',   j:J({x:-26,lean:.1,head:.1,ua:[1.25,-.5],fa:[2.05,-.9],th:[.5,-.3],sh:[.2,-.5]}),
                        b:Bp({x:26,lean:-.02,head:.1,ua:[1.25,-.55],fa:[2.0,-.85],th:[-.25,.4],sh:[-.1,.2]})},
 {t:1.8,name:'sway',   j:J({x:-24,lean:-.12,head:.18,ua:[1.1,-.5],fa:[1.9,-.9],th:[-.2,.35],sh:[-.1,.1]}),
                        b:Bp({x:24,lean:.12,head:.2,ua:[1.1,-.6],fa:[1.9,-.9],th:[.35,-.2],sh:[.1,-.1]})},
 {t:2.7,name:'lift',   j:J({x:-26,lean:.02,head:.25,ua:[2.6,-.5],fa:[3.0,-.9],th:[.1,-.15],sh:[.1,-.1]}),
                        b:Bp({x:22,lean:-.02,head:.3,ua:[2.7,-.55],fa:[3.0,-.85],th:[.1,-.15],sh:[.1,-.1]})},
 {t:3.5,name:'turn',   j:J({x:-26,lean:.02,head:.2,ua:[2.6,-.5],fa:[3.0,-.9],th:[.1,-.15],sh:[.1,-.1]}),
                        b:Bp({x:22,lean:0,head:0,spin:.5,ua:[2.7,-.55],fa:[3.0,-.85],th:[.25,-.25],sh:[0,0]})},
 {t:4.3,name:'turned', j:J({x:-26,lean:.04,head:.14,ua:[1.3,-.5],fa:[2.1,-.9],th:[.1,-.15],sh:[.1,-.1]}),
                        b:Bp({x:24,lean:-.04,head:.12,spin:1,ua:[1.25,-.55],fa:[2.0,-.85],th:[.1,-.15],sh:[.12,-.1]})},
 {t:5.2,name:'close',  j:J({x:-18,lean:.08,head:.1,ua:[1.0,-.4],fa:[2.2,-.7],th:[.3,-.3],sh:[.1,-.2]}),
                        b:Bp({x:18,lean:-.06,head:.1,ua:[.9,-.4],fa:[2.3,-.7],th:[.3,-.3],sh:[.1,-.2]})},
 {t:6.1,name:'dip',    j:J({x:-10,lean:.55,head:-.1,ua:[1.6,.2],fa:[2.6,.9],th:[.9,-.5],sh:[.0,-.4]}),
                        b:Bp({x:26,y:-2,lean:-1.1,head:-.35,ua:[1.6,-1.6],fa:[2.2,-2.0],th:[-.25,.9],sh:[-.2,.2]})},
 {t:7.0,name:'held',   j:J({x:-10,lean:.5,head:-.05,ua:[1.6,.2],fa:[2.6,.9],th:[.9,-.5],sh:[.0,-.4]}),
                        b:Bp({x:26,y:-2,lean:-1.05,head:-.4,ua:[1.7,-1.6],fa:[2.3,-2.1],th:[-.25,.95],sh:[-.2,.2]})},
 {t:7.9,name:'rise',   j:J({x:-22,lean:.12,head:.12,ua:[1.25,-.5],fa:[2.05,-.9],th:[.3,-.25],sh:[.1,-.2]}),
                        b:Bp({x:24,lean:-.1,head:.15,ua:[1.25,-.55],fa:[2.0,-.85],th:[.2,-.2],sh:[.1,-.1]})},
];
for(const k of KEYS)for(const q of [k.j,k.b]){q.x=-q.x;q.flip=-q.flip;} /* mirrored: Brandi left, John right */
const LOOP=8.8; /* seconds; the last key eases back to the first */
function mixPose(a,b,u){const o=Object.assign({},a);for(const k of ['x','y','s','lean','head','spin'])o[k]=lerp(a[k],b[k],u);for(const k of ['ua','fa','th','sh'])o[k]=[lerp(a[k][0],b[k][0],u),lerp(a[k][1],b[k][1],u)];return o;}
function poseAt(t){t=((t%LOOP)+LOOP)%LOOP;let i=KEYS.length-1;while(i>0&&KEYS[i].t>t)i--;const a=KEYS[i],b=KEYS[(i+1)%KEYS.length];const t1=i===KEYS.length-1?LOOP:b.t;const u=ease(clamp((t-a.t)/(t1-a.t),0,1));
  const bob=Math.sin(t*2*PI/0.9)*1.2; /* a small bounce on the beat */
  const j=mixPose(a.j,b.j,u),bp=mixPose(a.b,b.b,u);j.y+=bob;bp.y+=bob*.8;return {john:j,brandi:bp,key:a.name,u};}
/* frame space: the pair stands around the origin, feet about 52 below the hip; FRAME is the design box that holds them */
const FRAME={w:170,h:190,cx:0,cy:-42}; /* a tight box around the pair: feet near +52, heads near -100 */ /* box centre in frame units: figures are drawn with hips at y=0, heads near y=-85 */
function frameToCanvas(W,H,pad){const sc=Math.min((W-2*(pad||0))/FRAME.w,(H-2*(pad||0))/FRAME.h);return {sc,ox:W/2-FRAME.cx*sc,oy:H/2-FRAME.cy*sc};}
/* draw one figure as the site draws them: lines with round caps, a filled head, hair for Brandi, a face */
function drawFigure(ctx,p,style){style=style||{};const lw=(style.lineWidth||2.8)*p.s,col=style.color||p.color;const lines=figLines(p);const H=headOf(p);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=col;ctx.fillStyle=col;
  if(style.glow){ctx.shadowColor=style.glow;ctx.shadowBlur=style.glowBlur||14;}
  const sil=style.silhouette;
  for(const L of lines){ctx.globalAlpha=(style.alpha==null?1:style.alpha)*(L.back&&!sil?.7:1);ctx.lineWidth=lw*L.w*(sil?3.2:1);ctx.beginPath();L.pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();}
  ctx.globalAlpha=style.alpha==null?1:style.alpha;
  ctx.beginPath();ctx.arc(H.c[0],H.c[1],H.r*(sil?1.25:1),0,7);if(sil){ctx.fill();}else{ctx.fillStyle=style.headFill||WS.NIGHT;ctx.fill();ctx.lineWidth=lw;ctx.stroke();}
  if(!sil&&style.face!==false){ctx.save();ctx.translate(H.c[0],H.c[1]);ctx.rotate(H.a*(p.flip));ctx.scale(p.s*p.flip*(p.spin?Math.max(.2,Math.abs(Math.cos(p.spin*2*PI))):1),p.s);ctx.lineWidth=2.2;ctx.strokeStyle=col;ctx.fillStyle=col;
    if(p.hair){ctx.beginPath();ctx.moveTo(-4,-12);ctx.quadraticCurveTo(-16,-10,-14,6);ctx.moveTo(2,-12);ctx.quadraticCurveTo(-12,-14,-20,0);ctx.moveTo(-11,-2);ctx.quadraticCurveTo(-22,8,-16,22);ctx.stroke();}
    if(p.eyes==='closed'){ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(4,-3);ctx.moveTo(6,-3);ctx.lineTo(10,-3);ctx.stroke();}else{ctx.beginPath();ctx.arc(2,-3.5,1.7,0,7);ctx.arc(8,-3.5,1.7,0,7);ctx.fill();}
    ctx.beginPath();if(p.mouth==='big'){ctx.arc(5,2.8,5,0,PI);}else{ctx.arc(5,3.8,4,0,PI);}ctx.stroke();ctx.restore();}
  ctx.restore();}
/* probe for the real video once; the rig stands in until it is there */
let video=null,videoState='unknown',videoWaiters=[];
function probeVideo(){if(videoState!=='unknown')return;videoState='probing';const v=document.createElement('video');v.src=WS.VIDEO_SRC;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.loop=true;v.crossOrigin='anonymous';
  const done=ok=>{if(videoState!=='probing')return;videoState=ok?'ready':'none';if(ok){video=v;media.video=v;}videoWaiters.forEach(f=>f(ok));videoWaiters=[];};
  v.addEventListener('loadeddata',()=>done(true),{once:true});v.addEventListener('error',()=>done(false),{once:true});setTimeout(()=>done(false),8000);v.load();}
const Dancers=WS.Dancers={LOOP,KEYS,FRAME,LEN,poseAt,figJoints,figLines,headOf,drawFigure,frameToCanvas,
  hasVideo(){return videoState==='ready';},video(){return video;},
  whenProbed(f){if(videoState==='ready'||videoState==='none')f(videoState==='ready');else{videoWaiters.push(f);probeVideo();}},
  /* joints of both figures in frame units at time t: {john:{hip,sh,head,elbow[],hand[],knee[],foot[]}, brandi:{...}} */
  joints(t){const P=poseAt(t);const out={};for(const who of ['john','brandi']){const p=P[who],Jr=figJoints(p),T=q=>toFrame(p,q);out[who]={hip:T(Jr.hip),sh:T(Jr.sh),head:T(Jr.head),elbow:Jr.elbow.map(T),hand:Jr.hand.map(T),knee:Jr.knee.map(T),foot:Jr.foot.map(T),headR:LEN.head*p.s};}return out;},
  /* outlines (polylines plus head circles) of one or both figures in frame units */
  outline(t,who){const P=poseAt(t);const names=who==='both'||!who?['john','brandi']:[who];const lines=[],heads=[];for(const n of names){const p=P[n];lines.push(...figLines(p).map(L=>({pts:L.pts,who:n})));const H=headOf(p);heads.push({c:H.c,r:H.r,who:n});}return {lines,heads};},
  /* points sampled evenly along the outlines, n of them, in frame units; handy for stars and particles */
  samplePoints(t,n,who){const o=this.outline(t,who);const segs=[];let total=0;for(const L of o.lines)for(let i=1;i<L.pts.length;i++){const a=L.pts[i-1],b=L.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);segs.push({a,b,l,who:L.who});total+=l;}
    for(const h of o.heads){const l=2*PI*h.r;segs.push({h,l,who:h.who});total+=l;}
    const out=[];const step=total/n;let acc=step*.5;for(const s of segs){while(acc<=s.l){const u=acc/s.l;if(s.h){const a=u*2*PI;out.push({p:[s.h.c[0]+Math.cos(a)*s.h.r,s.h.c[1]+Math.sin(a)*s.h.r],who:s.who});}else out.push({p:[lerp(s.a[0],s.b[0],u),lerp(s.a[1],s.b[1],u)],who:s.who});acc+=step;}acc-=s.l;}return out;},
  /* draw both dancers at time t into a canvas box: fit = {x,y,w,h} in CSS px of ctx; style as drawFigure's */
  draw(ctx,t,fit,style){const P=poseAt(t);const f=frameToCanvas(fit.w,fit.h,style&&style.pad||10);ctx.save();ctx.translate(fit.x+f.ox,fit.y+f.oy);ctx.scale(f.sc,f.sc);
    const s2=Object.assign({},style);if(s2.lineWidth)s2.lineWidth=style.lineWidth/f.sc;
    const order=P.brandi.spin&&Math.cos(P.brandi.spin*2*PI)<0?['john','brandi']:['brandi','john'];for(const n of order)drawFigure(ctx,P[n],Object.assign({},s2,style&&style.colors?{color:style.colors[n]}:{}));ctx.restore();return f;},
  /* the stand-in scene behind the dancers: floor glow and string lights */
  drawScene(ctx,t,W,H){ctx.save();const g=ctx.createRadialGradient(W/2,H*.78,10,W/2,H*.78,W*.6);g.addColorStop(0,'rgba(255,207,92,.28)');g.addColorStop(1,'rgba(255,207,92,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(60,66,140,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,H*.07);ctx.quadraticCurveTo(W/2,H*.17,W,H*.07);ctx.stroke();
    const cols=['#ff4d5e','#ffd93b','#49d17a','#4da3ff','#ff9a3c','#c77dff'];for(let i=0;i<9;i++){const u=(i+.5)/9,x=u*W,y=H*.07+(H*.1)*4*u*(1-u)*.5+6;const k=.6+.4*Math.sin(t*2.4+i*.9);ctx.fillStyle=cols[i%6];ctx.shadowColor=cols[i%6];ctx.shadowBlur=10*k;ctx.globalAlpha=.55+.45*k;ctx.beginPath();ctx.arc(x,y,3.6,0,7);ctx.fill();}
    ctx.restore();},
  /* one full stand-in frame (scene + dancers) into ctx of size W,H; this is what the video replaces */
  frame(ctx,t,W,H,style){ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);this.drawScene(ctx,t,W,H);this.draw(ctx,t,{x:0,y:H*.08,w:W,h:H*.84},Object.assign({lineWidth:3.4,glow:'rgba(255,255,255,.25)',glowBlur:10},style||{}));},
  /* a live source for toys that sample pixels (the kaleidoscope): the video when playing, else a canvas the caller keeps fed */
  source(){return videoState==='ready'?video:null;}};
/* ---------- the dancers, dressed for the card: white tees, red pajama bottoms, Santa hats, and at the end a glass each ---------- */
/* A dressed figure is plain points in canvas px, so two of them can be blended: the live dance pose and the pose of the card
   photo. Arm 0 holds the glass. The photo's pose is measured off the photo, as fractions of its width and height. */
const TEE='#fbfaf6',PJ='#c7233b',PJ2='#a51c31',WINE='#5a0f22',BLONDE='#f0cf7a';
WS.PHOTO_SRC='media/card/photo.jpg';
let card=null;
WS.cardPhoto=function(){if(!card){const img=new Image();card={img,ok:false};img.onload=()=>{card.ok=img.naturalWidth>0;};img.src=WS.PHOTO_SRC;}return card;};
const PHOTO_POSE={
  brandi:{head:[.44,.405],neck:[.43,.5],sh:[[.53,.54],[.295,.55]],elbow:[[.56,.69],[.215,.74]],hand:[[.63,.555],[.195,.945]],hip:[.43,.86],hp:[[.515,.86],[.345,.86]],knee:[[.52,1.08],[.33,1.08]],foot:[[.52,1.35],[.33,1.35]],
    bowl:[.64,.475],base:[.64,.64],hatA:.55,hatL:1.2,hatUp:.8,hatW:1.06,tee:.67,pantW:.185,maskR:.085},
  john:{head:[.605,.352],neck:[.635,.44],sh:[[.785,.465],[.575,.475]],elbow:[[.9,.63],[.4,.56]],hand:[[.83,.45],[.235,.585]],hip:[.74,.8],hp:[[.81,.8],[.675,.8]],knee:[[.82,1.04],[.67,1.04]],foot:[[.82,1.3],[.67,1.3]],
    bowl:[.8,.4],base:[.845,.545],hatA:.02,hatL:1.75,hatUp:1.2,hatW:1,tee:.78,pantW:.16,maskR:.08}};
/* where the photo sits in a W by H box: it covers the box, but never crops the band from the hat tips to the pajamas */
function photoRect(W,H,img){const pw=img.naturalWidth,ph=img.naturalHeight,K0=.17,K1=.97;let sc=Math.max(W/pw,H/ph);if(H/(ph*sc)<K1-K0)sc=H/((K1-K0)*ph);
  const w=pw*sc,h=ph*sc,X0=.15,X1=.9; /* and, side to side, keeps her hanging hand and his glass in view when it can */
  const x=(X1-X0)*w<=W?clamp(clamp((W-w)/2,-X0*w,W-X1*w),Math.min(0,W-w),Math.max(0,W-w)):W/2-(X0+X1)/2*w;return {x,y:clamp(clamp((H-h)/2,-K0*h,H-K1*h),H-h,0),w,h};}
function dressOf(p,who,X){const Jr=figJoints(p),C=q=>{const f=toFrame(p,q);return [X.ox+f[0]*X.sc,X.oy+f[1]*X.sc];};const u=X.sc*p.s,sq=p.spin?Math.cos(p.spin*2*PI):1,dx=2.5*u*p.flip*sq;
  const sh=C(Jr.sh),hip=C(Jr.hip),hand=Jr.hand.map(C),hr=LEN.head*u;
  return {who,color:p.color,unit:u,head:C(Jr.head),headR:hr,neck:sh,sh:[[sh[0]+dx,sh[1]],[sh[0]-dx,sh[1]]],elbow:Jr.elbow.map(C),hand,hip,hp:[[hip[0]+dx*.8,hip[1]],[hip[0]-dx*.8,hip[1]]],knee:Jr.knee.map(C),foot:Jr.foot.map(C),
    faceRot:Jr.headA*p.flip,faceSX:p.flip*(p.spin?Math.max(.2,Math.abs(sq)):1),front:0,hatA:-.3*p.flip,hatL:1.9*hr,hatUp:.8,hatW:1.02,hatB:.5,
    bowl:[hand[0][0],hand[0][1]-1.1*hr],base:[hand[0][0],hand[0][1]+.35*hr],bowlR:.7*hr,glass:0,pantW:8.5*u,shirtW:9*u,sleeveW:6.5*u,armW:1.7*u,maskR:hr,tee:who==='brandi'?.8:.97};}
function photoDress(who,R,color){const q=PHOTO_POSE[who],P=a=>[R.x+a[0]*R.w,R.y+a[1]*R.h],hr=.068*R.w;
  return {who,color,unit:hr/LEN.head,head:P(q.head),headR:hr,neck:P(q.neck),sh:q.sh.map(P),elbow:q.elbow.map(P),hand:q.hand.map(P),hip:P(q.hip),hp:q.hp.map(P),knee:q.knee.map(P),foot:q.foot.map(P),
    faceRot:0,faceSX:1,front:1,hatA:q.hatA,hatL:q.hatL*hr,hatUp:q.hatUp,hatW:q.hatW,hatB:.85,bowl:P(q.bowl),base:P(q.base),bowlR:.07*R.w,glass:1,pantW:q.pantW*R.w,shirtW:.035*R.w,sleeveW:.07*R.w,armW:.05*R.w,maskR:q.maskR*R.w,tee:q.tee};}
function mixDress(a,b,t){const o={who:a.who,color:a.color};for(const k in a){const v=a[k];if(typeof v==='number')o[k]=lerp(v,b[k],t);else if(Array.isArray(v))o[k]=typeof v[0]==='number'?[lerp(v[0],b[k][0],t),lerp(v[1],b[k][1],t)]:v.map((q,i)=>[lerp(q[0],b[k][i][0],t),lerp(q[1],b[k][i][1],t)]);}return o;}
function shiftDress(d,dx,dy){for(const k in d){const v=d[k];if(!Array.isArray(v))continue;if(typeof v[0]==='number'){v[0]+=dx;v[1]+=dy;}else for(const q of v){q[0]+=dx;q[1]+=dy;}}return d;}
/* o.sil draws the same shapes in solid white, each fattened by o.grow px: the mask the photo is revealed through. In the mask the
   arms and heads take the photo's own widths (armW, maskR), so what shows through is whole arms and whole heads of hair. */
function drawDressed(ctx,D,o){o=o||{};const sil=!!o.sil,g=o.grow||0,u=D.unit,lw=1.7*u,A=o.alpha==null?1:o.alpha,ink=sil?'#fff':D.color,hr=D.headR;
  const C=c=>sil?'#fff':c,mid=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  const HAIR=[[[-11.5,-1],[-23,27],[-26.5,46]],[[10.6,3.5],[10.6,27],[5.3,50]]].map(h=>h.map(q=>[D.head[0]+q[0]*u,D.head[1]+q[1]*u])); /* her hair, as it falls in the photo */
  const line=(pts,w,col)=>{ctx.strokeStyle=C(col);ctx.lineWidth=w+g;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();};
  const dot=(c,r,col)=>{ctx.fillStyle=C(col);ctx.beginPath();ctx.arc(c[0],c[1],r+g/2,0,7);ctx.fill();};
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=A;if(o.glow&&!sil){ctx.shadowColor=o.glow;ctx.shadowBlur=o.glowBlur||10;}
  const arm=i=>{line([D.sh[i],D.elbow[i],D.hand[i]],sil?D.armW:lw,ink);line([D.sh[i],mid(D.sh[i],D.elbow[i],.55)],D.sleeveW,TEE);};
  const leg=i=>{line([D.hp[i],D.knee[i],D.foot[i]],lw,ink);const cuff=mid(D.knee[i],D.foot[i],.86);line([D.hp[i],D.knee[i],cuff],D.pantW,i?PJ2:PJ);
    if(!sil){/* the print: small white marks down the leg */ctx.save();ctx.shadowBlur=0;ctx.fillStyle='rgba(255,255,255,.8)';let n=i;for(const [a,b] of [[D.hp[i],D.knee[i]],[D.knee[i],cuff]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;
      for(const t of [.3,.62,.94]){const sd=(n++%2?1:-1)*D.pantW*.22,q=mid(a,b,t);ctx.beginPath();ctx.arc(q[0]+nx*sd,q[1]+ny*sd,D.pantW*.075,0,7);ctx.fill();}}ctx.restore();}};
  arm(1);line([D.neck,D.hip],sil?Math.hypot(D.sh[0][0]-D.sh[1][0],D.sh[0][1]-D.sh[1][1]):lw*1.15,ink);leg(1);leg(0);line([D.hp[0],D.hp[1]],D.pantW,PJ);
  /* the tee */
  const tl=sil?1:D.tee,w0=mid(D.sh[0],D.hp[0],tl),w1=mid(D.sh[1],D.hp[1],tl);ctx.fillStyle=C(TEE);ctx.strokeStyle=C(TEE);ctx.lineWidth=D.shirtW+g;ctx.beginPath();ctx.moveTo(D.sh[0][0],D.sh[0][1]);ctx.lineTo(D.sh[1][0],D.sh[1][1]);ctx.lineTo(w1[0],w1[1]);ctx.lineTo(w0[0],w0[1]);ctx.closePath();ctx.fill();ctx.stroke();
  arm(0);
  /* the glass, in hand 0 */
  if(D.glass>.02){ctx.save();ctx.globalAlpha=A*clamp(D.glass,0,1);const b=D.bowl,r=D.bowlR;
    if(sil){dot(b,r,'#fff');line([b,D.base],lw,'#fff');}
    else{ctx.shadowBlur=0;line([[b[0],b[1]+r],D.base],lw*.6,'rgba(255,255,255,.8)');line([[D.base[0]-r*.45,D.base[1]],[D.base[0]+r*.45,D.base[1]]],lw*.6,'rgba(255,255,255,.8)');
      ctx.fillStyle=WINE;ctx.beginPath();ctx.arc(b[0],b[1],r*.93,.12,PI-.12);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=lw*.6;ctx.beginPath();ctx.arc(b[0],b[1],r,0,7);ctx.stroke();}
    ctx.restore();}
  /* head, hair, face */
  if(sil){dot(D.head,D.maskR,'#fff');line([D.head,D.neck],D.maskR*1.1,'#fff');if(D.who==='brandi'&&D.front>.5)for(const h of HAIR)line(h,14*u,'#fff');}else{ctx.fillStyle=WS.NIGHT;ctx.beginPath();ctx.arc(D.head[0],D.head[1],hr,0,7);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=lw;ctx.stroke();
    ctx.save();ctx.shadowBlur=0;ctx.translate(D.head[0],D.head[1]);ctx.rotate(D.faceRot);
    if(D.who==='brandi'){/* her hair: the rig's side sweep while she dances; long and loose once she faces us */
      if(D.front<.98){ctx.save();ctx.scale(u*D.faceSX,u);ctx.globalAlpha=A*(1-D.front);ctx.strokeStyle=ink;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-4,-12);ctx.quadraticCurveTo(-16,-10,-14,6);ctx.moveTo(2,-12);ctx.quadraticCurveTo(-12,-14,-20,0);ctx.moveTo(-11,-2);ctx.quadraticCurveTo(-22,8,-16,22);ctx.stroke();ctx.restore();}
      if(D.front>.02){ctx.save();ctx.rotate(-D.faceRot);ctx.translate(-D.head[0],-D.head[1]);ctx.globalAlpha=A*D.front;ctx.strokeStyle=BLONDE;ctx.lineWidth=2.6*u;ctx.beginPath();for(const h of HAIR)for(const off of [-3*u,3*u]){ctx.moveTo(h[0][0]+off,h[0][1]);ctx.quadraticCurveTo(h[1][0]+off*1.6,h[1][1],h[2][0]+off,h[2][1]-Math.abs(off)*2+6*u);}ctx.stroke();ctx.restore();}}
    ctx.scale(u*D.faceSX,u);const ox=5*(1-D.front);ctx.lineWidth=2.2;ctx.strokeStyle=ink;ctx.fillStyle=ink;
    ctx.beginPath();ctx.arc(ox-3,-3.5,1.7,0,7);ctx.arc(ox+3,-3.5,1.7,0,7);ctx.fill();
    ctx.beginPath();ctx.arc(ox,D.who==='brandi'?2.8:3.8,D.who==='brandi'?5:4,0,PI);ctx.stroke();ctx.restore();}
  /* the hat */
  const up=[Math.sin(D.faceRot),-Math.cos(D.faceRot)],pr=[-up[1],up[0]],B=[D.head[0]+up[0]*hr*D.hatUp,D.head[1]+up[1]*hr*D.hatUp],ha=D.faceRot+D.hatA,tip=[B[0]+Math.sin(ha)*D.hatL,B[1]-Math.cos(ha)*D.hatL],e0=[B[0]-pr[0]*hr*D.hatW,B[1]-pr[1]*hr*D.hatW],e1=[B[0]+pr[0]*hr*D.hatW,B[1]+pr[1]*hr*D.hatW];
  ctx.fillStyle=C(PJ);ctx.strokeStyle=C(PJ);ctx.lineWidth=lw+g;ctx.beginPath();ctx.moveTo(e0[0],e0[1]);ctx.lineTo(tip[0],tip[1]);ctx.lineTo(e1[0],e1[1]);ctx.closePath();ctx.fill();ctx.stroke();
  line([e0,e1],hr*D.hatB,'#fff');dot(tip,hr*.3,'#fff');
  ctx.restore();}
/* a tree behind the dancers, as in the photo */
function drawTree(ctx,t,W,H){const x=W*.8,b=H*.9,h=H*.6,w=W*.4;ctx.save();ctx.globalAlpha=.5;ctx.fillStyle='#5a3a1e';ctx.fillRect(x-w*.05,b-h*.1,w*.1,h*.1);
  ctx.fillStyle='#1f6a45';for(const [a,c,f] of [[0,.42,.5],[.2,.68,.76],[.42,.92,1]]){ctx.beginPath();ctx.moveTo(x,b-h+a*h);ctx.lineTo(x-w/2*f,b-h+c*h);ctx.lineTo(x+w/2*f,b-h+c*h);ctx.closePath();ctx.fill();}
  const cols=['#ffd93b','#ff4d5e','#4da3ff','#fff4cf','#ff9a3c'];for(let i=0;i<11;i++){const v=.22+.66*((i*.37)%1),hw=w/2*(.12+.8*v)*.8,px=x+hw*(((i*.61)%1)*2-1),py=b-h+v*h,k=.5+.5*Math.sin(t*2.1+i*1.7);ctx.globalAlpha=.35+.5*k;ctx.fillStyle=cols[i%5];ctx.beginPath();ctx.arc(px,py,2.4,0,7);ctx.fill();}
  ctx.globalAlpha=.8;ctx.fillStyle=WS.GOLD2;ctx.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?3:7;ctx.lineTo(x+Math.cos(a)*r,b-h+Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.restore();}
WS.Dressed={PHOTO_POSE,photoRect,dressOf,photoDress,mixDress,drawDressed,drawTree};
/* ---------- music box: Carol of the Bells (Leontovych, 1914; public domain), a few bars as a stand-in soundtrack ---------- */
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const Music=WS.Music={timer:null,
  play(){this.stop();if(!soundOn())return;const c=sound.ctx();if(!c)return;const beat=.4;const seq=[];
    const ost=[[70,1],[69,.5],[70,.5],[67,1]]; /* Bb A Bb G */
    let tt=0;for(let bar=0;bar<16;bar++){let b=0;for(const [n,d] of ost){seq.push([n,tt+b*beat,.08]);b+=d;}
      if(bar>=2){const hi=bar<6?[[77,1],[76,.5],[77,.5],[74,1]]:[[79,1],[77,.5],[79,.5],[75,1]];let bb=0;for(const [n,d] of hi){seq.push([n,tt+bb*beat,.07]);bb+=d;}}
      if(bar>=6){seq.push([55,tt,.06]);seq.push([58,tt+1.5*beat,.05]);}
      tt+=3*beat;}
    const t0=c.currentTime+.05;for(const [n,at,g] of seq)sound.box(NOTE(n),at+.05,1.4,g);this.endsAt=performance.now()+tt*1000+800;},
  stop(){/* notes are scheduled once; nothing to cancel but the next loop */if(this.timer){clearTimeout(this.timer);this.timer=null;}}};
/* ---------- Stage ---------- */
/* el: the stage box. The canvas fills it at a capped pixel ratio. Pointer events come through on(type, fn) with
   {x,y,id,type,dx,dy,speed} in CSS px of the canvas; pointers are captured so a drag that leaves the box still ends. */
WS.Stage=function(el,opts){opts=opts||{};const S={el,W:0,H:0,dpr:1,pointers:new Map(),listeners:{},timers:new Set(),rafs:new Set(),dead:false,startedAt:performance.now(),solvedAt:null};
  const cv=document.createElement('canvas');cv.className='stage-canvas';el.appendChild(cv);S.canvas=cv;S.ctx=cv.getContext('2d',{alpha:false});
  const hint=document.createElement('div');hint.className='hint';el.appendChild(hint);
  function size(){const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return;S.W=r.width;S.H=r.height;S.dpr=Math.min(opts.maxDpr||2,devicePixelRatio||1);cv.width=Math.round(S.W*S.dpr);cv.height=Math.round(S.H*S.dpr);S.ctx.setTransform(S.dpr,0,0,S.dpr,0,0);emit('resize',{W:S.W,H:S.H});}
  const ro=new ResizeObserver(size);ro.observe(el);size();
  function emit(t,e){const L=S.listeners[t];if(L)for(const f of L.slice())try{f(e);}catch(err){console.error(err);}}
  S.on=(t,f)=>{(S.listeners[t]=S.listeners[t]||[]).push(f);return S;};S.off=(t,f)=>{const L=S.listeners[t];if(L)S.listeners[t]=L.filter(g=>g!==f);};S.emit=emit;
  const xy=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  function pev(e,type){const [x,y]=xy(e);const prev=S.pointers.get(e.pointerId);const now=performance.now();const o={x,y,id:e.pointerId,type,raw:e,t:now,dx:prev?x-prev.x:0,dy:prev?y-prev.y:0,dt:prev?now-prev.t:16,primary:e.isPrimary,ptype:e.pointerType};o.speed=o.dt>0?Math.hypot(o.dx,o.dy)/o.dt*1000:0;return o;}
  const down=e=>{if(S.dead)return;media.unlock();try{cv.setPointerCapture(e.pointerId);}catch(_){}const o=pev(e,'down');o.x0=o.x;o.y0=o.y;o.t0=o.t;S.pointers.set(e.pointerId,o);emit('down',o);e.preventDefault();};
  const move=e=>{if(S.dead||!S.pointers.has(e.pointerId)){if(!S.dead&&e.pointerType==='mouse'){const o=pev(e,'hover');emit('hover',o);}return;}const prev=S.pointers.get(e.pointerId);const o=pev(e,'move');o.x0=prev.x0;o.y0=prev.y0;o.t0=prev.t0;S.pointers.set(e.pointerId,o);emit('move',o);};
  const up=e=>{if(!S.pointers.has(e.pointerId))return;const prev=S.pointers.get(e.pointerId);const o=pev(e,e.type==='pointercancel'?'cancel':'up');o.x0=prev.x0;o.y0=prev.y0;o.t0=prev.t0;S.pointers.delete(e.pointerId);o.tap=o.t-o.t0<350&&Math.hypot(o.x-o.x0,o.y-o.y0)<12;emit('up',o);};
  cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  const noScroll=e=>{e.preventDefault();};cv.addEventListener('touchstart',noScroll,{passive:false});cv.addEventListener('touchmove',noScroll,{passive:false});cv.addEventListener('contextmenu',noScroll);
  /* frame loop: fn(dt seconds, t seconds since start) */
  S.loop=fn=>{let last=performance.now(),id=0;const step=now=>{if(S.dead||!S.rafs.has(h))return;const dt=Math.min(.05,(now-last)/1000);last=now;try{fn(dt,(now-S.startedAt)/1000);}catch(err){console.error(err);}id=requestAnimationFrame(step);};const h={stop(){S.rafs.delete(h);cancelAnimationFrame(id);}};S.rafs.add(h);id=requestAnimationFrame(step);return h;};
  S.after=(ms,fn)=>{const id=setTimeout(()=>{S.timers.delete(id);if(!S.dead)fn();},ms);S.timers.add(id);return id;};S.cancel=id=>{clearTimeout(id);S.timers.delete(id);};
  S.hint=(text,ms)=>{hint.textContent=text||'';hint.classList.toggle('on',!!text);if(text&&ms)S.after(ms,()=>{if(hint.textContent===text)hint.classList.remove('on');});};
  S.elapsed=()=>((S.solvedAt||performance.now())-S.startedAt)/1000;
  S.resetClock=()=>{S.startedAt=performance.now();S.solvedAt=null;};
  S.destroy=()=>{S.dead=true;ro.disconnect();for(const h of [...S.rafs])h.stop();for(const id of S.timers)clearTimeout(id);S.timers.clear();S.listeners={};cv.remove();hint.remove();};
  return S;};
/* ---------- the help ladder ---------- */
/* Times scale with difficulty. progress() marks progress and puts the clock back; stop() when the toy is solved or closed.
   h.gentle(), h.strong() fire once each per quiet spell; h.auto() when the toy should help itself to the answer. */
WS.Ladder=function(stage,difficulty,h){const mult={gentle:.8,medium:1,coy:1.3}[difficulty]||1;const T=[8,20,45].map(s=>s*1000*mult);let t0=performance.now(),fired=0,id=null,stopped=false;
  function arm(){if(id)stage.cancel(id);if(stopped||fired>=3)return;const wait=Math.max(50,t0+T[fired]-performance.now());id=stage.after(wait,()=>{id=null;if(stopped)return;const k=fired++;try{if(k===0&&h.gentle)h.gentle();else if(k===1&&h.strong)h.strong();else if(k===2&&h.auto)h.auto();}catch(e){console.error(e);}arm();});}
  arm();
  return {progress(){t0=performance.now();if(fired<3){fired=0;arm();}},softProgress(){t0=performance.now();arm();},stop(){stopped=true;if(id)stage.cancel(id);},stage:()=>fired,times:T};};
/* ---------- the release ---------- */
/* play(stage, {finalFrame(ctx,W,H), matchT, keepPlaying, onReplay}): the toy's last picture crossfades into the dance at matchT
   (seconds into the loop) so the first dance frame matches the pose it left; the dance runs with sound; gold script
   writes Merry Christmas; then a quiet replay. Returns {stop()}. The caller's own loops should already be stopped. */
WS.Release={play(stage,o){o=o||{};const ctx=stage.ctx;let dead=false;const T0=performance.now();const matchT=o.matchT||0;let phase='fade';
  const vid=Dancers.hasVideo()?Dancers.video():null;let vidOk=false;
  const scratch=document.createElement('canvas');
  /* The card ending (when there is no video): the dancers, dressed as in the photo, settle into its pose; a line of light passes
     down them and what it leaves behind is the photo, inside their shapes; the shapes swell until the photo fills the stage.
     If the photo has not arrived in time, the old ending plays. */
  const photo=vid?null:WS.cardPhoto();let finaleAt=-1,plainEnd=false;const GLIDE=2.2,HOLD=.6,FILL=1.3,GROW=2.6,sparks=[];let pcv=null;
  function photoCanvas(W,H,R){const cw=stage.canvas.width,ch=stage.canvas.height;if(pcv&&pcv.width===cw&&pcv.height===ch)return pcv;pcv=document.createElement('canvas');pcv.width=cw;pcv.height=ch;const c=pcv.getContext('2d'),img=photo.img;c.setTransform(stage.dpr,0,0,stage.dpr,0,0);
    if(R.w<W-1){const sc=Math.max(W/img.naturalWidth,H/img.naturalHeight)*1.15,w=img.naturalWidth*sc,h=img.naturalHeight*sc;c.drawImage(img,(W-w)/2,(H-h)/2,w,h);c.fillStyle='rgba(14,17,48,.72)';c.fillRect(0,0,W,H);} /* a wide stage: the photo itself, dimmed, fills the sides */
    c.drawImage(img,R.x,R.y,R.w,R.h);return pcv;}
  /* the dressed dance; k (0..1) blends the live pose into the photo's pose, R the photo's rectangle */
  function dressed(ctx,td,W,H,k,R){const tt=matchT+td;ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);Dancers.drawScene(ctx,tt,W,H);drawTree(ctx,tt,W,H);
    const P=poseAt(tt),f=frameToCanvas(W,H*.84,10),X={sc:f.sc,ox:f.ox,oy:H*.08+f.oy},e=ease(clamp(k||0,0,1)),hop=Math.sin(PI*e),F={};
    for(const who of ['john','brandi']){let d=dressOf(P[who],who,X);if(R&&e>0){d=mixDress(d,photoDress(who,R,d.color),e);shiftDress(d,0,-hop*3*d.unit);}F[who]=d;}
    const order=e>.5||(P.brandi.spin&&Math.cos(P.brandi.spin*2*PI)<0)?['john','brandi']:['brandi','john'];for(const n of order)drawDressed(ctx,F[n],{glow:'rgba(255,255,255,.25)',glowBlur:10});return F;}
  function sparkle(ctx,F,grow,gu,W,H){if(gu<=0||gu>=1)return;if(!sparks.length){const pts=[];for(const n of ['john','brandi']){const d=F[n];pts.push(d.head,d.neck,d.hip,d.hand[0],d.hand[1],d.elbow[0],d.elbow[1],d.bowl);}for(let i=0;i<72;i++)sparks.push({p:pts[i%pts.length],a:i/72*2*PI+Math.random()*.3,ph:Math.random()*7,r:1+Math.random()*1.6});}
    ctx.save();ctx.strokeStyle='#fff6d6';ctx.fillStyle='#fff6d6';ctx.shadowColor=WS.GOLD;ctx.shadowBlur=10;ctx.lineWidth=1.2;ctx.lineCap='round';
    for(const sp of sparks){const d=grow/2+8,x=sp.p[0]+Math.cos(sp.a)*d,y=sp.p[1]+Math.sin(sp.a)*d;if(x<-12||x>W+12||y<-12||y>H+12)continue;const tw=.5+.5*Math.sin(gu*46+sp.ph),r=sp.r*(1+1.6*tw);ctx.globalAlpha=Math.min(1,(1-gu)*1.4)*(.35+.65*tw);
      ctx.beginPath();ctx.moveTo(x-r*2.2,y);ctx.lineTo(x+r*2.2,y);ctx.moveTo(x,y-r*2.2);ctx.lineTo(x,y+r*2.2);ctx.stroke();ctx.beginPath();ctx.arc(x,y,r*.6,0,7);ctx.fill();}
    ctx.restore();}
  /* Merry Christmas over the photo: low, on a soft shade, clear of their faces */
  function onPhoto(ctx,ta,W,H){const u=clamp((ta-.5)/WRITE,0,1),u2=clamp((ta-.5-WRITE*.8)/1.2,0,1);if(u<=0)return;const g=ctx.createLinearGradient(0,H*.42,0,H);g.addColorStop(0,'rgba(14,17,48,0)');g.addColorStop(.55,'rgba(14,17,48,'+(.74*ease(clamp(u*3,0,1)))+')');g.addColorStop(1,'rgba(14,17,48,'+(.82*ease(clamp(u*3,0,1)))+')');
    ctx.fillStyle=g;ctx.fillRect(0,H*.42,W,H*.58);script(ctx,W,H,ease(u),u2,.72);if(u2>=1)showReplay();}
  function finale(ctx,td,tf,W,H){const R=photoRect(W,H,photo.img),pc=photoCanvas(W,H,R);
    if(WS.reduced){/* no gliding or swelling: the dance fades to the photo */const a=clamp(tf/1.2,0,1);dressed(ctx,td,W,H,0,null);ctx.globalAlpha=a;ctx.drawImage(pc,0,0,W,H);ctx.globalAlpha=1;onPhoto(ctx,tf-1.2,W,H);return;}
    const m=tf-GLIDE-HOLD;if(m>=FILL+GROW){ctx.drawImage(pc,0,0,W,H);onPhoto(ctx,m-FILL-GROW,W,H);return;}
    const F=dressed(ctx,td,W,H,tf/GLIDE,R);if(m<=0)return;
    const gu=clamp((m-FILL)/GROW,0,1),grow=Math.pow(gu,2.4)*Math.hypot(W,H)*2.3;
    scratch.width=stage.canvas.width;scratch.height=stage.canvas.height;const sx=scratch.getContext('2d');sx.setTransform(stage.dpr,0,0,stage.dpr,0,0);
    if(grow>0){sx.shadowColor='#fff';sx.shadowBlur=Math.min(22,grow*.5)*stage.dpr;} /* a soft edge to the swelling shapes */
    drawDressed(sx,F.john,{sil:true,grow});drawDressed(sx,F.brandi,{sil:true,grow});
    sx.shadowBlur=0;sx.shadowColor='transparent';sx.globalCompositeOperation='source-in';sx.drawImage(pc,0,0,W,H);sx.globalCompositeOperation='source-over';
    /* the wipe: above the line the photo, below it still the drawing; no double image */
    const wu=clamp(m/FILL,0,1);if(wu<1){const y0=Math.min(F.john.head[1],F.brandi.head[1])-F.john.headR*3.4,wy=lerp(y0,H+8,ease(wu));ctx.save();ctx.beginPath();ctx.rect(0,0,W,wy);ctx.clip();ctx.drawImage(scratch,0,0,W,H);ctx.restore();
      const g=ctx.createLinearGradient(0,wy-16,0,wy+3);g.addColorStop(0,'rgba(255,214,107,0)');g.addColorStop(.8,'rgba(255,214,107,.5)');g.addColorStop(1,'rgba(255,246,214,.95)');ctx.fillStyle=g;ctx.fillRect(0,wy-16,W,19);}
    else ctx.drawImage(scratch,0,0,W,H);
    sparkle(ctx,F,grow,gu,W,H);}
  function startVideo(){if(!vid)return;vid.loop=true;vid.muted=false;if(!o.keepPlaying)vid.currentTime=0; /* keepPlaying: the toy was already showing this playback; do not rewind */const p=vid.play();if(p&&p.then)p.then(()=>{vidOk=true;},()=>{vid.muted=true;vid.play().then(()=>{vidOk=true;showTap();}).catch(()=>{});});}
  function showTap(){const b=document.createElement('button');b.className='tapsound on';b.type='button';b.textContent='tap for sound';b.onclick=()=>{vid.muted=false;b.remove();};stage.el.appendChild(b);stage.after(12000,()=>b.remove());}
  const FADE=1.4,DANCE=vid?Math.max(6,Math.min(16,vid.duration||10)):LOOP,WRITE=3.2;
  let musicStarted=false;
  function dance(ctx,t,W,H){if(vid&&vidOk&&vid.readyState>=2){const vw=vid.videoWidth,vh=vid.videoHeight,s=Math.max(W/vw,H/vh),dw=vw*s,dh=vh*s;ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);ctx.drawImage(vid,(W-dw)/2,(H-dh)/2,dw,dh);}else dressed(ctx,t,W,H,0,null);}
  const text='Merry Christmas',sig='Brandi & John';
  function script(ctx,W,H,u,u2,yf){let size=Math.min(W*.14,64);ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+size+'px Caveat, cursive';let tw=ctx.measureText(text).width;if(tw>W*.86){size*=W*.86/tw;ctx.font='700 '+size+'px Caveat, cursive';tw=ctx.measureText(text).width;}const y=H*(yf||.5);const x0=W/2-tw/2;
    /* the thread writes left to right: reveal through a moving mask, a bright bead at the pen */
    ctx.save();ctx.beginPath();ctx.rect(0,y-size,x0+tw*u+size*.1,size*2);ctx.clip();ctx.shadowColor='rgba(255,207,92,.7)';ctx.shadowBlur=22;ctx.fillStyle=WS.GOLD;ctx.fillText(text,W/2,y);ctx.restore();
    if(u<1){const px=x0+tw*u;ctx.fillStyle='#fff6d6';ctx.shadowColor='#ffcf5c';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(px,y+size*.05*Math.sin(u*40),3.2,0,7);ctx.fill();}
    if(u2>0){ctx.globalAlpha=clamp(u2,0,1);ctx.font='700 '+(size*.5)+'px Caveat, cursive';ctx.fillStyle=WS.CORAL;ctx.shadowBlur=0;ctx.fillText(sig,W/2,y+size*.95);}
    ctx.restore();}
  let replayBtn=null;function showReplay(){if(replayBtn)return;replayBtn=document.createElement('button');replayBtn.className='tapsound on';replayBtn.type='button';replayBtn.textContent='again';replayBtn.style.opacity='.75';replayBtn.onclick=()=>{replayBtn.remove();replayBtn=null;if(o.onReplay)o.onReplay();};stage.el.appendChild(replayBtn);}
  const loop=stage.loop((dt,tt)=>{const t=(performance.now()-T0)/1000,W=stage.W,H=stage.H;
    if(t<FADE){/* crossfade: the toy's picture under, the dance over */const u=ease(t/FADE);if(t<.02&&vid)startVideo();if(!musicStarted&&!vid&&t>.3){musicStarted=true;Music.play();}
      scratch.width=stage.canvas.width;scratch.height=stage.canvas.height;const sx=scratch.getContext('2d');sx.setTransform(stage.dpr,0,0,stage.dpr,0,0);dance(sx,t,W,H);
      ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);if(o.finalFrame){ctx.globalAlpha=1-u;o.finalFrame(ctx,W,H,u);}ctx.globalAlpha=u;ctx.drawImage(scratch,0,0,W,H);ctx.globalAlpha=1;}
    else{const td=t-FADE;
      if(photo&&finaleAt<0&&!plainEnd&&td>DANCE*.75){if(photo.ok)finaleAt=td;else plainEnd=true;}
      if(finaleAt>=0)finale(ctx,td,td-finaleAt,W,H);else{dance(ctx,td,W,H);}
      if(finaleAt<0&&td>DANCE*.75){const u=clamp((td-DANCE*.75)/WRITE,0,1),u2=clamp((td-DANCE*.75-WRITE*.8)/1.2,0,1);ctx.fillStyle='rgba(14,17,48,'+(.35*ease(u))+')';ctx.fillRect(0,0,W,H);script(ctx,W,H,ease(u),u2);if(u2>=1)showReplay();}
      if(!musicStarted&&!vid){musicStarted=true;Music.play();}}
  });
  if(o.onSolved)o.onSolved();
  return {stop(){if(dead)return;dead=true;loop.stop();if(vid){try{vid.pause();}catch(e){}}Music.stop();if(replayBtn)replayBtn.remove();for(const b of stage.el.querySelectorAll('.tapsound'))b.remove();}};}};
/* ---------- registry ---------- */
WS.toys=[];WS.byId={};
WS.register=function(id,mod){mod.id=id;WS.byId[id]=mod;WS.toys.push(mod);};
WS.toast=function(msg,ms){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.classList.add('on');clearTimeout(WS.toast.id);WS.toast.id=setTimeout(()=>t.classList.remove('on'),ms||2600);};
Dancers.whenProbed(()=>{});
})();
