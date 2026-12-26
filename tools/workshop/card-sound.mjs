// The card page under a phone's rule: a video may start with its sound only from a real tap (a drag does not count),
// or once such a start has been allowed on that video; a muted start is always allowed and unlocks nothing.
// node tools/workshop/card-sound.mjs [base] [drags|button|tap|caloff|caloffbtn|neither]   (a static server at the repo root on 127.0.0.1:8777 first)
// Expect: no sound before the ending in any run; drags only: sound from the buffer; button or tap: the video unmuted; neither: a "tap for sound" button that unmutes it; the calendar's key untouched.
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;const base=process.argv[2]||'http://127.0.0.1:8777/';const only=process.argv[3];const br=await chromium.launch();
async function run(name,o){const ctx=await br.newContext({viewport:{width:390,height:844}});const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404|NotAllowed/.test(m.text()))errs.push(m.text());});
  if(o.noPageSound)await page.addInitScript(()=>{for(const C of [window.AudioContext,window.webkitAudioContext])if(C)Object.defineProperty(C.prototype,'state',{get(){return 'suspended';}});});
  await page.addInitScript(off=>{if(off)try{localStorage.setItem('advent-2026',JSON.stringify({sound:false,keep:1}));}catch(e){}
    let g=false,dx=0,dy=0;addEventListener('pointerdown',e=>{dx=e.clientX;dy=e.clientY;},true);
    const tap=e=>{if(e.isTrusted&&Math.hypot(e.clientX-dx,e.clientY-dy)<8){g=true;setTimeout(()=>{g=false;},0);}};addEventListener('pointerup',tap,true);addEventListener('click',tap,true);
    window.__aud=0;window.__refused=0;const op=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){const v=this;if(!v.__w){v.__w=1;const chk=()=>{if(!v.paused&&!v.muted&&!(window.CardPuzzle&&window.CardPuzzle.solved))window.__aud++;};for(const e of ['playing','timeupdate','volumechange'])v.addEventListener(e,chk);}
      if(!v.muted){if(g)v.__unlocked=true;if(!v.__unlocked){window.__refused++;return Promise.reject(new DOMException('no gesture','NotAllowedError'));}}return op.call(v);};
    const md=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'muted');Object.defineProperty(HTMLMediaElement.prototype,'muted',{get(){return md.get.call(this);},set(x){if(!x&&!this.paused&&!this.__unlocked&&!g){try{this.pause();}catch(e){}window.__refused++;}md.set.call(this,x);if(!x&&g)this.__unlocked=true;}});},!!o.calOff);
  await page.goto(base+'john_brandi_christmas_card_puzzle.html');await page.waitForTimeout(1800);
  const b=await page.$eval('.stage',e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};});const cx=b.x+b.w/2,cy=b.y+b.h/2;
  const btn0=await page.$$eval('.stage button',bs=>bs.map(x=>x.textContent));
  const drag=async()=>{await page.mouse.move(cx-60,cy);await page.mouse.down();for(let i=1;i<=6;i++){await page.mouse.move(cx-60+i*8,cy);await page.waitForTimeout(40);}await page.mouse.up();await page.waitForTimeout(500);};
  await drag();
  if(o.button){const has=await page.$('.stage button');if(has)await page.click('.stage button');else console.log(name,'no sound on button');await page.waitForTimeout(600);}
  if(o.tap){await page.mouse.click(cx,cy-120);await page.waitForTimeout(600);}
  await drag();await drag();const yaw0=await page.evaluate(()=>!!CardPuzzle.solved);
  const st=await page.evaluate(()=>{const c=WS.cardVideo();return {primed:c.primed,sure:c.sure,deep:c.deep,soundOn:WS.sound.on(),ac:WS.sound.ctx().state};});
  const aud=await page.evaluate(()=>window.__aud);await page.evaluate(()=>CardPuzzle.inst.solve());
  let v=null;for(let i=0;i<60;i++){await page.waitForTimeout(500);v=await page.evaluate(()=>{const c=WS.cardVideo().v;return {t:+c.currentTime.toFixed(1),paused:c.paused,muted:c.muted,soundFromBufferAt:WS.cardVideo().bufAt,bufferReady:!!WS.cardAudio().buf};});if(v.t>1.5)break;}
  await page.waitForTimeout(3500);const btn=await page.$$eval('.stage button',bs=>bs.map(x=>x.textContent));let after=null;
  if(btn.includes('tap for sound')){await page.click('.stage button');await page.waitForTimeout(600);after=await page.evaluate(()=>{const c=WS.cardVideo().v;return {paused:c.paused,muted:c.muted};});}
  const ls=await page.evaluate(()=>localStorage.getItem('advent-2026'));
  console.log(name,'| at start',JSON.stringify(btn0),'| before the ending',JSON.stringify(st),'audible',aud,'| video at the ending',JSON.stringify(v),'buttons',JSON.stringify(btn),after?'after its tap '+JSON.stringify(after):'','| calendar key',ls,'| errors',JSON.stringify(errs));await ctx.close();}
const all={drags:()=>run('drags only',{}),button:()=>run('sound on button',{button:true}),tap:()=>run('a tap on the sky',{tap:true}),caloff:()=>run('calendar sound off, no button',{calOff:true,tap:true}),caloffbtn:()=>run('calendar sound off, sound on button',{calOff:true,button:true}),neither:()=>run('drags only, and the page\'s own sound refused too',{noPageSound:true})};
for(const k of Object.keys(all))if(!only||only===k)await all[k]();
await br.close();
