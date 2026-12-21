/* The Right Angle: the dancers' joints in the dip, each given a depth, drawn as gold stars among a sky that turns with
   the finger. From every side but one they are scattered; at the one true viewpoint they are the two of them. Warmth
   (colour, glow, threads, a rising tone) says how close the angle is. Inside tolerance the sky eases into place,
   threads draw joint to joint, the pair takes one dance step, and the release begins from that pose. */
(function(){
'use strict';
const PI=Math.PI,RAD=PI/180;
const DIP_T=6.6,RISE_T=8.2; /* loop times of the pose the stars show and the step they take */
function rng(seed){let s=seed>>>0||1;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
/* the 22 points and the threads between them */
function skeleton(t){const J=WS.Dancers.joints(t);const pts=[],edges=[];for(const who of ['john','brandi']){const j=J[who],b=pts.length;const add=p=>{pts.push({x:p[0],y:p[1],who});return pts.length-1;};
  const head=add(j.head),sh=add(j.sh),hip=add(j.hip);edges.push([head,sh],[sh,hip]);
  for(let i=0;i<2;i++){const e=add(j.elbow[i]),h=add(j.hand[i]),k=add(j.knee[i]),f=add(j.foot[i]);edges.push([sh,e],[e,h],[hip,k],[k,f]);}}
  return {pts,edges};}
const DIFF={gentle:{yaw:40,pitch:0,tol:11,axes:1,fixedTilt:0},medium:{yaw:70,pitch:0,tol:7,axes:1,fixedTilt:7},coy:{yaw:85,pitch:35,tol:4.5,axes:2,fixedTilt:0}};
function makeSky(seed){const r=rng(seed);const bg=[];for(let i=0;i<170;i++)bg.push({x:(r()-.5)*900,y:(r()-.5)*900,z:(r()-.5)*900,r:r()*1.1+.4,p:r()*6,s:r()*.7+.4});
  const far=[];for(let i=0;i<70;i++)far.push({u:r(),v:r(),r:r()*1+.3,p:r()*6});return {bg,far};}
function project(x,y,z,yaw,pitch,cam){const cy=Math.cos(yaw),sy=Math.sin(yaw);let X=x*cy-z*sy,Z=x*sy+z*cy;const cp=Math.cos(pitch),sp=Math.sin(pitch);const Y=y*cp-Z*sp;Z=y*sp+Z*cp;const k=cam.f/(cam.f+Z);return [cam.cx+X*k*cam.s,cam.cy+Y*k*cam.s,k];}
function drawStar(ctx,x,y,r,col,glow,alpha){ctx.globalAlpha=alpha==null?1:alpha;ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=glow;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function warmColor(w){/* pale gold when cold, deep warm gold when close */const h=Math.round(50-10*w),sat=Math.round(55+45*w),l=Math.round(86-14*w);return 'hsl('+h+' '+sat+'% '+l+'%)';}
WS.register('angle',{
  difficultyNote:'gentle: one axis, starts 40 degrees off, wide tolerance. medium: one axis with a slight fixed tilt, starts 70 off. coy: two axes (drag up and down tilts the sky too), starts 85 and 35 off, tight tolerance.',
  preview(ctx,W,H){const sk=skeleton(DIP_T);const r=rng(5);const cam={f:900,cx:W/2,cy:H*.36,s:Math.min(W/260,H*.6/230)};const yaw=18*RAD;
    ctx.fillStyle='rgba(0,0,0,0)';for(let i=0;i<40;i++){ctx.globalAlpha=.5;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(r()*W,r()*H*.75,r()*.9+.3,0,7);ctx.fill();}
    const P=sk.pts.map(p=>project(p.x,p.y+40,(r()-.5)*160,yaw,0,cam));ctx.strokeStyle='rgba(255,207,92,.35)';ctx.lineWidth=1;ctx.globalAlpha=1;for(const [a,b] of sk.edges){ctx.beginPath();ctx.moveTo(P[a][0],P[a][1]);ctx.lineTo(P[b][0],P[b][1]);ctx.stroke();}
    for(const q of P)drawStar(ctx,q[0],q[1],2.2,'#ffd66b',8,1);ctx.shadowBlur=0;ctx.globalAlpha=1;},
  mount(stage,api){
    const D=DIFF[api.difficulty]||DIFF.medium;const seed=api.difficulty==='coy'?31:api.difficulty==='gentle'?11:23;const r=rng(seed);
    const sk=skeleton(DIP_T),rise=skeleton(RISE_T);const sky=makeSky(seed*7);
    /* depths: wide, and no two neighbours alike, so every other angle scatters them */
    for(const p of sk.pts)p.z=(r()-.5)*2*150*(0.6+0.4*r());
    let yaw=(r()<.5?-1:1)*D.yaw*RAD,pitch=(D.axes>1?(r()<.5?-1:1)*D.pitch:0)*RAD;let vyaw=0,vpitch=0;
    let touched=false,dragging=false,state='play';/* play | snapping | step | done */
    let best=1e9,sway=0,nudge=0,nudgeT=0,snapU=0,stepU=0,zFold=1,twinkle=0,autoWait=false;
    let drone=null;const soundOn=()=>WS.sound.on();
    const ladder=WS.Ladder(stage,api.difficulty,{
      gentle(){nudge=1;nudgeT=0;},
      strong(){nudge=1;nudgeT=0;api.hint(D.axes>1?'turn and tilt':'turn the sky',2600);},
      auto(){state='auto';}});
    function err(){const ey=Math.abs(yaw)/RAD,ep=Math.abs(pitch)/RAD;return Math.max(ey,D.axes>1?ep:0);}
    function warmth(){const e=err();return WS.clamp(1-e/55,0,1);}
    function cam(){const s=Math.min(stage.W/250,stage.H*.62/230);return {f:1100,cx:stage.W/2,cy:stage.H*.47,s};}
    function clampRange(){const lim=112*RAD;if(yaw>lim){yaw=lim;vyaw*=-.3;}if(yaw<-lim){yaw=-lim;vyaw*=-.3;}const pl=60*RAD;if(pitch>pl){pitch=pl;vpitch*=-.3;}if(pitch<-pl){pitch=-pl;vpitch*=-.3;}}
    stage.on('down',e=>{if(state==='auto'&&autoWait){beginSnap();return;}if(state!=='play'&&state!=='auto')return;touched=true;dragging=true;vyaw=vpitch=0;nudge=0;if(state==='auto'){state='play';}
      if(!drone&&soundOn()){drone=WS.sound.drone(196);}});
    /* a drag turns the sky; the velocity of the last moves carries on a little after the lift (rad/s, capped, quick decay) */
    let lastMove=0;const K=.0075,KP=.006,VMAX=1.1;
    stage.on('move',e=>{if(!dragging||state!=='play')return;const dts=Math.max(.008,e.dt/1000);yaw-=e.dx*K;vyaw=WS.clamp(vyaw*.5+(-e.dx*K/dts)*.5,-VMAX,VMAX);
      if(D.axes>1){pitch+=e.dy*KP;vpitch=WS.clamp(vpitch*.5+(e.dy*KP/dts)*.5,-VMAX,VMAX);}lastMove=e.t;clampRange();});
    stage.on('up',e=>{dragging=false;if(e.t-lastMove>90){vyaw=vpitch=0;}});
    function beginSnap(){if(state==='snapping'||state==='step'||state==='done')return;state='snapping';snapU=0;ladder.stop();if(drone){drone.stop();drone=null;}WS.sound.tone(660,0,.5,'sine',.08);WS.sound.tone(990,.15,.7,'sine',.07);}
    function finish(){state='done';loop.stop();api.solved({matchT:RISE_T,finalFrame(ctx,W,H){drawAll(ctx,W,H,0,1,1,0,true);}});}
    function drawAll(ctx,W,H,tt,snap,step,fold,still){const c=cam();ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);const g=ctx.createRadialGradient(W/2,H*.2,20,W/2,H*.2,H);g.addColorStop(0,'rgba(26,30,77,.9)');g.addColorStop(1,'rgba(14,17,48,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      const yw=yaw*(1-snap)+sway,pt=(pitch*(1-snap))+D.fixedTilt*RAD*(1-snap);
      /* far stars, fixed to the screen */
      ctx.shadowBlur=0;for(const s of sky.far){ctx.globalAlpha=still?.5:.3+.4*Math.sin(tt*s.p*.3+s.p);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.u*W,s.v*H,s.r,0,7);ctx.fill();}
      /* background stars at depth: they turn with the sky, so depth is felt */
      for(const s of sky.bg){const q=project(s.x,s.y,s.z,yw,pt,c);if(q[2]<=0)continue;ctx.globalAlpha=(.25+.35*Math.sin(tt*s.s+s.p))*WS.clamp(q[2],.3,1.3);ctx.fillStyle='#dfe4ff';ctx.beginPath();ctx.arc(q[0],q[1],s.r*q[2],0,7);ctx.fill();}
      /* the constellation */
      const w=still?1:Math.max(warmth(),snap);const P=sk.pts.map((p,i)=>{const q=rise.pts[i];const x=WS.lerp(p.x,q.x,step),y=WS.lerp(p.y,q.y,step);return project(x,y+40,p.z*fold,yw,pt,c);});
      const thread=Math.max(0,(w-.45)/.55);const flick=still?1:.55+.45*Math.sin(tt*9)*Math.sin(tt*5.3);
      if(thread>0||snap>0){const a=Math.max(thread*.55*flick,snap);ctx.globalAlpha=a;ctx.strokeStyle=WS.GOLD;ctx.lineWidth=1.2+1.4*snap;ctx.shadowColor=WS.GOLD;ctx.shadowBlur=snap>0?10:0;ctx.lineCap='round';
        for(const [i,j] of sk.edges){ctx.beginPath();ctx.moveTo(P[i][0],P[i][1]);ctx.lineTo(P[j][0],P[j][1]);ctx.stroke();}}
      const col=warmColor(w);for(let i=0;i<P.length;i++){const q=P[i];const head=i%11===0;const base=(3.1+1.5*w)*(head?1.7:1);const tw=still?1:.85+.15*Math.sin(tt*2.2+i);drawStar(ctx,q[0],q[1],base*tw*WS.clamp(q[2],.6,1.4),col,10+22*w,1);}
      /* a soft aura once it is close */
      if(w>.7){ctx.globalAlpha=(w-.7)*.6;ctx.fillStyle=WS.GOLD;ctx.shadowBlur=0;for(const q of P){ctx.beginPath();ctx.arc(q[0],q[1],7,0,7);ctx.fill();}}
      ctx.shadowBlur=0;ctx.globalAlpha=1;}
    const loop=stage.loop((dt,tt)=>{twinkle=tt;
      if(state==='play'){if(!dragging){yaw+=vyaw*dt;pitch+=vpitch*dt;vyaw*=Math.pow(.03,dt);vpitch*=Math.pow(.03,dt);clampRange();}
        /* idle sway before the first touch; a nudge from the ladder leans toward true and back */
        const amp=WS.reduced?.6:3;sway=(!touched?Math.sin(tt*1.1)*amp*RAD:0);
        if(nudge>0){nudgeT+=dt;const u=Math.min(1,nudgeT/1.6);sway+=-Math.sign(yaw||1)*Math.sin(u*PI)*8*RAD;if(u>=1)nudge=0;}
        const e=err();if(e<best-3){best=e;ladder.progress();}
        if(drone)drone.set(warmth()*.9,196+warmth()*260);
        if(e<D.tol&&!dragging&&Math.abs(vyaw)<.25&&Math.abs(vpitch)<.25)beginSnap();}
      else if(state==='auto'){/* the sky helps itself to the answer, then waits for one tap */
        if(!autoWait){yaw+=(0-yaw)*Math.min(1,dt*1.4);pitch+=(0-pitch)*Math.min(1,dt*1.4);if(Math.abs(yaw)<.006&&Math.abs(pitch)<.006){yaw=pitch=0;autoWait=true;api.hint('tap',4000);}}
        if(drone)drone.set(warmth()*.9,196+warmth()*260);}
      else if(state==='snapping'){snapU=Math.min(1,snapU+dt/.9);if(snapU>=1){state='step';stepU=0;WS.sound.tick(2);WS.sound.tick(5);}}
      else if(state==='step'){stepU=Math.min(1,stepU+dt/1.4);if(stepU>=1){finish();return;}}
      const snap=state==='snapping'?WS.ease(snapU):(state==='step'?1:0);const step=state==='step'?WS.ease(stepU):0;
      drawAll(stage.ctx,stage.W,stage.H,tt,snap,step,1-snap,false);});
    stage.debug={err,state:()=>state,waiting:()=>autoWait,yaw:()=>yaw/RAD,pitch:()=>pitch/RAD,tol:D.tol};
    return {destroy(){ladder.stop();if(drone){drone.stop();drone=null;}},
      pause(){if(drone){drone.stop();drone=null;}},
      solve(){if(state==='done')return;ladder.stop();touched=true;state='snapping';snapU=0;if(drone){drone.stop();drone=null;}}};
  }});
})();
