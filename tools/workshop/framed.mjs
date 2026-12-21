// node tools/workshop/framed.mjs: a B on the calendar opens the workshop in the plan's frame; the sound toggle and reduced motion carry in; closing returns cleanly.
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;import {samples} from '../gestures/samples.mjs';
import fs from 'node:fs';import path from 'node:path';const OUT=path.resolve('tools/workshop/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const B='http://127.0.0.1:8777/';const br=await chromium.launch();
for(const reduced of ['no-preference','reduce']){
const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:reduced});const page=await ctx.newPage();
const errs=[];const watch=p=>{p.on('console',m=>{if(m.type()==='error'&&!/dance\.mp4/.test(m.text()))errs.push(m.text());});p.on('pageerror',e=>errs.push('PAGEERROR '+e.message));};watch(page);
await page.goto(B+'brandi.html?day=7');await page.waitForTimeout(1200);
// sound off in the calendar, then draw the B
await page.click('#mute');await page.waitForTimeout(200);
const b=samples.find(s=>s.name==='B 2-stroke h110 tilt0 #36').strokes;const all=b.flat();const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);const x0=Math.min(...xs),y0=Math.min(...ys),sc=Math.min(100/(Math.max(...xs)-x0),120/(Math.max(...ys)-y0),1);
for(const s0 of b){const s=s0.map(p=>[10+(p[0]-x0)*sc,10+(p[1]-y0)*sc]);const r=await page.$eval('#scene',el=>{const b=el.getBoundingClientRect();return {x:b.left,y:b.top};});await page.mouse.move(r.x+s[0][0],r.y+s[0][1]);await page.mouse.down();for(const p of s)await page.mouse.move(r.x+p[0],r.y+p[1]);await page.mouse.up();await page.waitForTimeout(150);}
await page.waitForTimeout(1500);const fr=page.frames().find(f=>/workshop/.test(f.url()));console.log(reduced,'iframe:',fr?fr.url():'none','hold:',await page.evaluate(()=>window.selfUpdateHold()));
if(fr){await fr.waitForFunction(()=>window.WS&&WS.byId.still);console.log('  sound on in workshop:',await fr.evaluate(()=>WS.sound.on()),'reduced:',await fr.evaluate(()=>WS.reduced));
  await fr.click('.tile:nth-child(5)');await fr.waitForTimeout(1200);await page.screenshot({path:shot(`e2e-${reduced}.png`)});
  await fr.click('#skipBtn');await fr.waitForTimeout(3000);
  // close from inside the workshop: X on the bench after back
  await page.screenshot({path:shot(`e2e-chrome-${reduced}.png`)});await fr.click('#backBtn');await fr.waitForTimeout(400);await page.click('#showX');await page.waitForTimeout(800);
  console.log('  overlay on after close:',await page.$eval('#showOv',o=>o.classList.contains('on')),'iframes left:',await page.$$eval('#showOv iframe',f=>f.length),'hold:',await page.evaluate(()=>window.selfUpdateHold()));}
console.log('  errors:',errs);await ctx.close();}
await br.close();
