// New Year's Eve, the broadcast and the show, on brandi.html in a real browser: the booth with Dick Van Dyke and Kathie Lee
// speaks on the eve and reacts to Twig; a contact sheet of every midnight line drawing; a replay runs the last seconds (the ball,
// the count) into the show, whose fireworks resolve into drawings (frame strips); Jan 1 is the morning after with a replay
// button; no console errors. node tools/playground/booth.mjs [base]  (static server at the repo root on 127.0.0.1:8777 first;
// pictures land in tools/playground/out, which git ignores)
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
const B=process.argv[2]||'http://127.0.0.1:8777/';const OUT=path.resolve('tools/playground/out');fs.mkdirSync(OUT,{recursive:true});const shot=n=>path.join(OUT,n);
const br=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++;};
async function open(url){const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const page=await ctx.newPage();
  const errs=[];page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));await page.goto(B+url);await page.waitForTimeout(900);return {ctx,page,errs};}
const bubbles=page=>page.$$eval('#bubbles .bub',b=>b.map(x=>x.textContent));
const strip=async(page,frames,name,bg)=>{const data=await page.evaluate(async fr=>{const im=await Promise.all(fr.map(b=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+b;})));const c=document.createElement('canvas');c.width=im.length*(im[0].width+6);c.height=im[0].height;const g=c.getContext('2d');g.fillStyle='#0e1130';g.fillRect(0,0,c.width,c.height);im.forEach((i,k)=>g.drawImage(i,k*(i.width+6),0));return c.toDataURL('image/png').split(',')[1];},frames.map(f=>f.toString('base64')));fs.writeFileSync(shot(name),Buffer.from(data,'base64'));};
// 1. the eve: the booth is on and speaking; Twig's episode gets a reaction
{const {ctx,page,errs}=await open('brandi.html?nye=eve&in=900');await page.waitForTimeout(400);
  ok(await page.$eval('#booth',b=>!b.hidden),'the eve: the booth is on');ok((await page.$eval('#bLive',l=>l.textContent))==='LIVE','it says LIVE');
  let lines=[];for(let i=0;i<40&&lines.length<2;i++){await page.waitForTimeout(250);lines=await bubbles(page);}ok(lines.length>=1,'someone speaks: '+JSON.stringify(lines));
  ok((await page.$eval('#bTick',t=>t.textContent.length))>100,'the ticker has headlines');
  await page.screenshot({path:shot('booth-eve.png'),fullPage:false});
  await page.evaluate(()=>window.Playground.twig());await page.waitForTimeout(3000);lines=await bubbles(page);
  const TW=['And there he goes.','Twig! Not on air!','He\u2019s done it again, Kathie Lee.','She\u2019s looking back. She\u2019s stepping out.','And they pick up the rope like nothing happened.','Like nothing happened.','Is that\u2026','It is.','Every time.','It\u2019s a true story, Kathie Lee. You can\u2019t argue with a true story.'];
  ok(lines.some(l=>TW.includes(l)),'Twig climbs on and the booth reacts: '+JSON.stringify(lines));
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
// 2. a contact sheet of every line drawing, as its points
{const {ctx,page,errs}=await open('brandi.html?nye=eve&in=900');await page.waitForTimeout(1500);
  const data=await page.evaluate(async()=>{if(document.fonts)await document.fonts.ready;const names=window.Playground.show.drawings;const T=230,cols=6,rows=Math.ceil(names.length/cols);const c=document.createElement('canvas');c.width=cols*T;c.height=rows*T;const g=c.getContext('2d');g.fillStyle='#0e1130';g.fillRect(0,0,c.width,c.height);const counts={};
    names.forEach((n,i)=>{const D=window.Playground.show.build(n);counts[n]=D.pts.length;const x0=(i%cols)*T+T/2,y0=Math.floor(i/cols)*T+T/2,S=T*.82;for(const p of D.pts){g.fillStyle='hsl('+p.h+' '+p.s+'% '+p.l+'%)';g.globalAlpha=.25;g.beginPath();g.arc(x0+p.x*S,y0+p.y*S,4.2,0,7);g.fill();g.globalAlpha=1;g.beginPath();g.arc(x0+p.x*S,y0+p.y*S,1.6,0,7);g.fill();}
      g.fillStyle='#aaa7cc';g.font='12px sans-serif';g.textAlign='center';g.fillText(n+' \u00b7 '+D.pts.length,x0,y0+T/2-6);});return {png:c.toDataURL('image/png').split(',')[1],counts};});
  fs.writeFileSync(shot('drawings.png'),Buffer.from(data.png,'base64'));console.log('     points:',JSON.stringify(data.counts));
  ok(Object.values(data.counts).every(n=>n>=120),'every drawing has at least 120 points');ok(!errs.length,'no console errors');await ctx.close();}
// 3. a replay: the ball comes down, the count, midnight, and fireworks that become drawings
{const {ctx,page,errs}=await open('brandi.html?nye=replay&in=16');await page.waitForTimeout(300);
  ok((await page.$eval('#bLive',l=>l.textContent))==='REPLAY','a replay says REPLAY');ok(await page.$eval('#drop',d=>d.classList.contains('on')),'the ball is out in the last minute');
  const y1=await page.$eval('#ball',b=>+/translate\(110 ([\d.]+)/.exec(b.getAttribute('transform'))[1]);await page.waitForTimeout(3000);const y2=await page.$eval('#ball',b=>+/translate\(110 ([\d.]+)/.exec(b.getAttribute('transform'))[1]);ok(y2>y1+1,'the ball comes down ('+y1.toFixed(1)+' to '+y2.toFixed(1)+')');
  let seen=new Set();for(let i=0;i<80;i++){await page.waitForTimeout(250);const t=await page.$eval('#count',c=>c.textContent);if(t)seen.add(t);}ok(seen.has('5')&&seen.has('1')&&seen.has('2027'),'the ten count: '+[...seen].join(' '));
  await page.screenshot({path:shot('booth-count.png')});
  let g=0;for(let i=0;i<40&&!g;i++){await page.waitForTimeout(200);g=await page.evaluate(()=>window.Playground.show.groups.length);}ok(g>0,'a firework is becoming a drawing');
  const first=await page.evaluate(()=>window.Playground.show.groups[0]&&window.Playground.show.groups[0].name);ok(first==='year','the first is 2027: '+first);
  const sky={x:0,y:0,width:390,height:470};const fr=[];for(let i=0;i<9;i++){fr.push(await page.screenshot({clip:sky}));await page.waitForTimeout(520);}await strip(page,fr,'show-2027-strip.png');
  // wait for Twig (the fourth drawing) and take its strip too
  let names=[];for(let i=0;i<200;i++){await page.waitForTimeout(250);names=await page.evaluate(()=>window.Playground.show.groups.map(g=>g.name));if(names.includes('twig'))break;}ok(names.includes('twig'),'Twig comes out: '+JSON.stringify(names));
  const fr2=[];for(let i=0;i<9;i++){fr2.push(await page.screenshot({clip:sky}));await page.waitForTimeout(600);}await strip(page,fr2,'show-twig-strip.png');
  await page.screenshot({path:shot('booth-show.png')});const lines=await bubbles(page);ok(lines.length>0,'the booth is calling the show: '+JSON.stringify(lines));
  ok(await page.$eval('#sign #signBig',s=>s.textContent==='2027'),'the sign reads 2027');
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
// 4. Jan 1: the morning after, with a replay button that starts the countdown again
{const {ctx,page,errs}=await open('brandi.html?nye=day');await page.waitForTimeout(800);
  ok(await page.$eval('#booth',b=>!b.hidden),'Jan 1: the booth is on');ok((await page.$eval('#bTitle',t=>t.textContent))==='The morning after','it is the morning after');
  ok(await page.$eval('#nyeReplay',b=>!b.hidden),'the replay button shows');await page.screenshot({path:shot('booth-morning.png')});
  await page.$eval('#nyeReplay',b=>b.click());await page.waitForTimeout(1200);ok((await page.$eval('#bLive',l=>l.textContent))==='REPLAY','the button starts a replay');
  const big=await page.$eval('#signBig',s=>s.textContent);ok(/^00:01:1\d$/.test(big),'the sign counts down again: '+big);
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
// 5. an ordinary day: no booth (unless it is the eve or the day)
{const {ctx,page,errs}=await open('brandi.html');const eve=Date.now()>Date.parse('2026-12-31T06:00:00Z')&&Date.now()<Date.parse('2027-01-02T06:00:00Z');
  if(!eve)ok(await page.$eval('#booth',b=>b.hidden),'an ordinary day: no booth');else console.log('     (it is the eve or the day now; the ordinary-day check skipped)');ok(!errs.length,'no console errors');await ctx.close();}
// 6. nothing is said twice: the morning's banter, hurried, never repeats an exchange, and a reload remembers what was said
{const {ctx,page,errs}=await open('brandi.html?nye=day&fast&fresh');const heard=new Set();let dup=null;const firsts=[];
  const collect=async(ms,into)=>{const t0=Date.now();let last='';while(Date.now()-t0<ms){await page.waitForTimeout(200);const L=await bubbles(page);const f=L[0]||'';if(f&&f!==last){last=f;if(into.has(f))dup=f;into.add(f);firsts.push(f);}}};
  await collect(42000,heard);ok(heard.size>=8&&!dup,'hurried morning: '+heard.size+' exchanges, none twice'+(dup?' (twice: '+JSON.stringify(dup)+')':''));
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('booth-seen-v1')||'[]').length);ok(stored>=heard.size,'what was said is remembered ('+stored+' keys)');
  await page.goto(B+'brandi.html?nye=day&fast');await page.waitForTimeout(900);const again=new Set();await collect(16000,again);const old=[...again].filter(f=>heard.has(f));
  ok(again.size>=2&&!old.length,'after a reload, nothing heard before: '+JSON.stringify([...again]));
  const cal=await page.evaluate(()=>localStorage.getItem('advent-2026'));ok(cal===null,'the calendar\u2019s key untouched');
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));await ctx.close();}
await br.close();console.log(fails?fails+' FAILED':'all good');process.exit(fails?1:0);
