// The picture run: the card page on a stepped clock (60 steps a second, every second one saved), 1080x1920.
// CARD_PAGE names the page (default the Christmas card); a page that sets WS_NO_CARD (the New Year's card) has no video, and the run ends once its ending says it is done.
// node rec.mjs <base> <dir> [photo.jpg]: reads <dir>/vsrc (the video's frames, 30 a second), writes <dir>/frames and <dir>/frames.json. Run by make.mjs.
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch(e){pw=require('/opt/node-tools/node_modules/playwright');}const {chromium}=pw;import fs from 'node:fs';import {plan,finger,STEP} from './gest.mjs';
const BASE=process.argv[2]||'http://127.0.0.1:8777/',DIR=process.argv[3],PHOTO=process.argv[4]||'',OUT=DIR+'/frames',VS=DIR+'/vsrc',MAXT=110,PAGE=process.env.CARD_PAGE||'john_brandi_christmas_card_puzzle.html';fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:360,height:640},deviceScaleFactor:3});const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text().slice(0,200));});
await page.route('**/self-update.js*',r=>r.abort());
const NV=fs.existsSync(VS)?fs.readdirSync(VS).length:0;await page.route('**/__vf/*',r=>{const f=VS+'/'+r.request().url().split('/').pop();r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(f)});});
if(PHOTO)await page.route('**/media/card/us.jpg*',r=>r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(PHOTO)}));
await page.route('**/workshop/shared.js*',async r=>{const res=await r.fetch();let body=await res.text();if(!body.includes('opts.maxDpr||2'))throw new Error('dpr cap not found');r.fulfill({response:res,body:body.replace('opts.maxDpr||2','opts.maxDpr||3')});});
await page.addInitScript(()=>{ /* one clock for timers, frames and performance.now: it follows real time until it is frozen, then moves only when stepped */
  const R={now:performance.now.bind(performance),raf:requestAnimationFrame.bind(window),st:setTimeout.bind(window)};window.__R=R;let T=R.now(),live=true,seq=1;const d0=Date.now()-T,timers=new Map();let rafs=new Map();
  performance.now=()=>live?R.now():T;Date.now=()=>Math.round(d0+(live?R.now():T));
  window.setTimeout=(fn,ms,...a)=>{const id=seq++;timers.set(id,{at:performance.now()+(+ms||0),fn,a});return id;};window.clearTimeout=id=>{timers.delete(id);};
  window.setInterval=(fn,ms,...a)=>{const id=seq++;timers.set(id,{at:performance.now()+(+ms||0),fn,a,every:Math.max(1,+ms||0)});return id;};window.clearInterval=id=>{timers.delete(id);};
  window.requestAnimationFrame=fn=>{const id=seq++;rafs.set(id,fn);return id;};window.cancelAnimationFrame=id=>{rafs.delete(id);};
  function run(now){for(let guard=0;guard<10000;guard++){let best=null,bid=0;for(const [id,t] of timers)if(t.at<=now&&(!best||t.at<best.at)){best=t;bid=id;}if(!best)break;if(best.every)best.at+=best.every;else timers.delete(bid);try{typeof best.fn==='function'&&best.fn(...best.a);}catch(e){console.error(e);}}
    const q=rafs;rafs=new Map();for(const fn of q.values())try{fn(now);}catch(e){console.error(e);}}
  const pump=()=>{if(!live)return;T=R.now();run(T);R.raf(pump);};R.raf(pump);
  window.__freeze=()=>{live=false;T=R.now();return T;};window.__tick=ms=>{T+=ms;run(T);return T;};window.__T=()=>T;
  window.__anim=ms=>{for(const a of document.getAnimations()){if(!a.__v){a.__v=true;a.pause();}const end=a.effect&&a.effect.getComputedTiming().endTime;a.currentTime=(+a.currentTime||0)+ms;if(end!=null&&a.currentTime>=end)try{a.finish();}catch(e){}}};});
await page.goto(BASE+PAGE);await page.waitForTimeout(2500);
const info=await page.evaluate(async NV=>{const R=window.__R;if(window.WS_NO_CARD){window.__vid=null;}else{const cv=WS.cardVideo(),v=cv.v;
  if(v.readyState<4)await new Promise(r=>{v.addEventListener('canplaythrough',r,{once:true});v.load();});
  /* the card video on the stepped clock: it never really plays; each saved frame seeks it to where it would be */
  const S=window.__vid={playing:false,t:0,at:0,ended:false,startT:null,dur:v.duration};const cur=()=>{if(!S.playing)return S.t;const t=(performance.now()-S.at)/1000;if(t>=S.dur){S.playing=false;S.ended=true;S.t=S.dur;return S.dur;}return t;};
  v.play=()=>{if(S.ended){S.t=0;S.ended=false;}S.at=performance.now()-S.t*1000;S.playing=true;if(cv.live&&S.startT==null)S.startT=performance.now();return Promise.resolve();};v.pause=()=>{S.t=cur();S.playing=false;};
  Object.defineProperty(v,'paused',{get:()=>{cur();return !S.playing;}});Object.defineProperty(v,'ended',{get:()=>{cur();return S.ended;}});Object.defineProperty(v,'currentTime',{get:cur,set:x=>{S.t=+x;S.at=performance.now()-S.t*1000;S.ended=false;}});
  /* a paused video does not show the frame it is seeked to here, so its pictures come from files: frame n of the video at 30 a second */
  const di=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(src,...a){return di.call(this,src===v&&window.__vimg?window.__vimg:src,...a);};
  window.__seek=async t=>{const n=Math.max(1,Math.min(NV,Math.floor(t*30+1e-6)+1));if(window.__vn===n)return;const im=new Image();im.src='/__vf/v-'+String(n).padStart(5,'0')+'.jpg';await im.decode();window.__vimg=im;window.__vn=n;};
  await window.__seek(0);}
  const d=document.createElement('div');d.id='__dot';d.style.cssText='position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.26);border:2px solid rgba(255,255,255,.8);box-shadow:0 0 16px rgba(255,255,255,.35);pointer-events:none;z-index:99;opacity:0';document.body.appendChild(d);
  const b=document.querySelector('.stage button').getBoundingClientRect();return {yaw:CardPuzzle.stage.debug.yaw(),btn:{x:b.left+b.width/2,y:b.top+b.height/2},dur:window.__vid?window.__vid.dur:0,dpr:CardPuzzle.stage.dpr,cw:CardPuzzle.stage.canvas.width,ch:CardPuzzle.stage.canvas.height,font:document.fonts.check('700 40px Caveat'),photo:window.WS_NO_CARD?null:WS.cardPhoto().ok,photoW:window.WS_NO_CARD?0:WS.cardPhoto().img.naturalWidth};},NV);
console.log('ready',JSON.stringify(info));const dir=Math.sign(info.yaw)||1,P=plan(dir,360,info.btn);
await page.evaluate(()=>window.__freeze());
const meta={fps:30,events:{}};let t=0,n=0,f=0,wasDown=false,curG=null,endAt=null,lastState='';const t0=Date.now();
while(t<MAXT){const F=finger(P,t);
  if(F.g&&F.g!==curG){curG=F.g;if(F.g.kind==='drag'&&F.g.dx==null){const yaw=await page.evaluate(()=>CardPuzzle.stage.debug.yaw());F.g.dx=(yaw-dir*1.2)*Math.PI/180/.0075;meta.events['last drag from yaw']=yaw;}}
  if(F.g){if(F.down&&!wasDown){await page.mouse.move(F.x,F.y);await page.mouse.down();wasDown=true;}else if(F.down){await page.mouse.move(F.x,F.y);}else if(wasDown){await page.mouse.up();wasDown=false;}}
  const cap=n%2===1;
  const st=await page.evaluate(async([ms,cap,F])=>{const S=window.__vid;if(cap&&S&&S.playing)await window.__seek((window.__T()+ms-S.at)/1000);
    const d=document.getElementById('__dot');d.style.opacity=F.show*.95;d.style.transform='translate('+F.x+'px,'+F.y+'px) scale('+(F.down?.82:1)+')';
    window.__tick(ms);window.__anim(ms);const solved=CardPuzzle.solved;if(solved&&!window.__hid){window.__hid=1;const s=document.createElement('style');s.textContent='.stage .tapsound{visibility:hidden!important}';document.head.appendChild(s);}
    return {state:solved?'released':CardPuzzle.stage.debug.state(),again:window.WS_NO_CARD?!!(CardPuzzle.release&&CardPuzzle.release.done):[...document.querySelectorAll('.stage button')].some(b=>b.textContent==='again'),vstart:S?S.startT:null,vt:!S?0:S.playing?+((window.__T()-S.at)/1000).toFixed(2):S.t,yaw:solved?0:+CardPuzzle.stage.debug.yaw().toFixed(1)};},[STEP,cap,{show:F.show,x:F.x,y:F.y,down:F.down}]);
  t+=STEP/1000;n++;
  if(st.state!==lastState){meta.events[st.state]=+t.toFixed(3);lastState=st.state;console.log('  t',t.toFixed(2),st.state,'yaw',st.yaw);}
  if(st.vstart!=null&&meta.events.videoStart==null){meta.events.videoStart=+t.toFixed(3);console.log('  t',t.toFixed(2),'video starts');}
  if(st.again&&endAt==null){endAt=t+2.6;meta.events.again=+t.toFixed(3);console.log('  t',t.toFixed(2),'again');}
  if(cap){await page.screenshot({path:`${OUT}/f-${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:95});f++;if(f%150===0)console.log('  frame',f,'t',t.toFixed(1),'video',st.vt,'real s',((Date.now()-t0)/1000).toFixed(0));}
  if(endAt!=null&&t>=endAt)break;}
meta.frames=f;meta.duration=f/30;meta.errors=errs;fs.writeFileSync(OUT+'.json',JSON.stringify(meta,null,1));console.log('done',JSON.stringify(meta));await br.close();
