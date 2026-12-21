// Every toy in the workshop, in a real browser: open, screenshot, skip to the release, restart, next, back; the console must stay clean.
// node tools/workshop/check.mjs [WxH]   (a static server at the repo root on 127.0.0.1:8777 first; screenshots land in tools/workshop/out, which git ignores)
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
import fs from 'node:fs';import path from 'node:path';const OUT=path.resolve('tools/workshop/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const B='http://127.0.0.1:8777/';const [vw,vh]=(process.argv[2]||'390x844').split('x').map(Number);const tag=process.argv[2]||'390x844';
const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:vw,height:vh},deviceScaleFactor:1,hasTouch:vw<800,isMobile:vw<800});const page=await ctx.newPage();
const errs=[];page.on('console',m=>{if(m.type()==='error'&&!/dance\.mp4|404/.test(m.text()))errs.push(m.text());});page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
const ids=['weave','turner','angle','snowflake','still'];
await page.goto(B+'workshop.html');await page.waitForTimeout(1200);await page.screenshot({path:shot(`shot-bench-${tag}.png`)});
for(const id of ids){await page.goto(B+'workshop.html#'+id);await page.waitForTimeout(1500);
  const has=await page.evaluate(id=>!!WS.byId[id],id);console.log(id,'registered:',has);
  await page.screenshot({path:shot(`shot-${id}-start-${tag}.png`)});
  // frame rate sample over 2 s
  const fps=await page.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();(function f(){n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r(n/2);})();}));console.log('  fps ~',fps.toFixed(0));
  await page.click('#skipBtn');await page.waitForTimeout(2500);await page.screenshot({path:shot(`shot-${id}-release-${tag}.png`)});await page.waitForTimeout(4000);await page.screenshot({path:shot(`shot-${id}-release2-${tag}.png`)});
  console.log('  time:',await page.$eval('#demoTime',e=>e.textContent),'skip disabled:',await page.$eval('#skipBtn',b=>b.disabled));
  await page.click('#restartBtn');await page.waitForTimeout(800);console.log('  after restart time:',await page.$eval('#demoTime',e=>e.textContent));
  await page.click('#nextBtn');await page.waitForTimeout(600);console.log('  next ->',await page.evaluate(()=>location.hash));
  await page.click('#backBtn');await page.waitForTimeout(500);console.log('  back -> in-demo',await page.evaluate(()=>document.body.classList.contains('in-demo')),'hash',await page.evaluate(()=>location.hash));}
console.log('errors:',errs);await br.close();
