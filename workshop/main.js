/* The workshop pane: the bench of five toys, the full-pane demo frame around whichever toy is open, the review tools
   (restart, skip, difficulty, timer, notes), swipe and arrows between toys, deep links, and close back to the calendar.
   Toys register themselves in WS.toys (see shared.js); their scripts are listed in workshop.html. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const EMBED=new URLSearchParams(location.search).has('embed');
if(EMBED)document.documentElement.classList.add('embed'); /* the calendar's own close button sits over the frame's top right corner */
const META=[
 {id:'weave',name:'The Weave',pitch:'Gold threads hide them. Slide the comb and they dance.',
  idea:'The dancers are hidden in a panel of fine vertical gold threads. A slatted comb reveals them, and sliding the comb makes them dance. Your hand drives the dance.',
  solve:'Drag the comb onto the panel and turn it square (tap it for one notch, or twist with two fingers). Once it is square, slide it sideways and run the dance through about two loops. The slats part and the release begins.',
  judge:['Does the first glimpse land as magic?','Is "my finger is making them dance" obvious?','Catch: needs clean silhouettes of the two of you.'],
  found:'The moiré is real and the first square glimpse lands; the finger driving the dance is immediate. The uncovered panel is a shape in the weave, not fully hidden. The comb is deliberately heavy, which can read as lag at first. A comb only half on the panel never snaps square. Needs clean silhouettes of you two.'},
 {id:'turner',name:'The Wonder-Turner',pitch:'One of you on each side. Spin it fast and you become a pair.',
  idea:'A thaumatrope. One dancer on each side of a medallion. Spin it fast enough and the two become one couple.',
  solve:'Flick the medallion to spin it. Tap it once for a slow flip to find the back. Spin it fast: the faces fuse. They reach past each other at first: turn the rim (drag around it, or tap the rim for one notch) and spin again until their hands meet.',
  judge:['Most meaning, least challenge.','Does adjust-and-spin feel like play or like fuss?'],
  found:'It reads well and carries the most meaning. The fusion is a rendering choice, since no phone spin reaches the eye\'s real fusion rate. The register rim is mild fuss: on medium one tap fixes it, on coy you have to read the jewel. A slow, cautious flicker can sit in the flicker stage and think it is broken.'},
 {id:'angle',name:'The Right Angle',pitch:'Scattered stars. Turn the sky until they are two people.',
  idea:'Stars that look scattered are the dancers seen from the wrong side. Turn the sky to the one viewpoint where they line up.',
  solve:'Drag to turn the sky. The gold stars warm as the angle nears true; inside tolerance the sky eases into place, threads draw joint to joint, and the constellation takes a dance step.',
  judge:['Best pure puzzle.','Are the first five seconds clear?','Does the snap feel earned?'],
  found:'The best pure puzzle, with the clearest hot and cold. The dip pose as 22 dots reads as a shape with people in it, not instantly two people; a standing pose would read faster. Nothing says drag in the first seconds beyond the sway. Medium is the sweet spot; coy\'s two axes are fiddly on a phone.'},
 {id:'snowflake',name:'Snowflake',pitch:'The dance is already playing, folded into a snowflake. Unfold it.',
  idea:'The dance plays from the start, folded by mirrors into a six-fold snowflake. Turning the ring folds the mirrors away until the picture is whole.',
  solve:'Drag around the ring. One direction removes mirrors (12, 6, 2, then 1) and the chime falls; the other adds them, up to 24, and the chime rises. At one segment the ring falls away and the picture is whole. The video never restarted.',
  judge:['Most beautiful.','Is one decision (which way) enough puzzle?','Catch: needs bright, colorful footage.'],
  found:'The most beautiful with real footage and the least puzzle: one wrong notch tells you the direction, then it is a slider. With the stand-in it is thin lines in a glow. The 2 step shows two Johns before the couple appears at 1. The drift is subtle, so it can look static at a glance.'},
 {id:'still',name:'Hold Still',pitch:'The stars run from your finger. Stop, and they come to you.',
  idea:'The stars flee from a moving finger. They only come close when you stop. The puzzle is solved by not trying.',
  solve:'Rest a finger and hold still. The stars gather into the two dancers. Lift your finger and they begin to dance.',
  judge:['Strongest aha, weakest link to dancing.','Do people find it without the hint?','Does the wait feel calm or dead?'],
  found:'The strongest aha. The first ten seconds give no reason to stop moving, so discovery leans on the shh hint or on giving up, and the 45 second self-gather will carry a fair share of real people. The link to dancing only appears at the lift. On a desktop there is nothing to lift, so a click releases.'},
 {id:'mail',name:'Sky mail',aside:true,pitch:'Notes from everyone who played.',
  idea:'Every note a player sends after a solve, flown across the sky: a biplane tows one, a sleigh the next, a balloon carries the one after. Tap the sky to send the next one up.',
  solve:'Nothing to solve. The notes come from the leave a note button after a release; John adds each one to workshop/notes.json.',
  judge:['Does seeing other people\'s notes make the card feel shared?'],found:'Built after the toys. With no notes yet it shows the empty sky; add ?demo to the page address to see three sample notes fly.'}];
/* notes to John: a phone number here (international form, like +15551234567) opens Messages with the note written out;
   empty, the note goes through the share sheet, or the clipboard where there is none */
const NOTE_TO='';
const TOYS=META.filter(m=>!m.aside).length; /* the first TOYS entries are the toys; asides come after and sit outside prev/next */
const DIFFS=['gentle','medium','coy'];
let cur=-1,stage=null,inst=null,release=null,difficulty='medium',timerId=null,solvedIn=null;
/* ---------- sky ---------- */
(function(){const c=$('#sky'),x=c.getContext('2d');let W=0,H=0;const stars=[];function size(){W=c.width=innerWidth;H=c.height=innerHeight;if(!stars.length)for(let i=0;i<110;i++)stars.push({x:Math.random(),y:Math.random(),r:Math.random()*1.3+.3,p:Math.random()*6,s:Math.random()*.8+.4});}
  size();addEventListener('resize',size);const reduced=WS.reduced;
  (function draw(ts){const t=ts/1000;x.clearRect(0,0,W,H);for(const s of stars){x.globalAlpha=reduced?.6:.35+.45*Math.sin(t*s.s*1.3+s.p);x.fillStyle='#fff';x.beginPath();x.arc(s.x*W,s.y*H,s.r,0,7);x.fill();}x.globalAlpha=1;if(!document.body.classList.contains('in-demo')||reduced)requestAnimationFrame(draw);else setTimeout(()=>requestAnimationFrame(draw),500);})(0);})();
/* ---------- bench ---------- */
const tiles=$('#tiles');
META.forEach((m,i)=>{if(m.aside)return;const b=document.createElement('button');b.className='tile';b.type='button';b.innerHTML='<span class="leaf"><canvas aria-hidden="true"></canvas><span class="n">'+(i+1)+'</span><span class="t hand">'+m.name+'</span><span class="p">'+m.pitch+'</span></span>';b.addEventListener('click',()=>openToy(i));tiles.appendChild(b);m.tile=b;});
/* tile previews: each toy may draw its own; otherwise the dancers */
function paintTiles(){META.forEach((m,i)=>{if(!m.tile)return;const cv=m.tile.querySelector('canvas');const r=cv.getBoundingClientRect();if(r.width<2)return;const dpr=Math.min(2,devicePixelRatio||1);cv.width=r.width*dpr;cv.height=r.height*dpr;const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
  const mod=WS.byId[m.id];try{if(mod&&mod.preview)mod.preview(x,r.width,r.height);else{x.globalAlpha=.35;WS.Dancers.draw(x,i*1.7,{x:0,y:r.height*.04,w:r.width,h:r.height*.55},{lineWidth:2.2,colors:{john:'#fff',brandi:'#fff'},face:false});}}catch(e){console.error(e);}});}
addEventListener('load',paintTiles);addEventListener('resize',()=>{if(cur<0)paintTiles();});if(document.fonts)document.fonts.ready.then(paintTiles);
/* ---------- demo ---------- */
const demo=$('#demo'),stageEl=$('#stage');
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function tickTimer(){if(!stage||META[cur].aside)return;const el=$('#demoTime');if(solvedIn!=null){el.textContent='solved in '+fmt(solvedIn);el.classList.add('solved');}else{el.textContent=fmt(stage.elapsed());el.classList.remove('solved');}}
function openToy(i,viaHash){if(i<0||i>=META.length)return;closeToy(true);cur=i;const m=META[i];
  document.body.classList.add('in-demo');document.body.classList.toggle('aside',!!m.aside);demo.classList.add('on');demo.setAttribute('aria-hidden','false');requestAnimationFrame(()=>demo.classList.add('vis'));
  $('#demoName').textContent=m.name;$('#notesBody').innerHTML='<h3>'+m.name+'</h3><h4>The idea</h4><p>'+m.idea+'</p><h4>The intended solve</h4><p>'+m.solve+'</p><h4>Judge</h4><ul>'+m.judge.map(q=>'<li>'+q+'</li>').join('')+'</ul><h4>What Claude found</h4><p>'+m.found+'</p><h4>Difficulty</h4><p>'+(WS.byId[m.id]&&WS.byId[m.id].difficultyNote||'gentle, medium and coy change how far off the start is and how forgiving the solve.')+'</p>';
  if(!viaHash)try{history.replaceState(null,'','#'+m.id);}catch(e){}
  mount();}
function mount(){if(inst)unmount();solvedIn=null;$('#infoBtn').classList.remove('glow');$('#skipBtn').disabled=false;stageEl.innerHTML='';stage=WS.Stage(stageEl);const m=META[cur],mod=WS.byId[m.id];
  const api={difficulty,sound:WS.sound,hint:(t,ms)=>stage.hint(t,ms),
    /* the toy is solved: freeze the clock and hand over to the shared release */
    solved(o){if(solvedIn!=null)return;stage.solvedAt=performance.now();solvedIn=stage.elapsed();tickTimer();$('#skipBtn').disabled=true;WS.sound.chime();stage.after(9000,()=>$('#infoBtn').classList.add('glow'));
      const run=()=>{if(release)release.stop();release=WS.Release.play(stage,Object.assign({onReplay:run,onNote:openNote},o||{}));};run();}};
  if(!mod){stage.ctx.fillStyle=WS.NIGHT;stage.ctx.fillRect(0,0,stage.W,stage.H);stage.hint('not built yet');inst=null;return;}
  try{inst=mod.mount(stage,api)||{};}catch(e){console.error(e);stage.hint('it broke; restart');inst={};}
  clearInterval(timerId);timerId=setInterval(tickTimer,500);tickTimer();}
function unmount(){if(release){release.stop();release=null;}if(inst&&inst.destroy)try{inst.destroy();}catch(e){console.error(e);}inst=null;if(stage){stage.destroy();stage=null;}clearInterval(timerId);timerId=null;stageEl.innerHTML='';}
function closeToy(keepOpen){unmount();$('#notes').classList.remove('on');$('#note').classList.remove('on');document.body.classList.remove('aside');$('#infoBtn').classList.remove('glow');if(keepOpen)return;cur=-1;touched=false;document.body.classList.remove('in-demo');demo.classList.remove('vis');setTimeout(()=>{if(cur<0){demo.classList.remove('on');demo.setAttribute('aria-hidden','true');}},300);try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}paintTiles();}
$('#backBtn').addEventListener('click',()=>closeToy());
function step(d){if(cur>=TOYS){openToy(d>0?0:TOYS-1);return;}openToy((cur+d+TOYS)%TOYS);}
$('#prevBtn').addEventListener('click',()=>step(-1));
$('#nextBtn').addEventListener('click',()=>step(1));
$('#mailBtn').addEventListener('click',()=>openToy(META.findIndex(m=>m.id==='mail')));
$('#restartBtn').addEventListener('click',()=>{if(cur>=0)mount();});
$('#skipBtn').addEventListener('click',()=>{if(inst&&inst.solve)try{inst.solve();}catch(e){console.error(e);}});
$('#diff').addEventListener('click',e=>{const b=e.target.closest('button[data-d]');if(!b)return;difficulty=b.dataset.d;for(const x of $('#diff').children)x.classList.toggle('on',x===b);if(cur>=0)mount();});
$('#infoBtn').addEventListener('click',()=>{$('#notes').classList.toggle('on');$('#infoBtn').classList.remove('glow');});$('#notesX').addEventListener('click',()=>$('#notes').classList.remove('on'));
/* swipe on the name bar moves between toys; the stage keeps every gesture for the toy */
(function(){const bar=$('#chrome');let x0=null;bar.addEventListener('pointerdown',e=>{x0=e.clientX;});bar.addEventListener('pointerup',e=>{if(x0==null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>70)step(dx<0?1:-1);});})();
/* ---------- close, keys, routes ---------- */
function closeWorkshop(){closeToy(true);if(EMBED&&parent!==window){try{parent.postMessage({brandiShow:'close'},location.origin);return;}catch(_){}}location.href='brandi.html';}
$('#closeX').addEventListener('click',closeWorkshop);
addEventListener('keydown',e=>{if(e.key==='Escape'){if(cur>=0)closeToy();else closeWorkshop();}else if(cur>=0&&e.key==='ArrowRight')step(1);else if(cur>=0&&e.key==='ArrowLeft')step(-1);});
/* ---------- leave a note: the player writes it, their phone sends it to John ---------- */
const WHO_KEY='workshop-note-who';
function openNote(){if(cur<0)return;const m=META[cur];$('#noteSub').textContent='You solved '+m.name+(solvedIn!=null?' in '+fmt(solvedIn):'')+'. Say hello: it flies across the sky mail with everyone else\'s.';
  try{$('#noteWho').value=$('#noteWho').value||localStorage.getItem(WHO_KEY)||'';}catch(e){}
  $('#noteFoot').textContent=NOTE_TO?'This opens your messages with the note written out. John puts every note up in the sky.':(navigator.share?'This hands the note to your share sheet; send it to John and he puts it up in the sky.':'This copies the note; text it to John and he puts it up in the sky.');
  $('#noteSend').disabled=false;$('#noteSend').textContent='Send it to John';$('#note').classList.add('on');$('#note').setAttribute('aria-hidden','false');setTimeout(()=>{(($('#noteWho').value?$('#noteText'):$('#noteWho'))).focus();},350);}
function closeNote(){$('#note').classList.remove('on');$('#note').setAttribute('aria-hidden','true');}
function noteBody(){const who=$('#noteWho').value.trim()||'Someone',text=$('#noteText').value.trim(),m=META[cur];return who+' solved '+m.name+(solvedIn!=null?' in '+fmt(solvedIn):'')+' and say: '+text;}
async function sendNote(){const text=$('#noteText').value.trim();if(!text){$('#noteText').focus();WS.toast('write a word or two first');return;}
  try{localStorage.setItem(WHO_KEY,$('#noteWho').value.trim());}catch(e){}
  const body=noteBody();const btn=$('#noteSend');
  if(NOTE_TO){const a=document.createElement('a');a.href='sms:'+NOTE_TO+'?&body='+encodeURIComponent(body);a.target='_top';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();btn.textContent='Sent? Close this and play on';WS.toast('off it goes');return;}
  if(navigator.share){try{await navigator.share({text:body});btn.textContent='Sent. Thank you!';btn.disabled=true;WS.toast('off it goes');return;}catch(e){if(e&&e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(body);btn.textContent='Copied. Text it to John';WS.toast('copied to your clipboard');}catch(e){WS.toast('could not copy; long-press the note to copy it');}}
$('#noteX').addEventListener('click',closeNote);$('#noteSend').addEventListener('click',sendNote);
window.__noteBody=noteBody;
function route(){const id=location.hash.replace('#','');const i=META.findIndex(m=>m.id===id);if(i>=0&&i!==cur)openToy(i,true);}
addEventListener('hashchange',route);
addEventListener('load',()=>{route();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cur>=0&&inst&&inst.pause)try{inst.pause();}catch(e){}});
/* A reload for a newer version waits while a toy is in play, but only once the player has touched it: a toy opened from
   a saved copy of the page is still swapped for the new one (the address brings the same toy back). And the check for
   a newer version runs as the page opens, not seconds later, so nobody plays an old toy through to an old ending. */
let touched=false;addEventListener('pointerdown',()=>{if(cur>=0)touched=true;},true);
window.selfUpdateHold=()=>cur>=0&&touched;
addEventListener('load',()=>{try{if(window.SelfUpdate)window.SelfUpdate.check();}catch(e){}});
window.Workshop={open:openToy,close:closeToy,openNote,get stage(){return stage;},get inst(){return inst;},META};
})();
