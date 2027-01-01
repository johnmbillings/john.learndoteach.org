// The sound run: the same scripted solve in real time, recording what the page's own audio plays (chimes, the tone, the music box).
// node aud.mjs <base> <dir>: writes <dir>/page.webm and <dir>/aud.json. Run by make.mjs.
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;import fs from 'node:fs';import {plan,finger} from './gest.mjs';
const BASE=process.argv[2]||'http://127.0.0.1:8777/',DIR=process.argv[3],PAGE=process.env.CARD_PAGE||'john_brandi_christmas_card_puzzle.html';const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.route('**/self-update.js*',r=>r.abort());
await page.addInitScript(()=>{const C=window.AudioContext||window.webkitAudioContext,oc=AudioNode.prototype.connect;window.__rec={chunks:[],t0:null,mr:null};
  function setup(c){const md=c.createMediaStreamDestination();c.__tap=md;const o=c.createOscillator(),g=c.createGain();g.gain.value=0;oc.call(o,g);oc.call(g,md);o.start();
    const mr=new MediaRecorder(md.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:256000});mr.ondataavailable=e=>{if(e.data.size)window.__rec.chunks.push(e.data);};mr.onstart=()=>{window.__rec.t0=performance.now();};mr.start();window.__rec.mr=mr;}
  const F=function(...a){const c=new C(...a);setup(c);return c;};F.prototype=C.prototype;window.AudioContext=F;window.webkitAudioContext=F;
  AudioNode.prototype.connect=function(dest,...r){const out=oc.call(this,dest,...r);try{if(dest instanceof AudioDestinationNode&&dest.context.__tap)oc.call(this,dest.context.__tap);}catch(e){}return out;};});
await page.goto(BASE+PAGE);await page.waitForTimeout(2500);
const info=await page.evaluate(()=>{const b=document.querySelector('.stage button').getBoundingClientRect();return {yaw:CardPuzzle.stage.debug.yaw(),btn:{x:b.left+b.width/2,y:b.top+b.height/2}};});const dir=Math.sign(info.yaw)||1,P=plan(dir,360,info.btn);
await page.evaluate(()=>{const E=window.__ev={t0:performance.now()};if(!window.WS_NO_CARD){const v=WS.cardVideo().v;v.addEventListener('playing',()=>{if(WS.cardVideo().live&&E.videoStart==null)E.videoStart=performance.now()-E.t0;});}
  const id=setInterval(()=>{const now=performance.now()-E.t0;if(!CardPuzzle.solved){const s=CardPuzzle.stage.debug.state();if(E[s]==null)E[s]=now;}else if(E.released==null)E.released=now;
    if(E.again==null&&(window.WS_NO_CARD?!!(CardPuzzle.release&&CardPuzzle.release.done):[...document.querySelectorAll('.stage button')].some(b=>b.textContent==='again'))){E.again=now;clearInterval(id);}},5);});
const n0=Date.now();let wasDown=false,curG=null,end=null;
for(;;){const t=(Date.now()-n0)/1000,F=finger(P,t);
  if(F.g&&F.g!==curG){curG=F.g;if(F.g.kind==='drag'&&F.g.dx==null){const yaw=await page.evaluate(()=>CardPuzzle.stage.debug.yaw());F.g.dx=(yaw-dir*1.2)*Math.PI/180/.0075;}}
  if(F.g){if(F.down&&!wasDown){await page.mouse.move(F.x,F.y);await page.mouse.down();wasDown=true;}else if(F.down){await page.mouse.move(F.x,F.y);}else if(wasDown){await page.mouse.up();wasDown=false;}}
  if(t>9&&end==null){const a=await page.evaluate(()=>window.__ev.again);if(a!=null)end=t+3.2;await page.waitForTimeout(200);}else await page.waitForTimeout(12);
  if(end!=null&&t>=end)break;if(t>120){console.log('timeout');break;}}
const out=await page.evaluate(async()=>{const R=window.__rec;await new Promise(r=>{R.mr.onstop=r;R.mr.stop();});const blob=new Blob(R.chunks,{type:'audio/webm'});const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));
  return {b64:btoa(s),recStart:(R.t0-window.__ev.t0)/1000,ev:window.__ev,vmuted:window.WS_NO_CARD?null:WS.cardVideo().v.muted};});
fs.writeFileSync(DIR+'/page.webm',Buffer.from(out.b64,'base64'));const ev={};for(const k in out.ev)if(k!=='t0')ev[k]=+(out.ev[k]/1000).toFixed(3);
fs.writeFileSync(DIR+'/aud.json',JSON.stringify({recStart:+out.recStart.toFixed(3),events:ev,errors:errs},null,1));console.log(JSON.stringify({recStart:out.recStart,ev,errs}));await br.close();
