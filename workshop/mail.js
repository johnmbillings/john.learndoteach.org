/* Sky mail: every note players have sent, flown across the night sky. A biplane tows a banner, a sleigh with two
   reindeer tows the next, a hot-air balloon carries a hanging sign for the one after. Notes live in
   workshop/notes.json (see CLAUDE.md for how one is added). Tap the sky to launch the next note early.
   workshop.html?demo shows three sample notes so the animation can be seen before anyone has written. */
(function(){
'use strict';
const SAMPLE=[
 {who:'a sample note',toy:'The Weave',time:'0:10',text:'Merry Christmas, you two!'},
 {who:'another sample',toy:'The Right Angle',time:'1:42',text:'We finally found the angle. Love from the cold north.'},
 {who:'one more sample',toy:'Hold Still',time:'0:31',text:'Brandi wins. Happy holidays!'}];
const SRC='workshop/notes.json';
let cache=null;
function load(){const demo=new URLSearchParams(location.search).has('demo');if(demo)return Promise.resolve(SAMPLE.slice());if(cache)return Promise.resolve(cache);
  return fetch(SRC+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():[]).then(j=>{cache=Array.isArray(j)?j.filter(n=>n&&n.text):[];return cache;}).catch(()=>[]);}
function clean(s,n){return String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);}
function meta(n){const bits=[clean(n.who,40)||'someone'];if(n.toy)bits.push(clean(n.toy,24));if(n.time)bits.push(clean(n.time,8));return bits.join(' \u00b7 ');}

/* a banner is drawn once to its own canvas, then shown in vertical slices that ripple */
function makeBanner(n,dpr){const c=document.createElement('canvas'),x=c.getContext('2d');const text=clean(n.text,140)||'\u2026',sub=meta(n);
  x.font='700 24px Caveat, cursive';const tw=x.measureText(text).width;x.font='700 11px Nunito, sans-serif';const sw=x.measureText(sub).width;
  const w=Math.ceil(Math.max(tw,sw)+34),h=46;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0);
  x.fillStyle='#f7f1dc';x.fillRect(0,0,w,h);x.fillStyle='#e3d7b4';x.fillRect(0,0,3,h);x.fillRect(w-3,0,3,h);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=1;x.strokeRect(.5,.5,w-1,h-1);
  x.textAlign='center';x.textBaseline='middle';x.fillStyle='#8a1c2b';x.font='700 24px Caveat, cursive';x.fillText(text,w/2,19);
  x.fillStyle='#3b3550';x.font='700 11px Nunito, sans-serif';x.fillText(sub,w/2,37);
  return {c,w,h};}
function drawBanner(ctx,b,x,y,t,amp){const slice=6;for(let i=0;i<b.w;i+=slice){const dy=amp*Math.sin(t*5+i*.045);ctx.drawImage(b.c,i*b.dpr,0,slice*b.dpr,b.h*b.dpr,x+i,y+dy,slice,b.h);}}

/* ---------- vehicles ---------- */
function biplane(ctx,x,y,dir,t,col){ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.lineCap='round';ctx.lineJoin='round';
  /* fuselage */ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-34,0);ctx.quadraticCurveTo(-30,-9,-12,-9);ctx.lineTo(26,-7);ctx.quadraticCurveTo(38,-4,38,0);ctx.quadraticCurveTo(38,5,26,6);ctx.lineTo(-12,6);ctx.quadraticCurveTo(-30,8,-34,0);ctx.fill();
  /* tail */ctx.beginPath();ctx.moveTo(-30,-2);ctx.lineTo(-40,-16);ctx.lineTo(-27,-9);ctx.closePath();ctx.fill();ctx.fillRect(-42,-2,16,3);
  /* wings */ctx.fillStyle='#f7f1dc';ctx.fillRect(-4,-22,30,5);ctx.fillRect(-6,4,32,5);ctx.strokeStyle='#d9ccaa';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(2,-17);ctx.lineTo(2,4);ctx.moveTo(20,-17);ctx.lineTo(20,4);ctx.moveTo(2,-17);ctx.lineTo(20,4);ctx.stroke();
  /* cockpit, wheels */ctx.fillStyle='#1a1e4d';ctx.beginPath();ctx.arc(8,-8,4,Math.PI,0);ctx.fill();ctx.fillStyle='#2b2b2b';ctx.beginPath();ctx.arc(4,12,3,0,7);ctx.arc(16,12,3,0,7);ctx.fill();ctx.strokeStyle='#2b2b2b';ctx.beginPath();ctx.moveTo(6,6);ctx.lineTo(4,12);ctx.moveTo(14,6);ctx.lineTo(16,12);ctx.stroke();
  /* propeller */ctx.save();ctx.translate(40,0);ctx.rotate(t*40);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(0,12);ctx.stroke();ctx.restore();ctx.fillStyle='#ffcf5c';ctx.beginPath();ctx.arc(40,0,2.5,0,7);ctx.fill();
  ctx.restore();}
function reindeer(ctx,x,y,dir,t,ph){ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.strokeStyle='#b98457';ctx.fillStyle='#b98457';ctx.lineWidth=2.4;ctx.lineCap='round';
  ctx.beginPath();ctx.ellipse(0,0,13,6,0,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(11,-3);ctx.lineTo(19,-12);ctx.stroke();ctx.beginPath();ctx.ellipse(21,-13,5,3.5,.3,0,7);ctx.fill();
  /* antlers */ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(20,-16);ctx.lineTo(18,-24);ctx.moveTo(18,-21);ctx.lineTo(14,-24);ctx.moveTo(18,-21);ctx.lineTo(22,-26);ctx.moveTo(23,-16);ctx.lineTo(25,-24);ctx.moveTo(25,-21);ctx.lineTo(29,-24);ctx.stroke();
  /* legs */ctx.lineWidth=2.2;const g=Math.sin(t*9+ph)*5;ctx.beginPath();ctx.moveTo(-8,4);ctx.lineTo(-10+g,15);ctx.moveTo(-4,4);ctx.lineTo(-2-g,15);ctx.moveTo(6,4);ctx.lineTo(8+g,15);ctx.moveTo(10,4);ctx.lineTo(12-g,15);ctx.stroke();
  /* nose on the lead deer */if(ph===0){ctx.fillStyle='#ff6f91';ctx.beginPath();ctx.arc(26,-13,2.2,0,7);ctx.fill();}
  ctx.restore();}
function sleigh(ctx,x,y,dir,t){ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  reindeer(ctx,78,-6,1,t,0);reindeer(ctx,44,-6,1,t,2);ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(14,-4);ctx.lineTo(32,-8);ctx.moveTo(57,-8);ctx.lineTo(66,-9);ctx.stroke();
  ctx.fillStyle='#b3263a';ctx.beginPath();ctx.moveTo(-18,-14);ctx.quadraticCurveTo(-26,-14,-26,-4);ctx.lineTo(-24,4);ctx.lineTo(14,4);ctx.lineTo(16,-6);ctx.quadraticCurveTo(14,-12,4,-10);ctx.lineTo(-10,-10);ctx.quadraticCurveTo(-14,-10,-18,-14);ctx.fill();
  ctx.strokeStyle='#ffcf5c';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-26,8);ctx.lineTo(16,8);ctx.quadraticCurveTo(22,8,24,2);ctx.moveTo(-20,4);ctx.lineTo(-20,8);ctx.moveTo(10,4);ctx.lineTo(10,8);ctx.stroke();
  /* a sack */ctx.fillStyle='#2ea36b';ctx.beginPath();ctx.arc(-2,-13,7,0,7);ctx.fill();
  ctx.restore();}
function balloon(ctx,x,y,t,col){ctx.save();ctx.translate(x,y);const sway=Math.sin(t*.9)*.05;ctx.rotate(sway);
  const g=ctx.createRadialGradient(-10,-70,4,0,-60,46);g.addColorStop(0,'#fff');g.addColorStop(.25,col);g.addColorStop(1,'#5a1a2a');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,-14);ctx.bezierCurveTo(-30,-30,-44,-60,-40,-80);ctx.bezierCurveTo(-34,-112,34,-112,40,-80);ctx.bezierCurveTo(44,-60,30,-30,0,-14);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(0,-14);ctx.bezierCurveTo(i*12,-50,i*16,-90,i*5,-110);ctx.stroke();}
  ctx.strokeStyle='#d9ccaa';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-5,-14);ctx.lineTo(-7,2);ctx.moveTo(5,-14);ctx.lineTo(7,2);ctx.stroke();
  ctx.fillStyle='#8a5a2b';ctx.fillRect(-9,2,18,11);ctx.strokeStyle='#5c3a18';ctx.strokeRect(-9,2,18,11);
  ctx.restore();}
function makeSign(n,dpr){const c=document.createElement('canvas'),x=c.getContext('2d');const text=clean(n.text,140)||'\u2026',sub=meta(n);const maxW=190;
  x.font='700 20px Caveat, cursive';const words=text.split(' '),lines=[];let cur='';for(const w of words){const tr=cur?cur+' '+w:w;if(x.measureText(tr).width>maxW-20&&cur){lines.push(cur);cur=w;}else cur=tr;}if(cur)lines.push(cur);while(lines.length>4)lines.pop();
  const w=maxW,h=16+lines.length*22+20;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0);
  x.fillStyle='#f7f1dc';x.fillRect(0,0,w,h);x.strokeStyle='rgba(0,0,0,.2)';x.strokeRect(.5,.5,w-1,h-1);x.textAlign='center';x.textBaseline='middle';
  x.fillStyle='#8a1c2b';x.font='700 20px Caveat, cursive';lines.forEach((l,i)=>x.fillText(l,w/2,18+i*22));
  x.fillStyle='#3b3550';x.font='700 10.5px Nunito, sans-serif';x.fillText(sub,w/2,h-11);
  return {c,w,h};}

/* ---------- the toy ---------- */
WS.register('mail',{
  aside:true,
  preview(ctx,W,H){ctx.save();ctx.translate(W*.5,H*.5);ctx.scale(.9,.9);biplane(ctx,0,0,1,0,'#c8323f');ctx.restore();},
  mount(stage,api){const ctx=stage.ctx;let notes=[],flights=[],next=0,since=99,loaded=false;const dpr=stage.dpr||1;
    const stars=[];for(let i=0;i<90;i++)stars.push({x:Math.random(),y:Math.random()*.9,r:Math.random()*1.3+.3,p:Math.random()*6,s:Math.random()*.8+.4});
    const flakes=[];for(let i=0;i<50;i++)flakes.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.6,v:Math.random()*.5+.3,w:Math.random()*6});
    const colors=['#c8323f','#2d6cdf','#f2a93b','#2ea36b'];
    function launch(){if(!notes.length)return;const n=notes[next%notes.length],k=next;next++;since=0;const W=stage.W,H=stage.H;const kind=k%3;const dir=(k%2===0)?1:-1;
      if(kind===2){const sign=makeSign(n,dpr);sign.dpr=dpr;flights.push({kind,n,sign,x:dir>0?-140:W+140,y:H*(.42+Math.random()*.25),dir,v:(W/14+10)*dir,rise:-4,col:colors[k%colors.length],t0:performance.now()});}
      else{const b=makeBanner(n,dpr);b.dpr=dpr;const len=b.w+(kind===0?70:120);flights.push({kind,n,b,len,x:dir>0?-len-60:W+len+60,y:H*(.16+Math.random()*.5),dir,v:(W/6+30)*dir,col:colors[k%colors.length],t0:performance.now()});}
      if(api.sound&&api.sound.on&&api.sound.on())try{api.sound.tick(k%8);}catch(e){}}
    load().then(list=>{notes=list;loaded=true;if(!notes.length)stage.hint('no notes yet. the first one flies here.');else{api.count&&api.count(notes.length);launch();}});
    stage.on('down',()=>{if(loaded&&notes.length)launch();});
    const loop=stage.loop((dt,tt)=>{const W=stage.W,H=stage.H,t=tt;since+=dt;
      ctx.fillStyle=WS.NIGHT;ctx.fillRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(26,30,77,.9)');g.addColorStop(1,'rgba(14,17,48,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      for(const s of stars){ctx.globalAlpha=WS.reduced?.6:.35+.45*Math.sin(t*s.s*1.3+s.p);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.r,0,7);ctx.fill();}ctx.globalAlpha=1;
      /* moon */const mx=W*.82,my=H*.12;ctx.fillStyle='#fff3c4';ctx.shadowColor='rgba(255,243,196,.6)';ctx.shadowBlur=30;ctx.beginPath();ctx.arc(mx,my,22,0,7);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='rgba(120,110,80,.18)';for(const [cx,cy,cr] of [[-7,-5,5],[6,4,7],[8,-9,3],[-4,10,3]]){ctx.beginPath();ctx.arc(mx+cx,my+cy,cr,0,7);ctx.fill();}
      /* snow */ctx.fillStyle='rgba(255,255,255,.75)';for(const f of flakes){if(!WS.reduced){f.y+=f.v*dt*.06;f.x+=Math.sin(t*.7+f.w)*dt*.01;if(f.y>1){f.y=-.02;f.x=Math.random();}}ctx.beginPath();ctx.arc(f.x*W,f.y*H,f.r,0,7);ctx.fill();}
      /* ground: a soft snowy hill */ctx.fillStyle='#e9eefc';ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,H*.93);ctx.quadraticCurveTo(W*.3,H*.86,W*.55,H*.92);ctx.quadraticCurveTo(W*.8,H*.97,W,H*.9);ctx.lineTo(W,H);ctx.fill();
      /* flights */
      const amp=WS.reduced?0:3;
      for(const f of flights){const ft=(performance.now()-f.t0)/1000;f.x+=f.v*dt;const bob=WS.reduced?0:Math.sin(ft*1.6)*4;
        if(f.kind===2){f.y+=f.rise*dt;const sy=f.y+bob;balloon(ctx,f.x,sy,ft,f.col);const sx=f.x-f.sign.w/2,yy=sy+30;ctx.strokeStyle='#d9ccaa';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(f.x-6,sy+13);ctx.lineTo(sx+8,yy);ctx.moveTo(f.x+6,sy+13);ctx.lineTo(sx+f.sign.w-8,yy);ctx.stroke();ctx.drawImage(f.sign.c,sx,yy,f.sign.w,f.sign.h);}
        else{const vy=f.y+bob;const rope=f.kind===0?48:70;const bx=f.dir>0?f.x-rope-f.b.w:f.x+rope;const by=vy+6;
          ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.2;ctx.beginPath();if(f.dir>0){ctx.moveTo(f.x-36,vy);ctx.lineTo(bx+f.b.w,by+8);}else{ctx.moveTo(f.x+36,vy);ctx.lineTo(bx,by+8);}ctx.stroke();
          drawBanner(ctx,f.b,bx,by-14,ft,amp);
          if(f.kind===0)biplane(ctx,f.x,vy,f.dir,ft,f.col);else sleigh(ctx,f.x,vy,f.dir,ft);}}
      flights=flights.filter(f=>{const len=f.len||140;return f.dir>0?f.x-len-80<W:f.x+len+80>0;});
      /* the next note goes up once the last is well on its way, or sooner on a short list */
      if(loaded&&notes.length){const gap=notes.length===1?9:Math.max(3.5,Math.min(7,W/80));if(since>gap&&flights.length<3)launch();}
      /* counter */if(loaded){ctx.fillStyle='rgba(245,242,255,.55)';ctx.font='700 12px Nunito, sans-serif';ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText(notes.length?(notes.length+(notes.length===1?' note':' notes')+' so far'):'',W-12,H-10);}
    });
    return {destroy(){loop.stop();},solve(){launch();},pause(){}};
  }});
})();
