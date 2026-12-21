/* The workshop's shared pieces. Everything the five toys have in common lives here, under window.WS:
     WS.Stage(el, opts)        a canvas that fills its box, pointer events, a frame loop, timers, teardown
     WS.Dancers                John and Brandi, the site's own stick figures, dancing a looping partner phrase;
                               key poses, joints, outlines and a stand-in "video" frame, or the real video when it exists
     WS.Release.play(stage,..) the shared ending: the toy's last picture becomes the dance, the music box plays, the
                               bare dancers are given pajamas, twirl into their party clothes, and burst into a firework
                               that leaves the card video playing; Merry Christmas drops in at its end and the card
                               photo fades in behind it; a quiet replay
     WS.Ladder(stage, diff, h) the help ladder: gentle nudge, stronger nudge, then the toy helps itself
     WS.sound                  Web Audio tones, honoring the calendar's sound toggle; WS.media unlocks sound on first touch
     WS.register(id, module)   how a toy joins the bench
   The real dance video goes at media/card/dance.mp4 (see WS.VIDEO_SRC). Until it is there, the rig stands in.
   The card video is media/card/card.mp4 (WS.CARD_VIDEO): the two of them dancing in. VLEAD and VTEXT in the release are
   read off it (when he first comes in, and when the room is empty again), so a new video needs new numbers.
   The card photo is media/card/us.jpg (WS.CARD_PHOTO): it fades in when the video is done. FOCUS is where their faces are. */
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
/* WS.soundForce (true or false) is a page's own choice for this visit; it is kept in memory and never saved over the calendar's */
function soundOn(){if(WS.soundForce!=null)return !!WS.soundForce;try{const s=JSON.parse(localStorage.getItem('advent-2026')||'null');if(s&&'sound' in s)return !!s.sound;}catch(e){}return true;}
let AC=null;
const sound=WS.sound={
  on:soundOn,
  ctx(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}return AC;},
  unlock(){const c=this.ctx();if(c&&c.state==='suspended')c.resume().catch(()=>{});},
  /* one tone: f Hz, starting t0 s from now, dur s, with a soft attack; g0 is the peak gain */
  tone(f,t0,dur,type,g0,dest){if(!soundOn())return;const c=this.ctx();if(!c)return;try{const t=c.currentTime+(t0||0);const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.value=f;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(g0||.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(dest||c.destination);o.start(t);o.stop(t+dur+.05);}catch(e){}},
  /* a music-box note: a bright strike that rings and fades */
  box(f,t0,dur,g0,dest){if(!soundOn())return;const c=this.ctx();if(!c)return;try{const t=c.currentTime+(t0||0),d=dur||1.2;
    for(const [m,gg,ty] of [[1,1,'sine'],[3,.18,'sine'],[5.4,.05,'triangle']]){const o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.value=f*m;const peak=(g0||.16)*gg;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.006);g.gain.exponentialRampToValueAtTime(peak*.4,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+d/(m>1?2:1));o.connect(g).connect(dest||c.destination);o.start(t);o.stop(t+d+.05);}}catch(e){}},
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
/* ---- the dance: key poses for both, looping. John stands left facing right, Brandi right facing left. ---- */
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
/* ---------- the dancers, dressed for the card ---------- */
/* The same two figures in three outfits: bare (the stick figures as the toys draw them), pajamas (white tees, red bottoms,
   Santa hats) and their party clothes as in the card video (his red Christmas suit, her teal onesie, the hats stay on).
   A dressed figure is plain points in canvas px. Limb 0 is the one on the partner's side. */
const TEE='#fbfaf6',PJ='#c7233b',PJ2='#a51c31',BLONDE='#f0cf7a',SHOE='#0b0b0f',SUIT='#dc2c4a',SUIT2='#b51e39',TEAL='#46cdb9',TEAL2='#2fae9c',PINK='#ff9cbc',LEAF='#3fae6a';
/* the card video, made once. Phones play sound only from a touch, so the touches on the page start and stop it, unheard, until the browser allows its sound: no sound comes from it until the release plays it. */
WS.CARD_VIDEO='media/card/card.mp4';
/* the card photo, loaded once; it covers the stage with FOCUS (the middle of their two faces, as fractions of the photo) kept near the middle */
WS.CARD_PHOTO='media/card/us.jpg';const FOCUS=[.44,.36];
let cardPic=null;
WS.cardPhoto=function(){if(!cardPic){const img=new Image();cardPic={img,ok:false};img.onload=()=>{cardPic.ok=img.naturalWidth>0;};img.src=WS.CARD_PHOTO;}return cardPic;};
/* The video's sound again, on its own (media/card/card.m4a, cut from the video): a phone can let the page's own sounds play
   and still hold a video's sound back. If it does, the video plays muted and this plays beside it, in step with it. */
WS.CARD_AUDIO='media/card/card.m4a';let cardAud=null;
WS.cardAudio=function(){if(cardAud)return cardAud;const ca=cardAud={bytes:null,buf:null,busy:false,
  decode(){const c=sound.ctx();if(!c||ca.buf||ca.busy||!ca.bytes)return;ca.busy=true;const no=()=>{ca.busy=false;ca.bytes=null;};
    try{const p=c.decodeAudioData(ca.bytes,b=>{ca.buf=b;ca.busy=false;ca.bytes=null;},no);if(p&&p.catch)p.catch(()=>{});}catch(e){no();}}};
  try{fetch(WS.CARD_AUDIO).then(r=>r.ok?r.arrayBuffer():null).then(b=>{if(b){ca.bytes=b;if(AC)ca.decode();}}).catch(()=>{});}catch(e){}return ca;};
let cardVid=null;
WS.cardVideo=function(){if(cardVid)return cardVid;const v=document.createElement('video');v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.preload='auto';v.loop=false;v.src=WS.CARD_VIDEO;
  const cv=cardVid={v,live:false,primed:false,sure:false,deep:false,trying:false},evs=['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click','keydown'];
  /* A phone lets a video play with its sound only once it has been started, with its sound on, from a real touch. A muted
     start does not count (and is allowed at any time, so it proves nothing). So every touch asks for a start with the sound
     on and stops it in the same breath, before anything can be heard, until the browser says yes. A moment later the same
     is asked away from any touch: if that is refused, the next touch lets the video really begin (its first half second is
     silent) and stops it at once. */
  const ask=()=>{let p,ok=false;v.muted=false;try{p=v.play();ok=!v.paused;}catch(e){}try{v.pause();}catch(e){}v.muted=true;if(p&&p.catch)p.catch(()=>{});return ok;};
  const done=()=>{cv.primed=cv.sure=true;for(const e of evs)document.removeEventListener(e,prime,true);};
  const check=()=>{if(cv.live||cv.sure||!cv.primed)return;if(ask())done();else{cv.primed=false;cv.deep=true;}};
  const prime=()=>{sound.unlock();WS.cardAudio().decode();if(cv.sure||cv.live||cv.trying||cv.primed)return;
    if(!cv.deep){if(ask()){cv.primed=true;setTimeout(check,350);}return;}
    cv.trying=true;v.muted=false;let p;try{p=v.play();}catch(e){}if(v.paused){cv.trying=false;v.muted=true;if(p&&p.catch)p.catch(()=>{});return;}
    const stop=()=>{if(!cv.trying)return;cv.trying=false;if(!cv.live){try{v.pause();}catch(e){}v.muted=true;try{v.currentTime=0;}catch(e){}}done();};
    v.addEventListener('playing',stop,{once:true});setTimeout(stop,250);if(p&&p.then)p.then(stop,()=>{cv.trying=false;if(!cv.live)v.muted=true;});};
  /* until the release starts it, the video makes no sound and does not run on */
  v.muted=true;v.addEventListener('timeupdate',()=>{if(!cv.live&&!cv.trying&&!v.paused){v.muted=true;v.pause();}});
  for(const e of evs)document.addEventListener(e,prime,true);cv.prime=prime;return cv;};
function dressOf(p,who,X){const Jr=figJoints(p),C=q=>{const f=toFrame(p,q);return [X.ox+f[0]*X.sc,X.oy+f[1]*X.sc];};const u=X.sc*p.s,sq=p.spin?Math.cos(p.spin*2*PI):1,dx=2.5*u*p.flip*sq;
  const sh=C(Jr.sh),hip=C(Jr.hip),hr=LEN.head*u,she=who==='brandi';
  return {who,color:p.color,unit:u,head:C(Jr.head),headR:hr,neck:sh,sh:[[sh[0]+dx,sh[1]],[sh[0]-dx,sh[1]]],elbow:Jr.elbow.map(C),hand:Jr.hand.map(C),hip,hp:[[hip[0]+dx*.8,hip[1]],[hip[0]-dx*.8,hip[1]]],knee:Jr.knee.map(C),foot:Jr.foot.map(C),
    faceRot:Jr.headA*p.flip,faceSX:p.flip*(p.spin?Math.max(.2,Math.abs(sq)):1),hatA:-.3*p.flip,hatL:1.9*hr,toe:p.flip*sq,
    pantW:8.5*u,shirtW:9*u,sleeveW:6.5*u,tee:she?.8:.97,legW:(she?6.8:7.4)*u,sleeveF:(she?5:5.6)*u,shirtF:(she?8.4:9.2)*u};}
/* o.outfit: 'bare', 'pj' (the default) or 'party'. */
function drawDressed(ctx,D,o){o=o||{};const fit=o.outfit||'pj',pt=fit==='party',pj=fit==='pj',u=D.unit,lw=1.7*u,ink=D.color,hr=D.headR,she=D.who==='brandi';
  const mid=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  const line=(pts,w,col)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();};
  const dot=(c,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(c[0],c[1],r,0,7);ctx.fill();};
  const poly=(pts,w,col)=>{ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fill();ctx.stroke();};
  /* the print down a leg: small marks, side to side */
  const print=(i,cuff,w,cols,r)=>{let n=i;for(const [a,b] of [[D.hp[i],D.knee[i]],[D.knee[i],cuff]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;
      for(const t of [.3,.62,.94]){const sd=(n%2?1:-1)*w*.22,q=mid(a,b,t);dot([q[0]+nx*sd,q[1]+ny*sd],w*r,cols[n%cols.length]);n++;}}};
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  const arm=i=>{line([D.sh[i],D.elbow[i],D.hand[i]],lw,ink);
    if(pt)line([D.sh[i],D.elbow[i],mid(D.elbow[i],D.hand[i],.84)],D.sleeveF,she?TEAL:SUIT);else if(pj)line([D.sh[i],mid(D.sh[i],D.elbow[i],.55)],D.sleeveW,TEE);};
  const leg=i=>{line([D.hp[i],D.knee[i],D.foot[i]],lw,ink);
    if(pt){const cuff=mid(D.knee[i],D.foot[i],.9);line([D.hp[i],D.knee[i],cuff],D.legW,she?(i?TEAL2:TEAL):(i?SUIT2:SUIT));print(i,cuff,D.legW,she?[PINK,'#fff']:['#fff',LEAF],.11);
      if(!she){const f=D.foot[i],sl=.85*D.legW;line([[f[0]-D.toe*sl*.25,f[1]],[f[0]+D.toe*sl,f[1]+.1*D.legW]],.66*D.legW,SHOE);}return;}
    if(!pj)return;const cuff=mid(D.knee[i],D.foot[i],.86);line([D.hp[i],D.knee[i],cuff],D.pantW,i?PJ2:PJ);print(i,cuff,D.pantW,['rgba(255,255,255,.8)'],.075);};
  arm(1);line([D.neck,D.hip],lw*1.15,ink);leg(1);leg(0);
  if(pj){line([D.hp[0],D.hp[1]],D.pantW,PJ);const w0=mid(D.sh[0],D.hp[0],D.tee),w1=mid(D.sh[1],D.hp[1],D.tee);poly([D.sh[0],D.sh[1],w1,w0],D.shirtW,TEE);}
  else if(pt){/* his suit jacket, her onesie: the body, then the print, then (his) the jacket open on a white shirt */
    const col=she?TEAL:SUIT,n=D.neck,dx=D.hip[0]-n[0],dy=D.hip[1]-n[1],L=Math.hypot(dx,dy)||1,ax=[dx/L,dy/L],pr=[-ax[1],ax[0]],sq=Math.abs(D.faceSX),P=(a,t)=>[n[0]+pr[0]*a*u*sq+ax[0]*t*L,n[1]+pr[1]*a*u*sq+ax[1]*t*L];
    line([D.hp[0],D.hp[1]],D.legW,col);poly([D.sh[0],D.sh[1],D.hp[1],D.hp[0]],D.shirtF,col);
    const cols=she?[PINK,'#fff','#ffe08a']:['#fff',LEAF,'#fff'];for(let i=0;i<8;i++)dot(P(((i*.53+.2)%1-.5)*7.6,.1+.86*((i*.37+.11)%1)),(i%3?.85:1.2)*u,cols[i%3]);
    if(!she){poly([P(-2.3,-.04),P(2.3,-.04),P(0,.44)],.5*u,TEE);line([P(-2.7,-.06),P(0,.46),P(2.7,-.06)],1.1*u,SUIT2);}}
  const high=D.hand[0][1]<D.head[1]-hr*.5;if(!high)arm(0);
  /* head, hair, face */
  ctx.fillStyle=WS.NIGHT;ctx.beginPath();ctx.arc(D.head[0],D.head[1],hr,0,7);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=lw;ctx.stroke();
  ctx.save();ctx.translate(D.head[0],D.head[1]);ctx.rotate(D.faceRot);
  if(she){/* her hair: the rig's side sweep; blonde and longer once she is in her party clothes */
    ctx.save();ctx.scale(u*D.faceSX,u);ctx.strokeStyle=pt?BLONDE:ink;ctx.lineWidth=pt?3:2.2;ctx.beginPath();ctx.moveTo(-4,-12);ctx.quadraticCurveTo(-16,-10,-14,6);ctx.moveTo(2,-12);ctx.quadraticCurveTo(-12,-14,-20,0);ctx.moveTo(-11,-2);ctx.quadraticCurveTo(-22,8,-16,22);
    if(pt){ctx.moveTo(-14,4);ctx.quadraticCurveTo(-25,18,-18,34);ctx.moveTo(-17,10);ctx.quadraticCurveTo(-27,26,-22,40);}ctx.stroke();ctx.restore();}
  ctx.scale(u*D.faceSX,u);ctx.lineWidth=2.2;ctx.strokeStyle=ink;ctx.fillStyle=ink;
  ctx.beginPath();ctx.arc(2,-3.5,1.7,0,7);ctx.arc(8,-3.5,1.7,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(5,she?2.8:3.8,she?5:4,0,PI);ctx.stroke();ctx.restore();
  /* the Santa hat goes on with the pajamas and stays on */
  if(pj||pt){const up=[Math.sin(D.faceRot),-Math.cos(D.faceRot)],pr=[-up[1],up[0]],B=[D.head[0]+up[0]*hr*.8,D.head[1]+up[1]*hr*.8],ha=D.faceRot+D.hatA,tip=[B[0]+Math.sin(ha)*D.hatL,B[1]-Math.cos(ha)*D.hatL],e0=[B[0]-pr[0]*hr*1.02,B[1]-pr[1]*hr*1.02],e1=[B[0]+pr[0]*hr*1.02,B[1]+pr[1]*hr*1.02];
    poly([e0,tip,e1],lw,PJ);line([e0,e1],hr*.5,'#fff');dot(tip,hr*.3,'#fff');}
  if(high)arm(0); /* an arm raised over the head goes in front of it */
  ctx.restore();}
/* a tree behind the dancers; treeStar is the star on its top */
function treeStar(W,H){return [W*.8,H*.3];}
function drawTree(ctx,t,W,H){const x=W*.8,b=H*.9,h=H*.6,w=W*.4;ctx.save();ctx.globalAlpha=.5;ctx.fillStyle='#5a3a1e';ctx.fillRect(x-w*.05,b-h*.1,w*.1,h*.1);
  ctx.fillStyle='#1f6a45';for(const [a,c,f] of [[0,.42,.5],[.2,.68,.76],[.42,.92,1]]){ctx.beginPath();ctx.moveTo(x,b-h+a*h);ctx.lineTo(x-w/2*f,b-h+c*h);ctx.lineTo(x+w/2*f,b-h+c*h);ctx.closePath();ctx.fill();}
  const cols=['#ffd93b','#ff4d5e','#4da3ff','#fff4cf','#ff9a3c'];for(let i=0;i<11;i++){const v=.22+.66*((i*.37)%1),hw=w/2*(.12+.8*v)*.8,px=x+hw*(((i*.61)%1)*2-1),py=b-h+v*h,k=.5+.5*Math.sin(t*2.1+i*1.7);ctx.globalAlpha=.35+.5*k;ctx.fillStyle=cols[i%5];ctx.beginPath();ctx.arc(px,py,2.4,0,7);ctx.fill();}
  ctx.globalAlpha=.8;ctx.fillStyle=WS.GOLD2;ctx.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?3:7;ctx.lineTo(x+Math.cos(a)*r,b-h+Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.restore();}
WS.Dressed={dressOf,drawDressed,drawTree,treeStar};
/* ---------- music box: Carol of the Bells (Leontovych, 1914; public domain), a few bars as a stand-in soundtrack ---------- */
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const Music=WS.Music={timer:null,bus:null,
  play(){this.stop();if(!soundOn())return;const c=sound.ctx();if(!c)return;const bus=this.bus=c.createGain();bus.connect(c.destination);const beat=.4;const seq=[];
    const ost=[[70,1],[69,.5],[70,.5],[67,1]]; /* Bb A Bb G */
    let tt=0;for(let bar=0;bar<18;bar++){let b=0;for(const [n,d] of ost){seq.push([n,tt+b*beat,.08]);b+=d;}
      if(bar>=2){const hi=bar<6?[[77,1],[76,.5],[77,.5],[74,1]]:[[79,1],[77,.5],[79,.5],[75,1]];let bb=0;for(const [n,d] of hi){seq.push([n,tt+bb*beat,.07]);bb+=d;}}
      if(bar>=6){seq.push([55,tt,.06]);seq.push([58,tt+1.5*beat,.05]);}
      tt+=3*beat;}
    const t0=c.currentTime+.05;for(const [n,at,g] of seq)sound.box(NOTE(n),at+.05,1.4,g,bus);this.endsAt=performance.now()+tt*1000+800;},
  /* the notes are scheduled once, into their own gain: fading or stopping turns that down */
  fade(sec){const b=this.bus;if(b&&AC){try{b.gain.setTargetAtTime(.0001,AC.currentTime,(sec||1)/4);}catch(e){}}},
  stop(){if(this.timer){clearTimeout(this.timer);this.timer=null;}const b=this.bus;if(b){this.bus=null;try{b.gain.setTargetAtTime(.0001,AC.currentTime,.03);}catch(e){}setTimeout(()=>{try{b.disconnect();}catch(e){}},500);}}};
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
   (seconds into the loop) so the first dance frame matches the pose it left; the dance runs with sound and ends in the
   card photo and Merry Christmas; then a quiet replay, and a "leave a note" button when onNote is given. Returns {stop()}. The caller's own loops should already be stopped. */
/* spare canvases for the card ending, kept between plays so that a replay does not make new ones */
const CARD={LY:{},SP:{},scratch:document.createElement('canvas'),GLY:null};
WS.Release={play(stage,o){o=o||{};const ctx=stage.ctx;let dead=false;const T0=performance.now();const matchT=o.matchT||0;
  const vid=Dancers.hasVideo()?Dancers.video():null;let vidOk=false;
  const scratch=CARD.scratch;
  const FADE=1.4,DANCE=vid?Math.max(6,Math.min(16,vid.duration||10)):LOOP,WRITE=3.2;
  /* ---- the card ending (when there is no stand-in dance video) ----
     Bare stick figures dance. The star on the tree sends each of them a trail of sparkles and their pajamas bloom on them.
     They dance; he gives her a twirl, two ribbons of sparkles wind down round them and the pajamas turn to their party
     clothes; the turn quickens, they lift, and they burst into a firework. A wave of light rolls out from the burst and
     leaves the card video behind it, already playing: the empty room, then the two of them dancing in. Glitter falls.
     When the room is empty again, Merry Christmas drops in, and when the video is done the card photo fades in behind
     the words. Nothing is cut out and nothing is wiped: every change is a soft bloom. The video starts unseen VLEAD seconds before the burst, so its music comes in under the twirl (the music
     box fades) and he walks in just as the light clears. If the video cannot play, the firework leaves the photo (or, without that, the night sky). */
  const cv=vid?null:WS.cardVideo(),V=cv&&cv.v,photo=WS.cardPhoto();let tPhoto=null,canReplay=true,tB=null,useVid=false,vStarted=false,vFail=false,needTap=false,tText=null,P0=null,B0=null,lastT=0,fdt=0,glitAcc=0,textKey='',ema=.016,q=1; /* q: fewer sparkles when frames come slowly */
  const BARE=1.5,TRAIL=.8,BLOOM=1.7,FIN=7.4,PREP=.8,SPIN=2.6,TB=FIN+PREP+SPIN,LIGHT=1.9,TXT=2.3,VLEAD=4,VTEXT=18.9,WAIT=4,PFADE=1.8;
  const GOLD='255,224,150',PALE='255,246,214',MINT='176,240,216',RED='255,96,110',GREEN='120,232,160';
  const HALO={bare:[255,255,255,.28,9],pj:[255,255,255,.28,9],party:[255,238,204,.5,10]};
  const done={};function once(k){if(done[k])return false;done[k]=1;return true;}
  const bump=x=>x<=0||x>=1?0:Math.sin(PI*x),rnd=i=>{const v=Math.sin(i*12.9898+4.137)*43758.5453;return v-Math.floor(v);};
  function chime(notes,gap,g){if(vid)return;notes.forEach((n,i)=>sound.box(NOTE(n),i*gap,.9,g||.045));}
  /* ---- sprites and sparkles ---- */
  const SP=CARD.SP;function spr(kind,rgb){const k=kind+rgb;let c=SP[k];if(c)return c;c=SP[k]=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    if(kind==='mask'){g.addColorStop(0,'#fff');g.addColorStop(.42,'#fff');g.addColorStop(.7,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c;}
    g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(.16,'rgba('+rgb+',.55)');g.addColorStop(.5,'rgba('+rgb+',.12)');g.addColorStop(1,'rgba('+rgb+',0)');x.fillStyle=g;x.fillRect(0,0,64,64);
    if(kind==='star'){x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.moveTo(2,32);x.bezierCurveTo(30,31,31,30,32,2);x.bezierCurveTo(33,30,34,31,62,32);x.bezierCurveTo(34,33,33,34,32,62);x.bezierCurveTo(31,34,30,33,2,32);x.fill();}
    return c;}
  const ps=[];
  function emit(q){if(ps.length>1500)return;ps.push(Object.assign({kind:'star',age:0,life:1,x:0,y:0,vx:0,vy:0,g:0,drag:0,size:2,rgb:PALE,tw:8+Math.random()*10,ph:Math.random()*7,back:false},q));}
  function glit(x,y,rgb,chance){if(Math.random()>chance)return;emit({kind:'glit',x,y,vx:(Math.random()-.5)*30,vy:10+Math.random()*30,g:120,vt:45+Math.random()*70,drag:.6,life:3.5+Math.random()*3,size:1.4+Math.random()*1.8,rgb,rot:Math.random()*7,rs:(Math.random()-.5)*5,fl:5+Math.random()*7,sw:1.5+Math.random()*2.5,swa:10+Math.random()*26});}
  function burst(cx,cy,n,vmax,drag,rgbs,life,size,gl){n=Math.round(n*q);for(let i=0;i<n;i++){const a=(i+Math.random())/n*2*PI,v=vmax*(.3+.7*Math.pow(Math.random(),.55));emit({kind:'streak',x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:80,drag,life:life*(.6+.4*Math.random()),size:size*(.7+.6*Math.random()),rgb:rgbs[(Math.random()*rgbs.length)|0],gl});}}
  function stepFx(dt,H){for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.age+=dt;if(p.age>=p.life||p.y>H+40){if(p.kind==='streak'&&p.gl&&p.y<H)glit(p.x,p.y,p.rgb,p.gl);ps[i]=ps[ps.length-1];ps.pop();continue;}
      if(p.kind==='orb'){const k=1-p.age/p.life,r=p.r0*Math.pow(k,1.4),a=p.a0+p.w*p.age;p.x=p.cx+Math.cos(a)*r;p.y=p.cy+Math.sin(a)*r*.5;continue;}
      const k=Math.exp(-p.drag*dt);p.vx*=k;p.vy=p.vy*k+p.g*dt;if(p.kind==='glit'){if(p.vy>p.vt)p.vy=p.vt;p.x+=Math.cos(p.age*p.sw+p.ph)*p.swa*dt;}p.x+=p.vx*dt;p.y+=p.vy*dt;}}
  function drawFx(ctx,back){if(!ps.length)return;ctx.save();ctx.lineCap='round';
    for(const p of ps){if(!!p.back!==back)continue;const x=p.age/p.life,env=Math.min(1,x*10)*Math.pow(1-x,p.kind==='glit'?.35:1.2),tw=.5+.5*Math.sin(p.age*p.tw+p.ph);
      if(p.kind==='glit'){const fl=Math.cos(p.age*p.fl+p.ph),s=p.size;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=env*(.55+.45*Math.abs(fl));ctx.fillStyle='rgb('+(fl>.75?PALE:p.rgb)+')';
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot+p.age*p.rs);ctx.scale(1,.25+.75*Math.abs(fl));ctx.fillRect(-s,-s,2*s,2*s);ctx.restore();
        if(fl>.95){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=env*(fl-.95)*16;const g=s*3.4;ctx.drawImage(spr('star',PALE),p.x-g,p.y-g,2*g,2*g);}continue;}
      if(p.kind==='streak'){const tr=.055,sx=p.x-p.vx*tr,sy=p.y-p.vy*tr;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=env*.9;ctx.strokeStyle='rgb('+p.rgb+')';ctx.lineWidth=p.size*(.5+.5*(1-x));ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(p.x,p.y);ctx.stroke();
        ctx.globalCompositeOperation='lighter';ctx.globalAlpha=env*(.5+.5*tw);const g=p.size*4.2;ctx.drawImage(spr('glow',p.rgb),p.x-g,p.y-g,2*g,2*g);continue;}
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=env*(.4+.6*tw);const g=p.size*(p.kind==='glow'?3:3.4)*(.7+.6*tw);ctx.drawImage(spr(p.kind==='glow'?'glow':'star',p.rgb),p.x-g,p.y-g,2*g,2*g);}
    ctx.restore();}
  /* a comet of sparkles from a to b, bowed upward; it sheds dust as it flies */
  function comet(ctx,a,b,u,rgb,lift){if(u<=0||u>=1)return;const e=ease(u),c=[(a[0]+b[0])/2,Math.min(a[1],b[1])-lift],pt=[(1-e)*(1-e)*a[0]+2*e*(1-e)*c[0]+e*e*b[0],(1-e)*(1-e)*a[1]+2*e*(1-e)*c[1]+e*e*b[1]];
    const n=Math.ceil(fdt*110*q);for(let i=0;i<n;i++)emit({x:pt[0]+(Math.random()-.5)*6,y:pt[1]+(Math.random()-.5)*6,vx:(Math.random()-.5)*26,vy:(Math.random()-.2)*30,g:30,drag:1.5,life:.45+Math.random()*.55,size:1.2+Math.random()*1.6,rgb:Math.random()<.7?rgb:PALE});
    ctx.save();ctx.globalCompositeOperation='lighter';const g=15;ctx.drawImage(spr('star',PALE),pt[0]-g,pt[1]-g,2*g,2*g);ctx.restore();}
  function puff(x,y,n,rgb,v){for(let i=0;i<n;i++){const a=Math.random()*2*PI,s=v*(.3+.7*Math.random());emit({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:40,drag:2.2,life:.5+Math.random()*.6,size:1.3+Math.random()*1.8,rgb:Math.random()<.6?rgb:PALE});}}
  /* ---- spare canvases the size of the stage; only the rectangle in use is cleared and copied ---- */
  const LY=CARD.LY;
  function layer(n,r){let c=LY[n];if(!c)c=LY[n]=document.createElement('canvas');if(c.width!==stage.canvas.width||c.height!==stage.canvas.height){c.width=stage.canvas.width;c.height=stage.canvas.height;}
    const x=c.getContext('2d'),d=stage.dpr;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(r.dx,r.dy,r.dw,r.dh);x.setTransform(d,0,0,d,0,0);return x;}
  function blit(dn,sn,r,op,m){const x=LY[dn].getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.beginPath();x.rect(r.dx,r.dy,r.dw,r.dh);x.clip();x.globalAlpha=1;x.globalCompositeOperation=op||'source-over';x.imageSmoothingEnabled=true;
    if(m)x.drawImage(LY[sn],0,0,m.mw,m.mh,r.dx,r.dy,m.mw*3,m.mh*3);else x.drawImage(LY[sn],r.dx,r.dy,r.dw,r.dh,r.dx,r.dy,r.dw,r.dh);x.restore();}
  /* a soft halo, cheaply: the layer is shrunk by halves to a quarter, its blurred shadow alone is drawn there
     (a blur costs a sixteenth as much at that size), and that is drawn back large under the figures */
  function small(n,w,h){let c=LY[n];if(!c)c=LY[n]=document.createElement('canvas');if(c.width<w||c.height<h){c.width=Math.max(c.width,w);c.height=Math.max(c.height,h);}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetX=0;x.imageSmoothingEnabled=true;x.clearRect(0,0,c.width,c.height);return x;}
  function haloOf(n,r,hl){const w2=Math.ceil(r.dw/2),h2=Math.ceil(r.dh/2),w4=Math.ceil(w2/2),h4=Math.ceil(h2/2),m=Math.ceil(hl[4]*stage.dpr/2)+2,OFF=4096;
    small('H2',w2,h2).drawImage(LY[n],r.dx,r.dy,r.dw,r.dh,0,0,w2,h2);small('H4',w4,h4).drawImage(LY.H2,0,0,w2,h2,0,0,w4,h4);const x=small('HB',w4+2*m,h4+2*m);
    x.shadowColor='rgba('+(hl[0]|0)+','+(hl[1]|0)+','+(hl[2]|0)+','+Math.min(1,hl[3]).toFixed(3)+')';x.shadowBlur=hl[4]*stage.dpr/4;x.shadowOffsetX=OFF;x.drawImage(LY.H4,0,0,w4,h4,m-OFF,m,w4,h4);return {w:w4+2*m,h:h4+2*m,m,k:4};}
  function put(ctx,n,r,hl,al,sc,cx,cy){const d=stage.dpr;ctx.save();if(sc&&sc!==1){ctx.translate(cx,cy);ctx.scale(sc,sc);ctx.translate(-cx,-cy);}ctx.globalAlpha=al==null?1:al;
    if(hl){const h=haloOf(n,r,hl);ctx.imageSmoothingEnabled=true;ctx.drawImage(LY.HB,0,0,h.w,h.h,(r.dx-h.m*h.k)/d,(r.dy-h.m*h.k)/d,h.w*h.k/d,h.h*h.k/d);}
    ctx.drawImage(LY[n],r.dx,r.dy,r.dw,r.dh,r.dx/d,r.dy/d,r.dw/d,r.dh/d);ctx.restore();}
  function fullRect(){return {dx:0,dy:0,dw:stage.canvas.width,dh:stage.canvas.height};}
  function figRect(F,W,H){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const n in F){const D=F[n];for(const q of [D.head,D.hip,D.hand[0],D.hand[1],D.elbow[0],D.elbow[1],D.foot[0],D.foot[1],D.knee[0],D.knee[1]]){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);}}
    const m=F.john.headR*3.7+30,d=stage.dpr,dx=Math.max(0,Math.floor((x0-m)*d)),dy=Math.max(0,Math.floor((y0-m)*d)),ex=Math.min(stage.canvas.width,Math.ceil((x1+m)*d)),ey=Math.min(stage.canvas.height,Math.ceil((y1+m)*d));return {dx,dy,dw:Math.max(1,ex-dx),dh:Math.max(1,ey-dy)};}
  /* ---- one outfit blooming into the next ---- */
  /* points along a figure where the bloom opens: [x, y, size] */
  function anchors(D){const m=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],hr=D.headR,up=[Math.sin(D.faceRot),-Math.cos(D.faceRot)],A=[],add=(p,s)=>A.push([p[0],p[1],s||1]);
    add(D.head,1.5);{const B=[D.head[0]+up[0]*hr*.8,D.head[1]+up[1]*hr*.8],ha=D.faceRot+D.hatA,tip=[B[0]+Math.sin(ha)*D.hatL,B[1]-Math.cos(ha)*D.hatL];add(B,1.3);add(m(B,tip,.5),1.05);add(tip,.95);} /* the hat */
    for(const sd of [-1,1])for(const [ax,ay] of [[1.5,.7],[1.8,2],[1.6,3.2]])add([D.head[0]+sd*ax*hr,D.head[1]+ay*hr],.95);
    add(D.neck,1.3);add(m(D.neck,D.hip,.33),1.7);add(m(D.neck,D.hip,.66),1.7);add(D.hip,1.6);
    for(const i of [0,1]){add(D.sh[i],1.1);add(m(D.sh[i],D.elbow[i],.5),1);add(D.elbow[i],1);add(m(D.elbow[i],D.hand[i],.5),.9);add(D.hand[i],.8);
      add(D.hp[i],1.2);add(m(D.hp[i],D.knee[i],.5),1.15);add(D.knee[i],1.05);add(m(D.knee[i],D.foot[i],.5),1);add(D.foot[i],1.15);}
    return A;}
  /* the bloom's mask: soft dots that open at each figure's anchors, nearest the origin first; returns the glints of the ones opening now */
  function bloomMask(r,F,st){const d=stage.dpr,mw=Math.ceil(r.dw/3),mh=Math.ceil(r.dh/3),mx=small('M',mw,mh);mx.setTransform(d/3,0,0,d/3,-r.dx/3,-r.dy/3);const dotS=spr('mask',''),gl=[];for(const n of ['john','brandi']){const p=st.p[n];if(p<=0)continue;const D=F[n],u=D.unit,A=anchors(D),org=st.org[n],G=.36,late=1+1.3*clamp((p-.78)/.22,0,1);
      A.forEach((a,i)=>{for(let k=0;k<3;k++){const id=i*3+k+(n==='john'?0:500),ja=2*PI*rnd(id),jd=(k?5.5:0)*u*rnd(id+.5),x=a[0]+Math.cos(ja)*jd,y=a[1]+Math.sin(ja)*jd;
        const d=clamp(Math.hypot(x-org[0],y-org[1])/(st.dmax*u),0,1),birth=clamp(d+(rnd(id+.25)-.5)*.14,0,1)*(1-G),age=clamp((p-birth)/G,0,1);if(age<=0)continue;
        const r=13*u*a[2]*(.3+.7*(1-(1-age)*(1-age)))*late;mx.globalAlpha=Math.min(1,age*2.2);mx.drawImage(dotS,x-r,y-r,2*r,2*r);
        if(age<1&&k===0)gl.push([x,y,Math.sin(PI*age),u*(.6+.8*rnd(id+.4))]);
        if(k===0&&i%2===0&&once(st.key+id))emit({x,y,vx:(rnd(id+.7)-.5)*40,vy:-12-28*rnd(id+.9),g:26,drag:1.2,life:.7+.6*rnd(id+.3),size:1.2+1.5*rnd(id+.1),rgb:rnd(id+.6)<.6?st.rgb:PALE});}});}
    mx.globalAlpha=1;return {gl,mw,mh};}
  /* the two figures, in one outfit or blooming from one into the next; one soft halo round them both */
  function figs(ctx,F,order,st,tt,W,H,al,sc,cx,cy){const r=figRect(F,W,H),pa=(st.p.john+st.p.brandi)/2,h0=HALO[st.from],h1=HALO[st.to],hl=h0.map((v,i)=>lerp(v,h1[i],pa));if(st.boost){hl[3]=lerp(hl[3],1,st.boost);hl[4]+=14*st.boost;}
    const all=(x,fit)=>{for(const n of order)drawDressed(x,F[n],{outfit:fit,t:tt});};let gl=null;
    if(pa<=0||pa>=1)all(layer('C',r),pa<=0?st.from:st.to);
    else if(WS.reduced){all(layer('C',r),st.from);put(ctx,'C',r,hl,al);all(layer('C',r),st.to);put(ctx,'C',r,null,pa*(al==null?1:al));return null;}
    else{all(layer('A',r),st.from);all(layer('B',r),st.to);const m=bloomMask(r,F,st);gl=m.gl;blit('A','M',r,'destination-out',m);blit('B','M',r,'destination-in',m);layer('C',r);blit('C','A',r);blit('C','B',r,'lighter');}
    put(ctx,'C',r,hl,al,sc,cx,cy);
    if(gl&&gl.length){ctx.save();ctx.globalCompositeOperation='lighter';const s=spr('star',st.rgb);for(const [x,y,a,u] of gl){const g=(1.8+3*a)*u;ctx.globalAlpha=a;ctx.drawImage(s,x-g,y-g,2*g,2*g);}ctx.restore();}
    return gl;}
  /* ---- the stage ---- */
  /* the card itself: the video, covering the stage (on a wide stage most of its height, with the video itself, dimmed, at the
     sides), and when the video is done the photo fades in over its last picture. With no video to show: the photo, or the night sky */
  function drawPhoto(c,W,H){const im=photo.img,pw=im.naturalWidth,ph=im.naturalHeight,sc=Math.max(W/pw,H/ph),w=pw*sc,h=ph*sc;c.drawImage(im,clamp(W/2-FOCUS[0]*w,W-w,0),clamp(H*.4-FOCUS[1]*h,H-h,0),w,h);}
  function drawCard(c,W,H,td){if(!(useVid&&V.readyState>=2&&V.videoWidth)){if(photo.ok)drawPhoto(c,W,H);else scene(c,matchT+td,W,H,td);return;}
    if(tPhoto==null&&photo.ok&&tB!=null&&(V.ended||td-tB>(V.duration||22)-VLEAD+6))tPhoto=td;
    const pa=tPhoto==null?0:ease(clamp((td-tPhoto)/PFADE,0,1));
    if(pa<1){const vw=V.videoWidth,vh=V.videoHeight,K=.72;let sc=Math.max(W/vw,H/vh);
      if(H/(vh*sc)<K){const s2=sc*1.08;c.drawImage(V,(W-vw*s2)/2,(H-vh*s2)*.42,vw*s2,vh*s2);c.fillStyle='rgba(14,17,48,.72)';c.fillRect(0,0,W,H);sc=H/(K*vh);}
      const w=vw*sc,h=vh*sc;c.drawImage(V,(W-w)/2,(H-h)*.42,w,h);}
    if(pa>0){const ga=c.globalAlpha;c.globalAlpha=ga*pa;drawPhoto(c,W,H);c.globalAlpha=ga;}
    canReplay=!photo.ok||(tPhoto!=null&&td-tPhoto>=PFADE); /* the replay button waits for the photo */}
  /* start the video, with its sound if the browser allows that here; if not, without, and a button offers the sound */
  /* the video's sound from the buffer, kept in step with the muted video */
  let aSrc=null,aOn=false;
  const aCut=()=>{if(aSrc){try{aSrc.stop();}catch(e){}aSrc=null;}};
  const aSync=()=>{aCut();const c=sound.ctx(),b=WS.cardAudio().buf;if(dead||!aOn||!c||!b||V.paused||V.ended||!V.muted)return;try{aSrc=c.createBufferSource();aSrc.buffer=b;aSrc.connect(c.destination);aSrc.start(0,Math.min(V.currentTime,Math.max(0,b.duration-.02)));cv.bufAt=V.currentTime;}catch(e){aSrc=null;}};
  const aEvs=[['playing',aSync],['seeked',aSync],['waiting',aCut],['pause',aCut],['ended',aCut]];
  function aStart(){const c=sound.ctx();if(!c||c.state!=='running'||!WS.cardAudio().buf)return false;aOn=true;for(const [e,f] of aEvs)V.addEventListener(e,f);aSync();Music.fade(1.6);return true;}
  function aStop(){aOn=false;aCut();if(V)for(const [e,f] of aEvs)V.removeEventListener(e,f);}
  function startCard(){cv.live=true;cv.bufAt=null;const snd=soundOn();try{V.pause();V.currentTime=0;}catch(e){}V.muted=!snd;let p;try{p=V.play();}catch(e){vFail=true;return;}
    const ok=()=>{if(!dead&&!V.muted)Music.fade(1.6);};
    if(p&&p.then)p.then(ok,()=>{if(dead)return;V.muted=true;let p2;try{p2=V.play();}catch(e){vFail=true;return;}if(p2&&p2.then)p2.then(()=>{if(dead)return;needTap=snd&&!aStart();}, /* the button is for when neither way can make a sound */()=>{vFail=true;});});else ok();}
  function showCardTap(){const b=document.createElement('button');b.className='tapsound on';b.type='button';b.textContent='tap for sound';b.onclick=()=>{aStop();V.muted=false;Music.fade(.5);b.remove();};stage.el.appendChild(b);stage.after(12000,()=>b.remove());}
  function scene(ctx,tt,W,H,td){ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);Dancers.drawScene(ctx,tt,W,H);drawTree(ctx,tt,W,H);
    /* the star on the tree swells as it sends its sparkles */
    const k=WS.reduced?0:Math.max(bump((td-BARE+.4)/.9),bump((td-FIN+.3)/.9));if(k>0){const s=treeStar(W,H),g=9+30*k;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=k;ctx.drawImage(spr('star',PALE),s[0]-g,s[1]-g,2*g,2*g);ctx.restore();}}
  /* ---- the twirl ---- */
  const LIFT={j:J({x:-24,lean:.16,head:-.1,ua:[2.51,-.5],fa:[2.51,-.9],th:[.1,-.15],sh:[.1,-.1]})},TURN={b:Bp({x:14,lean:0,head:0,ua:[2.9,-.55],fa:[3.2,-.85],th:[.2,-.2],sh:[0,0]})};
  const spinOf=s=>3*(.3*s+.7*s*s*s); /* three turns, quickening */
  /* from wherever the dance is, his arm goes up with her hand in it, and she turns under it */
  function twirlPose(tf){if(!P0)P0=poseAt(matchT+FIN);const a=ease(clamp(tf/PREP,0,1)),sr=(tf-PREP)/SPIN,s=clamp(sr,0,1),L=a<1?poseAt(matchT+FIN+tf):P0;
    const j=mixPose(L.john,LIFT.j,a),b=mixPose(L.brandi,Object.assign({},TURN.b,{spin:Math.round(P0.brandi.spin||0)}),a);b.spin+=spinOf(s)+(sr>1?7.2*(sr-1):0);j.lean+=.03*Math.sin(s*2*PI); /* past the end she keeps turning at the speed she reached, while the video is awaited */return {john:j,brandi:b,a,s};}
  /* her raised hand is in his: it stays put while she turns */
  function joinHands(F,a){const h=F.john.hand[0],b=F.brandi,q=[lerp(b.hand[0][0],h[0],a),lerp(b.hand[0][1],h[1],a)],m=[(b.sh[0][0]+q[0])/2,(b.sh[0][1]+q[1])/2];b.elbow[0]=[lerp(b.elbow[0][0],m[0],a),lerp(b.elbow[0][1],m[1],a)];b.hand[0]=q;return F;}
  /* where the rig stands: in the middle; as the turn quickens it lifts a little */
  function rigX(W,H,tf){const f=frameToCanvas(W,H*.84,10),X={sc:f.sc,ox:f.ox,oy:H*.08+f.oy};if(tf>0)X.oy-=H*.035*ease(clamp((tf-PREP-SPIN*.35)/(SPIN*.65),0,1));return X;}
  /* where they are at the end of the twirl (used if the burst is reached without the twirl having been drawn) */
  function twirlEnd(W,H){const P=twirlPose(PREP+SPIN),X=rigX(W,H,PREP+SPIN),F=joinHands({john:dressOf(P.john,'john',X),brandi:dressOf(P.brandi,'brandi',X)},1);return {x:(F.john.hip[0]+F.brandi.hip[0])/2,y:(F.john.neck[1]+F.john.hip[1])/2,F,order:['brandi','john']};}
  /* how far to slide the rig so that a wide step (the dip) stays on the stage; it eases in, so nothing jumps */
  function keepIn(F,W){let x0=1e9,x1=-1e9;for(const n in F){const D=F[n],m=D.headR*1.5,ha=D.faceRot+D.hatA,tx=D.head[0]+Math.sin(D.faceRot)*D.headR*.8+Math.sin(ha)*D.hatL*1.2;x0=Math.min(x0,D.head[0]-m,tx-6,D.hand[0][0],D.hand[1][0],D.foot[0][0],D.foot[1][0]);x1=Math.max(x1,D.head[0]+m,tx+6,D.hand[0][0],D.hand[1][0],D.foot[0][0],D.foot[1][0]);}
    const z=18,soft=o=>o<=0?0:o>=2*z?o-z:o*o/(4*z),R=soft(x1-(W-4-z)),L=soft((4+z)-x0);return R>0&&L>0?(L-R)/2:L-R;}
  const chest=D=>[(D.neck[0]+D.hip[0])/2,D.neck[1]*.65+D.hip[1]*.35];
  /* one frame of the rig: the scene, the dancers in whatever they are wearing just now, and the sparkles */
  function rig(ctx,td,W,H){const tt=matchT+td,tf=td-FIN,fin=tf>=0,tw=fin&&!WS.reduced,fx=!WS.reduced;scene(ctx,tt,W,H,td);
    const P=tw?twirlPose(tf):poseAt(tt),X=rigX(W,H,tw?tf:0);let F={john:dressOf(P.john,'john',X),brandi:dressOf(P.brandi,'brandi',X)};
    {const sh=keepIn(F,W);if(sh){X.ox+=sh;F={john:dressOf(P.john,'john',X),brandi:dressOf(P.brandi,'brandi',X)};}}if(tw)joinHands(F,P.a);
    const order=Math.cos((P.brandi.spin||0)*2*PI)<0?['john','brandi']:['brandi','john'],u=F.john.unit,sT=treeStar(W,H);let st,charge=0;
    if(fin){/* pajamas to party clothes: the bloom opens at their joined hands and runs down them */
      const hands=F.john.hand[0],p=tw?clamp((tf-PREP-.2)/(SPIN*.58),0,1):clamp(tf/.9,0,1);st={from:'pj',to:'party',p:{john:p,brandi:p},org:{john:hands,brandi:hands},dmax:140,rgb:MINT,key:'f'};
      if(tw){comet(ctx,sT,hands,(tf-.05)/(PREP+.15),MINT,110);if(p>0&&once('f-hit')){puff(hands[0],hands[1],18,MINT,150);chime([82,86,89,94,98],.06);}
        const cx=(F.john.hip[0]+F.brandi.hip[0])/2,fy=Math.max(F.john.foot[0][1],F.john.foot[1][1]);
        if(p>0&&p<1)for(const k of [0,1]){const th=p*2*PI*2.6+k*PI,y=lerp(hands[1]-4*u,fy+2*u,p),x=cx+Math.cos(th)*40*u,n=Math.ceil(fdt*80*q);
          for(let i=0;i<n;i++)emit({x:x+(Math.random()-.5)*8,y:y+(Math.random()-.5)*8,vx:-Math.sin(th)*24+(Math.random()-.5)*16,vy:8+Math.random()*22,g:20,drag:1.4,life:.55+Math.random()*.55,size:1.3+Math.random()*1.7,rgb:Math.random()<.6?(k?GREEN:RED):PALE,back:Math.sin(th)<0});
          emit({kind:'glow',x,y,life:.12,size:3.4,rgb:PALE,back:Math.sin(th)<0});}
        /* the turn quickens: sparkles are drawn in round them and they begin to glow */
        charge=clamp((P.s-.6)/.4,0,1);st.boost=charge;const c=[cx,(F.john.neck[1]+F.john.hip[1])/2];B0={x:c[0],y:c[1],F,order};
        if(charge>0){let n=fdt*(30+190*charge)*q;while(n>0){if(n>=1||Math.random()<n)emit({kind:'orb',cx:c[0],cy:c[1],r0:(46+34*Math.random())*u,a0:Math.random()*2*PI,w:7+6*charge,life:.42+Math.random()*.2,size:1.3+Math.random()*1.4,rgb:Math.random()<.5?GOLD:PALE,back:Math.random()<.5});n--;}}}}
    else{/* bare to pajamas: a trail from the star to each of them, and the bloom opens at the heart */
      const dl={john:0,brandi:.16},pj=n=>clamp((td-BARE-TRAIL-dl[n])/BLOOM,0,1);st={from:'bare',to:'pj',p:{john:fx?pj('john'):clamp((td-BARE)/.9,0,1),brandi:fx?pj('brandi'):clamp((td-BARE)/.9,0,1)},org:{john:chest(F.john),brandi:chest(F.brandi)},dmax:78,rgb:GOLD,key:'p'};
      if(fx)for(const n of ['john','brandi']){const c=st.org[n];comet(ctx,sT,c,(td-BARE-dl[n])/TRAIL,GOLD,n==='john'?120:80);if(st.p[n]>0&&once('p-hit'+n)){puff(c[0],c[1],14,GOLD,130);chime(n==='john'?[82,86,89]:[86,89,94],.07);}}}
    drawFx(ctx,true);
    figs(ctx,F,order,st,tt,W,H);
    drawFx(ctx,false);
    if(charge>0){const g=(18+62*charge*charge)*u;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.92*Math.pow(charge,1.5);ctx.drawImage(spr('glow',PALE),B0.x-g,B0.y-g,2*g,2*g);ctx.restore();}}
  /* ---- the firework, the photo, the glitter ---- */
  const backOut=u=>{const c=1.35;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);};
  const text='Merry Christmas',sig='John & Brandi';
  function cardFont(ctx,W){let size=Math.min(W*.14,64);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+size+'px Caveat, cursive';let tw=ctx.measureText(text).width;if(tw>W*.86){size*=W*.86/tw;ctx.font='700 '+size+'px Caveat, cursive';tw=ctx.measureText(text).width;}return {size,tw};}
  /* each letter of Merry Christmas, drawn once with its glow, so that dropping them is only moving pictures */
  /* the letters are kept between plays; if they were first drawn before the handwriting font arrived, they are drawn again once it has */
  function fontIn(){try{return !document.fonts||document.fonts.check('700 40px Caveat');}catch(e){return true;}}
  function glyphs(W){const d=stage.dpr,key=W+'@'+d+(fontIn()?'':'~');let GLY=CARD.GLY;if(GLY&&GLY.key===key)return GLY;const m=cardFont(ctx,W),size=m.size,pad=Math.ceil(size*.5),L=[];
    for(let i=0;i<text.length;i++){const ch=text[i];if(ch===' ')continue;const cw=ctx.measureText(ch).width,pre=ctx.measureText(text.slice(0,i)).width,c=document.createElement('canvas'),w=cw+2*pad,h=size*1.5+2*pad;c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);
      const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.textAlign='center';x.textBaseline='middle';x.font='700 '+size+'px Caveat, cursive';x.shadowColor='rgba(255,207,92,.7)';x.shadowBlur=22;x.fillStyle=WS.GOLD;x.fillText(ch,w/2,h/2);L.push({c,w,h,i,x:pre+cw/2});}
    return CARD.GLY={key,L,size,tw:m.tw};}
  /* Merry Christmas drops in, a letter at a time, low on the photo and clear of their faces; then the names */
  function cardText(ctx,W,H,ta,fade){if(ta<=0)return;const sh=ease(clamp(ta/.8,0,1)),g=ctx.createLinearGradient(0,H*.42,0,H);g.addColorStop(0,'rgba(14,17,48,0)');g.addColorStop(.55,'rgba(14,17,48,'+(.74*sh)+')');g.addColorStop(1,'rgba(14,17,48,'+(.82*sh)+')');ctx.fillStyle=g;ctx.fillRect(0,H*.42,W,H*.58);
    const END=.3+text.length*.055+.62,SIG=END+.1,all=fade?ta>1.8:ta>SIG+.9,G=glyphs(W),size=G.size,y0=H*.72,x0=W/2-G.tw/2;
    const letters=(c,t)=>{c.save();
      for(const q of G.L){const u=fade?1:(t-.3-q.i*.055)/.62;if(u<=0)continue;const e=fade?1:backOut(clamp(u,0,1)),xi=x0+q.x,y=y0-(1-e)*H*.4;
        if(!fade&&u>=1&&once('L'+q.i)&&!WS.reduced){for(let k=0;k<3;k++)glit(xi+(Math.random()-.5)*size*.4,y0+size*.25,GOLD,1);emit({x:xi,y:y0+size*.2,life:.35,size:3,rgb:PALE});}
        c.save();c.globalAlpha=fade?ease(clamp(t/1.2,0,1)):clamp(u*2.5,0,1);c.translate(xi,y);c.rotate((1-e)*(rnd(q.i+40)-.5)*.6);c.drawImage(q.c,-q.w/2,-q.h/2,q.w,q.h);c.restore();}
      const us=fade?clamp((t-.5)/1.2,0,1):clamp((t-SIG)/.8,0,1);if(us>0){c.globalAlpha=ease(us);c.textAlign='center';c.textBaseline='middle';c.font='700 '+(size*.5)+'px Caveat, cursive';c.fillStyle=WS.CORAL;c.fillText(sig,W/2,y0+size*.95+(1-ease(us))*10);}c.restore();};
    if(!all){letters(ctx,ta);return;}
    /* once it has settled, it is drawn once and kept */
    const key=stage.canvas.width+'x'+stage.canvas.height+(fontIn()?'':'~');if(textKey!==key){textKey=key;letters(layer('T',fullRect()),99);}ctx.drawImage(LY.T,0,0,W,H);if(canReplay)showReplay();}
  /* when the words come: over the video, once the room is empty again (or the video has ended or stuck); else soon after the burst */
  function textTime(td,tb){if(tText==null&&(useVid?(V.ended||V.currentTime>=VTEXT||tb>(V.duration||22)-VLEAD+4):tb>=TXT))tText=td;return tText==null?-1:td-tText;}
  function burstFrame(ctx,td,tb,W,H){const tt=matchT+td,c=B0||(B0=twirlEnd(W,H)),u=c.F.john.unit,Rm=Math.hypot(Math.max(c.x,W-c.x),Math.max(c.y,H-c.y))+40;
    if(once('boom')){burst(c.x,c.y,170,Rm*1.9,2,[GOLD,GOLD,GOLD,PALE,PALE,RED,GREEN],2.1,2.3,.55);
      for(const n of ['john','brandi'])for(const a of anchors(c.F[n])){const dx=a[0]-c.x,dy=a[1]-c.y,L=Math.hypot(dx,dy)||1,v=90+190*Math.random();emit({x:a[0],y:a[1],vx:dx/L*v+(Math.random()-.5)*60,vy:dy/L*v+(Math.random()-.5)*60,g:50,drag:2.3,life:.9+Math.random()*.8,size:1.6+Math.random()*2,rgb:Math.random()<.5?MINT:PALE});}
      if(!vid){sound.tone(82,0,.7,'sine',.2);chime([70,74,77,82,86,89,94],.035,.06);}}
    if(tb>.36&&once('b1'))burst(W*.78,H*.2,64,300,2.4,[RED,RED,GOLD,PALE],1.4,1.9,.5);
    if(tb>.64&&once('b2'))burst(W*.2,H*.17,64,290,2.4,[GREEN,GREEN,PALE,GOLD],1.4,1.9,.5);
    if(tb>.98&&once('b3'))burst(W*.52,H*.1,56,260,2.4,[GOLD,PALE,MINT],1.3,1.8,.5);
    /* glitter from above: thick at first, then a few flecks for as long as the card is up */
    const ta=textTime(td,tb);if(needTap&&tb>.9&&once('tap'))showCardTap();
    glitAcc+=fdt*q*(tb<.5?0:tb<3.8?74*(1-(tb-.5)/3.3*.86):!useVid?5:ta<=0?0:ta<3?44*(1-ta/3*.9):4); /* over the video: a fall at the burst, and another with the words */while(glitAcc>=1){glitAcc--;const k=Math.random();glit(Math.random()*W,-8-Math.random()*30,k<.55?GOLD:k<.8?PALE:k<.9?RED:GREEN,1);}
    if(tb<LIGHT){const rw=Rm*1.6*(1-Math.exp(-2.3*tb))/(1-Math.exp(-2.3*LIGHT)),f=clamp(rw*.62,40,Rm*.5);let g;
      if(rw-f>=Rm)drawCard(ctx,W,H,td); /* the wave has passed the corners: the card is all there */
      else{scene(ctx,tt,W,H,td);
      if(tb<.2)figs(ctx,c.F,c.order,{from:'party',to:'party',p:{john:1,brandi:1},boost:1},tt,W,H,1-tb/.2,1+.3*tb/.2,c.x,c.y);
      /* the card, left behind by a wave of light that rolls out from the burst */
      const px=layer('P',fullRect());drawCard(px,W,H,td);px.globalCompositeOperation='destination-in';
      g=px.createRadialGradient(c.x,c.y,Math.max(0,rw-f),c.x,c.y,Math.max(1,rw));for(const [s,a] of [[0,1],[.25,.86],[.5,.5],[.75,.14],[1,0]])g.addColorStop(s,'rgba(0,0,0,'+a+')');px.fillStyle=g;px.fillRect(0,0,W,H);ctx.drawImage(LY.P,0,0,W,H);}
      ctx.save();ctx.globalCompositeOperation='lighter';
      const I=tb<.06?.5+.5*tb/.06:Math.exp(-(tb-.06)*2.7),rf=80*u+Rm*1.15*(1-Math.exp(-5.5*tb));g=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,rf);g.addColorStop(0,'rgba(255,251,238,'+I+')');g.addColorStop(.22,'rgba(255,238,190,'+(.74*I)+')');g.addColorStop(.5,'rgba(255,222,150,'+(.32*I)+')');g.addColorStop(.78,'rgba(255,206,120,'+(.08*I)+')');g.addColorStop(1,'rgba(255,196,90,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      const I2=.42*Math.exp(-1.5*tb)*Math.min(1,tb*8);g=ctx.createRadialGradient(c.x,c.y,Math.max(0,rw-f*1.1),c.x,c.y,rw+12);g.addColorStop(0,'rgba(255,236,190,0)');g.addColorStop(.55,'rgba(255,236,190,'+I2+')');g.addColorStop(1,'rgba(255,236,190,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
    else drawCard(ctx,W,H,td);
    drawFx(ctx,true);drawFx(ctx,false);
    cardText(ctx,W,H,ta,false);}
  /* with reduced motion: no trails, twirl or firework; the clothes and the card fade in */
  function reducedEnd(ctx,td,W,H){const tb=tB==null?-1:td-tB,a=clamp(tb/1.2,0,1);if(a<1)rig(ctx,td,W,H);if(a>0){ctx.globalAlpha=a;drawCard(ctx,W,H,td);ctx.globalAlpha=1;}
    if(tb>=0){if(needTap&&tb>.9&&once('tap'))showCardTap();cardText(ctx,W,H,textTime(td,tb),true);}}
  function startVideo(){if(!vid)return;vid.loop=true;vid.muted=false;if(!o.keepPlaying)vid.currentTime=0; /* keepPlaying: the toy was already showing this playback; do not rewind */const p=vid.play();if(p&&p.then)p.then(()=>{vidOk=true;},()=>{vid.muted=true;vid.play().then(()=>{vidOk=true;showTap();}).catch(()=>{});});}
  function showTap(){const b=document.createElement('button');b.className='tapsound on';b.type='button';b.textContent='tap for sound';b.onclick=()=>{vid.muted=false;b.remove();};stage.el.appendChild(b);stage.after(12000,()=>b.remove());}
  let musicStarted=false;
  function dance(ctx,t,W,H){if(vid&&vidOk&&vid.readyState>=2){const vw=vid.videoWidth,vh=vid.videoHeight,s=Math.max(W/vw,H/vh),dw=vw*s,dh=vh*s;ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);ctx.drawImage(vid,(W-dw)/2,(H-dh)/2,dw,dh);}else rig(ctx,t,W,H);}
  /* the handwritten Merry Christmas, for the stand-in dance video */
  function script(ctx,W,H,u,u2,yf){ctx.save();const {size,tw}=cardFont(ctx,W),y=H*(yf||.5),x0=W/2-tw/2;
    /* the thread writes left to right: reveal through a moving mask, a bright bead at the pen */
    ctx.save();ctx.beginPath();ctx.rect(0,y-size,x0+tw*u+size*.1,size*2);ctx.clip();ctx.shadowColor='rgba(255,207,92,.7)';ctx.shadowBlur=22;ctx.fillStyle=WS.GOLD;ctx.fillText(text,W/2,y);ctx.restore();
    if(u<1){const px=x0+tw*u;ctx.fillStyle='#fff6d6';ctx.shadowColor='#ffcf5c';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(px,y+size*.05*Math.sin(u*40),3.2,0,7);ctx.fill();}
    if(u2>0){ctx.globalAlpha=clamp(u2,0,1);ctx.font='700 '+(size*.5)+'px Caveat, cursive';ctx.fillStyle=WS.CORAL;ctx.shadowBlur=0;ctx.fillText(sig,W/2,y+size*.95);}
    ctx.restore();}
  function written(ctx,td,W,H){if(td<=DANCE*.75)return;const u=clamp((td-DANCE*.75)/WRITE,0,1),u2=clamp((td-DANCE*.75-WRITE*.8)/1.2,0,1);ctx.fillStyle='rgba(14,17,48,'+(.35*ease(u))+')';ctx.fillRect(0,0,W,H);script(ctx,W,H,ease(u),u2);if(u2>=1)showReplay();}
  let replayBtn=null,noteBtn=null;function showReplay(){if(replayBtn)return;replayBtn=document.createElement('button');replayBtn.className='tapsound on';replayBtn.type='button';replayBtn.textContent='again';replayBtn.style.opacity='.75';replayBtn.onclick=()=>{replayBtn.remove();replayBtn=null;if(o.onReplay)o.onReplay();};stage.el.appendChild(replayBtn);
    if(o.onNote){noteBtn=document.createElement('button');noteBtn.className='tapsound leave on';noteBtn.type='button';noteBtn.textContent='leave a note';noteBtn.onclick=()=>o.onNote();stage.el.appendChild(noteBtn);}}
  const loop=stage.loop(()=>{const t=(performance.now()-T0)/1000,W=stage.W,H=stage.H;ema=lerp(ema,clamp(t-lastT,.004,.2),.1);q=clamp(.024/ema,.35,1);fdt=clamp(t-lastT,0,.05);lastT=t;
    /* the clock of the dance: it starts from rest as the toy's picture fades, so the first frame matches the pose the toy left */
    const td=vid?Math.max(0,t-FADE):t<FADE?t*t/(2*FADE):t-FADE/2;
    if(!vid){stepFx(fdt,H);if(!musicStarted&&t>.3){musicStarted=true;Music.play();}
      if(!vStarted&&td>=TB-VLEAD){vStarted=true;startCard();}
      /* the burst waits (she keeps turning) until the video has a picture, but not for long */
      if(tB==null&&td>=TB){const ready=!vFail&&!V.error&&V.readyState>=2&&!V.paused&&V.currentTime>0;if(ready||vFail||V.error||td>=TB+WAIT){tB=td;useVid=ready;}}}
    if(t<FADE){/* crossfade: the toy's picture under, the dance over */const u=ease(t/FADE);if(t<.02&&vid)startVideo();
      if(scratch.width!==stage.canvas.width||scratch.height!==stage.canvas.height){scratch.width=stage.canvas.width;scratch.height=stage.canvas.height;}const sx=scratch.getContext('2d');sx.setTransform(stage.dpr,0,0,stage.dpr,0,0);dance(sx,vid?t:td,W,H);
      ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);if(o.finalFrame){ctx.globalAlpha=1-u;o.finalFrame(ctx,W,H,u);}ctx.globalAlpha=u;ctx.drawImage(scratch,0,0,W,H);ctx.globalAlpha=1;}
    else if(vid){dance(ctx,td,W,H);written(ctx,td,W,H);}
    else if(WS.reduced)reducedEnd(ctx,td,W,H);
    else if(tB!=null)burstFrame(ctx,td,td-tB,W,H);
    else rig(ctx,td,W,H);
  });
  if(o.onSolved)o.onSolved();
  return {stop(){if(dead)return;dead=true;loop.stop();if(vid){try{vid.pause();}catch(e){}}if(cv){aStop();cv.live=false;try{V.pause();V.muted=true;}catch(e){}}Music.stop();if(replayBtn)replayBtn.remove();for(const b of stage.el.querySelectorAll('.tapsound'))b.remove();}};}};
/* ---------- registry ---------- */
WS.toys=[];WS.byId={};
WS.register=function(id,mod){mod.id=id;WS.byId[id]=mod;WS.toys.push(mod);};
WS.toast=function(msg,ms){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.classList.add('on');clearTimeout(WS.toast.id);WS.toast.id=setTimeout(()=>t.classList.remove('on'),ms||2600);};
Dancers.whenProbed(()=>{});WS.cardVideo();WS.cardPhoto();WS.cardAudio();
try{if(document.fonts)document.fonts.load('700 40px Caveat');}catch(e){} /* the card's lettering is drawn on a canvas, which does not wait for a font */
})();
