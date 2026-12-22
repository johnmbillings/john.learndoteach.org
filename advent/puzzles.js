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
P[1]={title:'String lights',intro:'Half the lights on the string are out. Tapping a bulb flips that bulb and every neighbour it has: the ones above, below, left and right. A bulb on the edge has only three neighbours and a corner only two, so those taps flip fewer. Get every bulb glowing. The trick: work from the top row down. For every dark bulb, tap the bulb directly beneath it. That lights everything but the bottom row; then the bottom row tells you which top bulbs to tap first.',
mount(el,api){
  const N=5;let on;const saved=api.load();
  if(saved&&saved.on&&saved.on.length===25)on=saved.on;
  else{on=new Array(25).fill(1);const r=rng(api.seed);const picks=new Set();while(picks.size<9)picks.add(Math.floor(r()*25));for(const p of picks)flip(p);if(on.every(x=>x))flip(12);}
  function flip(i){const rr=Math.floor(i/N),c=i%N;[[0,0],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>{const r2=rr+dr,c2=c+dc;if(r2>=0&&r2<N&&c2>=0&&c2<N)on[r2*N+c2]^=1;});}
  const grid=h('div','pz-lights');el.appendChild(grid);const HUES=[0,40,60,120,200,280,320];
  /* the shortest set of presses from here, for tickle, by chasing the lights down from each of the 32 top-row choices */
  function solution(){let best=null;for(let top=0;top<32;top++){const s=on.slice(),press=[];const pr=i=>{press.push(i);const rr=Math.floor(i/N),c=i%N;[[0,0],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>{const r2=rr+dr,c2=c+dc;if(r2>=0&&r2<N&&c2>=0&&c2<N)s[r2*N+c2]^=1;});};
      for(let c=0;c<N;c++)if(top&(1<<c))pr(c);for(let r=1;r<N;r++)for(let c=0;c<N;c++)if(!s[(r-1)*N+c])pr(r*N+c);
      if(s.every(x=>x)&&(!best||press.length<best.length))best=press;}return best||[];}
  let tickle=false,lastD=null;
  const tools=h('div','pz-ntools');const bT=h('button','pz-key','tickle');bT.type='button';
  bT.addEventListener('click',()=>{tickle=!tickle;lastD=null;bT.classList.toggle('on',tickle);say(tickle?'Tickle mode. Touch a bulb: nothing flips, it just tells you warmer or colder.':'');render();});
  tools.appendChild(bT);
  const note=h('p','pz-note','Stuck? Tickle lets you touch bulbs without flipping them: each one says warmer or colder, and hot means tap it for real. Tapping the same bulb twice undoes it.');
  const talk=h('p','pz-note pz-talk','');function say(t){talk.textContent=t;}
  function dist(i){const sol=solution();if(!sol.length)return 0;const r=Math.floor(i/N),c=i%N;return Math.min(...sol.map(j=>Math.abs(Math.floor(j/N)-r)+Math.abs(j%N-c)));}
  function tickled(i,d){const el=grid.children[i];el.classList.remove('tickled');void el.offsetWidth;el.classList.add('tickled');const dd=dist(i);let t;
    if(dd===0)t='Hot! This one. Flip tickle off and tap it for real.';else if(lastD===null)t=dd===1?'Warm.':dd===2?'Cool.':'Cold.';else if(dd<lastD)t='Warmer.';else if(dd>lastD)t='Colder.';else t='Same.';lastD=dd;say(t);}
  function render(){grid.innerHTML='';on.forEach((v,i)=>{const d=h('button','pz-bulb'+(v?' on':''));d.type='button';d.style.setProperty('--h',HUES[(i%5*2+Math.floor(i/5)*3)%HUES.length]);d.addEventListener('click',()=>{if(tickle){tickled(i);return;}flip(i);lastD=null;render();api.save({on});if(on.every(x=>x))api.solved();});grid.appendChild(d);});}
  render();el.appendChild(tools);el.appendChild(talk);el.appendChild(note);
}};

/* ---------- 3. sudoku 6x6 ---------- */
function sudokuSolve(g,N,BR,BC,countOnly){const grid=g.slice();let count=0,first=null;
  function cands(i){const r=Math.floor(i/N),c=i%N,br=r-r%BR,bc=c-c%BC;let m=0;for(let k=0;k<N;k++){m|=1<<grid[r*N+k];m|=1<<grid[k*N+c];m|=1<<grid[(br+Math.floor(k/BC))*N+bc+k%BC];}const out=[];for(let v=1;v<=N;v++)if(!(m&(1<<v)))out.push(v);return out;}
  function rec(){let best=-1,bc=null;for(let i=0;i<N*N;i++){if(grid[i])continue;const cs=cands(i);if(!cs.length)return;if(!bc||cs.length<bc.length){best=i;bc=cs;if(cs.length===1)break;}}
    if(best<0){count++;if(!first)first=grid.slice();return;}
    for(const v of bc){grid[best]=v;rec();if(count>=2)return;}grid[best]=0;}
  rec();if(first&&!countOnly)for(let i=0;i<N*N;i++)g[i]=first[i];return count;}
function sudokuMake(seed,N,BR,BC,givens){const r=rng(seed);const g=new Array(N*N).fill(0);
  const vals=[];for(let v=1;v<=N;v++)vals.push(v);for(let i=vals.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[vals[i],vals[j]]=[vals[j],vals[i]];}
  for(let k=0;k<N;k++)g[k]=vals[k]; /* a random first row, then solve for a full grid */
  sudokuSolve(g,N,BR,BC,false);const sol=g.slice();
  const order=[];for(let i=0;i<N*N;i++)order.push(i);for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  let left=N*N;for(const i of order){if(left<=givens)break;const keep=g[i];g[i]=0;if(sudokuSolve(g,N,BR,BC,true)!==1){g[i]=keep;}else left--;}
  return {puzzle:g,sol};}
P[2]={title:'Little sudoku',intro:'Six by six. Every row, every column and every 2 by 3 box gets the digits 1 to 6 once. Tap a square, then a number. A wrong digit turns red. If a square has you stuck, the fill one button writes it in for you.',mount(el,api){
  const N=6,BR=2,BC=3;const made=sudokuMake(api.seed,N,BR,BC,18);const puzzle=made.puzzle,sol=made.sol;
  const saved=api.load();let cells=(saved&&saved.c&&saved.c.length===N*N)?saved.c:puzzle.slice();let sel=-1;
  const wrap=h('div','pz-sudoku');const grid=h('div','pz-sgrid six');const pad=h('div','pz-pad six');wrap.appendChild(grid);wrap.appendChild(pad);el.appendChild(wrap);
  const cellEls=[];for(let i=0;i<N*N;i++){const d=h('div','pz-scell'+(puzzle[i]?' given':''));if(i%BC===BC-1&&i%N!==N-1)d.classList.add('br');if(Math.floor(i/N)%BR===BR-1&&i<N*(N-1))d.classList.add('bb');d.addEventListener('click',()=>{sel=i;render();});grid.appendChild(d);cellEls.push(d);}
  for(let v=1;v<=N;v++){const b=h('button','pz-key',String(v));b.type='button';b.addEventListener('click',()=>enter(v));pad.appendChild(b);}
  const er=h('button','pz-key erase','erase');er.type='button';er.addEventListener('click',()=>enter(0));pad.appendChild(er);
  const fill=h('button','pz-key erase','fill one');fill.type='button';fill.addEventListener('click',()=>{let i=sel;if(i<0||cells[i]===sol[i]){const empties=[];for(let k=0;k<N*N;k++)if(cells[k]!==sol[k])empties.push(k);if(!empties.length)return;i=empties[Math.floor(Math.random()*empties.length)];}sel=i;cells[i]=sol[i];after();});pad.appendChild(fill);
  function conflicts(i){const v=cells[i];if(!v)return false;const r=Math.floor(i/N),c=i%N,br=r-r%BR,bc=c-c%BC;for(let k=0;k<N;k++){const a=r*N+k,b=k*N+c,d=(br+Math.floor(k/BC))*N+bc+k%BC;if((a!==i&&cells[a]===v)||(b!==i&&cells[b]===v)||(d!==i&&cells[d]===v))return true;}return false;}
  function enter(v){if(sel<0||puzzle[sel])return;cells[sel]=v;after();}
  function after(){api.save({c:cells});render();if(cells.every((x,i)=>x===sol[i]))setTimeout(api.solved,250);}
  function render(){const sv=sel>=0?cells[sel]:0;const sr=Math.floor(sel/N),sc=sel%N;for(let i=0;i<N*N;i++){const d=cellEls[i];d.textContent=cells[i]||'';d.classList.toggle('sel',i===sel);d.classList.toggle('peer',sel>=0&&i!==sel&&(Math.floor(i/N)===sr||i%N===sc));d.classList.toggle('same',!!sv&&cells[i]===sv&&i!==sel);d.classList.toggle('bad',conflicts(i)||(!!cells[i]&&cells[i]!==sol[i]));}}
  render();
}};

/* ---------- 4. memory match ---------- */
P[3]={title:'Memory',intro:'Sixteen cards, eight pairs. Turn over two at a time. Find every pair and the door is done. Twig is in there somewhere.',mount(el,api){
  const FACES=['\u{1F384}','\u2B50','\u{1F381}','\u{1F514}','\u2744\uFE0F','\u{1F9E6}','\u{1F98C}','\u{1F415}'];
  const r=rng(api.seed);let order=[];for(let i=0;i<16;i++)order.push(i%8);for(let i=15;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  const saved=api.load();let matched=new Set((saved&&saved.m)||[]);let up=[],lock=false,tries=(saved&&saved.t)||0;
  const grid=h('div','pz-mem');el.appendChild(grid);const cards=[];
  order.forEach((f,i)=>{const c=h('button','pz-card'+(matched.has(f)?' up done':''));c.type='button';c.innerHTML='<span class="back">\u2727</span><span class="face">'+FACES[f]+'</span>';c.addEventListener('click',()=>tap(i));grid.appendChild(c);cards.push(c);});
  const note=h('p','pz-note','');el.appendChild(note);say();
  function say(){note.textContent=(matched.size)+' of 8 pairs found'+(tries?', '+tries+' turns':'')+'.';}
  function tap(i){if(lock||matched.has(order[i])||up.includes(i))return;cards[i].classList.add('up');up.push(i);
    if(up.length===2){tries++;lock=true;const [a,b]=up;if(order[a]===order[b]){matched.add(order[a]);cards[a].classList.add('done');cards[b].classList.add('done');up=[];lock=false;api.save({m:[...matched],t:tries});say();if(matched.size===8)setTimeout(api.solved,400);}
      else setTimeout(()=>{cards[a].classList.remove('up');cards[b].classList.remove('up');up=[];lock=false;api.save({m:[...matched],t:tries});say();},900);}}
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

/* ---------- 6. word search ---------- */
P[5]={title:'Word search',intro:'Ten words about us are hiding in the grid, reading across, down or diagonally. Tap the first letter of a word, then its last letter. Found words light up in colour.',mount(el,api){
  const WORDS=['BRANDI','TWIG','SANTA','TUESDAY','SWEATER','SLEEPS','CURB','JOHN','KISS','HOME'];const N=10;const r=rng(api.seed);
  const DIRS=[[0,1],[1,0],[1,1]];let grid;
  function place(){grid=Array.from({length:N},()=>new Array(N).fill(''));const spots={};
    for(const w of WORDS){let ok=false;for(let t=0;t<400&&!ok;t++){const [dr,dc]=DIRS[Math.floor(r()*3)];const r0=Math.floor(r()*(N-(dr?w.length-1:0))),c0=Math.floor(r()*(N-(dc?w.length-1:0)));let fits=true;for(let i=0;i<w.length;i++){const ch=grid[r0+dr*i][c0+dc*i];if(ch&&ch!==w[i]){fits=false;break;}}
      if(fits){for(let i=0;i<w.length;i++)grid[r0+dr*i][c0+dc*i]=w[i];spots[w]=[r0,c0,r0+dr*(w.length-1),c0+dc*(w.length-1)];ok=true;}}
      if(!ok)return null;}
    return spots;}
  let spots=null;for(let t=0;t<50&&!spots;t++)spots=place();
  const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZ';for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(!grid[i][j])grid[i][j]=AL[Math.floor(r()*26)];
  const saved=api.load();let found=new Set((saved&&saved.f)||[]);let first=null;const HUE={};WORDS.forEach((w,i)=>HUE[w]=i*36);
  const g=h('div','pz-ws');el.appendChild(g);const cells=[];
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const d=h('div','pz-wcell',grid[i][j]);d.addEventListener('click',()=>tap(i,j));g.appendChild(d);cells.push(d);}
  const list=h('div','pz-wlist');WORDS.forEach(w=>{const sp=h('span','pz-word',w);sp.style.setProperty('--h',HUE[w]);list.appendChild(sp);});el.appendChild(list);
  const note=h('p','pz-note','');el.appendChild(note);
  function tap(i,j){if(!first){first=[i,j];render();note.textContent='Now tap the last letter.';return;}
    const [a,b]=first;first=null;const dr=Math.sign(i-a),dc=Math.sign(j-b);const len=Math.max(Math.abs(i-a),Math.abs(j-b))+1;
    if(!(dr===0||dc===0||Math.abs(i-a)===Math.abs(j-b))){render();note.textContent='That is not a straight line. Try again.';return;}
    let str='';for(let k=0;k<len;k++)str+=grid[a+dr*k][b+dc*k];const rev=[...str].reverse().join('');const w=WORDS.find(x=>x===str||x===rev);
    if(w){found.add(w);api.save({f:[...found]});note.textContent=w+'. '+found.size+' of '+WORDS.length+'.';if(found.size===WORDS.length)setTimeout(api.solved,400);}else note.textContent='Not one of the ten. Tap a first letter to try again.';render();}
  function render(){cells.forEach(d=>{d.className='pz-wcell';d.style.removeProperty('--h');});
    for(const w of found){const [r0,c0,r1,c1]=spots[w];const dr=Math.sign(r1-r0),dc=Math.sign(c1-c0);for(let k=0;k<w.length;k++){const d=cells[(r0+dr*k)*N+c0+dc*k];d.classList.add('on');d.style.setProperty('--h',HUE[w]);}}
    if(first)cells[first[0]*N+first[1]].classList.add('sel');
    [...list.children].forEach((sp,i)=>sp.classList.toggle('done',found.has(WORDS[i])));}
  render();
}};

/* ---------- 7. the pocket cube, two turns out ---------- */
P[6]={title:'Pocket cube',intro:'A little cube, just two turns out of place. Swipe across a sticker to turn its layer; drag the dark space around it to look at the other sides. Every face one colour and you are done. The show me button plays one turn of the way back, as many times as you like.',mount(el,api){
  const box=h('div','pz-cube');el.appendChild(box);
  const tools=h('div','pz-ntools');const show=h('button','pz-key','show me a turn');const again=h('button','pz-key','start over');show.type=again.type='button';tools.appendChild(show);tools.appendChild(again);el.appendChild(tools);
  if(!window.Cube3D){box.textContent='The cube is still loading. Close and try again in a moment.';return;}
  const cube=window.Cube3D(box,{size:2,scramble:0,onSolved(){setTimeout(api.solved,400);}});
  const r=rng(api.seed);const FACES='UDFBLR';let m1=FACES[Math.floor(r()*6)],m2=m1;while(m2===m1)m2=FACES[Math.floor(r()*6)];const d1=r()<.5?1:-1,d2=r()<.5?1:-1;
  function scramble(){cube.reset();cube.turn(m1,d1);cube.turn(m2,d2);}
  setTimeout(scramble,300);
  show.addEventListener('click',()=>{cube.undo();});again.addEventListener('click',scramble);
  return {destroy(){cube.destroy();}};
}};

/* ---------- 8. the note, with blanks ---------- */
P[7]={title:'Mad lib',reread:true,intro:'Landing day. One short note with eight blanks, and you fill them before you read it. Give a word for each, then read it back.',mount(el,api){
  const ASK=['an adjective','a number','something Twig would steal','a verb ending in ing','an animal','a sound','a place','a verb'];
  /* the note, with the blanks by number (0-based into ASK) */
  const PARTS=['Dear Brandi. Eight days ago you dropped me off at the curb and I flew home, leaving you a page with eight doors and one very ',0,' dog. Every midnight a new door opened, and every puzzle was secretly about us. Santa Barbara is warmer than Minnesota by about ',1,' degrees. Twig has spent the week ',3,' with your ',2,' and listening for the car. I have spent it counting sleeps like a ',4,' and going ',5,' every time my phone buzzed. Somewhere over ',6,' tonight I will be thinking the same thing I thought all week. I ',7,' you. (I meant love.)'];
  const saved=api.load();let words=(saved&&Array.isArray(saved.w)?saved.w:[]).map(w=>String(w||'').slice(0,24));let reading=!!(saved&&saved.r);
  const form=h('div','pz-mad');el.appendChild(form);const note=h('div','pz-note-text pz-mad-note');el.appendChild(note);const tools=h('div','pz-ntools');el.appendChild(tools);
  const filled=()=>ASK.every((q,i)=>(words[i]||'').trim());
  function render(){form.innerHTML='';note.innerHTML='';tools.innerHTML='';
    if(!reading){const read=h('button','pz-key','Read it back');read.type='button';
      ASK.forEach((q,i)=>{const row=h('label','pz-mad-row');row.appendChild(h('span','pz-mad-ask',(i+1)+'. '+q));const inp=h('input');inp.type='text';inp.maxLength=24;inp.autocomplete='off';inp.autocapitalize='off';inp.spellcheck=false;inp.value=words[i]||'';inp.setAttribute('aria-label',q);
        inp.addEventListener('input',()=>{words[i]=inp.value;api.save({w:words,r:false});read.disabled=!filled();});inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const n=form.querySelectorAll('input')[i+1];if(n)n.focus();else inp.blur();}});row.appendChild(inp);form.appendChild(row);});
      read.disabled=!filled();read.addEventListener('click',()=>{if(!filled())return;reading=true;api.save({w:words,r:true});render();});tools.appendChild(read);form.style.display='';note.style.display='none';}
    else{form.style.display='none';note.style.display='';PARTS.forEach(x=>{if(typeof x==='string'){note.appendChild(document.createTextNode(x));return;}note.appendChild(h('span','pz-blank',(words[x]||'').trim()));});
      const back=h('button','pz-key','Change a word');back.type='button';back.addEventListener('click',()=>{reading=false;api.save({w:words,r:false});render();});tools.appendChild(back);
      /* the note stays up to be read; the thread drops only when she says so (and only once: a reread of a finished door has no button) */
      if(!api.done){const fin=h('button','pz-key on','Finish the thread');fin.type='button';fin.addEventListener('click',()=>{fin.disabled=true;api.solved();});tools.appendChild(fin);}}}
  render();
}};
})();
