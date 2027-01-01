// The New Year's card page in a real browser: real drags solve the constellation, then the ending plays in real time (about
// half a minute to the words). The page must have no links, must not load the Christmas card's media, and the console must
// stay clean. node tools/workshop/nye-card.mjs [base] [phone|reduced|wide|small]   (a static server at the repo root on
// 127.0.0.1:8777 first; screenshots and a frame sheet land in tools/workshop/out, which git ignores)
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
import fs from 'node:fs';import path from 'node:path';const OUT=path.resolve('tools/workshop/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const base=process.argv[2]||'http://127.0.0.1:8777/';const only=process.argv[3];const br=await chromium.launch();
const PAGE='john_brandi_new_year_party_card.html';
async function run(name,opt,o){o=o||{};const ctx=await br.newContext(Object.assign({viewport:{width:390,height:844}},opt||{}));const page=await ctx.newPage();const errs=[],media=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text());});
  page.on('request',r=>{if(/media\//.test(r.url()))media.push(r.url().replace(base,''));});
  await page.goto(base+PAGE);await page.waitForTimeout(2000);
  const b=await page.$eval('.stage',e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};});
  await page.screenshot({path:shot(`nye-${name}-start.png`)});let how='drag';
  if(o.skip){how='solve()';await page.evaluate(()=>CardPuzzle.inst.solve());}
  else{const cy=b.y+b.h*.5;let done=false;for(const dir of [1,-1]){if(done)break;let x=b.x+b.w*(dir>0?.15:.85);await page.mouse.move(x,cy);await page.mouse.down();
      for(let i=0;i<70&&!done;i++){x+=dir*4;await page.mouse.move(x,cy);await page.waitForTimeout(60);if(i%5===4){await page.mouse.up();await page.waitForTimeout(900);done=await page.evaluate(()=>CardPuzzle.solved);if(!done){await page.mouse.move(x,cy);await page.mouse.down();}}}
      await page.mouse.up();await page.waitForTimeout(1500);done=done||await page.evaluate(()=>CardPuzzle.solved);}
    if(!done){for(let i=0;i<8&&!done;i++){await page.mouse.click(b.x+b.w/2,b.y+b.h/2);await page.waitForTimeout(800);done=await page.evaluate(()=>CardPuzzle.solved);}how+=' then tap';}
    if(!done){console.log(name,'NOT SOLVED by drags');await page.screenshot({path:shot(`nye-${name}-stuck.png`)});await ctx.close();return;}}
  const t0=Date.now();const frames=[],log=[];
  for(const t of (o.times||[2.5,4,6,8.5,10,12,13.5,14.5,15.3,16,17.2,18.5,20,22,24,27])){const w=t*1000-(Date.now()-t0);if(w>0)await page.waitForTimeout(w);const mid=await page.evaluate(()=>!!(CardPuzzle.release&&CardPuzzle.release.midnight));log.push(t+(mid?'*':''));
    const f=await page.screenshot({path:shot(`nye-${name}-${String(t).replace('.','_')}.png`)});if(o.sheet!==false)frames.push(f);}
  if(frames.length){const sheet=await page.evaluate(async fr=>{const im=await Promise.all(fr.map(b=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+b;})));const cols=4,rows=Math.ceil(im.length/cols),w=im[0].width,h=im[0].height,c=document.createElement('canvas');c.width=cols*(w+8);c.height=rows*(h+8);const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);im.forEach((i,k)=>g.drawImage(i,(k%cols)*(w+8),Math.floor(k/cols)*(h+8)));return c.toDataURL('image/jpeg',.85).split(',')[1];},frames.map(f=>f.toString('base64')));
    fs.writeFileSync(shot(`nye-${name}-sheet.jpg`),Buffer.from(sheet,'base64'));}
  const btn=await page.$$eval('.stage button',bs=>bs.map(x=>x.textContent));const font=await page.evaluate(()=>document.fonts.check('700 40px Caveat'));
  console.log(name,'| solved by',how,'| stage',Math.round(b.w)+'x'+Math.round(b.h),'| frames at',log.join(' '),'(* past midnight)','| buttons',JSON.stringify(btn),'| handwriting font',font,'| links',await page.$$eval('a[href]',a=>a.length),'| media requested',JSON.stringify(media),'| errors',JSON.stringify(errs));await ctx.close();}
const all={phone:()=>run('phone',{hasTouch:false}),slides:()=>run('slides',{hasTouch:false},{skip:true,times:[20,23,25,27,30,33,36,40,44,48,52,56,60,64,68,72,76]}),reduced:()=>run('reduced',{reducedMotion:'reduce'},{skip:true,times:[3,9,15,16.5,19,22]}),wide:()=>run('wide',{viewport:{width:1100,height:720}},{skip:true,times:[3,9,13.5,15.3,17,22]}),small:()=>run('small',{viewport:{width:320,height:568}},{skip:true,times:[3,9,15.3,20],sheet:false})};
for(const k of Object.keys(all))if(!only||only===k)await all[k]();
await br.close();
