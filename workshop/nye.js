/* The New Year's card ending, for john_brandi_new_year_party_card.html.
     WS.NYE.play(stage, {finalFrame(ctx,W,H), matchT, photos, onReplay})  returns {midnight, done (the last photo all there), stop()}
     WS.NYE.preload(photos)  starts the photos loading, for a page to call when it opens
   The toy's last picture crossfades into the dance and Auld Lang Syne plays on the music box. The disco ball sends each of
   them a trail of sparkles and their party clothes bloom on them (his white dinner jacket, her gold dress). They dance; he
   gives her a twirl, two ribbons of sparkles wind down round them and the party hats and the glitter come; the count from
   ten runs over the turn, which quickens; at midnight they burst into a firework. A wave of light rolls out from the burst
   and leaves the midnight sky behind it, fireworks all over it and confetti coming down. Happy New Year drops in, a letter
   at a time, then their names, and the photos, if the page gives any (o.photos: [{src, focus}], focus being where their
   faces are, as fractions of the photo), come behind the words as a slideshow: the first fades in over the sky, each next one
   blooms over the one before, every one drifting a little, and the last one stays. Nothing is cut out and nothing is wiped:
   every change is a soft bloom. Then a quiet replay.
   This is the Christmas ending (WS.Release in shared.js) made over for the New Year. It keeps its own copy of that ending's
   sparkle, bloom and lettering machinery, so that the Christmas card, already sent, is not touched by anything done here;
   the toy, the dancers and the sound come from the shared pieces (WS.Stage, WS.Dancers, WS.Dressed.dressOf, WS.sound). */
(function(){
'use strict';
const WS=window.WS,PI=Math.PI,clamp=WS.clamp,lerp=WS.lerp,ease=WS.ease,sound=WS.sound,Dancers=WS.Dancers,dressOf=WS.Dressed.dressOf,frameToCanvas=Dancers.frameToCanvas,poseAt=Dancers.poseAt,KEYS=Dancers.KEYS;
const NOTE=n=>440*Math.pow(2,(n-69)/12),rnd=i=>{const v=Math.sin(i*12.9898+4.137)*43758.5453;return v-Math.floor(v);},bump=x=>x<=0||x>=1?0:Math.sin(PI*x),backOut=u=>{const c=1.35;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);};
const J=o=>Object.assign({},KEYS[0].j,o),Bp=o=>Object.assign({},KEYS[0].b,o);
function mixPose(a,b,u){const o=Object.assign({},a);for(const k of ['x','y','s','lean','head','spin'])o[k]=lerp(a[k],b[k],u);for(const k of ['ua','fa','th','sh'])o[k]=[lerp(a[k][0],b[k][0],u),lerp(a[k][1],b[k][1],u)];return o;}
/* colours: sparkles and confetti as 'r,g,b'; clothes as css */
const GOLD='255,224,150',PALE='255,246,214',SILV='223,228,255',PINK='255,156,188',BLUE='140,180,255',CHAMP='250,214,160';
const JACKET='#fbfaf6',LAPEL='#cfcce0',TIE='#15172e',TROUSER='#2b3068',TROUSER2='#1f2350',SHOE='#0b0b0f',DRESS='#f2c14e',DRESS2='#d9a632',BLONDE='#f0cf7a',HATG='#f2c14e',HATP='#ff9cbc',SILVER='#dfe4ff';
const HALO={bare:[255,255,255,.28,9],dressed:[255,255,255,.32,9],party:[255,238,204,.5,10]};
/* ---- sprites: a soft glow, a four-point star, the bloom's dot ---- */
const SP={};function spr(kind,rgb){const k=kind+rgb;let c=SP[k];if(c)return c;c=SP[k]=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  if(kind==='mask'){g.addColorStop(0,'#fff');g.addColorStop(.42,'#fff');g.addColorStop(.7,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c;}
  g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(.16,'rgba('+rgb+',.55)');g.addColorStop(.5,'rgba('+rgb+',.12)');g.addColorStop(1,'rgba('+rgb+',0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  if(kind==='star'){x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.moveTo(2,32);x.bezierCurveTo(30,31,31,30,32,2);x.bezierCurveTo(33,30,34,31,62,32);x.bezierCurveTo(34,33,33,34,32,62);x.bezierCurveTo(31,34,30,33,2,32);x.fill();}
  return c;}
/* ---- music box: Auld Lang Syne (traditional; public domain), the verse and the chorus in F, a bass note on each bar ---- */
const VERSE=[[60,1],[65,1.5],[65,.5],[65,1],[69,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[65,.5],[69,1],[72,1],[74,3],[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,3]];
const CHORUS=[[74,1]].concat(VERSE.slice(1)),BASS=[53,48,53,46,53,48,50,53],BEAT=.46;
const Music={bus:null,
  play(parts,g){this.stop();if(!sound.on())return;const c=sound.ctx();if(!c)return;const bus=this.bus=c.createGain();bus.connect(c.destination);let b=0;const at=t=>t*BEAT+.05;
    for(const part of parts){const b0=b;for(const [n,d] of part){sound.box(NOTE(n),at(b),1.3,g||.07,bus);b+=d;}for(let i=0;i<8;i++)sound.box(NOTE(BASS[i]),at(b0+1+i*4),1.6,(g||.07)*.55,bus);}},
  fade(sec){const b=this.bus;if(!b)return;const c=sound.ctx();try{b.gain.setTargetAtTime(.0001,c.currentTime,(sec||1)/4);}catch(e){}},
  stop(){const b=this.bus;if(!b)return;this.bus=null;const c=sound.ctx();try{b.gain.setTargetAtTime(.0001,c.currentTime,.03);}catch(e){}setTimeout(()=>{try{b.disconnect();}catch(e){}},500);}};
const snd={chime(notes,gap,g){notes.forEach((n,i)=>sound.box(NOTE(n),i*gap,.9,g||.045));},
  /* the count: a note up the scale for each number, the last three brighter */
  count(n){const sc=[60,62,64,65,67,69,71,72,74,76],m=sc[10-n];sound.box(NOTE(m),0,.6,n<=3?.1:.07);if(n<=3)sound.box(NOTE(m+12),0,.5,.04);},
  /* midnight: a deep note under the burst, then twelve strikes of a bell */
  midnight(){sound.tone(82,0,.8,'sine',.2);for(let i=0;i<12;i++){const t=.35+i*.5;sound.tone(523,t,1.3,'sine',.055);sound.tone(1046,t,.8,'sine',.022);sound.tone(261,t,.6,'triangle',.03);}},
  boom(){sound.tone(58+Math.random()*30,0,.7,'sine',.15);sound.tone(1800+Math.random()*800,.03,.05,'square',.018);}};
/* ---- the dancers, dressed for the party ---- */
/* The two figures in three outfits: bare (as the toys draw them), dressed (his white dinner jacket and bow tie, her gold
   dress with its sequins, her hair down) and party (the same, with the party hats and glints of glitter over the clothes).
   D is a dressed figure from WS.Dressed.dressOf: plain points in canvas px. Limb 0 is the one on the partner's side. */
function drawNY(ctx,D,o){o=o||{};const fit=o.outfit||'dressed',dr=fit!=='bare',pt=fit==='party',u=D.unit,lw=1.7*u,ink=D.color,hr=D.headR,she=D.who==='brandi',t=o.t||0;
  const mid=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)];
  const line=(pts,w,col)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();};
  const dot=(c,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(c[0],c[1],r,0,7);ctx.fill();};
  const poly=(pts,w,col)=>{ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fill();ctx.stroke();};
  /* a point on the torso: a across it (in units), k down it (0 at the neck, 1 at the hip) */
  const n=D.neck,tdx=D.hip[0]-n[0],tdy=D.hip[1]-n[1],TL=Math.hypot(tdx,tdy)||1,ax=[tdx/TL,tdy/TL],pr=[-ax[1],ax[0]],sq=Math.abs(D.faceSX),P=(a,k)=>[n[0]+pr[0]*a*u*sq+ax[0]*k*TL,n[1]+pr[1]*a*u*sq+ax[1]*k*TL];
  const glint=(c,r,a)=>{ctx.save();ctx.globalAlpha=a;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(c[0]-r,c[1]);ctx.quadraticCurveTo(c[0],c[1],c[0],c[1]-r);ctx.quadraticCurveTo(c[0],c[1],c[0]+r,c[1]);ctx.quadraticCurveTo(c[0],c[1],c[0],c[1]+r);ctx.quadraticCurveTo(c[0],c[1],c[0]-r,c[1]);ctx.fill();ctx.restore();};
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  const arm=i=>{line([D.sh[i],D.elbow[i],D.hand[i]],lw,ink);if(!dr)return;if(she)line([D.sh[i],mid(D.sh[i],D.elbow[i],.5)],D.sleeveW,DRESS);else line([D.sh[i],D.elbow[i],mid(D.elbow[i],D.hand[i],.84)],D.sleeveF,JACKET);};
  const leg=i=>{line([D.hp[i],D.knee[i],D.foot[i]],lw,ink);if(!dr)return;const f=D.foot[i];
    if(she){line([D.hp[i],mid(D.hp[i],D.knee[i],.8)],D.legW*1.05,i?DRESS2:DRESS);const sl=.8*D.legW;line([[f[0]-D.toe*sl*.2,f[1]],[f[0]+D.toe*sl,f[1]+.08*D.legW]],.5*D.legW,DRESS2);}
    else{const cuff=mid(D.knee[i],D.foot[i],.9);line([D.hp[i],D.knee[i],cuff],D.legW,i?TROUSER2:TROUSER);const sl=.85*D.legW;line([[f[0]-D.toe*sl*.25,f[1]],[f[0]+D.toe*sl,f[1]+.1*D.legW]],.66*D.legW,SHOE);}};
  arm(1);line([D.neck,D.hip],lw*1.15,ink);leg(1);leg(0);
  if(dr){line([D.hp[0],D.hp[1]],D.legW,she?DRESS:TROUSER);poly([D.sh[0],D.sh[1],D.hp[1],D.hp[0]],D.shirtF,she?DRESS:JACKET);
    if(she){/* sequins: a scatter of pale points down the dress, each winking in its own time */
      for(let i=0;i<10;i++){const w=.55+.45*Math.sin(t*5+i*1.9);dot(P(((i*.53+.2)%1-.5)*7.2,.08+.9*((i*.37+.11)%1)),(.55+.5*w)*u,i%3?'#fff6d6':'#fff');}}
    else{/* the jacket open on the shirt, the lapels, the bow tie */
      poly([P(-2.4,-.04),P(2.4,-.04),P(0,.5)],.5*u,'#fff');line([P(-2.8,-.06),P(0,.52),P(2.8,-.06)],1.1*u,LAPEL);dot(P(0,.5),.9*u,TIE);
      line([P(-1.7,.07),P(1.7,.07)],1.5*u,TIE);dot(P(0,.07),.9*u,TIE);}}
  const high=D.hand[0][1]<D.head[1]-hr*.5;if(!high)arm(0);
  /* head, hair, face */
  ctx.fillStyle=WS.NIGHT;ctx.beginPath();ctx.arc(D.head[0],D.head[1],hr,0,7);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=lw;ctx.stroke();
  ctx.save();ctx.translate(D.head[0],D.head[1]);ctx.rotate(D.faceRot);
  if(she){/* her hair: the rig's side sweep; blonde and down once she is dressed */
    ctx.save();ctx.scale(u*D.faceSX,u);ctx.strokeStyle=dr?BLONDE:ink;ctx.lineWidth=dr?3:2.2;ctx.beginPath();ctx.moveTo(-4,-12);ctx.quadraticCurveTo(-16,-10,-14,6);ctx.moveTo(2,-12);ctx.quadraticCurveTo(-12,-14,-20,0);ctx.moveTo(-11,-2);ctx.quadraticCurveTo(-22,8,-16,22);
    if(dr){ctx.moveTo(-14,4);ctx.quadraticCurveTo(-25,18,-18,34);ctx.moveTo(-17,10);ctx.quadraticCurveTo(-27,26,-22,40);}ctx.stroke();ctx.restore();}
  ctx.scale(u*D.faceSX,u);ctx.lineWidth=2.2;ctx.strokeStyle=ink;ctx.fillStyle=ink;
  ctx.beginPath();ctx.arc(2,-3.5,1.7,0,7);ctx.arc(8,-3.5,1.7,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(5,she?2.8:3.8,she?5:4,0,PI);ctx.stroke();ctx.restore();
  /* the party hat (a cone, striped, a pompom on its tip) and the glitter over the clothes */
  if(pt){const up=[Math.sin(D.faceRot),-Math.cos(D.faceRot)],pr2=[-up[1],up[0]],B=[D.head[0]+up[0]*hr*.8,D.head[1]+up[1]*hr*.8],ha=D.faceRot+D.hatA,tip=[B[0]+Math.sin(ha)*D.hatL,B[1]-Math.cos(ha)*D.hatL],e0=[B[0]-pr2[0]*hr*1.02,B[1]-pr2[1]*hr*1.02],e1=[B[0]+pr2[0]*hr*1.02,B[1]+pr2[1]*hr*1.02],hc=she?HATP:HATG,sc=she?HATG:SILVER;
    poly([e0,tip,e1],lw,hc);for(const k of [.32,.62])line([mid(e0,tip,k),mid(e1,tip,k)],lw*.7,sc);line([e0,e1],hr*.3,sc);dot(tip,hr*.3,sc);
    const G=she?[[1.6,.3],[-1.3,.62],[.4,.88],[-2,.18],[1.1,.74]]:[[2.1,.2],[-2.2,.3],[1.5,.7],[-.9,.86]];G.forEach(([a,k],i)=>{const w=Math.max(0,Math.sin(t*4.5+i*2.1+(she?1:0)));if(w>.2)glint(P(a,k),(1.6+2*w)*u,.35+.65*w);});}
  if(high)arm(0); /* an arm raised over the head goes in front of it */
  ctx.restore();}
/* ---- the room: a string of gold and silver lights, balloons in the corner, and the disco ball ---- */
function ballAt(W,H){return [W*.78,H*.2,Math.min(W,H)*.085];}
function drawBall(ctx,t,W,H,k){const [x,y,r]=ballAt(W,H);ctx.save();
  ctx.strokeStyle='rgba(223,228,255,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,y-r);ctx.stroke();
  /* its light, thrown round the room */
  ctx.globalCompositeOperation='lighter';for(let i=0;i<10;i++){const a=t*.5+i*.628,rr=r*(2.6+(i%3)*1.1),px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr*.55,g=ctx.createRadialGradient(px,py,0,px,py,r*.5);g.addColorStop(0,'rgba(223,228,255,'+(.11+.06*Math.sin(t*3+i)).toFixed(3)+')');g.addColorStop(1,'rgba(223,228,255,0)');ctx.fillStyle=g;ctx.fillRect(px-r*.5,py-r*.5,r,r);}
  const g=ctx.createRadialGradient(x,y,r*.6,x,y,r*2.2);g.addColorStop(0,'rgba(223,228,255,.2)');g.addColorStop(1,'rgba(223,228,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4);
  /* the globe and its facets, turning */
  ctx.globalCompositeOperation='source-over';ctx.fillStyle='#3a3f7a';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  const rows=7,cols=16,rot=t*.7;for(let j=0;j<rows;j++){const la=(j+.5)/rows*PI-PI/2,cy=y+Math.sin(la)*r,rr=Math.cos(la)*r,s=rr*2*PI/cols*.78,sh=Math.cos(la);
    for(let i=0;i<cols;i++){const lo=i/cols*2*PI+rot,c=Math.cos(lo);if(c<=.05)continue;const px=x+Math.sin(lo)*rr,spec=Math.pow(Math.max(0,Math.cos(lo-.5)*Math.cos(la*.6)),6),tw=.5+.5*Math.sin(t*4+i*1.7+j*2.3),l=.25+.35*c*sh+.6*spec*tw;ctx.globalAlpha=Math.min(1,l);ctx.fillStyle=l>.75?'#fff':SILVER;ctx.fillRect(px-s*c/2,cy-s*.5,Math.max(.6,s*c),s);}}
  ctx.globalAlpha=1;if(k>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=k;const gs=r*(.8+1.8*k);ctx.drawImage(spr('star',PALE),x-gs,y-gs,2*gs,2*gs);}ctx.restore();}
function drawBalloons(ctx,t,W,H){const bx=W*.17,by=H*.17,r=Math.min(W,H)*.042,B=[[.5,-1.7,DRESS],[-1.1,-.9,HATP],[1.3,-.7,SILVER],[0,0,DRESS]];ctx.save();ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.3)';
  const at=([ox,oy])=>[bx+ox*r*1.2,by+oy*r*1.1+Math.sin(t*.9+ox*2+oy)*3];
  for(const b of B){const c=at(b);ctx.beginPath();ctx.moveTo(c[0],c[1]+r*1.25);ctx.quadraticCurveTo(c[0]+(bx-c[0])*.3+4*Math.sin(t*.7+b[1]),c[1]+r*2.6,bx,by+r*3.6);ctx.stroke();}
  for(const b of B){const c=at(b);ctx.fillStyle=b[2];ctx.beginPath();ctx.ellipse(c[0],c[1],r,r*1.2,0,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(c[0]-r*.18,c[1]+r*1.15);ctx.lineTo(c[0]+r*.18,c[1]+r*1.15);ctx.lineTo(c[0],c[1]+r*1.38);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.ellipse(c[0]-r*.35,c[1]-r*.45,r*.22,r*.34,-.5,0,7);ctx.fill();}
  ctx.restore();}
function drawLights(ctx,t,W,H){ctx.save();ctx.strokeStyle='rgba(60,66,140,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,H*.07);ctx.quadraticCurveTo(W/2,H*.17,W,H*.07);ctx.stroke();
  for(let i=0;i<9;i++){const u=(i+.5)/9,x=u*W,y=H*.07+(H*.1)*4*u*(1-u)*.5+6,k=.6+.4*Math.sin(t*2.4+i*.9),col=i%2?SILVER:WS.GOLD2;ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=10*k;ctx.globalAlpha=.55+.45*k;ctx.beginPath();ctx.arc(x,y,3.6,0,7);ctx.fill();}
  ctx.restore();}
/* the far stars of the midnight sky, fixed once */
const FAR=(()=>{let s=77;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};const a=[];for(let i=0;i<90;i++)a.push({u:r(),v:r(),r:r()*1.1+.3,p:r()*6});return a;})();
/* a photo, loaded once per path */
const PICS={};function pic(src){let p=PICS[src];if(!p){const img=new Image();p=PICS[src]={img,ok:false};img.onload=()=>{p.ok=img.naturalWidth>0;};img.src=src;}return p;}
const slides=o=>(o.photos||(o.photo?[{src:o.photo,focus:o.focus}]:[])).map(p=>({pic:pic(p.src),focus:p.focus||[.5,.4]}));
/* spare canvases, kept between plays so that a replay does not make new ones */
const CARD={LY:{},scratch:document.createElement('canvas'),GLY:null,NUM:{key:'',L:{}}};
WS.NYE={preload(list){slides({photos:list});},play(stage,o){o=o||{};const ctx=stage.ctx;let dead=false;const T0=performance.now();const matchT=o.matchT||0,photos=slides(o),starts=[];let settled=false; /* the last photo all there */ /* starts[k]: when photo k began to come */
  const scratch=CARD.scratch;
  const FADE=1.4,BARE=1.5,TRAIL=.8,BLOOM=1.7,FIN=7.4,PREP=.8,SPIN=5.2,STEP=SPIN/10,TB=FIN+PREP+SPIN,LIGHT=1.9,TXT=2.6,PWAIT=1.2,PFADE=1.6,HOLD=2.8,DRIFT=.06;
  let tPhoto=null,canReplay=true,tB=null,tText=null,P0=null,B0=null,lastT=0,fdt=0,glitAcc=0,textKey='',ema=.016,q=1,fwi=0,nextFw=9.5; /* q: fewer sparkles when frames come slowly */
  const done={};function once(k){if(done[k])return false;done[k]=1;return true;}
  /* ---- sparkles, confetti, fireworks ---- */
  const ps=[],flashes=[];
  function emit(p){if(ps.length>1500)return;ps.push(Object.assign({kind:'star',age:0,life:1,x:0,y:0,vx:0,vy:0,g:0,drag:0,size:2,rgb:PALE,tw:8+Math.random()*10,ph:Math.random()*7,back:false},p));}
  function glit(x,y,rgb,chance){if(Math.random()>chance)return;emit({kind:'glit',x,y,vx:(Math.random()-.5)*30,vy:10+Math.random()*30,g:120,vt:45+Math.random()*70,drag:.6,life:3.5+Math.random()*3,size:1.4+Math.random()*1.8,rgb,rot:Math.random()*7,rs:(Math.random()-.5)*5,fl:5+Math.random()*7,sw:1.5+Math.random()*2.5,swa:10+Math.random()*26});}
  function confetti(W){const k=Math.random();glit(Math.random()*W,-8-Math.random()*30,k<.4?GOLD:k<.6?PALE:k<.75?SILV:k<.9?PINK:BLUE,1);}
  function burst(cx,cy,n,vmax,drag,rgbs,life,size,gl){n=Math.round(n*q);for(let i=0;i<n;i++){const a=(i+Math.random())/n*2*PI,v=vmax*(.3+.7*Math.pow(Math.random(),.55));emit({kind:'streak',x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:80,drag,life:life*(.6+.4*Math.random()),size:size*(.7+.6*Math.random()),rgb:rgbs[(Math.random()*rgbs.length)|0],gl});}}
  const PAL=[[GOLD,GOLD,PALE],[SILV,SILV,PALE],[PINK,PINK,PALE,GOLD],[BLUE,BLUE,PALE],[GOLD,PALE,SILV],[CHAMP,GOLD,PALE]];
  const FW=[[.36,.78,.2],[.64,.2,.17],[.98,.52,.1],[1.5,.3,.28],[2.1,.7,.3],[2.8,.5,.18],[3.4,.15,.22],[4.1,.85,.26],[4.9,.4,.12],[5.6,.65,.2],[6.4,.25,.15],[7.3,.6,.28],[8.4,.35,.2]];
  function firework(tb,x,y,big,W){if(WS.reduced)return;const k=clamp(W/420,.8,1.6);burst(x,y,big?150:100,(big?470:400)*k,2.2,PAL[(Math.random()*PAL.length)|0],1.8,2.1,.5);emit({kind:'glow',x,y,life:.35,size:9*k,rgb:PALE});flashes.push({x,y,t:tb});snd.boom();}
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
  /* the flash of each firework on the sky */
  function drawFlashes(ctx,tb,W,H){if(!flashes.length)return;ctx.save();ctx.globalCompositeOperation='lighter';for(let i=flashes.length-1;i>=0;i--){const f=flashes[i],I=.38*Math.exp(-(tb-f.t)*5);if(I<.01){flashes.splice(i,1);continue;}const R=W*.5,g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,R);g.addColorStop(0,'rgba(255,246,214,'+I.toFixed(3)+')');g.addColorStop(1,'rgba(255,246,214,0)');ctx.fillStyle=g;ctx.fillRect(f.x-R,f.y-R,2*R,2*R);}ctx.restore();}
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
  /* a soft halo, cheaply: the layer shrunk by halves to a quarter, its blurred shadow drawn there, and that drawn back large under the figures */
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
    const all=(x,fit)=>{for(const n of order)drawNY(x,F[n],{outfit:fit,t:tt});};let gl=null;
    if(pa<=0||pa>=1)all(layer('C',r),pa<=0?st.from:st.to);
    else if(WS.reduced){all(layer('C',r),st.from);put(ctx,'C',r,hl,al);all(layer('C',r),st.to);put(ctx,'C',r,null,pa*(al==null?1:al));return null;}
    else{all(layer('A',r),st.from);all(layer('B',r),st.to);const m=bloomMask(r,F,st);gl=m.gl;blit('A','M',r,'destination-out',m);blit('B','M',r,'destination-in',m);layer('C',r);blit('C','A',r);blit('C','B',r,'lighter');}
    put(ctx,'C',r,hl,al,sc,cx,cy);
    if(gl&&gl.length){ctx.save();ctx.globalCompositeOperation='lighter';const s=spr('star',st.rgb);for(const [x,y,a,u] of gl){const g=(1.8+3*a)*u;ctx.globalAlpha=a;ctx.drawImage(s,x-g,y-g,2*g,2*g);}ctx.restore();}
    return gl;}
  /* ---- the room, and the midnight sky that the burst leaves ---- */
  function scene(ctx,tt,W,H,td){ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);const g=ctx.createRadialGradient(W/2,H*.78,10,W/2,H*.78,W*.6);g.addColorStop(0,'rgba(255,207,92,.26)');g.addColorStop(1,'rgba(255,207,92,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    drawLights(ctx,tt,W,H);drawBalloons(ctx,tt,W,H);
    /* the ball swells as it sends its sparkles */
    const k=WS.reduced?0:Math.max(bump((td-BARE+.4)/.9),bump((td-FIN+.3)/.9));drawBall(ctx,tt,W,H,k);}
  function drawSky(c,W,H,td){c.fillStyle=WS.NIGHT;c.fillRect(0,0,W,H);let g=c.createRadialGradient(W/2,H*.15,20,W/2,H*.15,H);g.addColorStop(0,'rgba(26,30,77,.9)');g.addColorStop(1,'rgba(14,17,48,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
    c.fillStyle='#fff';for(const s of FAR){c.globalAlpha=.3+.4*Math.sin(td*s.p*.4+s.p);c.beginPath();c.arc(s.u*W,s.v*H*.8,s.r,0,7);c.fill();}c.globalAlpha=1;
    g=c.createLinearGradient(0,H*.78,0,H);g.addColorStop(0,'rgba(255,207,92,0)');g.addColorStop(1,'rgba(255,207,92,.16)');c.fillStyle=g;c.fillRect(0,H*.78,W,H*.22);} /* a glow low down, as of a town below */
  /* a photo, covering the card with their faces kept in view, drifting in a little (z: 0 at first, 1 at rest) */
  function drawPhoto(c,W,H,p,z){const im=p.pic.img,pw=im.naturalWidth,ph=im.naturalHeight,sc=Math.max(W/pw,H/ph)*(1+DRIFT*(WS.reduced?1:z)),w=pw*sc,h=ph*sc,F=p.focus;c.drawImage(im,clamp(W/2-F[0]*w,W-w,0),clamp(H*.4-F[1]*h,H-h,0),w,h);}
  /* the card itself: the sky, and when the words have settled the photos, if there are any, one blooming over the last */
  function drawCard(c,W,H,td){const ga=c.globalAlpha;let first=-1;const A=starts.map((s,k)=>{const a=ease(clamp((td-s)/PFADE,0,1));if(a>=1)first=k;return a;});
    if(first<0)drawSky(c,W,H,td); /* until one photo is all there, the sky shows through */
    for(let k=Math.max(0,first);k<starts.length;k++){if(A[k]<=0)continue;c.globalAlpha=ga*A[k];drawPhoto(c,W,H,photos[k],clamp((td-starts[k])/(HOLD+PFADE*2),0,1));}c.globalAlpha=ga;
    canReplay=!photos.length||first>=0; /* the replay button waits for the first photo */
    settled=tPhoto!=null&&(!photos.length||(starts.length===photos.length&&first===photos.length-1));}
  /* ---- the twirl ---- */
  const LIFT={j:J({x:-24,lean:.16,head:-.1,ua:[2.51,-.5],fa:[2.51,-.9],th:[.1,-.15],sh:[.1,-.1]})},TURN={b:Bp({x:14,lean:0,head:0,ua:[2.9,-.55],fa:[3.2,-.85],th:[.2,-.2],sh:[0,0]})};
  const spinOf=s=>5*(.3*s+.7*s*s*s); /* five turns, quickening, over the count */
  /* from wherever the dance is, his arm goes up with her hand in it, and she turns under it */
  function twirlPose(tf){if(!P0)P0=poseAt(matchT+FIN);const a=ease(clamp(tf/PREP,0,1)),sr=(tf-PREP)/SPIN,s=clamp(sr,0,1),L=a<1?poseAt(matchT+FIN+tf):P0;
    const j=mixPose(L.john,LIFT.j,a),b=mixPose(L.brandi,Object.assign({},TURN.b,{spin:Math.round(P0.brandi.spin||0)}),a);b.spin+=spinOf(s)+(sr>1?7.2*(sr-1):0);j.lean+=.03*Math.sin(s*2*PI);return {john:j,brandi:b,a,s};}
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
  /* ---- the count from ten, over the turn: each number drops in above them, holds, and goes as the next comes ---- */
  function fontIn(){try{return !document.fonts||document.fonts.check('700 40px Caveat');}catch(e){return true;}}
  function numGlyph(n,W,H){const d=stage.dpr,key=W+'x'+H+'@'+d+(fontIn()?'':'~'),NUM=CARD.NUM;if(NUM.key!==key){NUM.key=key;NUM.L={};}let g=NUM.L[n];if(g)return g;
    const size=Math.min(W*.24,H*.17),pad=Math.ceil(size*.6),c=document.createElement('canvas'),s=String(n);ctx.font='700 '+size+'px Caveat, cursive';const cw=ctx.measureText(s).width,w=cw+2*pad,h=size*1.4+2*pad;c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);
    const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.textAlign='center';x.textBaseline='middle';x.font='700 '+size+'px Caveat, cursive';x.shadowColor='rgba(255,207,92,.75)';x.shadowBlur=26;x.fillStyle=n<=3?'#fff6d6':WS.GOLD;x.fillText(s,w/2,h/2);return NUM.L[n]={c,w,h};}
  function countdown(ctx,tf,W,H){for(let n=10;n>=1;n--){const age=tf-(PREP+(10-n)*STEP);if(age<0||age>STEP+.2)continue;if(once('n'+n))snd.count(n);
      const G=numGlyph(n,W,H),e=WS.reduced?1:backOut(clamp(age/.3,0,1)),out=clamp((age-STEP)/.2,0,1),y=H*.15-(1-e)*H*.25,al=clamp(age*5,0,1)*(1-out),sc=1+.6*out;
      ctx.save();ctx.globalAlpha=al;ctx.translate(W/2,y);ctx.scale(sc,sc);ctx.rotate((1-e)*(rnd(n+70)-.5)*.5);ctx.drawImage(G.c,-G.w/2,-G.h/2,G.w,G.h);ctx.restore();}}
  /* one frame of the rig: the room, the dancers in whatever they are wearing just now, the sparkles, and the count */
  function rig(ctx,td,W,H){const tt=matchT+td,tf=td-FIN,fin=tf>=0,tw=fin&&!WS.reduced,fx=!WS.reduced;scene(ctx,tt,W,H,td);
    const P=tw?twirlPose(tf):poseAt(tt),X=rigX(W,H,tw?tf:0);let F={john:dressOf(P.john,'john',X),brandi:dressOf(P.brandi,'brandi',X)};
    {const sh=keepIn(F,W);if(sh){X.ox+=sh;F={john:dressOf(P.john,'john',X),brandi:dressOf(P.brandi,'brandi',X)};}}if(tw)joinHands(F,P.a);
    const order=Math.cos((P.brandi.spin||0)*2*PI)<0?['john','brandi']:['brandi','john'],u=F.john.unit,ball=ballAt(W,H),sT=[ball[0],ball[1]+ball[2]*.6];let st,charge=0;
    if(fin){/* dressed to party: the bloom opens at their joined hands and runs down them */
      const hands=F.john.hand[0],p=tw?clamp((tf-PREP-.2)/(SPIN*.58),0,1):clamp(tf/.9,0,1);st={from:'dressed',to:'party',p:{john:p,brandi:p},org:{john:hands,brandi:hands},dmax:140,rgb:SILV,key:'f'};
      if(tw){comet(ctx,sT,hands,(tf-.05)/(PREP+.15),SILV,110);if(p>0&&once('f-hit')){puff(hands[0],hands[1],18,SILV,150);snd.chime([82,86,89,94,98],.06);}
        const cx=(F.john.hip[0]+F.brandi.hip[0])/2,fy=Math.max(F.john.foot[0][1],F.john.foot[1][1]);
        if(p>0&&p<1)for(const k of [0,1]){const th=p*2*PI*2.6+k*PI,y=lerp(hands[1]-4*u,fy+2*u,p),x=cx+Math.cos(th)*40*u,n=Math.ceil(fdt*80*q);
          for(let i=0;i<n;i++)emit({x:x+(Math.random()-.5)*8,y:y+(Math.random()-.5)*8,vx:-Math.sin(th)*24+(Math.random()-.5)*16,vy:8+Math.random()*22,g:20,drag:1.4,life:.55+Math.random()*.55,size:1.3+Math.random()*1.7,rgb:Math.random()<.6?(k?PINK:GOLD):PALE,back:Math.sin(th)<0});
          emit({kind:'glow',x,y,life:.12,size:3.4,rgb:PALE,back:Math.sin(th)<0});}
        /* the turn quickens: sparkles are drawn in round them and they begin to glow */
        charge=clamp((P.s-.6)/.4,0,1);st.boost=charge;const c=[cx,(F.john.neck[1]+F.john.hip[1])/2];B0={x:c[0],y:c[1],F,order};
        if(charge>0){let n=fdt*(30+190*charge)*q;while(n>0){if(n>=1||Math.random()<n)emit({kind:'orb',cx:c[0],cy:c[1],r0:(46+34*Math.random())*u,a0:Math.random()*2*PI,w:7+6*charge,life:.42+Math.random()*.2,size:1.3+Math.random()*1.4,rgb:Math.random()<.5?GOLD:PALE,back:Math.random()<.5});n--;}}}}
    else{/* bare to dressed: a trail from the ball to each of them, and the bloom opens at the heart */
      const dl={john:0,brandi:.16},pj=n=>clamp((td-BARE-TRAIL-dl[n])/BLOOM,0,1);st={from:'bare',to:'dressed',p:{john:fx?pj('john'):clamp((td-BARE)/.9,0,1),brandi:fx?pj('brandi'):clamp((td-BARE)/.9,0,1)},org:{john:chest(F.john),brandi:chest(F.brandi)},dmax:78,rgb:GOLD,key:'p'};
      if(fx)for(const n of ['john','brandi']){const c=st.org[n];comet(ctx,sT,c,(td-BARE-dl[n])/TRAIL,GOLD,n==='john'?120:80);if(st.p[n]>0&&once('p-hit'+n)){puff(c[0],c[1],14,GOLD,130);snd.chime(n==='john'?[82,86,89]:[86,89,94],.07);}}}
    drawFx(ctx,true);
    figs(ctx,F,order,st,tt,W,H);
    drawFx(ctx,false);
    if(charge>0){const g=(18+62*charge*charge)*u;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.92*Math.pow(charge,1.5);ctx.drawImage(spr('glow',PALE),B0.x-g,B0.y-g,2*g,2*g);ctx.restore();}
    if(fin)countdown(ctx,tf,W,H);}
  /* ---- the lettering ---- */
  const text='Happy New Year',sig='John & Brandi';
  function cardFont(ctx,W){let size=Math.min(W*.14,64);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+size+'px Caveat, cursive';let tw=ctx.measureText(text).width;if(tw>W*.86){size*=W*.86/tw;ctx.font='700 '+size+'px Caveat, cursive';tw=ctx.measureText(text).width;}return {size,tw};}
  /* each letter, drawn once with its glow, so that dropping them is only moving pictures; drawn again once the handwriting font has come, if it was late */
  function glyphs(W){const d=stage.dpr,key=W+'@'+d+(fontIn()?'':'~');let GLY=CARD.GLY;if(GLY&&GLY.key===key)return GLY;const m=cardFont(ctx,W),size=m.size,pad=Math.ceil(size*.5),L=[];
    for(let i=0;i<text.length;i++){const ch=text[i];if(ch===' ')continue;const cw=ctx.measureText(ch).width,pre=ctx.measureText(text.slice(0,i)).width,c=document.createElement('canvas'),w=cw+2*pad,h=size*1.5+2*pad;c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);
      const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.textAlign='center';x.textBaseline='middle';x.font='700 '+size+'px Caveat, cursive';x.shadowColor='rgba(255,207,92,.7)';x.shadowBlur=22;x.fillStyle=WS.GOLD;x.fillText(ch,w/2,h/2);L.push({c,w,h,i,x:pre+cw/2});}
    return CARD.GLY={key,L,size,tw:m.tw};}
  /* Happy New Year drops in, a letter at a time, low on the card and clear of the fireworks; then the names */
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
  /* when the words come: a few seconds after midnight, once the first fireworks have faded */
  function textTime(td,tb){if(tText==null&&tb>=TXT)tText=td;return tText==null?-1:td-tText;}
  /* the photos come once the words have been read, the first after a pause and each next one a few seconds after the last,
     each as soon as it has loaded; the chorus plays quietly under them once the bells are done */
  function later(td,ta){const k=starts.length;
    if(k<photos.length&&photos[k].pic.ok&&(k?td-starts[k-1]>=HOLD:tText!=null&&td-tText>PWAIT)){starts.push(td);if(k===0)tPhoto=td;}
    if(ta>4&&once('chorus'))Music.play([CHORUS],.045);}
  /* ---- midnight: the firework, the sky, the fireworks, the confetti ---- */
  function burstFrame(ctx,td,tb,W,H){const tt=matchT+td,c=B0||(B0=twirlEnd(W,H)),u=c.F.john.unit,Rm=Math.hypot(Math.max(c.x,W-c.x),Math.max(c.y,H-c.y))+40;
    if(once('boom')){burst(c.x,c.y,170,Rm*1.9,2,[GOLD,GOLD,GOLD,PALE,PALE,SILV,PINK],2.1,2.3,.55);
      for(const n of ['john','brandi'])for(const a of anchors(c.F[n])){const dx=a[0]-c.x,dy=a[1]-c.y,L=Math.hypot(dx,dy)||1,v=90+190*Math.random();emit({x:a[0],y:a[1],vx:dx/L*v+(Math.random()-.5)*60,vy:dy/L*v+(Math.random()-.5)*60,g:50,drag:2.3,life:.9+Math.random()*.8,size:1.6+Math.random()*2,rgb:Math.random()<.5?SILV:PALE});}
      snd.midnight();Music.fade(.8);}
    while(fwi<FW.length&&tb>=FW[fwi][0]){const f=FW[fwi++];firework(tb,W*f[1],H*f[2],fwi<=3,W);}
    if(tb>=nextFw){const up=tPhoto!=null;firework(tb,W*(.15+Math.random()*.7),H*(up?.06+Math.random()*.14:.1+Math.random()*.25),false,W);nextFw=tb+(up?6:2.6)+Math.random()*3;} /* one now and then, for as long as the card is up */
    const ta=textTime(td,tb);later(td,ta);
    /* confetti from above: thick at first, then a little for as long as the card is up */
    glitAcc+=fdt*q*(tb<.5?0:tb<3.8?74*(1-(tb-.5)/3.3*.86):tPhoto!=null?2:6);while(glitAcc>=1){glitAcc--;confetti(W);}
    if(tb<LIGHT){const rw=Rm*1.6*(1-Math.exp(-2.3*tb))/(1-Math.exp(-2.3*LIGHT)),f=clamp(rw*.62,40,Rm*.5);let g;
      if(rw-f>=Rm)drawCard(ctx,W,H,td); /* the wave has passed the corners: the sky is all there */
      else{scene(ctx,tt,W,H,td);
      if(tb<.2)figs(ctx,c.F,c.order,{from:'party',to:'party',p:{john:1,brandi:1},boost:1},tt,W,H,1-tb/.2,1+.3*tb/.2,c.x,c.y);
      /* the sky, left behind by a wave of light that rolls out from the burst */
      const px=layer('P',fullRect());drawCard(px,W,H,td);px.globalCompositeOperation='destination-in';
      g=px.createRadialGradient(c.x,c.y,Math.max(0,rw-f),c.x,c.y,Math.max(1,rw));for(const [s,a] of [[0,1],[.25,.86],[.5,.5],[.75,.14],[1,0]])g.addColorStop(s,'rgba(0,0,0,'+a+')');px.fillStyle=g;px.fillRect(0,0,W,H);ctx.drawImage(LY.P,0,0,W,H);}
      ctx.save();ctx.globalCompositeOperation='lighter';
      const I=tb<.06?.5+.5*tb/.06:Math.exp(-(tb-.06)*2.7),rf=80*u+Rm*1.15*(1-Math.exp(-5.5*tb));g=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,rf);g.addColorStop(0,'rgba(255,251,238,'+I+')');g.addColorStop(.22,'rgba(255,238,190,'+(.74*I)+')');g.addColorStop(.5,'rgba(255,222,150,'+(.32*I)+')');g.addColorStop(.78,'rgba(255,206,120,'+(.08*I)+')');g.addColorStop(1,'rgba(255,196,90,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      const I2=.42*Math.exp(-1.5*tb)*Math.min(1,tb*8);g=ctx.createRadialGradient(c.x,c.y,Math.max(0,rw-f*1.1),c.x,c.y,rw+12);g.addColorStop(0,'rgba(255,236,190,0)');g.addColorStop(.55,'rgba(255,236,190,'+I2+')');g.addColorStop(1,'rgba(255,236,190,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
    else drawCard(ctx,W,H,td);
    drawFlashes(ctx,tb,W,H);
    drawFx(ctx,true);drawFx(ctx,false);
    cardText(ctx,W,H,ta,false);}
  /* with reduced motion: no trails, twirl or firework; the clothes, the sky and the words fade in, and the bells still strike */
  function reducedEnd(ctx,td,W,H){const tb=tB==null?-1:td-tB,a=clamp(tb/1.2,0,1);if(a<1)rig(ctx,td,W,H);if(a>0){ctx.globalAlpha=a;drawCard(ctx,W,H,td);ctx.globalAlpha=1;}
    if(tb>=0){if(once('boom')){snd.midnight();Music.fade(.8);}const ta=textTime(td,tb);later(td,ta);cardText(ctx,W,H,ta,true);}}
  let replayBtn=null;function showReplay(){if(replayBtn)return;replayBtn=document.createElement('button');replayBtn.className='tapsound on';replayBtn.type='button';replayBtn.textContent='again';replayBtn.style.opacity='.75';replayBtn.onclick=()=>{replayBtn.remove();replayBtn=null;if(o.onReplay)o.onReplay();};stage.el.appendChild(replayBtn);}
  let musicStarted=false;
  const loop=stage.loop(()=>{const t=(performance.now()-T0)/1000,W=stage.W,H=stage.H;ema=lerp(ema,clamp(t-lastT,.004,.2),.1);q=clamp(.024/ema,.35,1);fdt=clamp(t-lastT,0,.05);lastT=t;
    /* the clock of the dance: it starts from rest as the toy's picture fades, so the first frame matches the pose the toy left */
    const td=t<FADE?t*t/(2*FADE):t-FADE/2;
    stepFx(fdt,H);if(!musicStarted&&t>.3){musicStarted=true;Music.play([VERSE,CHORUS],.07);}
    if(tB==null&&td>=TB)tB=td;
    if(t<FADE){/* crossfade: the toy's picture under, the dance over */const u=ease(t/FADE);
      if(scratch.width!==stage.canvas.width||scratch.height!==stage.canvas.height){scratch.width=stage.canvas.width;scratch.height=stage.canvas.height;}const sx=scratch.getContext('2d');sx.setTransform(stage.dpr,0,0,stage.dpr,0,0);rig(sx,td,W,H);
      ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);if(o.finalFrame){ctx.globalAlpha=1-u;o.finalFrame(ctx,W,H,u);}ctx.globalAlpha=u;ctx.drawImage(scratch,0,0,W,H);ctx.globalAlpha=1;}
    else if(WS.reduced)reducedEnd(ctx,td,W,H);
    else if(tB!=null)burstFrame(ctx,td,td-tB,W,H);
    else rig(ctx,td,W,H);
  });
  if(o.onSolved)o.onSolved();
  return {get midnight(){return tB!=null;},get done(){return settled;},stop(){if(dead)return;dead=true;loop.stop();Music.stop();if(replayBtn)replayBtn.remove();for(const b of stage.el.querySelectorAll('.tapsound'))b.remove();}};}};
})();
