/* The eight puzzles behind the doors. Each: {title, intro, mount(el, api)} where api = {solved(), load(), save(obj), seed}. mount returns {destroy()} or nothing. */
(function(){
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function h(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
const P=window.PUZZLES=[];

/* ---------- 1. slide puzzle 3x3 ---------- */
P[0]={title:'Slide',intro:'Eight ornaments, one gap. Tap a tile next to the gap to slide it. Put them in order, 1 to 8, top left to bottom right.',
mount(el,api){
  const N=3;let tiles,gap;const saved=api.load();
  if(saved&&saved.t&&saved.t.length===9){tiles=saved.t;gap=tiles.indexOf(0);}
  else{tiles=[1,2,3,4,5,6,7,8,0];gap=8;const r=rng(api.seed);let last=-1;for(let i=0;i<120||isSolved();i++){const nb=neigh(gap).filter(x=>x!==last);const pick=nb[Math.floor(r()*nb.length)];last=gap;tiles[gap]=tiles[pick];tiles[pick]=0;gap=pick;}}
  function neigh(g){const r=Math.floor(g/N),c=g%N,out=[];if(r>0)out.push(g-N);if(r<N-1)out.push(g+N);if(c>0)out.push(g-1);if(c<N-1)out.push(g+1);return out;}
  function isSolved(){for(let i=0;i<8;i++)if(tiles[i]!==i+1)return false;return true;}
  const grid=h('div','pz-slide');el.appendChild(grid);
  const HUES=[350,20,45,95,160,200,250,290];
  function render(){grid.innerHTML='';tiles.forEach((v,i)=>{const d=h('div','pz-tile'+(v?'':' gap'));if(v){d.textContent=v;d.style.setProperty('--h',HUES[v-1]);d.addEventListener('click',()=>move(i));}grid.appendChild(d);});}
  function move(i){if(!neigh(gap).includes(i))return;tiles[gap]=tiles[i];tiles[i]=0;gap=i;render();api.save({t:tiles});if(isSolved())api.solved();}
  render();
}};

/* ---------- 2. lights 5x5 ---------- */
P[1]={title:'String lights',intro:'Half the lights on the string are out. Tapping a bulb flips that bulb and every neighbour it has: the ones above, below, left and right. A bulb on the edge has only three neighbours and a corner only two, so those taps flip fewer. Get every bulb glowing. The trick: work from the top row down. For every dark bulb, tap the bulb directly beneath it. That lights everything but the bottom row; then the bottom row tells you which top bulbs to tap first. Or just press nudge and tap whatever rings.',
mount(el,api){
  const N=5;let on;const saved=api.load();
  if(saved&&saved.on&&saved.on.length===25)on=saved.on;
  else{on=new Array(25).fill(1);const r=rng(api.seed);const picks=new Set();while(picks.size<9)picks.add(Math.floor(r()*25));for(const p of picks)flip(p);if(on.every(x=>x))flip(12);}
  function flip(i){const rr=Math.floor(i/N),c=i%N;[[0,0],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>{const r2=rr+dr,c2=c+dc;if(r2>=0&&r2<N&&c2>=0&&c2<N)on[r2*N+c2]^=1;});}
  const grid=h('div','pz-lights');el.appendChild(grid);const HUES=[0,40,60,120,200,280,320];
  /* a nudge: the shortest set of presses from here, by chasing the lights down from each of the 32 top-row choices */
  function solution(){let best=null;for(let top=0;top<32;top++){const s=on.slice(),press=[];const pr=i=>{press.push(i);const rr=Math.floor(i/N),c=i%N;[[0,0],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>{const r2=rr+dr,c2=c+dc;if(r2>=0&&r2<N&&c2>=0&&c2<N)s[r2*N+c2]^=1;});};
      for(let c=0;c<N;c++)if(top&(1<<c))pr(c);for(let r=1;r<N;r++)for(let c=0;c<N;c++)if(!s[(r-1)*N+c])pr(r*N+c);
      if(s.every(x=>x)&&(!best||press.length<best.length))best=press;}return best||[];}
  let nudge=-1,tickle=false,lastD=null;
  const tools=h('div','pz-ntools');const bT=h('button','pz-key','tickle');const bN=h('button','pz-key','nudge');bT.type=bN.type='button';
  bT.addEventListener('click',()=>{tickle=!tickle;lastD=null;bT.classList.toggle('on',tickle);say(tickle?'Tickle mode. Touch a bulb: nothing flips, it just tells you warmer or colder.':'');render();});
  bN.addEventListener('click',()=>{const sol=solution();nudge=sol.length?sol[0]:-1;render();});tools.appendChild(bT);tools.appendChild(bN);
  const note=h('p','pz-note','Stuck? Tickle lets you touch bulbs without flipping them: each one says warmer or colder, and hot means tap it for real. Nudge rings the one to tap. Tapping the same bulb twice undoes it.');
  const talk=h('p','pz-note pz-talk','');function say(t){talk.textContent=t;}
  function dist(i){const sol=solution();if(!sol.length)return 0;const r=Math.floor(i/N),c=i%N;return Math.min(...sol.map(j=>Math.abs(Math.floor(j/N)-r)+Math.abs(j%N-c)));}
  function tickled(i,d){const el=grid.children[i];el.classList.remove('tickled');void el.offsetWidth;el.classList.add('tickled');const dd=dist(i);let t;
    if(dd===0)t='Hot! This one. Flip tickle off and tap it for real.';else if(lastD===null)t=dd===1?'Warm.':dd===2?'Cool.':'Cold.';else if(dd<lastD)t='Warmer.';else if(dd>lastD)t='Colder.';else t='Same.';lastD=dd;say(t);}
  function render(){grid.innerHTML='';on.forEach((v,i)=>{const d=h('button','pz-bulb'+(v?' on':'')+(i===nudge?' nudge':''));d.type='button';d.style.setProperty('--h',HUES[(i%5*2+Math.floor(i/5)*3)%HUES.length]);d.addEventListener('click',()=>{if(tickle){tickled(i);return;}flip(i);lastD=null;if(nudge>=0){const sol=solution();nudge=sol.length?sol[0]:-1;}render();api.save({on});if(on.every(x=>x))api.solved();});grid.appendChild(d);});}
  render();el.appendChild(tools);el.appendChild(talk);el.appendChild(note);
}};

/* ---------- sudoku (3 and 6) ---------- */
function sudokuSolve(g,countOnly){/* g: array 81 (0 empty). returns solution count up to 2; fills g with first solution when !countOnly */
  const grid=g.slice();let count=0,first=null;
  function cands(i){const r=Math.floor(i/9),c=i%9,br=r-r%3,bc=c-c%3;let m=0;for(let k=0;k<9;k++){m|=1<<grid[r*9+k];m|=1<<grid[k*9+c];m|=1<<grid[(br+Math.floor(k/3))*9+bc+k%3];}const out=[];for(let v=1;v<=9;v++)if(!(m&(1<<v)))out.push(v);return out;}
  function rec(){let best=-1,bc=null;for(let i=0;i<81;i++){if(grid[i])continue;const cs=cands(i);if(!cs.length)return;if(!bc||cs.length<bc.length){best=i;bc=cs;if(cs.length===1)break;}}
    if(best<0){count++;if(!first)first=grid.slice();return;}
    for(const v of bc){grid[best]=v;rec();if(count>=2)return;}grid[best]=0;}
  rec();if(first&&!countOnly)for(let i=0;i<81;i++)g[i]=first[i];return count;}
function sudokuMake(seed,givens){const r=rng(seed);const g=new Array(81).fill(0);
  /* seed the three diagonal boxes, then solve for a full grid */
  for(let b=0;b<3;b++){const vals=[1,2,3,4,5,6,7,8,9];for(let i=vals.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[vals[i],vals[j]]=[vals[j],vals[i]];}for(let k=0;k<9;k++)g[(b*3+Math.floor(k/3))*9+b*3+k%3]=vals[k];}
  sudokuSolve(g,false);const sol=g.slice();
  const order=[];for(let i=0;i<81;i++)order.push(i);for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  let left=81;for(const i of order){if(left<=givens)break;const keep=g[i];g[i]=0;if(sudokuSolve(g,true)!==1){g[i]=keep;}else left--;}
  return {puzzle:g,sol};}
function sudokuPuzzle(givens,intro){return {title:'Sudoku',intro,mount(el,api){
  const made=sudokuMake(api.seed,givens);const puzzle=made.puzzle,sol=made.sol;
  const saved=api.load();let cells=(saved&&saved.c&&saved.c.length===81)?saved.c:puzzle.slice();let sel=-1;
  const wrap=h('div','pz-sudoku');const grid=h('div','pz-sgrid');const pad=h('div','pz-pad');wrap.appendChild(grid);wrap.appendChild(pad);el.appendChild(wrap);
  const cellEls=[];for(let i=0;i<81;i++){const d=h('div','pz-scell'+(puzzle[i]?' given':''));if(i%3===2&&i%9!==8)d.classList.add('br');if(Math.floor(i/9)%3===2&&i<72)d.classList.add('bb');d.addEventListener('click',()=>{sel=i;render();});grid.appendChild(d);cellEls.push(d);}
  for(let v=1;v<=9;v++){const b=h('button','pz-key',String(v));b.type='button';b.addEventListener('click',()=>enter(v));pad.appendChild(b);}
  const er=h('button','pz-key erase','erase');er.type='button';er.addEventListener('click',()=>enter(0));pad.appendChild(er);
  function conflicts(i){const v=cells[i];if(!v)return false;const r=Math.floor(i/9),c=i%9,br=r-r%3,bc=c-c%3;for(let k=0;k<9;k++){const a=r*9+k,b=k*9+c,d=(br+Math.floor(k/3))*9+bc+k%3;if((a!==i&&cells[a]===v)||(b!==i&&cells[b]===v)||(d!==i&&cells[d]===v))return true;}return false;}
  function enter(v){if(sel<0||puzzle[sel])return;cells[sel]=v;api.save({c:cells});render();if(cells.every((x,i)=>x===sol[i]))setTimeout(api.solved,250);}
  function render(){const sv=sel>=0?cells[sel]:0;const sr=Math.floor(sel/9),sc=sel%9;for(let i=0;i<81;i++){const d=cellEls[i];d.textContent=cells[i]||'';d.classList.toggle('sel',i===sel);d.classList.toggle('peer',sel>=0&&i!==sel&&(Math.floor(i/9)===sr||i%9===sc));d.classList.toggle('same',!!sv&&cells[i]===sv&&i!==sel);d.classList.toggle('bad',conflicts(i));}}
  render();
}};}
P[2]=sudokuPuzzle(40,'Every row, every column and every 3 by 3 box gets the digits 1 to 9 once. Tap a square, then a number. Plenty of givens today.');
P[5]=sudokuPuzzle(29,'Same rules as Thursday, fewer givens. Take your time. Wrong digits turn red, so you will know.');

/* ---------- 4. nonogram 10x10 ---------- */
P[3]={title:'Picture by numbers',intro:'The numbers tell you how many squares in a row are filled, in order, with at least one gap between groups. Tap to fill. Hold a square or switch to the X to mark one you know is empty. The picture is the answer.',
mount(el,api){
  const PIC=['..XX..XX..','.XXXXXXXX.','XXXXXXXXXX','XXXXXXXXXX','XXXXXXXXXX','XXXXXXXXXX','.XXXXXXXX.','..XXXXXX..','...XXXX...','....XX....'].map(s=>[...s].map(ch=>ch==='X'?1:0));
  const N=10;const clue=line=>{const out=[];let run=0;for(const v of line){if(v)run++;else if(run){out.push(run);run=0;}}if(run)out.push(run);return out.length?out:[0];};
  const rows=PIC.map(clue),cols=Array.from({length:N},(_,c)=>clue(PIC.map(r=>r[c])));
  const saved=api.load();let st=(saved&&saved.s&&saved.s.length===100)?saved.s:new Array(100).fill(0); /* 0 empty, 1 filled, 2 marked */
  let mode=1;
  const wrap=h('div','pz-nono');const top=h('div','pz-ncols');const left=h('div','pz-nrows');const grid=h('div','pz-ngrid');const corner=h('div','pz-ncorner');
  wrap.appendChild(corner);wrap.appendChild(top);wrap.appendChild(left);wrap.appendChild(grid);el.appendChild(wrap);
  cols.forEach(c=>{const d=h('div','pz-nclue col');c.forEach(n=>d.appendChild(h('span',null,n)));top.appendChild(d);});
  rows.forEach(c=>{const d=h('div','pz-nclue row');c.forEach(n=>d.appendChild(h('span',null,n)));left.appendChild(d);});
  const cellEls=[];let pressT=null,longed=false;
  for(let i=0;i<100;i++){const d=h('div','pz-ncell');if(i%5===4&&i%10!==9)d.classList.add('br');if(Math.floor(i/10)===4)d.classList.add('bb');
    d.addEventListener('pointerdown',e=>{longed=false;pressT=setTimeout(()=>{longed=true;set(i,st[i]===2?0:2);},450);});
    const end=()=>{if(pressT){clearTimeout(pressT);pressT=null;}};
    d.addEventListener('pointerup',()=>{end();});d.addEventListener('pointercancel',end);d.addEventListener('pointerleave',end);
    d.addEventListener('click',()=>{if(longed){longed=false;return;}set(i,st[i]===mode?0:mode);});
    grid.appendChild(d);cellEls.push(d);}
  const tools=h('div','pz-ntools');const bFill=h('button','pz-key on','fill');const bX=h('button','pz-key','mark X');bFill.type=bX.type='button';
  bFill.addEventListener('click',()=>{mode=1;bFill.classList.add('on');bX.classList.remove('on');});bX.addEventListener('click',()=>{mode=2;bX.classList.add('on');bFill.classList.remove('on');});
  tools.appendChild(bFill);tools.appendChild(bX);el.appendChild(tools);
  function set(i,v){st[i]=v;api.save({s:st});render();check();}
  function lineOk(line,cl){const got=clue(line.map(v=>v===1?1:0));return got.length===cl.length&&got.every((v,k)=>v===cl[k]);}
  function render(){for(let i=0;i<100;i++){cellEls[i].className='pz-ncell'+(st[i]===1?' on':st[i]===2?' x':'')+(i%5===4&&i%10!==9?' br':'')+(Math.floor(i/10)===4?' bb':'');}
    for(let r=0;r<N;r++)left.children[r].classList.toggle('done',lineOk(st.slice(r*10,r*10+10),rows[r]));
    for(let c=0;c<N;c++)top.children[c].classList.toggle('done',lineOk(Array.from({length:N},(_,r)=>st[r*10+c]),cols[c]));}
  function check(){for(let r=0;r<N;r++)if(!lineOk(st.slice(r*10,r*10+10),rows[r]))return;for(let c=0;c<N;c++)if(!lineOk(Array.from({length:N},(_,r)=>st[r*10+c]),cols[c]))return;setTimeout(api.solved,300);}
  render();
}};

/* ---------- 5. crossword ---------- */
P[4]={title:'Crossword',intro:'A small one, about us. Tap a square to pick a word (tap again to switch direction), then type. Clues are below the grid.',
mount(el,api){
  const WORDS=[
    {w:'SANTA',r:0,c:0,d:'A',clue:'___ Barbara'},
    {w:'TWO',r:2,c:6,d:'A',clue:'Us, counted'},
    {w:'EIGHT',r:3,c:1,d:'A',clue:'Doors on this calendar'},
    {w:'TREE',r:5,c:0,d:'A',clue:'It holds the star (go tap it)'},
    {w:'LOVE',r:6,c:5,d:'A',clue:'What this whole page is made of'},
    {w:'SBA',r:0,c:0,d:'D',clue:'Where his plane lands, in three letters'},
    {w:'TWIG',r:0,c:3,d:'D',clue:'The small brown one in the snowflake sweater'},
    {w:'EARS',r:3,c:1,d:'D',clue:"Twig's, usually up"},
    {w:'TAIL',r:3,c:5,d:'D',clue:'It wags when you come home'},
    {w:'JOHN',r:1,c:8,d:'D',clue:'He lands Tuesday at 10:02'}];
  const R=7,C=9;const sol={};WORDS.forEach(w=>{for(let i=0;i<w.w.length;i++){const r=w.r+(w.d==='D'?i:0),c=w.c+(w.d==='A'?i:0);sol[r+','+c]=w.w[i];}});
  const keys=Object.keys(sol);const saved=api.load();let fill=(saved&&saved.f)||{};let sel=null,dir='A';
  /* numbering */
  let n=0;const nums={};WORDS.slice().sort((a,b)=>a.r-b.r||a.c-b.c).forEach(w=>{const k=w.r+','+w.c;if(!nums[k])nums[k]=++n;w.num=nums[k];});
  const wrap=h('div','pz-xw');const grid=h('div','pz-xgrid');grid.style.gridTemplateColumns='repeat('+C+',1fr)';wrap.appendChild(grid);el.appendChild(wrap);
  const cellEls={};for(let r=0;r<R;r++)for(let c=0;c<C;c++){const k=r+','+c;const d=h('div',sol[k]?'pz-xcell':'pz-xblack');if(sol[k]){if(nums[k])d.appendChild(h('i',null,nums[k]));d.appendChild(h('b'));d.addEventListener('click',()=>{if(sel===k){const alt=dir==='A'?'D':'A';if(wordAt(k,alt))dir=alt;}else{sel=k;if(!wordAt(k,dir))dir=dir==='A'?'D':'A';}render();});cellEls[k]=d;}grid.appendChild(d);}
  function wordAt(k,d){const [r,c]=k.split(',').map(Number);return WORDS.find(w=>w.d===d&&(d==='A'?w.r===r&&c>=w.c&&c<w.c+w.w.length:w.c===c&&r>=w.r&&r<w.r+w.w.length));}
  const clues=h('div','pz-xclues');const ca=h('div','pz-xlist');const cd=h('div','pz-xlist');ca.appendChild(h('h4',null,'Across'));cd.appendChild(h('h4',null,'Down'));
  WORDS.slice().sort((a,b)=>a.num-b.num).forEach(w=>{const li=h('div','pz-xclue');li.appendChild(h('b',null,w.num+' '));li.appendChild(document.createTextNode(w.clue));li.addEventListener('click',()=>{sel=w.r+','+w.c;dir=w.d;render();});w.el=li;(w.d==='A'?ca:cd).appendChild(li);});
  clues.appendChild(ca);clues.appendChild(cd);
  const kb=h('div','pz-kb');['QWERTYUIOP','ASDFGHJKL','ZXCVBNM⌫'].forEach(row=>{const rr=h('div','pz-kbrow');[...row].forEach(ch=>{const b=h('button','pz-kkey'+(ch==='⌫'?' wide':''),ch);b.type='button';b.addEventListener('click',()=>type(ch));rr.appendChild(b);});kb.appendChild(rr);});
  el.appendChild(kb);el.appendChild(clues);
  function step(k,delta){const w=wordAt(k,dir);if(!w)return k;const [r,c]=k.split(',').map(Number);const i=(dir==='A'?c-w.c:r-w.r)+delta;if(i<0||i>=w.w.length)return k;return (w.r+(dir==='D'?i:0))+','+(w.c+(dir==='A'?i:0));}
  function type(ch){if(!sel)return;if(ch==='⌫'){if(fill[sel])delete fill[sel];else{sel=step(sel,-1);delete fill[sel];}}else{fill[sel]=ch;sel=step(sel,1);}api.save({f:fill});render();if(keys.every(k=>fill[k]===sol[k]))setTimeout(api.solved,250);}
  function render(){const w=sel?wordAt(sel,dir):null;for(const k of keys){const d=cellEls[k];d.querySelector('b').textContent=fill[k]||'';d.classList.toggle('sel',k===sel);let inW=false;if(w){const [r,c]=k.split(',').map(Number);inW=w.d==='A'?w.r===r&&c>=w.c&&c<w.c+w.w.length:w.c===c&&r>=w.r&&r<w.r+w.w.length;}d.classList.toggle('word',inW&&k!==sel);
      const full=WORDS.filter(x=>{const [r,c]=k.split(',').map(Number);return x.d==='A'?x.r===r&&c>=x.c&&c<x.c+x.w.length:x.c===c&&r>=x.r&&r<x.r+x.w.length;}).some(x=>[...x.w].every((ch,i)=>fill[(x.r+(x.d==='D'?i:0))+','+(x.c+(x.d==='A'?i:0))]===ch));d.classList.toggle('ok',full);}
    WORDS.forEach(x=>{x.el.classList.toggle('on',x===w);x.el.classList.toggle('done',[...x.w].every((ch,i)=>fill[(x.r+(x.d==='D'?i:0))+','+(x.c+(x.d==='A'?i:0))]===ch));});}
  sel='0,0';dir='A';render();
}};

/* ---------- 7 and 8. the cubes ---------- */
function cubePuzzle(size,moves,intro){return {title:size===2?'Pocket cube':"Rubik's cube",intro,mount(el,api){
  const box=h('div','pz-cube');el.appendChild(box);
  const tools=h('div','pz-ntools');const undo=h('button','pz-key','undo');const again=h('button','pz-key','start over');undo.type=again.type='button';tools.appendChild(undo);tools.appendChild(again);el.appendChild(tools);
  const note=h('p','pz-note','Swipe across a sticker to turn its layer. Drag the dark space around the cube to look at the other sides.');el.appendChild(note);
  if(!window.Cube3D){box.textContent='The cube is still loading. Close and try again in a moment.';return;}
  const cube=window.Cube3D(box,{size,scramble:moves,seed:api.seed,onSolved(){setTimeout(api.solved,400);}});
  undo.addEventListener('click',()=>cube.undo());again.addEventListener('click',()=>cube.scramble());
  return {destroy(){cube.destroy();}};
}};}
P[6]=cubePuzzle(2,4,'A little cube, a few turns out of place. Swipe a sticker to turn its layer; drag the space around it to look at the other sides. Every face one colour and you are done.');
P[7]=cubePuzzle(3,3,'The real one, but gently scrambled: only three turns from solved. Find them. He will be landing by the time you do.');
})();
