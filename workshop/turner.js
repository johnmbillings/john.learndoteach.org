/* The Wonder-Turner: a thaumatrope. A gold medallion hangs between two threads; John is engraved on the front, Brandi on
   the back. Flick it to spin, tap it for one slow flip. Spun fast enough the two faces fuse into one picture, and at first
   she is out of register, reaching past him: turn the rim (drag around it, or tap it for a notch of eight) and spin again.
   Fused and in register for a second, the pair takes a breath, moves, and the medallion opens like an iris into the release. */
(function(){
'use strict';
const PI=Math.PI,TAU=2*PI,NOTCH=TAU/8;
const GOLD='#ffd66b',GOLD2='#ffcf5c',ENAMEL='#141846',ENAMEL2='#0b0e2c';
const clamp=WS.clamp,lerp=WS.lerp,ease=WS.ease;
const norm=a=>{a=a%TAU;if(a>PI)a-=TAU;if(a<-PI)a+=TAU;return a;};
const SOLVE_T=0; /* the dance-loop time whose pose is engraved: the frame, hands joined */
const W_FUSE=17; /* rad/s: at this spin the eye fuses the faces */
function mount(stage,api){
  const D=WS.Dancers,dpr=stage.dpr;const reduced=WS.reduced;
  let W=0,H=0,cx=0,cy=0,R=0,sc=0;
  /* state */
  let theta=0,omega=0,wind=0,rim=0,rimTarget=0,rimSnapped=true,flipAnim=null,fuseHold=0,autoHelped=false,state='play';
  let drag=null,rimDrag=null,breath=0,iris=0,missCue=0,lastFlickAt=0,sway=0,hint=null;
  const startOff={gentle:0,medium:1,coy:3}[api.difficulty]||0;rim=rimTarget=startOff*NOTCH;
  let drone=null,ladder=null,loop=null,dead=false;const timers=new Set();
  const after=(ms,f)=>{const id=stage.after(ms,()=>{timers.delete(id);f();});timers.add(id);return id;};
  /* joints of the engraved pose, for the hands' glow */
  const JT=D.joints(SOLVE_T);const P0=D.poseAt(SOLVE_T);
  /* offscreen art: the enamel disc with its engraved rim, John alone, Brandi alone (centred: her place is the rim's to decide) */
  let disc=null,artJ=null,artB=null,artD=0;
  function mk(){const c=document.createElement('canvas');c.width=c.height=Math.ceil(artD*dpr);const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);return [c,x];}
  function buildArt(){artD=2*R+24;sc=(2*R*.78)/D.FRAME.h;const mid=artD/2;
    let [c,x]=mk();disc=c;
    const g=x.createRadialGradient(mid-R*.3,mid-R*.35,R*.1,mid,mid,R);g.addColorStop(0,ENAMEL);g.addColorStop(1,ENAMEL2);
    x.fillStyle=g;x.beginPath();x.arc(mid,mid,R,0,TAU);x.fill();
    /* engraved rim: a gold band, a hairline, and eight notch ticks */
    x.lineWidth=R*.055;x.strokeStyle=GOLD;x.beginPath();x.arc(mid,mid,R-R*.03,0,TAU);x.stroke();
    x.lineWidth=1;x.strokeStyle='rgba(255,214,107,.55)';x.beginPath();x.arc(mid,mid,R-R*.085,0,TAU);x.stroke();
    x.strokeStyle='rgba(255,214,107,.5)';x.lineWidth=1.2;for(let i=0;i<40;i++){const a=i*TAU/40,big=i%5===0,r0=R-R*.085,r1=r0-(big?R*.05:R*.025);x.beginPath();x.moveTo(mid+Math.cos(a)*r0,mid+Math.sin(a)*r0);x.lineTo(mid+Math.cos(a)*r1,mid+Math.sin(a)*r1);x.stroke();}
    const figure=(p,color)=>{const [cc,xx]=mk();xx.save();xx.translate(mid-D.FRAME.cx*sc,mid-D.FRAME.cy*sc);xx.scale(sc,sc);D.drawFigure(xx,p,{color,lineWidth:2.3/sc,glow:'rgba(255,214,107,.45)',glowBlur:6/sc,headFill:ENAMEL});xx.restore();return cc;};
    artJ=figure(P0.john,GOLD);artB=figure(Object.assign({},P0.brandi,{x:0}),GOLD);}
  function layout(){W=stage.W;H=stage.H;cx=W/2;cy=H*.47;R=Math.min(W*.36,H*.24);buildArt();}
  layout();stage.on('resize',layout);
  /* where Brandi's art sits on the back face: her true place turned around the centre by the rim */
  const herOffset=()=>[Math.cos(rim)*P0.brandi.x*sc,Math.sin(rim)*P0.brandi.x*sc];
  const inRegister=()=>rimSnapped&&Math.abs(norm(rim))<1e-6;
  const fuse=()=>clamp(Math.abs(omega)/W_FUSE,0,1.3);
  /* ---- drawing ---- */
  function threads(x,t){/* two threads from the top, each a pair of strands that cross more the more it is wound */
    const twist=Math.min(14,Math.abs(wind)/TAU*1.6);x.lineCap='round';
    for(const side of [-1,1]){const ax=cx+side*W*.38,ay=0,bx=cx+side*(R+R*.02),by=cy;const n=28;
      for(const s of [0,1]){x.beginPath();x.strokeStyle=s?'rgba(255,214,107,.55)':'rgba(255,214,107,.85)';x.lineWidth=s?1:1.3;
        for(let i=0;i<=n;i++){const u=i/n,px=lerp(ax,bx,u),py=lerp(ay,by,u);const nx=-(by-ay),ny=bx-ax,L=Math.hypot(nx,ny);const w=Math.sin(u*TAU*twist+(s?PI:0)+t*omega*.1)*2.4*Math.min(1,twist);const qx=px+nx/L*w,qy=py+ny/L*w;i?x.lineTo(qx,qy):x.moveTo(qx,qy);}x.stroke();}}}
  function drawFace(x,vis,f,shimmer){/* the medallion at its current turn: vis = cos(theta), f = fusion 0..1 */
    const sq=lerp(Math.max(.04,Math.abs(vis)),1,f);x.save();x.translate(cx,cy);x.scale(1,sq);
    /* edge shadow: thinner edge shows the rim's thickness when turned */
    x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=18;x.shadowOffsetY=6/sq;x.drawImage(disc,-artD/2,-artD/2,artD,artD);x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0;
    const front=vis>=0;const aF=lerp(front?1:0,.92,f),aB=lerp(front?0:1,.92,f);const [ox,oy]=herOffset();
    x.save();x.beginPath();x.arc(0,0,R-R*.1,0,TAU);x.clip();
    if(f>0){x.globalCompositeOperation='lighter';}
    if(aB>0){x.globalAlpha=aB*(1-shimmer*.5);x.drawImage(artB,-artD/2+ox,-artD/2+oy,artD,artD);}
    if(aF>0){x.globalAlpha=aF*(1-shimmer*.5);x.drawImage(artJ,-artD/2,-artD/2,artD,artD);}
    x.restore();
    /* hands: glow when they meet */
    if(f>.85&&inRegister()){const hj=JT.john.hand[0],hb=JT.brandi.hand[0];const px=(hj[0]+hb[0])/2*sc-D.FRAME.cx*sc,py=(hj[1]+hb[1])/2*sc-D.FRAME.cy*sc;const k=.6+.4*Math.sin(performance.now()/160);
      const g=x.createRadialGradient(px,py,0,px,py,R*.22);g.addColorStop(0,'rgba(255,245,200,'+(.75*k)+')');g.addColorStop(.4,'rgba(255,207,92,'+(.35*k)+')');g.addColorStop(1,'rgba(255,207,92,0)');x.globalAlpha=1;x.fillStyle=g;x.beginPath();x.arc(px,py,R*.22,0,TAU);x.fill();}
    x.restore();
    /* the rim's pointer: a small jewel on the rim that turns with it, so the register is readable */
    x.save();x.translate(cx,cy);x.scale(1,sq);const ja=rim-PI/2;x.fillStyle=inRegister()&&f>.85?'#fff6d6':WS.CORAL;x.shadowColor=x.fillStyle;x.shadowBlur=10;x.beginPath();x.arc(Math.cos(ja)*(R-R*.03),Math.sin(ja)*(R-R*.03),R*.035,0,TAU);x.fill();
    x.fillStyle='rgba(255,214,107,.9)';x.shadowBlur=0;x.beginPath();x.arc(0,-(R-R*.03),R*.02,0,TAU);x.fill();x.restore();}
  function drawScene(x,t,f){x.fillStyle=WS.NIGHT;x.fillRect(0,0,W,H);
    /* a soft pool of light behind the medallion */
    const g=x.createRadialGradient(cx,cy,R*.3,cx,cy,R*2.2);g.addColorStop(0,'rgba(255,207,92,'+(.08+.06*f)+')');g.addColorStop(1,'rgba(255,207,92,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
    threads(x,t);}
  /* the dancers, gold on the enamel, inside a circle of radius r: k=0 draws them at the engraved size, k=1 at the
     release's full-stage fit, so the breath happens at the medallion's scale and the iris grows them out of it */
  function goldPair(x,t,r,k){x.save();x.beginPath();x.arc(cx,cy,r,0,TAU);x.clip();
    const gg=x.createRadialGradient(cx,cy,10,cx,cy,Math.max(r,R));gg.addColorStop(0,'rgba(40,46,110,.95)');gg.addColorStop(1,ENAMEL2);x.fillStyle=gg;x.fillRect(0,0,W,H);
    const f=D.frameToCanvas(W,H*.84,10);const S=lerp(sc,f.sc,k),ox=lerp(cx-D.FRAME.cx*sc,f.ox,k),oy=lerp(cy-D.FRAME.cy*sc,H*.08+f.oy,k);
    x.translate(ox,oy);x.scale(S,S);const P=D.poseAt(t);const order=P.brandi.spin&&Math.cos(P.brandi.spin*TAU)<0?['john','brandi']:['brandi','john'];
    for(const n of order)D.drawFigure(x,P[n],{color:GOLD,lineWidth:lerp(2.3,3.2,k)/S,glow:'rgba(255,214,107,.5)',glowBlur:8/S,headFill:ENAMEL2});x.restore();}
  let breathStart=0;const breathT=()=>SOLVE_T+Math.max(0,(performance.now()-breathStart)/1000)*.9;
  /* ---- physics and the frame ---- */
  function frame(dt,t){if(dead)return;const x=stage.ctx;
    if(state==='play'||state==='ready'){
      if(flipAnim){flipAnim.u=Math.min(1,flipAnim.u+dt/flipAnim.dur);theta=flipAnim.from+PI*ease(flipAnim.u);omega=0;if(flipAnim.u>=1)flipAnim=null;}
      else if(!drag){if(state==='ready')omega=lerp(omega,W_FUSE*1.15,dt*3);else omega*=Math.exp(-dt/(reduced?2:3.2));theta+=omega*dt;}
      wind=drag||Math.abs(omega)>.5?wind+omega*dt:wind*Math.exp(-dt/1.5);
      /* the rim eases to its target and snaps to a notch when let go */
      if(!rimDrag){rim=lerp(rim,rimTarget,Math.min(1,dt*12));if(Math.abs(rim-rimTarget)<.002){rim=rimTarget;rimSnapped=true;}}
      sway=lerp(sway,0,dt*2);
      const f=ease(clamp((fuse()-.35)/.65,0,1));const vis=Math.cos(theta+sway);
      const shimmer=f>.9&&!reduced?.08+.06*Math.sin(t*23):0;
      drawScene(x,t,f);drawFace(x,vis,f,shimmer);
      if(drone)drone.set(clamp(fuse(),0,1)*.9,80+260*clamp(fuse(),0,1));
      /* out of register and fused: a soft wrong-note once per fusion, and the hands visibly miss */
      if(f>.95&&!inRegister()){if(!missCue){missCue=1;WS.sound.tone(196,0,.4,'triangle',.06);WS.sound.tone(185,.18,.5,'triangle',.05);}}else if(f<.5)missCue=0;
      /* the solve: fused and in register for a second */
      if(f>.95&&inRegister()&&!rimDrag){fuseHold+=dt;if(fuseHold>=1&&state==='play')beginBreath();}else fuseHold=Math.max(0,fuseHold-dt*2);
      /* a ready toy waits for a tap: keep it fused and in register */
    }
    else if(state==='breath'){/* the faces stay fused while the pair takes a breath and moves inside the medallion */
      const u=clamp((performance.now()-breathStart)/1000/1.6,0,1);drawScene(x,t,1);
      x.save();x.translate(cx,cy);x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=18;x.shadowOffsetY=6;x.drawImage(disc,-artD/2,-artD/2,artD,artD);x.restore();
      goldPair(x,breathT(),R-R*.1,0);
      /* the rim stays over it */
      x.save();x.lineWidth=R*.055;x.strokeStyle=GOLD;x.beginPath();x.arc(cx,cy,R-R*.03,0,TAU);x.stroke();x.restore();
      if(u>=1)beginIris();}
    else if(state==='iris'){const u=ease(clamp((performance.now()-irisStart)/1000/.9,0,1));const rr=lerp(R-R*.1,Math.hypot(W,H)*.55,u);drawScene(x,t,1);goldPair(x,breathT(),rr,u);
      x.save();x.lineWidth=lerp(R*.055,2,u);x.strokeStyle=GOLD;x.globalAlpha=1-u*.6;x.beginPath();x.arc(cx,cy,rr+x.lineWidth/2,0,TAU);x.stroke();x.restore();
      if(u>=1)finish();}}
  let irisStart=0;
  function beginBreath(){state='breath';breathStart=performance.now();if(ladder)ladder.stop();if(drone){drone.stop();drone=null;}api.hint('');WS.sound.tone(660,0,.5,'sine',.06);WS.sound.tone(990,.15,.7,'sine',.05);}
  function beginIris(){state='iris';irisStart=performance.now();WS.sound.tick(4);WS.sound.tick(7);}
  function finish(){if(dead||state==='done')return;state='done';if(loop)loop.stop();loop=null;const tt=breathT();api.solved({finalFrame(ctx,Wf,Hf){ctx.fillStyle=ENAMEL2;ctx.fillRect(0,0,Wf,Hf);D.draw(ctx,tt,{x:0,y:Hf*.08,w:Wf,h:Hf*.84},{lineWidth:3.2,colors:{john:GOLD,brandi:GOLD},glow:'rgba(255,214,107,.5)',glowBlur:10,headFill:ENAMEL2});},matchT:tt});}
  /* ---- input ---- */
  const onDisc=e=>Math.hypot(e.x-cx,e.y-cy)<R*.9;
  const onRim=e=>{const d=Math.hypot(e.x-cx,e.y-cy);return d>=R*.9&&d<R*1.45;};
  stage.on('down',e=>{if(state!=='play'&&state!=='ready')return;if(!drone)drone=WS.sound.drone(80);
    if(state==='ready'){beginBreath();return;}
    if(onDisc(e)){drag={id:e.id,vy:0,y:e.y,t:e.t,moved:0};flipAnim=null;}
    else if(onRim(e)){rimDrag={id:e.id,a0:Math.atan2(e.y-cy,e.x-cx),r0:rim,moved:0};rimSnapped=false;}});
  stage.on('move',e=>{if(drag&&e.id===drag.id){/* the finger turns it directly; its speed at release becomes the spin */
      const dth=-e.dy/R*1.6;theta+=dth;drag.moved+=Math.abs(e.dy);const v=e.dt>0?-e.dy/e.dt*1000/R*1.6:0;drag.vy=lerp(drag.vy,v,.5);wind+=dth;}
    else if(rimDrag&&e.id===rimDrag.id){const a=Math.atan2(e.y-cy,e.x-cx);rim=rimDrag.r0+norm(a-rimDrag.a0);rimDrag.moved+=Math.hypot(e.dx,e.dy);rimDrag.r0=rim;rimDrag.a0=a;}});
  stage.on('up',e=>{if(drag&&e.id===drag.id){const d=drag;drag=null;
      if(e.tap&&d.moved<8){/* one slow flip, to find the back */flipAnim={from:theta,u:0,dur:reduced?1.3:.9};WS.sound.tick(1);}
      else{omega=clamp(omega+d.vy*.45,-40,40);lastFlickAt=performance.now();WS.sound.tone(330+Math.abs(omega)*9,0,.25,'triangle',.05);}
      if(ladder)ladder.progress();}
    else if(rimDrag&&e.id===rimDrag.id){const rd=rimDrag;rimDrag=null;
      if(e.tap&&rd.moved<8){rimTarget=Math.round(rimTarget/NOTCH)*NOTCH+NOTCH;}else rimTarget=Math.round(rim/NOTCH)*NOTCH;rimTarget=norm(rimTarget);if(Math.abs(rim-rimTarget)>PI)rim-=Math.sign(rim-rimTarget)*TAU;
      WS.sound.snap();if(ladder)ladder.progress();}});
  /* ---- help ladder ---- */
  ladder=WS.Ladder(stage,api.difficulty,{
    gentle(){/* the medallion stirs on its threads and glints */if(reduced)return;sway=.5;WS.sound.tick(5);},
    strong(){api.hint(fuse()>.9&&!inRegister()?'turn the rim':'flick it',2600);},
    auto(){/* the toy helps itself: the rim turns true and the spin comes up on its own, then it waits for a tap */rimTarget=rim-norm(rim);autoHelped=true;state='ready';api.hint('tap it',4000);}});
  loop=stage.loop(frame);stage.debug=()=>({theta,omega,rim,rimTarget,state,fuse:fuse(),inRegister:inRegister(),fuseHold});
  return {
    destroy(){dead=true;if(loop)loop.stop();loop=null;if(drone){drone.stop();drone=null;}if(ladder)ladder.stop();for(const id of timers)stage.cancel(id);timers.clear();},
    pause(){if(drone){drone.stop();drone=null;}},
    solve(){if(dead||state==='done')return;if(ladder)ladder.stop();if(drone){drone.stop();drone=null;}rim=rimTarget=0;rimSnapped=true;omega=W_FUSE*1.2;flipAnim=null;drag=null;rimDrag=null;if(state==='play'||state==='ready')beginBreath();}
  };}
function preview(x,Wp,Hp){const r=Math.min(Wp,Hp)*.26,cx=Wp/2,cy=Hp*.34;x.save();
  x.strokeStyle='rgba(255,214,107,.6)';x.lineWidth=1;x.beginPath();x.moveTo(cx-Wp*.4,0);x.lineTo(cx-r,cy);x.moveTo(cx+Wp*.4,0);x.lineTo(cx+r,cy);x.stroke();
  const g=x.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r);g.addColorStop(0,ENAMEL);g.addColorStop(1,ENAMEL2);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();
  x.lineWidth=r*.07;x.strokeStyle=GOLD;x.stroke();
  const sc=(2*r*.78)/WS.Dancers.FRAME.h;x.translate(cx-WS.Dancers.FRAME.cx*sc,cy-WS.Dancers.FRAME.cy*sc);x.scale(sc,sc);const P=WS.Dancers.poseAt(SOLVE_T);
  WS.Dancers.drawFigure(x,P.john,{color:GOLD,lineWidth:2.2/sc,headFill:ENAMEL,face:false});x.globalAlpha=.35;WS.Dancers.drawFigure(x,P.brandi,{color:GOLD,lineWidth:2.2/sc,headFill:ENAMEL,face:false});x.restore();}
WS.register('turner',{difficultyNote:'gentle: the back is already in register, so spinning fast is the whole solve. medium: one notch off. coy: three notches off of eight, so the rim has to be read and turned.',preview,mount});
})();
