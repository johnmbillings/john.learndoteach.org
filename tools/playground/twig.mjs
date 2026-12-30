// Twig's episode on brandi.html (the Playground): with ?twig it starts three seconds in; this saves a frame sheet of it (twenty frames,
// 0.35 s apart) to tools/playground/out/twig-frames.png, which git ignores, and checks that the dogs move and the console stays clean.
// node tools/playground/twig.mjs [base]   (a static server at the repo root on 127.0.0.1:8777 first)
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
const B=process.argv[2]||'http://127.0.0.1:8777/';const OUT=path.resolve('tools/playground/out');fs.mkdirSync(OUT,{recursive:true});
const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});const page=await ctx.newPage();
const errs=[];page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
await page.goto(B+'brandi.html?twig');await page.waitForTimeout(2600);
const sc=await page.$eval('#scene',e=>{const r=e.getBoundingClientRect();const k=r.width/360;return {x:r.left+140*k,y:r.top+150*k,width:140*k,height:76*k};});
const frames=[],tr=[];for(let i=0;i<20;i++){frames.push(await page.screenshot({clip:sc}));tr.push(await page.$eval('#twig',e=>e.getAttribute('transform')));await page.waitForTimeout(350);}
const sheet=await page.evaluate(async(fr)=>{const imgs=await Promise.all(fr.map(b=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+b;})));const w=imgs[0].width,h=imgs[0].height,cols=4,rows=Math.ceil(imgs.length/cols);const c=document.createElement('canvas');c.width=cols*(w+6);c.height=rows*(h+6);const g=c.getContext('2d');g.fillStyle='#0e1130';g.fillRect(0,0,c.width,c.height);imgs.forEach((im,i)=>g.drawImage(im,(i%cols)*(w+6),Math.floor(i/cols)*(h+6)));return c.toDataURL('image/png').split(',')[1];},frames.map(f=>f.toString('base64')));
fs.writeFileSync(path.join(OUT,'twig-frames.png'),Buffer.from(sheet,'base64'));
const faced=tr.filter(t=>/scale\(1\.000/.test(t)).length,reared=tr.filter(t=>/rotate\(-[3-5]\d/.test(t)).length;
console.log('frames facing her rear:',faced,'reared up:',reared);console.log(tr.join('\n'));
console.log('errors:',errs);await br.close();if(!faced||!reared||errs.length){console.log('FAILED');process.exit(1);}console.log('all good');
