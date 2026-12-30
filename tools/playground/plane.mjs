// The airplane banner on brandi.html (the Playground) in a real browser: a seeded done-list makes the plane fly soon after the
// page opens with the tasks' first clauses on the banner; an empty list flies nothing (?plane flies stand-ins); ticking a task in
// the plan's frame puts it on brandi-done-v1 with the time and, once the frame is closed, flies the plane; un-ticking takes it off.
// node tools/playground/plane.mjs [base]   (a static server at the repo root on 127.0.0.1:8777 first; screenshots and a frame
// sheet land in tools/playground/out, which git ignores)
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import {samples} from '../gestures/samples.mjs';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
const B=process.argv[2]||'http://127.0.0.1:8777/';const OUT=path.resolve('tools/playground/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const br=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++;};
async function open(url,seed){const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const page=await ctx.newPage();
  const errs=[];page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  if(seed)await page.addInitScript(s=>{for(const k in s)localStorage.setItem(k,s[k]);},seed);
  await page.goto(B+url);await page.waitForTimeout(800);return {ctx,page,errs};}
const flying=page=>page.$eval('#plane',p=>p.classList.contains('fly'));
const where=page=>page.$eval('#plane',p=>{const m=/translate\(([-\d.]+)px/.exec(p.style.transform);return m?+m[1]:null;});
// 1. a seeded list: the plane flies within ten seconds, right to left, with the first clause of each task, newest first, three at most
{const now=Date.now();const seed={'brandi-done-v1':JSON.stringify([
  {id:'keyword',text:'Set up a comment keyword: someone comments JOURNAL and gets the link by DM, through a tool like ManyChat.',at:now},
  {id:'send',text:'Change your caption endings to a send line, like \u201cSend this to a friend who\u2019s on date three.\u201d',at:now-60000},
  {id:'mark',text:'Ask Mark at Soul Sense for two or three Collab Reels from your Dec 24 episode.',at:now-120000},
  {id:'bio',text:'Change your Instagram bio link to your free journal.',at:0}])};
  const {ctx,page,errs}=await open('brandi.html',seed);let t0=Date.now(),first=null;
  while(Date.now()-t0<11000){if(await flying(page)){first=Date.now()-t0;break;}await page.waitForTimeout(100);}
  ok(first!==null&&first>4000,'seeded list: the plane takes off after '+(first/1000).toFixed(1)+' s (expected 5 to 10)');
  const x1=await where(page);await page.waitForTimeout(1500);const x2=await where(page);ok(x1!==null&&x2!==null&&x2<x1-60,'it flies right to left ('+x1+' to '+x2+')');
  const text=await page.$eval('#plane .banner',b=>[...b.children].map(x=>x.textContent));console.log('     banner:',JSON.stringify(text));
  ok(text.length===3&&text[0]==='\u2713Set up a comment keyword'&&text[1]==='\u2713Change your caption endings to a send line'&&/^\u2713Ask Mark at Soul Sense .*\u2026$/.test(text[2]),'three newest items, first clauses, the long one cut short');
  const frames=[];const sc=await page.$eval('#scene',e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height*.42};});
  for(let i=0;i<8;i++){frames.push(await page.screenshot({clip:sc}));if(i===2)await page.screenshot({path:shot('plane-mid.png')});await page.waitForTimeout(1300);}
  // the frame sheet: eight strips, top to bottom
  const sheet=await page.evaluate(async(fr)=>{const imgs=await Promise.all(fr.map(b=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+b;})));const c=document.createElement('canvas');c.width=imgs[0].width;c.height=imgs.reduce((a,i)=>a+i.height+8,0);const g=c.getContext('2d');g.fillStyle='#0e1130';g.fillRect(0,0,c.width,c.height);let y=0;for(const i of imgs){g.drawImage(i,0,y);y+=i.height+8;}return c.toDataURL('image/png').split(',')[1];},frames.map(f=>f.toString('base64')));
  fs.writeFileSync(shot('plane-frames.png'),Buffer.from(sheet,'base64'));
  t0=Date.now();while(await flying(page)&&Date.now()-t0<25000)await page.waitForTimeout(200);ok(!(await flying(page)),'the flight ends in under 18 s more');
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
// 2. an empty list: nothing flies; ?plane flies stand-ins
{const {ctx,page,errs}=await open('brandi.html');await page.waitForTimeout(10500);ok(!(await flying(page)),'empty list: no plane in ten seconds');await ctx.close();
  const d=await open('brandi.html?plane');await d.page.waitForTimeout(1600);ok(await flying(d.page),'?plane: a flight at once');const t=await d.page.$eval('#plane .banner',b=>b.textContent);ok(/Nothing ticked off yet/.test(t),'with stand-in lines: '+JSON.stringify(t));
  ok(!errs.length&&!d.errs.length,'no console errors');await d.ctx.close();}
// 3. the real path: a star opens the plan, a task ticked in its frame lands on the list with the time, the frame closes, the plane flies it
{const {ctx,page,errs}=await open('brandi.html');
  const strokes=samples.find(s=>s.name.startsWith('star #0')).strokes;const all=strokes.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min(100/(x1-x0||1),120/(y1-y0||1),1);
  const r=await page.$eval('#scene',el=>{const b=el.getBoundingClientRect();return {x:b.left,y:b.top};});
  for(const s0 of strokes){const s=s0.map(p=>[10+(p[0]-x0)*k,10+(p[1]-y0)*k]);await page.mouse.move(r.x+s[0][0],r.y+s[0][1]);await page.mouse.down();for(const p of s)await page.mouse.move(r.x+p[0],r.y+p[1]);await page.mouse.up();}
  await page.waitForTimeout(2500);ok(await page.$eval('#showOv',o=>o.classList.contains('on')),'the star opens the plan');
  const fr=page.frames().find(f=>/brandi-show/.test(f.url()));await fr.waitForSelector('.tk');await page.waitForTimeout(500);
  ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('brandi-done-v1')||'[]').length===0),'the list starts empty');
  const before=Date.now();await fr.$eval('.tk',b=>b.click());await page.waitForTimeout(300);
  const L=await page.evaluate(()=>JSON.parse(localStorage.getItem('brandi-done-v1')||'[]'));console.log('     list:',JSON.stringify(L));
  ok(L.length===1&&L[0].id==='bio'&&L[0].at>=before-5&&L[0].at<=Date.now(),'ticking task 1 puts it on the list, with the time');
  await page.waitForTimeout(1500);ok(!(await flying(page)),'no flight while the plan is open');
  await page.click('#showX');let t0=Date.now(),took=null;while(Date.now()-t0<6000){if(await flying(page)){took=Date.now()-t0;break;}await page.waitForTimeout(100);}
  ok(took!==null,'the plane flies '+(took/1000).toFixed(1)+' s after the plan closes');
  const text=await page.$eval('#plane .banner',b=>b.textContent);ok(text==='\u2713Change your Instagram bio link to your free journal','with the task, from the unsealed plan: '+JSON.stringify(text));
  await page.screenshot({path:shot('plane-after-tick.png')});
  // un-tick (a second tap crosses it off): off the list
  await page.evaluate(()=>window.openShowOverlay());await page.waitForTimeout(1500);const fr2=page.frames().find(f=>/brandi-show/.test(f.url()));await fr2.waitForSelector('.tk');await fr2.$eval('.tk',b=>b.click());await page.waitForTimeout(300);
  ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('brandi-done-v1')||'[]').length===0),'crossing it off takes it off the list');
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
await br.close();console.log(fails?fails+' FAILED':'all good');process.exit(fails?1:0);
