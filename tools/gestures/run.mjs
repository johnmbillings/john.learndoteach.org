// Gesture regression in a real browser: node tools/gestures/run.mjs [http://host:port/]
// Serves nothing itself; start a static server at the repo root first (python3 -m http.server 8777).
// Loads brandi.html, feeds every sample in samples.mjs (and recorded.json, if present) to the page's own
// recognizers at phone size, and checks that each one is read as intended: star, heart, enso, B, flick or nothing.
import {createRequire} from 'node:module';import {readFileSync,existsSync} from 'node:fs';import {samples} from './samples.mjs';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}
const base=process.argv[2]||'http://127.0.0.1:8777/';
const all=samples.slice();const rec=new URL('./recorded.json',import.meta.url);if(existsSync(rec))all.push(...JSON.parse(readFileSync(rec,'utf8')));
const br=await pw.chromium.launch();const page=await (await br.newContext({viewport:{width:390,height:844}})).newPage();
await page.goto(base+'brandi.html?day=7');await page.waitForFunction(()=>window.__isStar&&window.isLetterB);
function fit(strokes,H){const a=strokes.flat();const xs=a.map(p=>p[0]),ys=a.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const sc=H/Math.max(x1-x0,y1-y0,1);return strokes.map(s=>s.map(p=>[20+(p[0]-x0)*sc,20+(p[1]-y0)*sc]));}
let bad=0,n=0;
for(const s of all)for(const H of [90,140,200]){const ss=fit(s.strokes,H);n++;
  const got=await page.evaluate(ss=>{const last=ss[ss.length-1];const one=ss.length===1;
    if(one&&last.length>18&&window.__isStar(last))return 'star';if(one&&last.length>25&&window.__isHeart(last))return 'heart';if(one&&last.length>25&&window.__isEnso(last)==='cw')return 'enso';
    if(window.isLetterB([last])||(ss.length===2&&window.isLetterB(ss)))return 'B';if(one&&last.length>3&&window.__isFlick(last))return 'flick';return 'none';},ss);
  if(got!==s.want){bad++;console.log(`MISMATCH ${s.name} @${H}px: wanted ${s.want}, got ${got}`);}}
console.log(`${n-bad}/${n} gesture checks as intended`);await br.close();process.exit(bad?1:0);
