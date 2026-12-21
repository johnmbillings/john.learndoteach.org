/* The Weave: a barrier-grid animation. The dancers hide in a panel of fine gold threads: five dance poses interlaced
   column by column at device pixels. A slatted comb (midnight slats, one slit per period) laid square over the panel
   shows one pose; slid one slice sideways it shows the next, so the viewer's hand drives the dance. The comb is a real
   striped layer composited over the real interlaced image, so an off-square comb gives true moire and a square one true
   animation. Moves: drag the comb, tap it for one notch of turn, twist it with two fingers; near square it pulls true. */
(function(){
'use strict';
const N=5;                      /* poses per period: one slice each */
const NOTCH=Math.PI/12;         /* a tap turns the comb one notch, 15 degrees */
const LOOPS_TO_SOLVE=2;
const PI=Math.PI;
const norm=a=>{a=((a+PI/2)%PI+PI)%PI-PI/2;return a;}; /* the grid repeats every 180 degrees */
const DIFF={gentle:{notches:0,pull:.11},medium:{notches:-2,pull:.11},coy:{notches:-4,pull:.065}};
function rrect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
/* the five poses: a short sway-and-step cycle out of the dance loop, so the loop reads at five frames */
const POSE_T=[0,.45,.9,1.45,1.9].map(t=>t+0.2);
function mount(stage,api){
  const D=DIFF[api.difficulty]||DIFF.medium;
  const S={ang:D.notches*NOTCH,x:0,y:0,tx:0,ty:0,grab:null,twist:null,square:false,everSquare:false,loops:0,lastSlice:null,slicePos:0,phase:'play',auto:null,t:0,bob:0,nudge:0,glint:-1,vx:0,vy:0,curtain:0,tassel:{a:0,v:0}};
  let L={};let inter=null,interKey='';let ladder=null,loop=null,dead=false;
  function layout(){const W=stage.W,H=stage.H;const pw=Math.min(W*.8,H*.5*.9),ph=pw/.9;L={W,H,pw,ph,px:(W-pw)/2,py:H*.1,cw:pw+14,ch:ph+14};L.pcx=L.px+pw/2;L.pcy=L.py+ph/2;
    /* the comb rests to the lower right of the panel, part of it over the panel's corner */
    L.rx=L.pcx+pw*.42;L.ry=L.pcy+ph*.62;if(L.ry+L.ch/2>H-10)L.ry=H-10-L.ch/2;
    const dpr=stage.dpr;L.sd=Math.max(1,Math.round(2*dpr));L.Pd=L.sd*N;}
  function reset(){layout();S.x=S.tx=L.rx;S.y=S.ty=L.ry;S.ang=D.notches*NOTCH;S.loops=0;S.lastSlice=null;S.square=false;S.everSquare=false;S.phase='play';S.auto=null;S.curtain=0;buildInterlace();}
  /* the interlaced image, at device pixels: pose k owns every column c with (c mod period) in [k*sd, (k+1)*sd) */
  function buildInterlace(){const dpr=stage.dpr,wd=Math.round(L.pw*dpr),hd=Math.round(L.ph*dpr);const key=wd+'x'+hd;if(inter&&interKey===key)return;interKey=key;
    inter=document.createElement('canvas');inter.width=wd;inter.height=hd;const ix=inter.getContext('2d');
    const pose=document.createElement('canvas');pose.width=wd;pose.height=hd;const px=pose.getContext('2d');
    for(let k=0;k<N;k++){px.setTransform(1,0,0,1,0,0);px.clearRect(0,0,wd,hd);px.setTransform(dpr,0,0,dpr,0,0);
      WS.Dancers.draw(px,POSE_T[k],{x:0,y:0,w:L.pw,h:L.ph},{silhouette:true,lineWidth:3.2,colors:{john:'#ffd66b',brandi:'#ffc14a'},pad:14});
      /* keep only this pose's columns */
      px.setTransform(1,0,0,1,0,0);px.globalCompositeOperation='destination-in';px.fillStyle='#000';px.beginPath();for(let c=k*L.sd;c<wd;c+=L.Pd)px.rect(c,0,L.sd,hd);px.fill();px.globalCompositeOperation='source-over';
      ix.drawImage(pose,0,0);}
    S.poses=POSE_T;}
  /* geometry helpers */
  function onComb(x,y,margin){const c=Math.cos(-S.ang),s=Math.sin(-S.ang);const dx=x-S.x,dy=y-S.y;const lx=dx*c-dy*s,ly=dx*s+dy*c;const m=margin||0;return Math.abs(lx)<L.cw/2+m&&Math.abs(ly)<L.ch/2+m;}
  function coverage(){/* how much of the panel the comb covers, 0..1, from the comb centre's distance to the panel centre */const dx=Math.abs(S.x-L.pcx),dy=Math.abs(S.y-L.pcy);return WS.clamp(1-Math.max(dx/(L.pw*.5),dy/(L.ph*.5)),0,1);}
  /* the slice the comb's slits sit on, in whole slices from the panel's left edge, when square */
  function slicePos(){const dpr=stage.dpr;const leftDev=(S.x-L.cw/2)*dpr,pxDev=L.px*dpr;return Math.round((leftDev-pxDev)/L.sd);}
  /* ---- input ---- */
  stage.on('down',e=>{if(S.phase==='done')return;if(S.phase==='wait'){finish();return;}
    if(S.phase==='auto'){S.auto=null;S.phase='play';}
    const ptrs=[...stage.pointers.values()];
    if(ptrs.length===2&&S.grab){const [a,b]=ptrs;S.twist={a0:Math.atan2(b.y-a.y,b.x-a.x),ang0:S.ang};S.grab.moved=99;return;}
    if(onComb(e.x,e.y,16)){S.grab={id:e.id,dx:S.x-e.x,dy:S.y-e.y,moved:0};S.tx=S.x;S.ty=S.y;}
    else{S.nudge=1;}});
  stage.on('move',e=>{if(S.phase==='done'||S.phase==='wait')return;
    if(S.twist&&stage.pointers.size>=2){const [a,b]=[...stage.pointers.values()];const an=Math.atan2(b.y-a.y,b.x-a.x);S.ang=S.twist.ang0+(an-S.twist.a0);S.grab.moved=99;return;}
    if(S.grab&&e.id===S.grab.id){S.tx=e.x+S.grab.dx;S.ty=e.y+S.grab.dy;S.grab.moved+=Math.hypot(e.dx,e.dy);}});
  stage.on('up',e=>{if(S.phase==='done')return;
    if(S.twist){if(stage.pointers.size===1){const [a]=[...stage.pointers.values()];S.twist=null;S.grab={id:a.id,dx:S.x-a.x,dy:S.y-a.y,moved:99};S.tx=S.x;S.ty=S.y;return;}S.twist=null;}
    if(S.grab&&e.id===S.grab.id){if(e.tap&&S.grab.moved<10){S.ang+=NOTCH;WS.sound.snap();if(ladder)ladder.softProgress();}S.grab=null;S.tx=S.x;S.ty=S.y;}});
  /* ---- the frame ---- */
  function update(dt){S.t+=dt;const reduced=WS.reduced;
    if(S.phase==='auto'&&S.auto)S.auto(dt);
    /* the comb is heavy: it glides after the finger with a speed limit, tighter while it rides the panel */
    const cov=coverage();const vmax=cov>.6?(24+40*(1-cov)):520;const dx=S.tx-S.x,dy=S.ty-S.y,d=Math.hypot(dx,dy);
    if(d>0){const step=Math.min(d,vmax*dt);S.x+=dx/d*step;S.y+=dy/d*step;S.vx=dx/d*step/dt;}else S.vx*=.8;
    /* near square it pulls itself true (not while two fingers hold it) */
    const a=norm(S.ang);if(!S.twist&&Math.abs(a)<D.pull){S.ang-=a*(1-Math.pow(.001,dt));if(Math.abs(norm(S.ang))<.004)S.ang-=norm(S.ang);}
    const wasSquare=S.square;S.square=Math.abs(norm(S.ang))<.005&&cov>.55;
    if(S.square&&!wasSquare){WS.sound.chime();if(!S.everSquare){S.everSquare=true;if(ladder)ladder.progress();}S.lastSlice=slicePos();}
    if(S.square){const sp=slicePos();if(S.lastSlice!==null&&sp!==S.lastSlice){const steps=Math.abs(sp-S.lastSlice);S.loops+=steps/N;WS.sound.tick(((sp%N)+N)%N);if(ladder)ladder.softProgress();S.lastSlice=sp;
        if(S.loops>=LOOPS_TO_SOLVE&&S.phase==='play')solveNow();}}
    /* tassel swings with the comb's motion */
    const tg=-S.vx*.004;S.tassel.v+=(tg-S.tassel.a)*8*dt-S.tassel.v*2.5*dt;S.tassel.a+=S.tassel.v*dt*8;
    S.nudge=Math.max(0,S.nudge-dt*1.5);S.bob=reduced?0:Math.sin(S.t*1.6)*2;if(S.glint>=0){S.glint+=dt;if(S.glint>1.4)S.glint=-1;}
    if(S.phase==='curtain'){S.curtain=Math.min(1,S.curtain+dt/1.3);if(S.curtain>=1)release();}}
  function draw(){const ctx=stage.ctx,W=L.W,H=L.H,dpr=stage.dpr;ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);
    /* the panel: a loom of gold thread with a shape in it */
    ctx.save();rrect(ctx,L.px-6,L.py-6,L.pw+12,L.ph+12,10);ctx.fillStyle='#141742';ctx.fill();ctx.strokeStyle='rgba(255,207,92,.45)';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
    ctx.save();ctx.setTransform(1,0,0,1,0,0);const pxd=Math.round(L.px*dpr),pyd=Math.round(L.py*dpr);
    /* uncovered threads glow a little; the comb will dim what it covers */
    ctx.globalAlpha=.55;ctx.drawImage(inter,pxd,pyd);ctx.globalAlpha=1;ctx.restore();
    /* warp: fine gold threads the whole width of the loom, so the figure is only a denser patch of weave until the comb finds it */
    ctx.save();ctx.beginPath();ctx.rect(L.px,L.py,L.pw,L.ph);ctx.clip();ctx.strokeStyle='rgba(255,207,92,.13)';ctx.lineWidth=1;const sh=Math.sin(S.t*.7)*.5+.5;for(let x=L.px+1;x<L.px+L.pw;x+=2){ctx.globalAlpha=.6+.4*Math.sin(x*.21+S.t*1.3)*sh;ctx.beginPath();ctx.moveTo(x,L.py);ctx.lineTo(x,L.py+L.ph);ctx.stroke();}ctx.restore();
    /* weft: faint horizontal threads across the loom */
    ctx.save();ctx.beginPath();ctx.rect(L.px,L.py,L.pw,L.ph);ctx.clip();ctx.strokeStyle='rgba(14,17,48,.5)';ctx.lineWidth=1;for(let y=L.py+1.5;y<L.py+L.ph;y+=3){ctx.beginPath();ctx.moveTo(L.px,y);ctx.lineTo(L.px+L.pw,y);ctx.stroke();}ctx.restore();
    const cov=coverage();
    /* the comb */
    const cx=S.x,cy=S.y+(S.grab||S.phase!=='play'?0:S.bob)+(S.nudge?Math.sin(S.t*40)*S.nudge*2:0);let cxd=cx*dpr,cyd=cy*dpr;const sq=Math.abs(norm(S.ang))<.005;
    if(sq){/* square: slits sit on whole slices */const leftDev=cxd-Math.round(L.cw/2*dpr);const k=Math.round((leftDev-pxd)/L.sd);cxd=pxd+k*L.sd+L.cw/2*dpr;cyd=Math.round(cyd);}
    const open=S.curtain; /* 0 shut, 1 parted */
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.translate(cxd,cyd);ctx.rotate(S.ang);
    const hw=Math.round(L.cw/2*dpr),hh=Math.round(L.ch/2*dpr),r=14*dpr;rrect(ctx,-hw,-hh,2*hw,2*hh,r);ctx.clip();
    /* frosted glass */
    const g=ctx.createLinearGradient(-hw,-hh,hw,hh);g.addColorStop(0,'rgba(214,224,255,.16)');g.addColorStop(.5,'rgba(214,224,255,.06)');g.addColorStop(1,'rgba(214,224,255,.14)');ctx.fillStyle=g;ctx.fillRect(-hw,-hh,2*hw,2*hh);
    /* slats: midnight, one slit per period; as the curtain parts each slat shrinks from its slit side */
    ctx.fillStyle='#0b0e2a';const slatW=(L.Pd-L.sd)*(1-open);const start=-hw;const span=2*Math.hypot(hw,hh)+L.Pd;
    for(let x=start-span;x<hw+span;x+=L.Pd){ctx.fillRect(x+L.sd,-hh-span,slatW,2*hh+2*span);}
    /* gold edging and a glint */
    ctx.restore();ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.translate(cxd,cyd);ctx.rotate(S.ang);rrect(ctx,-hw,-hh,2*hw,2*hh,r);ctx.lineWidth=1.6*dpr;ctx.strokeStyle='rgba(255,207,92,.85)';ctx.shadowColor='rgba(255,207,92,.6)';ctx.shadowBlur=8*dpr;ctx.stroke();
    rrect(ctx,-hw+4*dpr,-hh+4*dpr,2*hw-8*dpr,2*hh-8*dpr,r-3*dpr);ctx.lineWidth=.8*dpr;ctx.strokeStyle='rgba(255,230,160,.35)';ctx.shadowBlur=0;ctx.stroke();
    if(S.glint>=0){const u=S.glint/1.4;ctx.globalAlpha=Math.sin(u*PI)*.9;ctx.lineWidth=6*dpr;ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineCap='round';ctx.beginPath();const gx=-hw+u*2*hw;ctx.moveTo(gx-18*dpr,-hh);ctx.lineTo(gx+18*dpr,hh);ctx.stroke();}
    /* tassel: a cord from the bottom edge, swinging */
    ctx.globalAlpha=1;ctx.translate(hw*.3,hh);ctx.rotate(S.tassel.a);ctx.strokeStyle='#ffcf5c';ctx.lineWidth=1.6*dpr;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,16*dpr);ctx.stroke();ctx.fillStyle='#ffcf5c';ctx.beginPath();ctx.arc(0,18*dpr,3*dpr,0,7);ctx.fill();for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*1.2*dpr,19*dpr);ctx.lineTo(i*2.4*dpr,34*dpr);ctx.stroke();}
    ctx.restore();
    /* a soft glow of the pose on show, so the dancers read through one slice in five; it fades with squareness and coverage */
    if(sq&&cov>.3&&inter){const k=((slicePos()%N)+N)%N;const al=.3*cov*(1-open*.5);ctx.save();ctx.globalAlpha=al;ctx.globalCompositeOperation='lighter';
      ctx.beginPath();ctx.rect(L.px,L.py,L.pw,L.ph);ctx.clip();WS.Dancers.draw(ctx,POSE_T[k],{x:L.px,y:L.py,w:L.pw,h:L.ph},{silhouette:true,lineWidth:3.2,colors:{john:'#ffd66b',brandi:'#ffc14a'},pad:14,glow:'rgba(255,207,92,.9)',glowBlur:18});ctx.restore();}
    if(S.phase==='curtain'||S.phase==='wait'||S.phase==='done'){/* the single pose brightens as the curtains part */ctx.save();ctx.globalAlpha=open;finalPose(ctx,W,H,finalK,open);ctx.restore();}}
  /* the fit the shared release draws the dancers in (see WS.Dancers.frame); the pose glides from the loom to it as the curtains part */
  const stageFit=(W,H)=>({x:0,y:H*.08,w:W,h:H*.84,pad:10});
  function finalFit(W,H,u){const a={x:L.px,y:L.py,w:L.pw,h:L.ph,pad:14},b=stageFit(W,H);const e=WS.ease(u);const o={};for(const k of ['x','y','w','h','pad'])o[k]=a[k]+(b[k]-a[k])*e;return o;}
  function finalPose(ctx,W,H,k,u){const f=finalFit(W,H,u);ctx.save();ctx.fillStyle=WS.NIGHT;ctx.globalAlpha*=.85;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;WS.Dancers.draw(ctx,POSE_T[k],f,{silhouette:true,lineWidth:3.2,colors:{john:'#ffd66b',brandi:'#ffc14a'},pad:f.pad,glow:'rgba(255,207,92,.8)',glowBlur:16});ctx.restore();}
  /* ---- solve and release ---- */
  let finalK=0;
  function solveNow(){if(S.phase!=='play'&&S.phase!=='auto')return;S.phase='curtain';S.grab=null;S.twist=null;S.auto=null;if(ladder)ladder.stop();WS.sound.chime();finalK=((slicePos()%N)+N)%N;}
  function release(){if(S.phase==='done')return;S.phase='done';loop.stop();const k=finalK;
    api.solved({matchT:POSE_T[k],finalFrame(ctx,W,H){const f=stageFit(W,H);ctx.save();ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);WS.Dancers.draw(ctx,POSE_T[k],f,{silhouette:true,lineWidth:3.2,colors:{john:'#ffd66b',brandi:'#ffc14a'},pad:f.pad,glow:'rgba(255,207,92,.8)',glowBlur:16});ctx.restore();}});}
  function finish(){/* the self-help path ends square, animated, waiting for a tap */S.phase='play';solveNow();}
  /* ---- the help ladder ---- */
  ladder=WS.Ladder(stage,api.difficulty,{
    gentle(){S.glint=0;S.nudge=1;},
    strong(){const cov=coverage();if(cov<.6)api.hint('slide the comb',3500);else if(!S.square)api.hint('turn it square',3500);else api.hint('slide it',3500);S.glint=0;},
    auto(){/* the comb helps itself: onto the panel, square, then two slow loops; then it waits for one tap */
      S.phase='auto';S.grab=null;S.twist=null;let st=0,acc=0,dir=1;const a0=S.ang;
      S.auto=dt=>{if(st===0){S.tx=L.pcx;S.ty=L.pcy;const d=Math.hypot(S.tx-S.x,S.ty-S.y);S.ang+=(0-norm(S.ang))*(1-Math.pow(.02,dt));if(d<2&&Math.abs(norm(S.ang))<.01){S.ang-=norm(S.ang);st=1;}}
        else if(st===1){acc+=dt;const step=(L.sd/stage.dpr)*N*2.2*dt;S.tx+=step*dir;if(S.tx>L.pcx+L.pw*.28)dir=-1;if(S.tx<L.pcx-L.pw*.28)dir=1;S.ty=L.pcy;if(S.loops>=LOOPS_TO_SOLVE-.01){st=2;S.phase='wait';S.auto=null;api.hint('tap',6000);}}};}});
  window.__weave={S,get L(){return L;},slicePos,coverage,norm}; /* dev handle for the browser checks */
  reset();stage.on('resize',()=>{const was=L;layout();if(was.pw){S.x=L.rx+(S.x-was.rx);S.y=L.ry+(S.y-was.ry);S.tx=S.x;S.ty=S.y;}buildInterlace();});
  loop=stage.loop(dt=>{if(dead)return;update(dt);draw();});
  return {destroy(){dead=true;if(ladder)ladder.stop();S.auto=null;},
    solve(){if(S.phase==='done')return;S.phase='play';S.ang=0;S.x=S.tx=L.pcx;S.y=S.ty=L.pcy;S.loops=LOOPS_TO_SOLVE;S.lastSlice=slicePos();solveNow();},
    pause(){}};}
WS.register('weave',{
  difficultyNote:'Gentle starts square, so sliding is all there is. Medium starts two notches off; coy four, and pulls true only when very close.',
  preview(ctx,W,H){ctx.save();ctx.translate(0,H*.02);WS.Dancers.draw(ctx,1.1,{x:0,y:0,w:W,h:H*.6},{silhouette:true,lineWidth:2.6,colors:{john:'#ffd66b',brandi:'#ffc14a'},pad:8});ctx.restore();
    ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';for(let x=0;x<W;x+=6)ctx.fillRect(x+2,0,4,H);ctx.restore();},
  mount});
})();
