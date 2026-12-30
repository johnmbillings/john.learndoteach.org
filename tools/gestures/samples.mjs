// Synthetic gesture samples for the B recognizer and the calendar's star, heart and enso.
// Each sample: {name, want: 'B'|'star'|'heart'|'enso'|'flick'|'none', strokes:[[[x,y],...],...]}. A flick is one short straight stroke upward (a firework); the same stroke downward is nothing.
// Shapes are drawn parametrically with jitter, tilt, scale and uneven proportions so the tests
// cover sloppy handwriting, not one ideal glyph. Deterministic: same seed, same samples.
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const R=(a,b)=>a+(b-a)*rnd();
function finish(pts,o){const {tilt=0,jit=1.5,cx=160,cy=150}=o;const c=Math.cos(tilt),s=Math.sin(tilt);
  return pts.map(([x,y])=>{const rx=x*c-y*s,ry=x*s+y*c;return [cx+rx+R(-jit,jit),cy+ry+R(-jit,jit)];});}
function arc(cx,cy,rx,ry,a0,a1,n){const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);}return o;}
function line(a,b,n){const o=[];for(let i=0;i<=n;i++)o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);return o;}
// B: stem from (0,-h/2) to (0,h/2); top bowl radius rt, bottom rb, waist at wy (fraction of h from top, 0.5 = middle)
function letterB(o){const {h=140,rt=.42,rb=.5,waist=.48,two=false,gapTop=0,openWaist=0}=o;const top=-h/2,bot=h/2,wy=top+h*waist;
  const topR=(wy-top)/2,botR=(bot-wy)/2;const tw=h*rt,bw=h*rb; // bowl widths
  const tb=arc(0,top+topR,tw,topR,-Math.PI/2,Math.PI/2,22).map(([x,y])=>[x*(1)+gapTop,y]);
  const bb=arc(0,wy+botR,bw,botR,-Math.PI/2,Math.PI/2,26);
  const stem=line([0,top],[0,bot],30);
  if(two){const bowls=[...tb,[openWaist,wy],...bb];return [finish(stem,o),finish(bowls,o)];}
  // one stroke: down the stem, back up, then the bowls
  const up=line([0,bot],[0,top],30);return [finish([...stem,...up,...tb,[openWaist,wy],...bb],o)];}
function digit3(o){const {h=140}=o;const q=h/4;return [finish([...arc(0,-q,h*.4,q,-Math.PI/2-.4,Math.PI/2,20),...arc(0,q,h*.42,q,-Math.PI/2,Math.PI/2+.4,22)],o)];}
function digit8(o){const {h=140}=o;const q=h/4;return [finish([...arc(0,-q,h*.3,q,-Math.PI/2,Math.PI*1.5,30),...arc(0,q,h*.34,q,-Math.PI/2,-Math.PI*2.5,34)],o)];}
function letterD(o){const {h=140}=o;return [finish([...line([0,h/2],[0,-h/2],30),...arc(0,0,h*.55,h/2,-Math.PI/2,Math.PI/2,34)],o)];}
function letterP(o){const {h=140}=o;const q=h/4;return [finish([...line([0,h/2],[0,-h/2],30),...arc(0,-q,h*.45,q,-Math.PI/2,Math.PI/2,24)],o)];}
function letterR(o){const {h=140}=o;const q=h/4;return [finish([...line([0,h/2],[0,-h/2],30),...arc(0,-q,h*.45,q,-Math.PI/2,Math.PI/2,24),...line([0,0],[h*.5,h/2],20)],o)];}
function scribble(o){const pts=[];let x=0,y=0;for(let i=0;i<80;i++){x+=R(-30,30);y+=R(-30,30);x=Math.max(-80,Math.min(80,x));y=Math.max(-80,Math.min(80,y));pts.push([x,y]);}return [finish(pts,o)];}
function flick(o){return [finish(line([R(-20,20),-120],[R(-20,20),120],25),o)];}
function flickUp(o){const x=R(-20,20);return [finish(line([x,120],[x+R(-25,25),-120],R(4,25)|0),o)];}
function star(o){const {r=70}=o;const pts=[];for(let i=0;i<=5;i++){const a=-Math.PI/2+i*4*Math.PI/5;pts.push([Math.cos(a)*r,Math.sin(a)*r]);}const o2=[];for(let i=1;i<pts.length;i++)o2.push(...line(pts[i-1],pts[i],12));return [finish(o2,o)];}
function heart(o){const {r=42}=o;const pts=[];for(let i=0;i<=20;i++){const a=-Math.PI*i/20;pts.push([-r+r*Math.cos(a),r*Math.sin(a)]);}pts.push(...line([-2*r,0],[0,2.4*r],18).slice(1),...line([0,2.4*r],[2*r,0],18).slice(1));for(let i=1;i<=20;i++){const a=-Math.PI*i/20;pts.push([r+r*Math.cos(a),r*Math.sin(a)]);}return [finish(pts,o)];}
function enso(o){const {r=75,cw=true}=o;return [finish(arc(0,0,r,r*R(.85,1.1),-Math.PI/2,-Math.PI/2+(cw?1:-1)*Math.PI*1.9,60),o)];}
function letterE(o){const {h=140}=o;const w=h*.5;return [finish([...line([w,-h/2],[0,-h/2],14),...line([0,-h/2],[0,h/2],30),...line([0,h/2],[w,h/2],14)],o),finish(line([0,0],[w*.85,0],12),o)];}
function rect(o){const {h=140}=o;const w=h*.55;return [finish([...line([0,-h/2],[0,h/2],30),...line([0,h/2],[w,h/2],16),...line([w,h/2],[w,-h/2],30),...line([w,-h/2],[0,-h/2],16)],o)];}
function lowerB(o){const {h=140}=o;const q=h/4;return [finish([...line([0,-h/2],[0,h/2],30),...arc(0,q,h*.3,q,Math.PI/2,-Math.PI*1.5,30)],o)];}
function zigzag(o){const pts=[];for(let i=0;i<=8;i++)pts.push([i%2?60:-60,-120+i*30]);const o2=[];for(let i=1;i<pts.length;i++)o2.push(...line(pts[i-1],pts[i],10));return [finish(o2,o)];}
function diag(o){return [finish(line([-90,60],[90,-70],30),o)];}
function digit6(o){const {h=140}=o;const q=h/4;return [finish([...arc(0,-q,h*.3,q,-Math.PI/2-.3,-Math.PI,14).map(p=>[p[0],p[1]]),...line([-h*.3,-q],[-h*.3,q],12),...arc(0,q,h*.3,q,Math.PI,Math.PI*3,30)],o)];}
export const samples=[];
const add=(name,want,strokes)=>samples.push({name,want,strokes});
// positives: one and two strokes, sizes, proportions, tilts, open waists, small jitter
let k=0;for(const two of [false,true])for(const h of [70,110,160])for(const tilt of [0,-.12,.14])for(const [rt,rb,waist] of [[.42,.5,.48],[.3,.42,.42],[.38,.38,.52]])
  add(`B ${two?'2-stroke':'1-stroke'} h${h} tilt${tilt} #${k++}`,'B',letterB({h,rt,rb,waist,two,tilt,jit:2,openWaist:R(0,8)}));
for(let i=0;i<10;i++)add(`B sloppy #${i}`,'B',letterB({h:R(80,160),rt:R(.3,.45),rb:R(.38,.55),waist:R(.4,.56),two:rnd()<.5,tilt:R(-.15,.15),jit:3,openWaist:R(0,10)}));
// negatives
for(let i=0;i<4;i++){const o={tilt:R(-.1,.1),jit:2};add(`3 #${i}`,'none',digit3(o));add(`8 #${i}`,'none',digit8(o));add(`D #${i}`,'none',letterD(o));add(`P #${i}`,'none',letterP(o));add(`R #${i}`,'none',letterR(o));add(`scribble #${i}`,'none',scribble(o));add(`flick #${i}`,'none',flick({tilt:R(-.2,.2),jit:1}));}
for(let i=0;i<3;i++){const o={tilt:R(-.12,.12),jit:2};add(`E #${i}`,'none',letterE(o));add(`rect #${i}`,'none',rect(o));add(`b #${i}`,'none',lowerB(o));add(`zigzag #${i}`,'none',zigzag(o));add(`diag #${i}`,'none',diag(o));add(`6 #${i}`,'none',digit6(o));}
for(let i=0;i<3;i++){add(`star #${i}`,'star',star({r:R(55,90),tilt:R(-.2,.2),jit:.6}));add(`heart #${i}`,'heart',heart({r:R(36,52),tilt:R(-.08,.08),jit:.4}));add(`enso #${i}`,'enso',enso({r:R(60,90),jit:.5}));}
for(let i=0;i<4;i++)add(`up #${i}`,'flick',flickUp({tilt:R(-.12,.12),jit:2}));
