/* Snowflake: the dance is playing from the start, folded by mirrors into a snowflake. Turn the notched gold ring
   to fold the mirrors away: 24, 12, 6, 2 (a mirrored pair, where people first appear), then 1, the whole picture.
   The fold is a polar reflection in a fragment shader on one quad (the KaleidoShader idea, written here), with the
   live source as the texture; without WebGL (or with ?gl=0) the same fold is done with clipped wedges in canvas 2D.
   The source is the real video when it exists, else a canvas fed each frame by the dancers rig. Playback never
   restarts: the release carries on from the loop time showing at the solve. */
(function(){
'use strict';
const PI=Math.PI,TAU=2*PI;
const LEVELS=[1,2,6,12,24];
const CHIME=[392,494,587,698,880]; /* per level: the answer sounds lowest */
const DETENT=TAU/12;
const force2D=()=>WS.force2D||new URLSearchParams(location.search).get('gl')==='0';
/* ---- the fold, shared by both renderers: screen angle u (relative to the seam) -> source angle in [0,w] ---- */
const VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG=`precision mediump float;
uniform sampler2D tex;uniform vec2 res;uniform vec2 center;uniform float radius;uniform float feather;
uniform float nA;uniform float nB;uniform float mixU;uniform float base;uniform vec2 span;uniform vec2 off;uniform float t;uniform float warm;
vec2 fold(vec2 d,float n){if(n<1.5)return d;float w=6.2831853/n;float a=atan(d.y,d.x)-base;a=mod(a,2.0*w);if(a>w)a=2.0*w-a;a+=base;return vec2(cos(a),sin(a))*length(d);}
vec3 look(vec2 d){vec2 uv=0.5+off+d/span;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)return vec3(0.055,0.067,0.19);return texture2D(tex,uv).rgb;}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 d=p-center;float r=length(d);
  vec3 c=mix(look(fold(d,nA)),look(fold(d,nB)),mixU);
  float k=clamp(r/radius,0.,1.);c+=vec3(1.0,0.81,0.36)*warm*0.07*k*k*k;
  c*=1.0+warm*0.04*sin(r*0.11-t*2.2);
  float m=1.0-smoothstep(radius-feather,radius,r);vec3 night=vec3(0.055,0.067,0.19);
  gl_FragColor=vec4(mix(night,c,m),1.0);}`;
function makeGL(canvas){const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl');if(!gl)return null;
  const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(s));return null;}return s;};
  const vs=sh(gl.VERTEX_SHADER,VERT),fs=sh(gl.FRAGMENT_SHADER,FRAG);if(!vs||!fs)return null;const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(pr));return null;}gl.useProgram(pr);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const U={};for(const n of ['res','center','radius','feather','nA','nB','mixU','base','span','off','t','warm'])U[n]=gl.getUniformLocation(pr,n);
  return {gl,pr,tex,U,lose(){const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext();}};}
/* ---- 2D wedge renderer: the same fold with clipping and reflections ---- */
function draw2D(ctx,src,o,W,H){const {cx,cy,radius,base,span}=o;const off=o.off||[0,0];const draw=(n,alpha)=>{ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.clip();
    const sw=span[0],sh=span[1],ox=-off[0]*sw,oy=-off[1]*sh;if(n<2){ctx.drawImage(src,cx-sw/2+ox,cy-sh/2+oy,sw,sh);ctx.restore();return;}
    const w=TAU/n,R=radius+2;for(let k=0;k<n;k++){ctx.save();ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R,base+k*w-.004,base+(k+1)*w+.004);ctx.closePath();ctx.clip();ctx.translate(cx,cy);
      if(k%2===0)ctx.rotate(k*w);else{ctx.rotate(base+(k+1)*w);ctx.scale(1,-1);ctx.rotate(-base);}
      ctx.drawImage(src,-sw/2+ox,-sh/2+oy,sw,sh);ctx.restore();}
    ctx.restore();};
  ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);draw(o.nA,1);if(o.mixU>0)draw(o.nB,o.mixU);
  /* a warm rim like the shader's */ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.clip();const g=ctx.createRadialGradient(cx,cy,radius*.3,cx,cy,radius);g.addColorStop(0,'rgba(255,207,92,0)');g.addColorStop(1,'rgba(255,207,92,'+(.1*o.warm)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
/* ---- the ring ---- */
function drawRing(ctx,o,t){const {cx,cy,radius,angle,alpha,scale,glint}=o;if(alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;ctx.translate(cx,cy);ctx.scale(scale,scale);
  ctx.shadowColor='rgba(255,207,92,.55)';ctx.shadowBlur=18;ctx.strokeStyle=WS.GOLD;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,radius+9,0,TAU);ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle='rgba(255,236,170,.9)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,radius+3.5,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(0,0,radius+15,0,TAU);ctx.stroke();
  ctx.rotate(angle);ctx.lineCap='round';for(let i=0;i<24;i++){const big=i%2===0;ctx.strokeStyle=big?'#fff3cf':WS.GOLD;ctx.lineWidth=big?3:2;ctx.beginPath();ctx.moveTo(radius+(big?3:6),0);ctx.lineTo(radius+(big?16:12),0);ctx.stroke();ctx.rotate(TAU/24);}
  if(glint>0){ctx.rotate(-angle);const a=-PI/2+Math.sin(t*1.7)*.3;ctx.fillStyle='#fff';ctx.shadowColor='#fff';ctx.shadowBlur=14*glint;ctx.globalAlpha=alpha*glint;ctx.beginPath();ctx.arc(Math.cos(a)*(radius+9),Math.sin(a)*(radius+9),3.5,0,TAU);ctx.fill();}
  ctx.restore();}
/* ---- the toy ---- */
WS.register('snowflake',{
  difficultyNote:'gentle starts at six segments and either way simplifies; medium starts at twelve and only one way is right; coy starts at twenty-four.',
  preview(ctx,W,H){const S=220;const src=document.createElement('canvas');src.width=S;src.height=S;const sx=src.getContext('2d');WS.Dancers.frame(sx,1.2,S,S,{lineWidth:3,glow:'rgba(255,207,92,.5)',glowBlur:8});
    const r=Math.min(W,H)*.3,cx=W/2,cy=H*.36;draw2D(ctx,src,{cx,cy,radius:r,base:PI/2,span:[2*r*1.1,2*r*1.1],off:[0,-.09],nA:6,nB:6,mixU:0,warm:1},W,H);
    /* draw2D fills the box with night; let the tile's own colour show outside the circle */ctx.save();ctx.globalCompositeOperation='destination-in';ctx.beginPath();ctx.arc(cx,cy,r+12,0,TAU);ctx.fill();ctx.restore();
    drawRing(ctx,{cx,cy,radius:r,angle:0,alpha:1,scale:1,glint:0},0);},
  mount(stage,api){
    const reduced=WS.reduced;let dead=false,paused=false;
    /* level index into LEVELS; the start and which way is right depend on difficulty */
    const diff=api.difficulty;let li=diff==='gentle'?2:diff==='medium'?3:4;const bothWays=diff==='gentle';
    let nA=LEVELS[li],nB=LEVELS[li],mixU=1,transT=1; /* transT 0..1 drives mixU */
    let t=0,loopT=0,ringAngle=0,ringAlpha=1,ringScale=1,glint=0,wobble=0,shake=0;
    let phase='play'; /* play | opening | done */let openT=0,awaitTap=false,autoTimer=null;
    /* the source: the real video, else a canvas the rig feeds */
    const vid=WS.Dancers.hasVideo()?WS.Dancers.video():null;let src=null,sctx=null,SW=0,SH=0;
    function sizeSource(){if(vid)return;const W=stage.W||390,H=stage.H||600;SW=384;SH=Math.round(384*H/W);if(!src){src=document.createElement('canvas');sctx=src.getContext('2d');}if(src.width!==SW||src.height!==SH){src.width=SW;src.height=SH;}}
    sizeSource();if(vid){vid.loop=true;vid.muted=true;try{vid.currentTime=0;}catch(e){}vid.play().catch(()=>{});}
    const srcStyle={lineWidth:4.4,glow:'rgba(255,207,92,.5)',glowBlur:16};
    const BOKEH=[[.2,.3,0],[.78,.26,1],[.5,.62,3],[.15,.7,4],[.85,.72,5],[.5,.18,2],[.3,.5,1]];
    function feedSource(){if(vid)return;sctx.setTransform(1,0,0,1,0,0);WS.Dancers.frame(sctx,loopT,SW,SH,srcStyle);
      const fade=phase==='play'?1:Math.max(0,1-openT*1.5);if(fade<=0||reduced&&false)return;sctx.save();sctx.globalCompositeOperation='lighter';
      BOKEH.forEach(([bx,by,ci],i)=>{const x=(bx+.06*Math.sin(t*.23+i))*SW,y=(by+.05*Math.cos(t*.19+i*1.3))*SH,r=SW*(.16+.04*Math.sin(t*.4+i));const g=sctx.createRadialGradient(x,y,0,x,y,r);const col=WS.JEWELS[ci];g.addColorStop(0,col+'');g.addColorStop(1,'rgba(0,0,0,0)');sctx.globalAlpha=.22*fade;sctx.fillStyle=g;sctx.beginPath();sctx.arc(x,y,r,0,TAU);sctx.fill();});
      sctx.restore();}
    /* geometry: the circle sits a little above centre; the fold centre maps to the middle of the source */
    function geo(){const W=stage.W,H=stage.H;const R=Math.min(W,H)*.39;return {W,H,cx:W/2,cy:H*.47,R};}
    /* span: the source's size on screen (cover fit for video). zoom 1 means the source fills the stage exactly. */
    function spanFor(zoom){const {W,H}=geo();let sw=W,sh=H;if(vid&&vid.videoWidth){const sa=vid.videoWidth/vid.videoHeight,st=W/H;if(sa>st){sh=H;sw=H*sa;}else{sw=W;sh=W/sa;}}return [sw*zoom,sh*zoom];}
    /* renderer */
    let G=null,glCanvas=null;const want2D=force2D();
    if(!want2D){glCanvas=document.createElement('canvas');G=makeGL(glCanvas);if(!G){glCanvas=null;}}
    const base0=PI/2; /* the seam points down, so the pair at two segments is a left/right mirror */
    function render(){const {W,H,cx,cy,R}=geo();const o=state();
      if(G){const gl=G.gl;const pw=stage.canvas.width,ph=stage.canvas.height;if(glCanvas.width!==pw||glCanvas.height!==ph){glCanvas.width=pw;glCanvas.height=ph;}gl.viewport(0,0,pw,ph);
        gl.bindTexture(gl.TEXTURE_2D,G.tex);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,vid||src);}catch(e){}
        const d=stage.dpr,U=G.U;gl.uniform2f(U.res,pw,ph);gl.uniform2f(U.center,o.cx*d,o.cy*d);gl.uniform1f(U.radius,o.radius*d);gl.uniform1f(U.feather,Math.max(1.5,2.5*d));
        gl.uniform1f(U.nA,o.nA);gl.uniform1f(U.nB,o.nB);gl.uniform1f(U.mixU,o.mixU);gl.uniform1f(U.base,o.base);gl.uniform2f(U.span,o.span[0]*d,o.span[1]*d);gl.uniform2f(U.off,o.off[0],o.off[1]);gl.uniform1f(U.t,t);gl.uniform1f(U.warm,o.warm);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);stage.ctx.drawImage(glCanvas,0,0,W,H);}
      else draw2D(stage.ctx,vid||src,o,W,H);
      drawRing(stage.ctx,{cx:o.cx,cy:o.cy,radius:R,angle:ringAngle+wobble,alpha:ringAlpha,scale:ringScale,glint},t);}
    /* the uniforms for this frame, by phase */
    function state(){const {W,H,cx,cy,R}=geo();const drift=reduced?0:.12*Math.sin(t*.35);const zoomPlay=(2*R)/H*1.05;
      const FOCUS=[0,-.09];if(phase==='play')return {cx:cx+(shake?Math.sin(t*60)*3*shake:0),cy,radius:R,base:base0+drift,span:spanFor(zoomPlay),off:FOCUS,nA,nB,mixU,warm:1};
      const u=WS.ease(Math.min(1,openT));const far=Math.hypot(W,H);return {cx:cx+(W/2-cx)*u,cy:cy+(H/2-cy)*u,radius:R+(far-R)*u,base:base0+drift*(1-u),span:spanFor(zoomPlay+(1-zoomPlay)*u),off:[0,FOCUS[1]*(1-u)],nA:1,nB:1,mixU:0,warm:1-u};}
    /* notches */
    const ladder=WS.Ladder(stage,diff,{
      gentle(){glintFor(3);wobbleOnce();},
      strong(){api.hint('turn the ring',2600);glintFor(4);},
      auto(){autoHelp();}});
    function glintFor(s){glint=1;stage.after(s*1000,()=>{glint=0;});}
    function wobbleOnce(){const t0=performance.now();const h=stage.loop(()=>{const k=(performance.now()-t0)/900;if(k>=1){wobble=0;h.stop();return;}wobble=.09*Math.sin(k*PI*3)*(1-k);});}
    function chime(idx){WS.sound.box(CHIME[idx],0,.9,.1);}
    function setLevel(idx){idx=Math.max(0,Math.min(LEVELS.length-1,idx));if(idx===li)return false;nA=LEVELS[li];nB=LEVELS[idx];const cur=mixU;li=idx;transT=0;mixU=0;chime(li);
      if(li===0)open();return true;}
    /* a notch: dir +1 is clockwise. Right way = fewer segments. */
    function notch(dir){if(phase!=='play')return;const toward=bothWays?-1:dir>0?-1:1;const idx=li+toward;
      if(idx<0)return;if(idx>=LEVELS.length){shake=1;stage.after(260,()=>{shake=0;});WS.sound.thud();return;}
      if(toward<0)ladder.progress();else ladder.softProgress();setLevel(idx);}
    function open(){phase='opening';openT=0;ladder.stop();api.hint('');WS.sound.chime();}
    function autoHelp(){if(phase!=='play')return;const step=()=>{if(dead||phase!=='play')return;if(li>1){setLevel(li-1);ringAngle+=DETENT;autoTimer=stage.after(1100,step);}else{awaitTap=true;api.hint('tap');glintFor(30);}};step();}
    /* drag around the ring: the angle of the finger about the centre turns it; each detent crossed is a notch */
    let drag=null,lastDet=0; /* a notch clicks when the ring passes halfway to the next detent, as a real detent does */
    stage.on('down',e=>{if(phase!=='play')return;const {cx,cy}=geo();drag={a:Math.atan2(e.y-cy,e.x-cx)};lastDet=Math.round(ringAngle/DETENT);});
    stage.on('move',e=>{if(!drag||phase!=='play')return;const {cx,cy}=geo();const a=Math.atan2(e.y-cy,e.x-cx);let d=a-drag.a;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;drag.a=a;ringAngle+=d;
      const nd=Math.round(ringAngle/DETENT);while(nd>lastDet){lastDet++;notch(1);}while(nd<lastDet){lastDet--;notch(-1);}});
    stage.on('up',e=>{if(phase!=='play'){drag=null;return;}if(e.tap&&awaitTap){awaitTap=false;api.hint('');ringAngle+=DETENT;setLevel(0);}
      else if(drag){/* settle the ring on a detent */const snap=Math.round(ringAngle/DETENT)*DETENT;const from=ringAngle,t0=performance.now();const h=stage.loop(()=>{const k=Math.min(1,(performance.now()-t0)/180);ringAngle=from+(snap-from)*WS.ease(k);if(k>=1)h.stop();});}
      drag=null;});
    /* frame loop */
    let lastSolveFrameT=0;
    const loop=stage.loop((dt)=>{if(paused)return;t+=dt;loopT+=dt;if(transT<1){transT=Math.min(1,transT+dt/(reduced?.2:.45));mixU=WS.ease(transT);if(transT>=1){nA=nB;mixU=0;}}
      if(phase==='opening'){openT+=dt/1.1;ringScale=1+.3*Math.min(1,openT);ringAlpha=Math.max(0,1-openT*1.6);if(openT>=1.15){phase='done';finish();return;}}
      feedSource();render();});
    function finish(){loop.stop();const matchT=loopT%WS.Dancers.LOOP;const t0=performance.now();
      api.solved({matchT,finalFrame(ctx,W,H){const tt=matchT+(performance.now()-t0)/1000;if(vid){/* the release draws the video itself */return;}WS.Dancers.frame(ctx,tt,W,H);}});}
    stage.on('resize',()=>{sizeSource();});
    const onVis=()=>{if(!document.hidden&&paused){paused=false;}};document.addEventListener('visibilitychange',onVis);
    return {
      solve(){if(phase!=='play')return;ladder.stop();if(autoTimer)stage.cancel(autoTimer);awaitTap=false;li=0;nA=1;nB=1;mixU=0;transT=1;open();},
      pause(){paused=true;},
      level(){return LEVELS[li];},phase(){return phase;},angle(){return ringAngle;},renderer(){return G?'webgl':'2d';},
      destroy(){dead=true;paused=true;loop.stop();ladder.stop();if(autoTimer)stage.cancel(autoTimer);document.removeEventListener('visibilitychange',onVis);
        if(G){G.lose();G=null;}if(glCanvas){glCanvas.width=1;glCanvas.height=1;glCanvas=null;}if(vid){try{vid.pause();}catch(e){}}src=null;sctx=null;}};
  }});
})();
