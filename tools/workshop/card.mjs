// The Christmas card page in a real browser: real drags solve the constellation, then the ending plays in real time
// (about two minutes). The video must be silent before the ending, the page must have no links, the console must stay clean.
// node tools/workshop/card.mjs [base] [phone|reduced|wide|small]   (a static server at the repo root on 127.0.0.1:8777 first;
// screenshots land in tools/workshop/out, which git ignores)
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
import fs from 'node:fs';import path from 'node:path';const OUT=path.resolve('tools/workshop/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const base=process.argv[2]||'http://127.0.0.1:8777/';const only=process.argv[3];const br=await chromium.launch();
async function run(name,opt,o){o=o||{};const ctx=await br.newContext(Object.assign({viewport:{width:390,height:844}},opt||{}));const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text());});
  await page.addInitScript(()=>{window.__aud=0;const op=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){const v=this;if(!v.__w){v.__w=1;const chk=()=>{if(!v.paused&&!v.muted&&!(window.CardPuzzle&&window.CardPuzzle.solved))window.__aud++;};for(const e of ['playing','timeupdate','volumechange'])v.addEventListener(e,chk);}return op.apply(this,arguments);};});
  await page.goto(base+'john_brandi_christmas_card_puzzle.html');await page.waitForTimeout(2000);
  const b=await page.$eval('.stage',e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};});
  await page.screenshot({path:shot(`card-${name}-start.png`)});let how='drag';
  if(o.skip){how='solve()';await page.evaluate(()=>CardPuzzle.inst.solve());}
  else{const cy=b.y+b.h*.5;let done=false;for(const dir of [1,-1]){if(done)break;let x=b.x+b.w*(dir>0?.15:.85);await page.mouse.move(x,cy);await page.mouse.down();
      for(let i=0;i<70&&!done;i++){x+=dir*4;await page.mouse.move(x,cy);await page.waitForTimeout(60);if(i%5===4){await page.mouse.up();await page.waitForTimeout(900);done=await page.evaluate(()=>CardPuzzle.solved);if(!done){await page.mouse.move(x,cy);await page.mouse.down();}}}
      await page.mouse.up();await page.waitForTimeout(1500);done=done||await page.evaluate(()=>CardPuzzle.solved);}
    if(!done){for(let i=0;i<8&&!done;i++){await page.mouse.click(b.x+b.w/2,b.y+b.h/2);await page.waitForTimeout(800);done=await page.evaluate(()=>CardPuzzle.solved);}how+=' then tap';}
    if(!done){console.log(name,'NOT SOLVED by drags');await page.screenshot({path:shot(`card-${name}-stuck.png`)});await ctx.close();return;}}
  const aud=await page.evaluate(()=>window.__aud);const t0=Date.now();const log=[];
  for(const t of (o.times||[3.6,9.8,12.6,19,27.3,32.6,38])){const w=t*1000-(Date.now()-t0);if(w>0)await page.waitForTimeout(w);const v=await page.evaluate(()=>{const c=WS.cardVideo().v;return c.currentTime.toFixed(1)+(c.paused?'p':'')+(c.muted?'m':'')+(c.ended?'e':'');});log.push(t+':'+v);await page.screenshot({path:shot(`card-${name}-${String(t).replace('.','_')}.png`)});}
  const btn=await page.$$eval('.stage button',bs=>bs.map(x=>x.textContent));const font=await page.evaluate(()=>document.fonts.check('700 40px Caveat'));
  console.log(name,'| solved by',how,'| stage',Math.round(b.w)+'x'+Math.round(b.h),'| audible before the ending',aud,'| video',log.join(' '),'| buttons',JSON.stringify(btn),'| handwriting font',font,'| links',await page.$$eval('a[href]',a=>a.length),'| errors',JSON.stringify(errs));await ctx.close();}
const all={phone:()=>run('phone',{hasTouch:false}),reduced:()=>run('reduced',{reducedMotion:'reduce'},{skip:true}),wide:()=>run('wide',{viewport:{width:1100,height:720}},{skip:true}),small:()=>run('small',{viewport:{width:320,height:568}},{skip:true})};
for(const k of Object.keys(all))if(!only||only===k)await all[k]();
await br.close();
