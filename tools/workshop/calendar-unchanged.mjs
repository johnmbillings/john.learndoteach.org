// node tools/workshop/calendar-unchanged.mjs: brandi.html with the workshop never opened loads only what it loaded before plus advent/bgesture.js.
// With the workshop never opened, brandi.html must load only what it loaded before plus advent/bgesture.js, and behave as before.
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;
const B='http://127.0.0.1:8777/';const br=await chromium.launch();const page=await (await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
const reqs=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin===new URL(B).origin)reqs.push(u.pathname);});const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await page.goto(B+'brandi.html?day=7');await page.waitForTimeout(2500);
console.log('requests:',[...new Set(reqs)].sort());console.log('workshop requests:',reqs.filter(p=>/workshop|media/.test(p)));
console.log('doors',await page.$$eval('.door',d=>d.map(x=>x.className)));console.log('errors',errs);
await br.close();
