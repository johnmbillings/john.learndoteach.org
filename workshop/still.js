/* Hold Still: a sky of star particles that flee a moving finger and, when the finger rests, gather into the two dancers.
   The puzzle is solved by not trying. Lifting the finger once the figures are whole releases them into the dance.
   Uses the shared pieces in shared.js: WS.Stage, WS.Dancers (targets), WS.Ladder, WS.sound.drone, and api.solved. */
(function(){
'use strict';
const PI=Math.PI,clamp=WS.clamp,lerp=WS.lerp;
const NEED={gentle:2.5,medium:4.5,coy:6},TOL={gentle:4.5,medium:3,coy:1.6}; /* seconds of stillness; px of pointer wobble per event still counted as still */
const GOLD=[255,215,110],ROSE=[255,150,160],WHITE=[235,235,255];
function rgba(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';}
WS.register('still',{
  difficultyNote:'gentle asks for about 2.5 s of stillness, medium 4.5 s, coy 6 s and forgives less wobble. Moving again scatters the stars, but progress only drains, it does not reset.',
  preview(ctx,W,H){ctx.fillStyle='rgba(0,0,0,0)';let s=3;const r=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
    for(let i=0;i<70;i++){ctx.globalAlpha=.25+.6*r();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(r()*W,r()*H,.6+r()*1.1,0,7);ctx.fill();}
    const pts=WS.Dancers.samplePoints(0,160,'both');const f=WS.Dancers.frameToCanvas(W,H*.62,8);ctx.fillStyle=WS.GOLD;for(const q of pts){ctx.globalAlpha=.55+.4*r();ctx.beginPath();ctx.arc(f.ox+q.p[0]*f.sc,H*.02+f.oy+q.p[1]*f.sc,1.1,0,7);ctx.fill();}ctx.globalAlpha=1;},
  mount(stage,api){
    const diff=api.difficulty||'medium',need=NEED[diff]||4.5,tol=TOL[diff]||3,reduced=WS.reduced;
    const N=reduced?420:720;
    const X=new Float32Array(N),Y=new Float32Array(N),VX=new Float32Array(N),VY=new Float32Array(N),TX=new Float32Array(N),TY=new Float32Array(N),B=new Float32Array(N),PH=new Float32Array(N),SZ=new Float32Array(N),WHO=new Uint8Array(N),JX=new Float32Array(N),JY=new Float32Array(N);
    const order=new Uint16Array(N);for(let i=0;i<N;i++)order[i]=i;for(let i=N-1;i>0;i--){const j=(Math.random()*(i+1))|0;const t=order[i];order[i]=order[j];order[j]=t;}
    for(let i=0;i<N;i++){X[i]=Math.random()*stage.W;Y[i]=Math.random()*stage.H;PH[i]=Math.random()*6.28;SZ[i]=.7+Math.random()*1.1;JX[i]=(Math.random()-.5);JY[i]=(Math.random()-.5);}
    /* the pose the stars make: the frame at danceT; during the release it runs forward */
    let danceT=0.0;const fig={ox:0,oy:0,sc:1,shx:0,shy:0,tshx:0,tshy:0,box:null};
    function layout(){const f=WS.Dancers.frameToCanvas(stage.W,stage.H,Math.min(48,stage.W*.12));fig.sc=f.sc;fig.ox=f.ox;fig.oy=f.oy;}
    function targets(){const pts=WS.Dancers.samplePoints(danceT,N,'both');let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      for(let k=0;k<N;k++){const q=pts[k%pts.length],i=order[k];const x=fig.ox+q.p[0]*fig.sc+fig.shx,y=fig.oy+q.p[1]*fig.sc+fig.shy;TX[i]=x;TY[i]=y;WHO[i]=q.who==='brandi'?1:0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
      fig.box=[x0,y0,x1,y1];}
    layout();targets();stage.on('resize',()=>{layout();targets();});
    /* pointer: where it is, whether it is moving, how long it has rested */
    let ptr=null,moving=0,lastMoveAt=-1,swipeTime=0,hinted=0,burst=0;let prog=0,complete=false,releasing=false,autoGather=false,waitingTap=false,dead=false,paused=false;
    let drone=null,glint=0,ghost=0,releaseT=0,lastProgStep=0;
    const ladder=WS.Ladder(stage,diff,{
      gentle(){glint=2.2;ghost=2.2;},
      strong(){api.hint('hold still',2800);ghost=3;},
      auto(){autoGather=true;ghost=1.5;}});
    function startDrone(){if(drone||reduced&&false)return;drone=WS.sound.drone(196);}
    function stopDrone(){if(drone){drone.stop();drone=null;}}
    function keepClear(){/* the figures step aside so the finger never covers them */
      if(!ptr||!fig.box){fig.tshx=0;fig.tshy=0;return;}const [x0,y0,x1,y1]=fig.box;const m=36;
      const inside=ptr.x>x0-m-fig.shx+fig.shx&&ptr.x<x1+m&&ptr.y>y0-m&&ptr.y<y1+m;if(!inside){return;}
      const cx=(x0+x1)/2-fig.shx,cy=(y0+y1)/2-fig.shy,w=x1-x0,h=y1-y0;
      const roomL=cx-w/2,roomR=stage.W-(cx+w/2),roomU=cy-h/2,roomD=stage.H-(cy+h/2);
      /* prefer sliding sideways away from the finger; if there is no room, slide up or down */
      const dx=ptr.x<cx?Math.min(roomR,w*.7+m):-Math.min(roomL,w*.7+m);const dy=ptr.y<cy?Math.min(roomD,h*.6+m):-Math.min(roomU,h*.6+m);
      if(Math.abs(dx)>=w*.45+m*.5){fig.tshx=dx;fig.tshy=0;}else{fig.tshx=0;fig.tshy=dy;}}
    stage.on('down',e=>{if(dead||releasing)return;ptr={x:e.x,y:e.y,down:true};lastMoveAt=performance.now();startDrone();
      if(waitingTap){release();return;}});
    stage.on('move',e=>{if(dead||releasing)return;const d=Math.hypot(e.dx,e.dy);hov=[e.x,e.y];ptr={x:e.x,y:e.y,down:true};if(d>tol){lastMoveAt=performance.now();moving=1;burst=Math.min(1,burst+e.speed/1400*.25);}});
    let hov=null; /* the stage gives no dx/dy for a mouse with no button down, so keep the last hover point here */
    stage.on('hover',e=>{if(dead||releasing)return;const d=hov?Math.hypot(e.x-hov[0],e.y-hov[1]):0;hov=[e.x,e.y];ptr={x:e.x,y:e.y,down:false};if(lastMoveAt<0)lastMoveAt=performance.now();if(d>tol){lastMoveAt=performance.now();moving=1;burst=Math.min(1,burst+e.speed/1400*.25);}});
    stage.on('up',e=>{if(dead||releasing)return;if(complete||waitingTap){release();return;}ptr=e.ptype==='mouse'?{x:e.x,y:e.y,down:false}:null;stopDrone();});
    function release(){if(releasing)return;releasing=true;complete=true;waitingTap=false;ladder.stop();api.hint('');releaseT=0;WS.sound.tick(5);WS.sound.tick(7);
      if(drone){drone.set(1,110);}}
    function finish(){loop.stop();stopDrone();const sx=X.slice(),sy=Y.slice(),sb=B.slice(),sw=WHO.slice();const mT=danceT;
      api.solved({matchT:mT,finalFrame(ctx,W,H,u){ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);drawStars(ctx,sx,sy,sb,sw,1);}});}
    function drawStars(ctx,x,y,b,who,settle){ctx.save();const buckets=[[],[],[],[],[],[]];
      for(let i=0;i<N;i++){const k=Math.min(2,(b[i]*2.999)|0);buckets[k+(who[i]?3:0)].push(i);}
      for(let k=0;k<6;k++){const L=buckets[k];if(!L.length)continue;const lvl=k%3,col=k<3?GOLD:ROSE;const c=lvl===0?WHITE:col;
        ctx.fillStyle=rgba(c,lvl===0?.55:lvl===1?.8:1);ctx.beginPath();for(const i of L){const r=SZ[i]*(lvl===0?.9:1.15+.4*lvl);ctx.moveTo(x[i]+r,y[i]);ctx.arc(x[i],y[i],r,0,7);}ctx.fill();
        if(lvl>=1){ctx.fillStyle=rgba(col,lvl===1?.07:.14);ctx.beginPath();for(const i of L){const r=SZ[i]*(5+3*lvl)*settle;ctx.moveTo(x[i]+r,y[i]);ctx.arc(x[i],y[i],r,0,7);}ctx.fill();}}
      ctx.restore();}
    const loop=stage.loop((dt,t)=>{if(paused)return;const now=performance.now();const W=stage.W,H=stage.H;
      const stillFor=ptr&&lastMoveAt>0?(now-lastMoveAt)/1000:0;const resting=!!ptr&&stillFor>.14;
      moving=ptr&&!resting?1:0;burst*=Math.pow(.2,dt);
      /* progress: fills while resting, drains gently while moving, and fills on its own once the toy helps itself */
      if(!releasing){if(resting||autoGather){prog=Math.min(1,prog+dt/need);}else if(moving&&!complete){prog=Math.max(0,prog-dt*.12);}
        if(moving&&ptr)swipeTime+=dt;
        if(swipeTime>10&&hinted<1){hinted=1;api.hint('shh',2400);}if(swipeTime>20&&hinted<2){hinted=2;api.hint('hold still',2800);}
        if(prog-lastProgStep>.2){lastProgStep=prog;ladder.progress();}
        if(prog>=1&&!complete){complete=true;WS.sound.tick(3);WS.sound.tick(5);if(!ptr||!ptr.down){waitingTap=true;}}
        if(complete&&ptr&&!ptr.down&&!waitingTap){/* a mouse with no button: nothing to lift, so a short rest releases */if(stillFor>2)release();}
        if(drone)drone.set(prog*.9+(complete?.1:0),196-86*prog);}
      else{releaseT+=dt;danceT+=dt;targets();if(releaseT>1.35){finish();return;}}
      /* the figures step aside from the finger */
      if(!releasing){keepClear();const k=1-Math.pow(.02,dt);fig.shx+=(fig.tshx-fig.shx)*k;fig.shy+=(fig.tshy-fig.shy)*k;if(Math.abs(fig.tshx-fig.shx)>.5||Math.abs(fig.tshy-fig.shy)>.5)targets();}
      const settle=clamp((prog-.3)/.7,0,1),halo=1-settle;
      const pull=releasing?.42:lerp(.012,.22,settle)*(prog>0?1:0),damp=Math.pow(releasing?.05:.12,dt);
      const R=Math.min(W,H)*.42,flee=ptr&&moving&&!complete?(.6+burst*1.6)*(reduced?.5:1):burst*.8;
      const driftK=reduced?6:14;
      for(let i=0;i<N;i++){let ax=0,ay=0;
        /* drift */ax+=Math.sin(t*.7+PH[i])*driftK;ay+=Math.cos(t*.5+PH[i]*1.3)*driftK*.7;
        if(flee>0&&ptr){const dx=X[i]-ptr.x,dy=Y[i]-ptr.y,d=Math.hypot(dx,dy)+.001;if(d<R){const s=(1-d/R);const f=flee*s*s*2600;ax+=dx/d*f;ay+=dy/d*f;B[i]=Math.min(1,B[i]+s*flee*dt*1.6);}} /* a fleeing star flares: the trap should be a pleasure */
        if(prog>0||releasing){const hx=TX[i]+JX[i]*halo*110,hy=TY[i]+JY[i]*halo*110;ax+=(hx-X[i])*pull*60;ay+=(hy-Y[i])*pull*60;}
        VX[i]=(VX[i]+ax*dt)*damp;VY[i]=(VY[i]+ay*dt)*damp;X[i]+=VX[i]*dt;Y[i]+=VY[i]*dt;
        if(X[i]<-20)X[i]=W+20;else if(X[i]>W+20)X[i]=-20;if(Y[i]<-20)Y[i]=H+20;else if(Y[i]>H+20)Y[i]=-20;
        const d=Math.hypot(TX[i]-X[i],TY[i]-Y[i]);const tw=.18+.22*Math.sin(t*2+PH[i]*3);
        const target=prog>0?settle*(1-clamp(d/40,0,1)):0;B[i]=lerp(B[i],clamp(tw+target+(complete?.15:0),0,1),1-Math.pow(.02,dt));}
      /* draw */
      const ctx=stage.ctx;ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);
      if(settle>0){const g=ctx.createRadialGradient(W/2+fig.shx,H*.78,10,W/2+fig.shx,H*.78,W*.5);g.addColorStop(0,'rgba(255,207,92,'+(.18*settle)+')');g.addColorStop(1,'rgba(255,207,92,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
      if(ghost>0){ghost-=dt;ctx.save();ctx.globalAlpha=.08*Math.min(1,ghost);ctx.fillStyle=WS.GOLD;ctx.beginPath();for(let i=0;i<N;i+=2){ctx.moveTo(TX[i]+2,TY[i]);ctx.arc(TX[i],TY[i],2,0,7);}ctx.fill();ctx.restore();}
      drawStars(ctx,X,Y,B,WHO,.6+.4*settle);
      if(glint>0){glint-=dt;const a=.5*Math.max(0,Math.sin(glint*4));ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=WS.GOLD2;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(W/2+fig.shx,H/2+fig.shy-10,22+6*Math.sin(glint*6),0,7);ctx.stroke();ctx.restore();}
      if(ptr&&!complete&&prog>0&&resting){/* a quiet ring that fills while the finger rests */ctx.save();ctx.strokeStyle='rgba(255,207,92,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ptr.x,ptr.y,30,-PI/2,-PI/2+prog*2*PI);ctx.stroke();ctx.restore();}
      if(waitingTap){ctx.save();ctx.globalAlpha=.6+.3*Math.sin(t*3);ctx.fillStyle=WS.GOLD;ctx.font='700 26px Caveat, cursive';ctx.textAlign='center';ctx.fillText('tap',W/2+fig.shx,fig.box?fig.box[3]+44:H*.85);ctx.restore();}
    });
    return {
      destroy(){dead=true;loop.stop();stopDrone();ladder.stop();},
      pause(){paused=true;stopDrone();stage.after(10,()=>{paused=false;});},
      _debug(){return {prog,complete,waitingTap,releasing,autoGather,swipeTime,hinted,shx:fig.shx,tshx:fig.tshx,tshy:fig.tshy,box:fig.box,ptr};},
      solve(){if(releasing||dead)return;prog=1;complete=true;ptr=null;for(let i=0;i<N;i++){X[i]=TX[i]+JX[i]*6;Y[i]=TY[i]+JY[i]*6;VX[i]=VY[i]=0;B[i]=.9;}release();}
    };}
});
})();
