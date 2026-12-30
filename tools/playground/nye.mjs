// New Year's Eve on brandi.html (the Playground) in a real browser: ?nye=eve counts down on the sign under the clock and, at
// midnight, strikes (fireworks on the sky, the greeting, the sign reads 2027); ?nye=day greets at once and the plane leads with
// Happy 2027; a flick up on the sky launches a firework, a flick down does nothing, and a tap on the star launches one.
// node tools/playground/nye.mjs [base]   (a static server at the repo root on 127.0.0.1:8777 first; screenshots and a frame
// strip of the fireworks land in tools/playground/out, which git ignores)
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
const B=process.argv[2]||'http://127.0.0.1:8777/';const OUT=path.resolve('tools/playground/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const br=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++;};
async function open(url){const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const page=await ctx.newPage();
  const errs=[];page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));await page.goto(B+url);await page.waitForTimeout(900);return {ctx,page,errs};}
const sign=page=>page.$eval('#sign',g=>({off:g.classList.contains('off'),soon:g.classList.contains('soon'),big:g.querySelector('#signBig').textContent,small:g.querySelector('#signSmall').textContent}));
const note=page=>page.$eval('#nyeNote',n=>!n.hidden&&n.classList.contains('on'));
const sparks=page=>page.evaluate(()=>window.Playground.rockets.length+window.Playground.confetti.filter(c=>c.fw).length);
// 1. an ordinary day: nothing
{const {ctx,page,errs}=await open('brandi.html');const eve=Date.now()<Date.parse('2026-12-31T06:00:00Z'),after=Date.now()>Date.parse('2027-01-02T06:00:00Z');
  if(eve||after){const s=await sign(page);ok(s.off&&!(await note(page)),'an ordinary day: no sign, no greeting');}else console.log('     (it is the eve or the day now; the ordinary-day check skipped)');
  ok(!errs.length,'no console errors');await ctx.close();}
// 2. the eve: the sign counts down and midnight strikes
{const {ctx,page,errs}=await open('brandi.html?nye=eve&in=5');let s=await sign(page);console.log('     sign:',JSON.stringify(s));
  ok(!s.off&&/^00:00:0[2-5]$/.test(s.big)&&s.small==='TO MIDNIGHT'&&s.soon,'the sign counts down, pulsing in the last minute');
  await page.screenshot({path:shot('nye-eve.png')});await page.waitForTimeout(4600);s=await sign(page);
  ok(s.big==='2027'&&s.small==='HAPPY NEW YEAR','at midnight the sign reads 2027');ok(await note(page),'the greeting is on');
  let n=0;for(let i=0;i<30&&!n;i++){await page.waitForTimeout(200);n=await sparks(page);}ok(n>0,'fireworks on the sky ('+n+' sparks)');
  const frames=[];for(let i=0;i<6;i++){await page.waitForTimeout(1100);frames.push(await page.screenshot({clip:{x:0,y:0,width:390,height:520}}));if(i===2)await page.screenshot({path:shot('nye-midnight.png')});}
  const strip=await page.evaluate(async fr=>{const im=await Promise.all(fr.map(b=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+b;})));const c=document.createElement('canvas');c.width=im.length*(im[0].width+6);c.height=im[0].height;const g=c.getContext('2d');g.fillStyle='#0e1130';g.fillRect(0,0,c.width,c.height);im.forEach((i,k)=>g.drawImage(i,k*(i.width+6),0));return c.toDataURL('image/png').split(',')[1];},frames.map(f=>f.toString('base64')));
  fs.writeFileSync(shot('nye-fireworks-strip.png'),Buffer.from(strip,'base64'));
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
// 3. the day: the greeting at once, and the plane leads with Happy 2027
{const {ctx,page,errs}=await open('brandi.html?nye=day');await page.waitForTimeout(1200);const s=await sign(page);ok(!s.off&&s.big==='2027'&&(await note(page)),'Jan 1: the sign reads 2027 and the greeting is on');
  let t0=Date.now(),flew=false;while(Date.now()-t0<11000){if(await page.$eval('#plane',p=>p.classList.contains('fly'))){flew=true;break;}await page.waitForTimeout(100);}
  const text=flew?await page.$eval('#plane .banner',b=>b.textContent):'';ok(flew&&/^\u2605Happy 2027/.test(text),'the plane flies with Happy 2027 first: '+JSON.stringify(text));
  ok(!errs.length,'no console errors');await ctx.close();}
// 4. flicks and the star
{const {ctx,page,errs}=await open('brandi.html');const r=await page.$eval('#scene',el=>{const b=el.getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};});
  async function stroke(from,to){await page.mouse.move(r.x+from[0],r.y+from[1]);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(r.x+from[0]+(to[0]-from[0])*i/8,r.y+from[1]+(to[1]-from[1])*i/8);await page.mouse.up();await page.waitForTimeout(250);}
  await stroke([200,180],[204,60]);ok((await sparks(page))>0,'a flick up: a firework');
  await page.waitForTimeout(4000);const before=await sparks(page);await stroke([200,60],[204,180]);ok((await sparks(page))<=before,'a flick down: nothing');
  await page.waitForTimeout(4000);await page.$eval('#star',s=>s.dispatchEvent(new MouseEvent('click',{bubbles:true})));await page.waitForTimeout(200);ok((await sparks(page))>0,'a tap on the star: a firework');
  ok(!(await page.$eval('#showOv',o=>o.classList.contains('on'))),'nothing opened');ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
await br.close();console.log(fails?fails+' FAILED':'all good');process.exit(fails?1:0);
