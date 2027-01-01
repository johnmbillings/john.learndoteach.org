/* New Year's Eve on Brandi's Playground (brandi.html): the broadcast booth, the build-up, the ball, and the midnight show.
   Loaded by brandi.html, which hands it window.Playground: firework(x,y,{morph}), layers (drawn on the sky canvas each frame),
   size(), snd, tone, toast, burst, hearts, flyWith(items), twig(), emit(name,detail) -> onEvent, and nye {mid, dev, state,
   restart(seconds), hold}. Everything here runs on the time to midnight (nye.mid), Central time, hard-coded in the page.

   The booth: Dick Van Dyke and Kathie Lee, as themselves more or less, call the evening from a desk under the scene, all of
   Dec 31: banter from a bank of exchanges, milestones as midnight nears, reactions to what happens on the page (Twig climbing on
   Molly, a firework, the glasses, a shape drawn), a news ticker. The build-up: fireworks that come more often as midnight nears,
   balloons up the sky, the plane towing New Year banners, a Times Square ball down a pole above the clock in the last minute,
   a ten count. Midnight: the page strikes (chimes, Auld Lang Syne); here each firework's embers flow into a line drawing of
   something from the year's work: 2027, a heart, the star, Twig in his eight rainbow threads, Molly, the plane, the balloon,
   the glasses, the swing, a B, a snowflake, the clock, the eight doors, the pocket cube, the two dancers, her name, I love you.
   Jan 1: the booth in the morning, and a button that replays the last minute and the show. ?nye=replay does the same any day.
   Checks: node tools/playground/nye.mjs */
(function(){
'use strict';
const P=window.Playground;if(!P||!P.nye)return;
const $=s=>document.querySelector(s);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,u)=>a+(b-a)*u,sm=u=>{u=clamp(u,0,1);return u*u*(3-2*u);},rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
const MIN=60000,HOUR=3600000;

/* =====================================================================================================================
   1. THE DRAWINGS. Each is a set of points in a box (any units; fitted to the screen later), each point with a hue, saturation
   and lightness. Sources: Twig's eight threads from the advent calendar's line drawing (advent/board.js, thinned); hand-drawn
   paths after the page's own things (Molly, the plane, the glasses, the swing, the clock, the balloon); and words set in the
   page's fonts and sampled off a canvas. Built on first use and cached.
   ===================================================================================================================== */
/* Twig, in eight threads, left ear to legs: polylines [x0,y0,x1,y1,...] in a 896 x 1000 box. The thread colours are the calendar's rainbow. */
const TWIG=[[[148,404,125,393,103,379,83,362,66,343,51,322,38,299,27,276,18,252,10,227,5,202,1,176,4,151],[4,151,28,163,51,177,74,191,96,206,118,220,140,235,162,250,182,267,200,287],[18,166,41,179,64,193,85,207,107,222,128,237,150,252,171,268,190,285],[38,192,46,220,55,247,67,274,80,300,96,324,118,343],[71,343,101,361,136,356,159,330]],[[332,268,330,240,332,211,335,183,341,155,353,129,369,105,387,84,410,66],[410,66,427,85,437,112,444,140,450,167,454,195,457,224,455,252,441,276],[419,84,428,113,436,141,442,170,446,200,448,229],[387,125,396,153,403,182,406,210,400,239],[354,241,385,256,419,252]],[[200,287,224,278,250,271,277,267,303,266,330,268],[148,404,143,429,141,455,142,481,146,506,155,530,168,552,184,572,203,591,222,607,243,622,264,638,285,653,305,668],[305,668,329,684,357,691,385,689,406,705],[441,276,452,300,460,324,466,349,471,375,474,401,475,427,475,453,472,478,467,504,458,528,447,552,432,573,413,590,391,605],[391,605,402,637,404,672],[170,408,209,396,248,406],[348,374,375,365,403,364,430,372]],[[174,445,181,419,206,410,231,418,240,443,233,468,208,477,182,470,174,445],[183,446,200,423,226,432,226,460,200,469,183,446],[196,446,218,446,196,446],[363,398,371,373,395,363,421,371,430,396,423,422,398,430,372,423,363,398],[372,399,389,377,416,385,416,414,389,422,372,399],[385,399,408,399,385,399]],[[304,568,327,556,353,555,377,565,381,590,372,615,352,632,326,633,305,619,299,594,304,568],[317,605,330,608],[356,594,369,597],[341,620,341,642],[281,636,309,649,339,653,368,649,395,634]],[[441,276,456,256,473,238,491,221,510,204,530,189,551,176,573,164,596,154,620,146,644,142,669,141,694,143,719,148,743,155,766,164,788,176,807,191,822,211,833,234,840,257,846,282,849,307,851,331,852,356,850,381,843,405,830,426,811,442,790,456,769,469,748,483,729,499,713,519,700,540,689,562,679,585,671,609,664,633],[391,605,388,630,387,656,390,682,398,707,414,727,437,739,462,741,488,737,513,730,537,720,560,709,583,696,604,682,625,666,645,650,664,633],[567,350,578,374,586,399,591,425,595,451,597,477,597,503,598,530,598,556,597,582,596,608,594,635,590,661,586,687]],[[601,287,653,287],[627,261,627,313],[608,268,646,306],[646,268,608,306],[689,292,741,292],[715,266,715,318],[697,273,734,310],[734,273,697,310],[778,357,819,357],[799,336,799,377],[785,343,813,371],[813,343,785,371],[650,391,687,391],[669,372,669,410],[656,378,682,404],[682,378,656,404],[549,242,575,242],[562,229,562,255],[553,233,571,252],[571,233,553,252],[750,432,776,432],[763,419,763,445],[753,423,772,441],[772,423,753,441],[544,205,544,205],[591,181,591,181],[642,168,642,168],[693,168,693,168],[744,181,744,181],[791,211,791,211],[630,475,630,475],[645,527,645,527],[648,579,648,579],[639,629,639,629],[766,166,783,147,800,128,816,108,830,87,844,66,857,43,868,20,881,0,892,23,896,48,893,73,883,97,871,119,859,141,845,163,831,184,817,205]],[[227,646,235,670,236,695,230,720,221,744,211,768,202,792,194,816,187,841,180,865,174,890,174,915],[270,677,277,703,279,730,276,757,268,782,258,807,247,832,238,857,230,883,226,910],[350,707,352,735,347,763,336,789,323,814,311,840,299,865,287,891,276,917],[400,711,409,735,409,760,400,784,390,808,379,831,368,854,357,878,347,902,338,926,334,951,342,975],[172,901,168,927,194,934,220,936,226,910],[187,930,190,923],[201,933,200,924],[276,917,255,934,264,958,282,977,300,994,324,995,342,975],[274,964,285,958],[289,979,295,969]]];
const THREADS=[6,28,52,120,172,205,238,275];
const GOLD={h:45,s:95,l:72},CORAL={h:345,s:95,l:70},SILVER={h:225,s:40,l:86},PINE={h:150,s:60,l:62},ICE={h:205,s:90,l:78},TAN={h:36,s:70,l:70};
let hiddenSvg=null;function svgBox(){if(!hiddenSvg){hiddenSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');hiddenSvg.setAttribute('aria-hidden','true');hiddenSvg.style.cssText='position:absolute;left:-9999px;top:0;width:400px;height:400px;overflow:hidden;pointer-events:none';hiddenSvg.setAttribute('viewBox','0 0 400 400');document.body.appendChild(hiddenSvg);}return hiddenSvg;}
/* points every `step` units along an SVG path string, as [x,y] */
function samplePath(d,step){const box=svgBox();const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);box.appendChild(p);const out=[];try{const L=p.getTotalLength();const n=Math.max(2,Math.round(L/step));for(let i=0;i<=n;i++){const q=p.getPointAtLength(L*i/n);out.push([q.x,q.y]);}}catch(e){}p.remove();return out;}
/* a word set in one of the page's fonts, sampled off a canvas: the pixels of its outline (stroked) or its body (filled) */
function sampleText(text,font,stroke,step){const c=document.createElement('canvas');const H=240;c.width=1400;c.height=H+80;const g=c.getContext('2d');g.font=font.replace('{H}',H+'px');g.textBaseline='middle';g.textAlign='left';const w=g.measureText(text).width;
  if(stroke){g.lineWidth=stroke;g.lineJoin='round';g.strokeStyle='#fff';g.strokeText(text,40,c.height/2);}else{g.fillStyle='#fff';g.fillText(text,40,c.height/2);}
  const id=g.getImageData(0,0,Math.min(c.width,Math.ceil(w)+90),c.height).data,W=Math.min(c.width,Math.ceil(w)+90);const out=[];for(let y=0;y<c.height;y+=step)for(let x=0;x<W;x+=step){if(id[(y*W+x)*4+3]>110)out.push([x+rnd(-.8,.8),y+rnd(-.8,.8)]);}return out;}
const col=(c,pt)=>({x:pt[0],y:pt[1],h:c.h,s:c.s,l:c.l});
/* a five-pointed star in one stroke, as the gesture is drawn */
function starPath(cx,cy,R){const pts=[];for(let i=0;i<5;i++){const a=-Math.PI/2+i*4*Math.PI/5;pts.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R]);}return 'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L')+' Z';}
function snowflake(){const d=[];for(let k=0;k<6;k++){const a=k*Math.PI/3,c=Math.cos(a),s=Math.sin(a);const arm=(x,y)=>[(50+x*c-y*s).toFixed(1),(50+x*s+y*c).toFixed(1)];d.push('M'+arm(0,0).join(' ')+' L'+arm(44,0).join(' '));for(const [t,len] of [[16,13],[27,10],[36,6]]){const a1=arm(t,0),b1=arm(t+len*.5,len*.87),b2=arm(t+len*.5,-len*.87);d.push('M'+b1.join(' ')+' L'+a1.join(' ')+' L'+b2.join(' '));}d.push('M'+arm(44,0).join(' ')+' L'+arm(40,3).join(' ')+' M'+arm(44,0).join(' ')+' L'+arm(40,-3).join(' '));}return d.join(' ');}
/* the pocket cube, two by two, drawn in isometric view: an outline and the lines between its eight little faces */
function cube(){const P=(x,y,z)=>[50+(x-y)*22,58+(x+y)*11-z*25];const L=(a,b)=>'M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+' L'+b[0].toFixed(1)+' '+b[1].toFixed(1);const d=[];
  for(let i=0;i<=2;i++){d.push(L(P(i,0,2),P(i,2,2)));d.push(L(P(0,i,2),P(2,i,2)));d.push(L(P(i,0,0),P(i,0,2)));d.push(L(P(2,0,i),P(2,2,i)));d.push(L(P(0,i,0),P(0,i,2)));d.push(L(P(0,2,i),P(2,2,i)));}return d.join(' ');}
function doors(){const d=[];for(let r=0;r<2;r++)for(let c=0;c<4;c++){const x=4+c*24,y=6+r*48,w=18,h=38;d.push('M'+x+' '+(y+h)+' V'+(y+9)+' A9 9 0 0 1 '+(x+w)+' '+(y+9)+' V'+(y+h)+' Z');d.push('M'+(x+w-5)+' '+(y+h-16)+' a1.6 1.6 0 1 0 .01 0');}d.push('M2 94 H98');return d.join(' ');}
/* the two dancers: John and Brandi, the site's stick figures, hands joined and raised */
const DANCERS='M26 18 a7 7 0 1 0 .01 0 M26 25 V58 M26 58 L16 90 M26 58 L36 90 M26 32 L8 46 M26 32 L50 20 '+'M74 18 a7 7 0 1 0 .01 0 M74 25 V56 M74 56 L60 90 M74 56 L88 90 M74 31 L92 44 M74 31 L50 20 M62 56 L56 84 H92 L86 56';
/* Molly, in a party hat: a line drawing after the scene's fluffy dog */
const MOLLY='M30 52 Q32 44 40 46 Q44 38 52 42 Q56 36 62 40 C62 30 66 22 74 20 C82 18 90 24 90 32 C92 36 90 42 86 44 L80 46 M89 42 a2 2 0 1 0 .01 0 M78 30 a1.6 1.6 0 1 0 .01 0 M68 26 C60 28 58 40 62 46 C66 48 70 42 68 34 M86 44 Q84 48 80 47 M80 46 C80 56 76 64 68 68 C56 74 42 74 32 70 C24 66 24 58 30 52 M34 71 V88 M40 71 V88 M58 70 V88 M64 70 V88 M31 88 H43 M55 88 H67 M28 54 C18 54 12 46 16 38 C20 32 28 36 26 42 M70 22 L76 4 L86 22 M74 16 l2 -3 l2 3 l2 -3';
const HEART='M50 90 C22 68 6 52 6 33 C6 18 16 8 29 8 C39 8 46 14 50 23 C54 14 61 8 71 8 C84 8 94 18 94 33 C94 52 78 68 50 90 Z';
const LETTER_B='M28 8 V92 M28 8 H56 C80 8 80 48 56 48 H28 M28 48 H60 C86 48 86 92 60 92 H28';
const BALLOON='M300,90 C420,90 490,190 490,300 C490,420 380,500 345,560 L255,560 C220,500 110,420 110,300 C110,190 180,90 300,90 Z M300,90 C260,130 234,230 237,300 C239,400 274,500 285,560 M300,90 C220,130 170,230 175,300 C178,400 248,500 270,560 M300,90 C340,130 366,230 363,300 C361,400 326,500 315,560 M300,90 C380,130 430,230 425,300 C422,400 352,500 330,560 M110,300 Q300,350 490,300 M150,410 Q300,455 450,410 M255,560 L248,592 L352,592 L345,560 M247,592 L231,714 M353,592 L369,714 M231,714 L369,714 M231,714 L231,760 L369,760 L369,714 M231,737 H369';
const PLANE='M-18,0 C-18,-5 -10,-6 2,-6 L12,-6 C16,-6 18,-4 18,-1 L18,1 C18,3 16,5 12,5 L2,5 C-10,5 -18,5 -18,0 Z M12,-5 L16,-14 L21,-14 L19,-5 Z M-4,1 L7,1 L10,8 L0,8 Z M-19,-7 V7 M18,0 H30 M30,-8 H100 L94,0 L100,8 H30 Z';
const CLOCK='M50 94 V40 M36 96 H64 M38 44 Q50 32 62 44 M66 20 A16 16 0 1 1 65.99 19.9 M50 20 V9 M50 20 V13 '+(function(){let s='';for(let i=0;i<12;i++){const a=i*Math.PI/6;s+='M'+(50+Math.sin(a)*15.5).toFixed(1)+' '+(20-Math.cos(a)*15.5).toFixed(1)+' L'+(50+Math.sin(a)*(i%3?13.8:12.5)).toFixed(1)+' '+(20-Math.cos(a)*(i%3?13.8:12.5)).toFixed(1)+' ';}return s;})();
const SWING='M12 92 L26 10 M88 92 L74 10 M20 10 H80 M40 12 V64 M60 12 V64 M34 64 H66 V71 H34 Z';
const FLUTES='M20 8 L23 44 Q31 55 39 44 L42 8 Z M31 55 V76 M21 78 H41 M58 8 L61 44 Q69 55 77 44 L80 8 Z M69 55 V76 M59 78 H79';
const cache={};
function build(name){if(cache[name])return cache[name];let pts=[];
  switch(name){
    case 'twig':{TWIG.forEach((piece,i)=>{const h=THREADS[i];for(const poly of piece)for(let k=0;k<poly.length;k+=2)pts.push({x:poly[k],y:poly[k+1],h,s:90,l:70});});break;}
    case 'molly':{samplePath(MOLLY,1.1).forEach(p=>pts.push(col(p[1]<23?CORAL:TAN,p)));break;}
    case 'year':{sampleText('2027','700 {H} Fredoka,sans-serif',11,4).forEach(p=>pts.push(col(GOLD,p)));break;}
    case 'brandi':{sampleText('Brandi','700 {H} Caveat,cursive',0,3).forEach(p=>pts.push(col(GOLD,p)));break;}
    case 'love':{sampleText('I love you','700 {H} Caveat,cursive',0,3).forEach(p=>pts.push(col(CORAL,p)));break;}
    case 'heart':{samplePath(HEART,1.2).forEach(p=>pts.push(col(CORAL,p)));break;}
    case 'star':{samplePath(starPath(50,52,46),1.3).forEach(p=>pts.push(col(GOLD,p)));break;}
    case 'b':{samplePath(LETTER_B,1.3).forEach(p=>pts.push(col(GOLD,p)));break;}
    case 'snowflake':{samplePath(snowflake(),1.3).forEach(p=>pts.push(col(ICE,p)));break;}
    case 'cube':{samplePath(cube(),1.1).forEach(p=>{const c=p[1]<58-Math.abs(p[0]-50)/2+1?GOLD:p[0]<50?CORAL:PINE;pts.push(col(c,p));});break;}
    case 'doors':{samplePath(doors(),1.1).forEach(p=>pts.push(col(p[1]>92?PINE:GOLD,p)));break;}
    case 'dancers':{samplePath(DANCERS,1.1).forEach(p=>pts.push(col(p[0]>50?CORAL:SILVER,p)));break;}
    case 'balloon':{samplePath(BALLOON,7).forEach(p=>{const c=p[1]>560?TAN:{h:(p[0]-110)/380*300,s:85,l:70};pts.push(col(c,p));});break;}
    case 'plane':{samplePath(PLANE,1.1).forEach(p=>pts.push(col(p[0]>29?{h:45,s:80,l:84}:p[1]<-5&&p[0]>10?CORAL:SILVER,p)));break;}
    case 'clock':{samplePath(CLOCK,1.1).forEach(p=>pts.push(col(p[1]>40?{h:235,s:40,l:70}:GOLD,p)));break;}
    case 'swing':{samplePath(SWING,1.2).forEach(p=>pts.push(col(p[1]>63&&p[0]>33&&p[0]<67?CORAL:{h:235,s:40,l:78},p)));break;}
    case 'flutes':{samplePath(FLUTES,1.1).forEach(p=>pts.push(col(p[1]<45&&p[1]>18?GOLD:SILVER,p)));break;}
  }
  if(!pts.length)pts=samplePath(HEART,1.2).map(p=>col(CORAL,p));
  /* normalise into a unit box, aspect kept, centred */
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;}const S=Math.max(x1-x0,y1-y0)||1;const cx=(x0+x1)/2,cy=(y0+y1)/2;
  for(const p of pts){p.x=(p.x-cx)/S;p.y=(p.y-cy)/S;}
  cache[name]={pts,aspect:(x1-x0)/(y1-y0||1),text:/^(year|brandi|love)$/.test(name)};return cache[name];}
/* the words need their fonts; ask for them early */
if(document.fonts&&document.fonts.load){['700 200px Fredoka','700 200px Caveat'].forEach(f=>document.fonts.load(f).catch(()=>{}));}
const DRAWINGS=['year','heart','star','twig','molly','plane','balloon','flutes','swing','b','snowflake','clock','doors','cube','dancers','brandi','love'];

/* =====================================================================================================================
   2. THE MORPH. A rocket from the page bursts here instead of into a plain shell: embers fly out as they would, then each
   swoops along a curved path to its place in the drawing (embers and places paired by angle round the centre, so the shell
   blooms into the picture without crossing itself), the drawing hangs in the sky a few seconds, breathing and drifting up,
   then lets go, the embers scattering like sparkler dust. The colours shift from the shell's to the drawing's on the way in.
   ===================================================================================================================== */
const groups=[];
function band(){const [SW,SH]=P.size();let top=44,bottom=SH*.66;try{const t=$('#h1').getBoundingClientRect(),s=$('#scene').getBoundingClientRect();if(t.bottom>0&&t.bottom<SH*.5)top=t.bottom+6;if(s.top>top+80&&s.top<SH)bottom=Math.min(SH*.92,s.top+s.height*.8);}catch(e){}return [top,bottom];}
function morphBurst(x,y,name,hues){const [SW,SH]=P.size();const D=build(name);const [top,bottom]=band(); /* the drawing hangs between the title and the ground */
  let span=Math.min(SW*(D.aspect>1.6?.9:.74),SH*.4);const fitH=D.aspect>=1?span/D.aspect:span;if(fitH>(bottom-top)*.96)span*=(bottom-top)*.96/fitH;
  const w=D.aspect>=1?span:span*D.aspect,h=D.aspect>=1?span/D.aspect:span;
  const cx=clamp(x,w/2+10,SW-w/2-10),cy=bottom-h/2<top+h/2?(top+bottom)/2:clamp(y,top+h/2,bottom-h/2);const scale=Math.max(w,h);
  let T=D.pts.slice();const N=clamp(T.length,150,D.text?560:420);if(T.length>N){T=shuffle(T).slice(0,N);}
  T.sort((a,b)=>Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x));
  const t0=performance.now();const parts=[];hues=hues||[45,50,55];const base=rnd(4.2,7.5);
  for(let i=0;i<T.length;i++){const a=Math.random()*Math.PI*2,sp=base*(.5+Math.random()*.6);parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-.6,a,h:hues[i%hues.length],s:90,l:90,tw:Math.random()*7,d:rnd(0,.45),curl:rnd(-1,1)*scale*.14,sz:rnd(1.3,2.4),gone:Math.random()<.25?rnd(.2,.9):1});}
  parts.sort((p,q)=>p.a-q.a);const off=Math.random()*T.length|0;parts.forEach((p,i)=>{const t=T[(i+off)%T.length];p.tx=t.x;p.ty=t.y;p.th=t.h;p.ts=t.s;p.tl=t.l;});
  const g={name,parts,t0,cx,cy,scale,expand:.75,gather:1.75,hold:name==='love'?5.2:3.1,fade:1.7,sway:rnd(0,6.3),flash:1};groups.push(g);
  P.confetti.push({x,y,vx:0,vy:0,life:.35,h:50,s:0,fw:2}); /* the page's own flash */
  return g;}
function drawGroups(sc,now){for(let gi=groups.length-1;gi>=0;gi--){const g=groups[gi];const u=(now-g.t0)/1000;const end=g.expand+g.gather+g.hold+g.fade;if(u>end+.5){groups.splice(gi,1);continue;}
    const drift=-Math.max(0,u-g.expand-g.gather*.6)*7,swayX=Math.sin(u*.9+g.sway)*4;const breathe=1+.015*Math.sin(u*2.1);let live=0;
    for(const p of g.parts){let X,Y,alpha=1,sz=p.sz;
      if(u<g.expand){p.x+=p.vx;p.y+=p.vy;p.vy+=.03;p.vx*=.972;p.vy*=.972;X=p.x;Y=p.y;}
      else{const tg=g.cx+p.tx*g.scale*breathe+swayX,tgy=g.cy+p.ty*g.scale*breathe+drift;const k=sm((u-g.expand-p.d)/(g.gather-p.d*.6));
        if(p.fx==null){p.fx=p.x;p.fy=p.y;}
        if(k<1){ /* on the way: a curve from where the ember was to its place */
          const dx=tg-p.fx,dy=tgy-p.fy,L=Math.hypot(dx,dy)||1;const nx=-dy/L,ny=dx/L;const bend=Math.sin(k*Math.PI)*p.curl;X=lerp(p.fx,tg,k)+nx*bend;Y=lerp(p.fy,tgy,k)+ny*bend;
          p.h=lerp(p.h,p.th,.08);p.s=lerp(p.s,p.ts,.08);p.l=lerp(p.l,p.tl,.08);}
        else{X=tg;Y=tgy;p.h=p.th;p.s=p.ts;p.l=p.tl;}
        p.x=X;p.y=Y;
        const held=u-g.expand-g.gather;if(held>g.hold){ /* letting go */
          const f=(held-g.hold)/g.fade;if(p.sx==null){const a=Math.random()*Math.PI*2;p.sx=Math.cos(a)*rnd(.2,1.1);p.sy=Math.sin(a)*rnd(.2,1.1)-.9;}
          X+=p.sx*f*f*60;Y+=p.sy*f*f*60+f*f*20;alpha=Math.max(0,1-f/p.gone);sz=p.sz*(1-f*.5);}
        else if(held>0)alpha=.85+.15*Math.sin(now/90+p.tw);}
      if(alpha<=0)continue;live++;const colr='hsl('+p.h.toFixed(0)+' '+p.s.toFixed(0)+'% '+p.l.toFixed(0)+'%)';sc.fillStyle=colr;
      sc.globalAlpha=alpha*.22;sc.beginPath();sc.arc(X,Y,sz*2.8,0,7);sc.fill();sc.globalAlpha=alpha;sc.beginPath();sc.arc(X,Y,sz,0,7);sc.fill();}
    if(!live&&u>g.expand+g.gather)groups.splice(gi,1);}}
P.morphBurst=morphBurst;P.show={groups,drawings:DRAWINGS,build};

/* =====================================================================================================================
   3. BALLOONS up the sky, now and then through the evening: a bunch of three to five, gold, silver and coral, on strings.
   ===================================================================================================================== */
const balloons=[];
function letGo(){const [SW,SH]=P.size();const n=3+Math.random()*3|0,x=rnd(SW*.1,SW*.9);for(let i=0;i<n;i++)balloons.push({x:x+rnd(-26,26),y:SH+rnd(20,90),vy:-rnd(.45,.8),ph:Math.random()*7,r:rnd(9,13),c:pick(['#ffd56b','#e9ecff','#ff6f91','#ffd56b']),born:performance.now()});}
function drawBalloons(sc,now){for(let i=balloons.length-1;i>=0;i--){const b=balloons[i];b.y+=b.vy;const x=b.x+Math.sin(now/1300+b.ph)*9;if(b.y<-60){balloons.splice(i,1);continue;}
    const a=Math.min(1,(now-b.born)/900);sc.globalAlpha=a*.9;sc.strokeStyle='rgba(233,236,255,.6)';sc.lineWidth=.8;sc.beginPath();sc.moveTo(x,b.y+b.r*1.25);sc.quadraticCurveTo(x+4,b.y+b.r*2.2,x-2,b.y+b.r*3.4);sc.stroke();
    sc.fillStyle=b.c;sc.beginPath();sc.ellipse(x,b.y,b.r,b.r*1.22,0,0,7);sc.fill();sc.fillStyle='rgba(255,255,255,.55)';sc.beginPath();sc.ellipse(x-b.r*.35,b.y-b.r*.4,b.r*.22,b.r*.36,-.5,0,7);sc.fill();
    sc.fillStyle=b.c;sc.beginPath();sc.moveTo(x-3,b.y+b.r*1.25);sc.lineTo(x+3,b.y+b.r*1.25);sc.lineTo(x,b.y+b.r*1.25+4);sc.fill();}}
P.layers.push((sc,t)=>{const now=performance.now();drawBalloons(sc,now);drawGroups(sc,now);});

/* =====================================================================================================================
   4. THE SCRIPT. D is Dick Van Dyke, K is Kathie Lee. An exchange is a list of [speaker, line]. {time} is her clock, {left}
   the time to midnight in words, {greet} good morning, afternoon or evening. Nothing here is a quote; all of it is affectionate.
   ===================================================================================================================== */
const D='D',K='K';
const OPENERS=[
  [[D,'{greet}, and welcome to the Playground. I\u2019m Dick Van Dyke.'],[K,'And I\u2019m Kathie Lee, and I have been told there is champagne in the footer.'],[D,'There is. Two glasses. Tap them and they clink.'],[K,'Dick, I have been tapping them for an hour.']],
  [[D,'Live from a sky you can draw on, it\u2019s the New Year\u2019s Eve Special.'],[K,'Our co-hosts tonight: a clock on a post, a swing, and two dogs sharing one rope.'],[D,'And one star. Don\u2019t touch the star, Kathie Lee.'],[K,'Why not?'],[D,'It\u2019s a firework. Everything here is a firework if you push it.']],
  [[K,'Dick, where are we, exactly?'],[D,'Brandi\u2019s Playground. Where work becomes play.'],[K,'Is that a Mary Poppins thing?'],[D,'In every job that must be done, Kathie Lee, there is an element of fun.'],[K,'I knew it.']]];
/* Heard all day on Dec 31, 2026, and retired (OPENERS above too): the eve now runs on TONIGHT, below. Kept for the record. */
const BANTER_2026=[
  [[D,'For those just joining us: John is in Minnesota, Brandi is in Santa Barbara, and they have been taking turns on Delta.'],[K,'Minneapolis to Salt Lake to Santa Barbara. The long way round.'],[D,'There is no short way round, Kathie Lee. I\u2019ve checked.']],
  [[K,'Right now, for the record, they are in the same room.'],[D,'Same room. Same couch. Same dogs.'],[K,'First New Year\u2019s together. No countdown page needed.'],[D,'And yet here we are.'],[K,'And yet here we are.']],
  [[D,'He works between cases. Three monitors. Reads brains for a living.'],[K,'And builds all this between brains?'],[D,'Between brains.'],[K,'I can\u2019t get my son Cody to text me back.']],
  [[K,'Seventeen days ago she dropped him at a curb in Santa Barbara. Now look at them.'],[D,'Now look at them.'],[K,'I can\u2019t actually see them, Dick.'],[D,'No. But picture it.']],
  [[D,'The credits called her \u201cBrandi, as herself, only more so.\u201d'],[K,'That is the best review I have heard since Regis called me \u201cadequate.\u201d']],
  [[D,'Did you see the card? The Christmas card? You solve a constellation and they dance.'],[K,'I did. I cried.'],[D,'It\u2019s a stick figure, Kathie Lee.'],[K,'I cried at the stick figure.']],
  [[K,'They have a dance, Dick. A whole dance. It ends in a firework.'],[D,'I danced with penguins once and nobody made me a card.']],
  [[D,'John built an advent calendar with eight doors and eight puzzles.'],[K,'And she solved them all.'],[D,'Eight for eight. Quality control.'],[K,'The credits were very clear about the quality control.']],
  [[K,'The beanie with the white star. It\u2019s in the credits under props.'],[D,'One beanie. With a star. That\u2019s the whole props department.'],[K,'The whole department.']],
  [[D,'The sleeping John scene. Hearts pouring out of his chest while he dreams about her.'],[K,'\u201cHe\u2019s really been missing her.\u201d'],[D,'No acting required, the credits said.'],[K,'I would kill for that note.']],
  [[K,'On the Dec 22 flight the schedule said 10:02. He landed at 11:12.'],[D,'And nobody cared, Kathie Lee.'],[K,'Nobody cared at all.']],
  [[D,'Her phone, the credits said, was \u201cheld a little too close.\u201d'],[K,'Mine is at arm\u2019s length and I still can\u2019t read it.'],[D,'That\u2019s age, Kathie Lee.'],[K,'Says the man who is a hundred and one.']],
  [[K,'Catering: steak, medium rare. Craft services: the fridge, at two in the morning.'],[D,'That\u2019s a relationship, right there.'],[K,'That\u2019s the whole thing. Steak and a fridge.']],
  [[D,'They left Vagabond Lane at 4:02 and took 494 all the way.'],[K,'That is the most Minnesota sentence I have ever heard.'],[D,'In Dan\u2019s Jeep.'],[K,'Who\u2019s Dan?'],[D,'A hero, Kathie Lee. A quiet hero.']],
  [[K,'\u201cSky Club. Time for a cookie.\u201d That was an actual stage of the trip.'],[D,'The cookie is load-bearing.'],[K,'The cookie is load-bearing!']],
  [[D,'Seat 1C. Then taxiing, adding songs to their playlist.'],[K,'They have a playlist.'],[D,'Everyone has a playlist, Kathie Lee.'],[K,'Everyone has a story, Dick.']],
  [[D,'\u201cSpeed strolling to F13.\u201d'],[K,'Speed strolling is not a thing.'],[D,'It is at MSP.']],
  [[K,'The trip pages counted the wait in songs. \u201cThat\u2019s about forty songs.\u201d'],[D,'Or sitcom episodes. No skipping the intro.'],[K,'I never skip the intro.'],[D,'I\u2019m IN an intro. I trip over an ottoman.'],[K,'Every week.'],[D,'Every single week.']],
  [[D,'The first page said \u201cCountdown to Brandi.\u201d Then \u201cMissing Brandi.\u201d Then \u201cCountdown to Brandi\u201d again.'],[K,'That\u2019s a trilogy, Dick.'],[D,'The third one landed at 11:12.'],[K,'Still a trilogy.']],
  [[K,'Weather department: \u201cMinnesota, provided at no charge.\u201d'],[D,'Santa Barbara, provided at considerable charge.']],
  [[D,'The crossword had clues about them. Solved, the credits say, \u201cwith a dictionary, unopened.\u201d'],[K,'Who needs a dictionary when you ARE the clues?']],
  [[K,'Door eight was a mad lib. Eight words, given blind.'],[D,'And the note came back with her words in gold.'],[K,'I would have said \u201cpickle\u201d for all eight.'],[D,'That is why nobody lets you near a mad lib.']],
  [[D,'He hid the whole plan behind a star. Draw a star on the sky and it opens.'],[K,'What\u2019s in the plan?'],[D,'Her business, Kathie Lee. Her ideas, with help on offer.'],[K,'No pressure.'],[D,'None. The page says so.']],
  [[K,'There\u2019s a button. \u201cThe one thing to do today.\u201d'],[D,'One thing. I like one thing.'],[K,'I did one thing today. I found the champagne.']],
  [[D,'The airplane up there tows a banner of whatever she has ticked off.'],[K,'Good news only?'],[D,'Good news only. That\u2019s its whole job.'],[K,'I want that job.']],
  [[K,'Molly is John\u2019s. Twig is Brandi\u2019s. Twig came to Minnesota.'],[D,'In the snow.'],[K,'He\u2019s from Santa Barbara, Dick. He thinks the snow is a prank.']],
  [[D,'Molly: \u201cas the other very patient dog, from Minnesota, watching the snow.\u201d'],[K,'Twig: \u201cas the very patient dog, listening for the car.\u201d'],[D,'Patient is doing a lot of work in both of those.']],
  [[K,'Stunts: Twig, \u201cwho did not consent.\u201d'],[D,'He consented to the climbing.'],[K,'Dick!'],[D,'It\u2019s in the show, Kathie Lee. It\u2019s a true story.']],
  [[D,'The rope. Watch the rope. They have been at that rope since Christmas.'],[K,'Who\u2019s winning?'],[D,'Molly, by weight. Twig, by enthusiasm.']],
  [[K,'Twig wanted the puzzles harder. He\u2019s listed as difficulty consultant.'],[D,'He also has a second assistant. A squeaky toy.'],[K,'Cody had a squeaky toy.'],[D,'Everything comes back to Cody.']],
  [[D,'Dogs in party hats. Did you see? Molly\u2019s is pink.'],[K,'Twig\u2019s is gold. He asked for gold.'],[D,'He did not ask for anything. He\u2019s a dog.'],[K,'He asked with his eyes.']],
  [[K,'Draw a circle and a hot-air balloon lifts off. \u201cUp, up and away.\u201d'],[D,'I flew a car, Kathie Lee. Chitty Chitty Bang Bang. I am not impressed by a balloon.'],[K,'You\u2019re a little impressed.'],[D,'I\u2019m a little impressed.']],
  [[D,'The workshop has a thaumatrope. The Wonder-Turner.'],[K,'A what?'],[D,'You spin it and two pictures become one.'],[K,'Like us.'],[D,'Nothing like us. We are two pictures that stay two pictures.']],
  [[K,'There\u2019s a toy called Hold Still. The stars run from your finger until you stop trying.'],[D,'Solved by not trying.'],[K,'I have never solved anything that way.'],[D,'I have solved everything that way.']],
  [[D,'The snowflake. You fold it with your finger and cut it.'],[K,'I made one. It looked like a doily.'],[D,'All snowflakes look like doilies, Kathie Lee. That\u2019s what a doily is.']],
  [[K,'The Weave. Lines over lines, and a picture appears.'],[D,'Barrier grid. 1898. I was there.'],[K,'You were not.'],[D,'I was nearly there.']],
  [[D,'The Twig line drawing, in eight threads. Red leaning orange, orange, yellow leaning green\u2026'],[K,'\u2026green, teal, sky blue, blue leaning violet, violet.'],[D,'You memorized the threads?'],[K,'I had a lot of time in the booth, Dick.']],
  [[K,'The line drawing is credited to John: \u201cone continuous mistake, corrected eight times.\u201d'],[D,'That is also my dance career.']],
  [[D,'Continuity: nobody. \u201cMistakes are canon.\u201d'],[K,'I love a show where mistakes are canon.'],[D,'You hosted one for fifteen years.'],[K,'Eleven. And the wine was canon.']],
  [[K,'Legal: Brandi. \u201cPlease do not sue us.\u201d'],[D,'Standard clause.'],[K,'Is it?'],[D,'On this page it is.']],
  [[D,'The credits roll like a film. Two columns. Twig ghosted behind them.'],[K,'And a handwritten \u201cI love you\u201d behind Twig.'],[D,'Behind everything, really.'],[K,'Behind everything.']],
  [[K,'The whole calendar ended the same way every day. \u201cI love you.\u201d'],[D,'Every day, the same ending.'],[K,'The only ending worth repeating.']],
  [[D,'Draw a heart on the sky and hearts come out.'],[K,'What if I draw a bigger heart?'],[D,'Bigger hearts.'],[K,'I am going to be here all night.']],
  [[K,'The string lights up top. One bulb out, on purpose.'],[D,'Set decoration. It\u2019s in the credits.'],[K,'Which bulb?'],[D,'If I told you, it wouldn\u2019t be on purpose.']],
  [[D,'The swing swings by itself.'],[K,'Who\u2019s on it?'],[D,'Nobody. It\u2019s a playground at night, Kathie Lee. It\u2019s a mood.'],[K,'It\u2019s a little spooky.'],[D,'It\u2019s a little romantic.'],[K,'Spooky-romantic.']],
  [[K,'The clock on the post keeps her time. A sweeping second hand.'],[D,'Which is the correct kind of second hand.'],[K,'You have opinions about second hands.'],[D,'I am a hundred and one. I have opinions about seconds.']],
  [[D,'That moon. Just a dot. Minimal.'],[K,'On the old pages the moon winked at you.'],[D,'The moon knows, Kathie Lee.'],[K,'The moon knows.']],
  [[K,'Christmas is over on this page. The tree became a clock.'],[D,'That\u2019s growth.'],[K,'That\u2019s a clock.'],[D,'Growth, Kathie Lee.']],
  [[D,'The invitation says \u201cDraw on the sky. Each shape opens a different project.\u201d'],[K,'What does a square open?'],[D,'Nothing. Nobody has drawn a square worth opening.'],[K,'I\u2019m going to draw a square.'],[D,'Please do.']],
  [[K,'A letter B opens the workshop. B for Brandi.'],[D,'B for Bert. The chimney sweep.'],[K,'Nobody is thinking about Bert.'],[D,'I am always thinking about Bert.']],
  [[D,'Twenty twenty-six, Kathie Lee. What a year for these two.'],[K,'Two trips in December alone. Three if you count the one home.'],[D,'I count the one home.'],[K,'Nobody counts the one home.']],
  [[K,'They sent a Christmas card where you solve a puzzle first.'],[D,'Earn the card.'],[K,'Earn the card! I\u2019d have sent a photo of the dogs and gone to bed.'],[D,'That\u2019s the Instagram version.'],[K,'There IS an Instagram version.']],
  [[D,'Their stick figures put on the clothes from the real photo. Then the photo appears.'],[K,'Through sparkles. No cut-outs. No wipes.'],[D,'Who told you that?'],[K,'There was a memo.']],
  [[K,'Dick, is it true you\u2019re a hundred and one?'],[D,'Since the thirteenth.'],[K,'And you\u2019re hosting a New Year\u2019s Eve special for two people and two dogs.'],[D,'Best gig since the penguins.']],
  [[D,'Kathie Lee, you did this in Times Square for years.'],[K,'In the cold, Dick. Standing. For hours.'],[D,'And here?'],[K,'Here there\u2019s a couch. And dogs. And the champagne is animated, so it never runs out.']],
  [[K,'Everyone has a story, Dick.'],[D,'Theirs is: Minnesota, California, two dogs and a rope.'],[K,'I have heard worse pitches.']],
  [[D,'I would like to point out that I have not sung once tonight.'],[K,'The night is young.'],[D,'Chim chim cher-ee, Kathie Lee.'],[K,'There it is.']],
  [[K,'Put on a happy face, Dick.'],[D,'That\u2019s mine. You can\u2019t use that.'],[K,'I have been using it since 1985.']],
  [[D,'Regis would have loved this.'],[K,'Reeg would have hated the gestures. He\u2019d draw a star and open the balloon.'],[D,'And blame the page.'],[K,'And blame the page!']],
  [[K,'If my friends could see me now.'],[D,'Was that the cruise?'],[K,'That was the cruise.'],[D,'Is this the cruise?'],[K,'This is better than the cruise. No buffet, but the dogs are better.']],
  [[D,'Supercalifragilistic\u2014'],[K,'No.'],[D,'\u2014expiali\u2014'],[K,'Dick.'],[D,'\u2026docious. Sorry. It leaks out.']],
  [[K,'You know what this page is, Dick? A love letter with a gesture recognizer.'],[D,'Most love letters should have one.'],[K,'Mine were in cursive.'],[D,'Cursive is a gesture recognizer with better handwriting.']],
  [[D,'John\u2019s dad made wooden puzzles for John\u2019s mom.'],[K,'And now John makes puzzles for Brandi.'],[D,'That\u2019s the whole arc, Kathie Lee.'],[K,'That\u2019s the arc.']],
  [[K,'I heard Twig thinks every car is her car.'],[D,'Every car is a possibility.'],[K,'That is a very Twig way to live.'],[D,'It\u2019s the only way to live.']],
  [[D,'It\u2019s {time} in Minnesota. {left} to midnight.'],[K,'And in Santa Barbara?'],[D,'Two hours earlier and nobody there to see it.'],[K,'Twig\u2019s heart is there.'],[D,'Twig\u2019s heart is on the couch.']],
  [[K,'Dick, what\u2019s your resolution?'],[D,'To be a hundred and two.'],[K,'That\u2019s a good one.'],[D,'It\u2019s mostly waiting.']],
  [[D,'A trip tracker told her \u201cFix your hair\u201d with one minute to go.'],[K,'I would have fixed my hair.'],[D,'She was driving, Kathie Lee.'],[K,'I would have fixed it at a light.']],
  [[K,'11:11 on the countdown and the page said \u201cmake a wish.\u201d'],[D,'What did she wish for?'],[K,'Dick. He landed. Work it out.']],
  [[D,'The plane on the trip page did a loop-the-loop if you tapped it.'],[K,'\u201cThe FAA has been notified.\u201d'],[D,'Nobody notified the FAA.'],[K,'The FAA has enough going on.']],
  [[K,'There was a Konami code on the old page. Disco mode. Twelve seconds.'],[D,'Twelve seconds of disco is the correct amount of disco.'],[K,'Says you.'],[D,'Says a man who has done the other amounts.']]];
/* Tonight's bank, written fresh on the evening of Dec 31 for the last hours to midnight. Paced to last until midnight exactly. */
const TONIGHT=[
  [[D,'It\u2019s {time}, Kathie Lee. {left} to midnight.'],[K,'You say that like it\u2019s news.'],[D,'It\u2019s the only news I have that nobody has heard.']],
  [[K,'Dick, what are the dogs doing right now?'],[D,'Molly is on the spot. Twig is on Molly.'],[K,'Already?'],[D,'It\u2019s New Year\u2019s Eve. He\u2019s celebrating early.']],
  [[D,'Let\u2019s talk about the couch.'],[K,'We\u2019ve talked about the couch.'],[D,'Not the middle cushion.'],[K,'What about it?'],[D,'Nobody sits on it. They\u2019re both on one end.']],
  [[K,'A question from the audience.'],[D,'There is no audience.'],[K,'Brandi is the audience.'],[D,'Then it\u2019s a good question.']],
  [[D,'What I like about a sweeping second hand.'],[K,'Here we go.'],[D,'It doesn\u2019t tick. It just goes. Like a good year.'],[K,'That was almost nice.'],[D,'Almost is my range.']],
  [[K,'I did Times Square in the rain once.'],[D,'Here it\u2019s snowing, and we\u2019re inside, and we\u2019re a drawing.'],[K,'Best weather I\u2019ve ever worked.']],
  [[D,'Brandi, if you look at the clock on the post, both hands will meet at the top.'],[K,'Eventually.'],[D,'Eventually is the whole point of a clock.']],
  [[K,'What\u2019s Twig\u2019s plan for midnight?'],[D,'Same as every minute. Molly.'],[K,'And Molly\u2019s?'],[D,'To step out from under it with dignity.']],
  [[D,'Did you know the snowflake toy folds with your finger?'],[K,'I made six. They all looked like doilies.'],[D,'Six doilies. That\u2019s a tablecloth.']],
  [[K,'The Christmas card went to the family. Who\u2019s getting the New Year\u2019s card?'],[D,'Everyone else.'],[K,'That\u2019s a lot of people.'],[D,'That\u2019s why it has fireworks.']],
  [[D,'In the New Year\u2019s card they count down from ten while she twirls.'],[K,'Who counts?'],[D,'The sky counts.'],[K,'The sky can\u2019t count.'],[D,'It can tonight.']],
  [[K,'The photos at the end of the new card. The two of them by the tree, in the headbands.'],[D,'Horns. Coupes. One where he has the horn on his nose.'],[K,'And the last one?'],[D,'The last one is the hug. It stays.']],
  [[D,'Minnesota in December. Why would anyone fly into it?'],[K,'You know why.'],[D,'I know why. I want you to say it.'],[K,'For the dogs.'],[D,'For the dogs.']],
  [[K,'Regis would have made a bet on which dog moves first at midnight.'],[D,'Twig.'],[K,'Obviously Twig.'],[D,'Then it\u2019s not a bet.']],
  [[D,'The string lights. Gold and silver now. Christmas is over.'],[K,'One bulb is still out.'],[D,'Set decoration.'],[K,'It\u2019s been out for weeks.'],[D,'Very committed set decoration.']],
  [[K,'You\u2019ve been a hundred and one for eighteen days.'],[D,'Nineteen at midnight.'],[K,'That\u2019s not how it works.'],[D,'It is in the booth.']],
  [[D,'Three monitors, Kathie Lee. He reads brains on three monitors.'],[K,'And builds a playground on a fourth?'],[D,'On his phone. Between brains.'],[K,'I can\u2019t find my glasses between anything.']],
  [[K,'I want to talk about the mad lib.'],[D,'Door eight.'],[K,'She gave him eight words blind, and he read them back in gold.'],[D,'What did she give him?'],[K,'Her business, Dick. Literally. Her words.']],
  [[D,'The Tower of Hanoi nearly made the calendar.'],[K,'What is that?'],[D,'Discs on pegs. You move them one at a time.'],[K,'Sounds like my luggage.'],[D,'It\u2019s exactly your luggage.']],
  [[K,'Tonight\u2019s sponsor.'],[D,'There is no sponsor.'],[K,'Tonight\u2019s sponsor is the fridge, at two in the morning.'],[D,'Craft services.'],[K,'Craft services!']],
  [[D,'The plane will tow the year in review later. Three things at a time.'],[K,'Which three?'],[D,'Whichever three come next. It\u2019s a review, not a ranking.']],
  [[K,'Dec 11, Minnesota to Santa Barbara. Dec 14, the curb. Dec 22, wheels down.'],[D,'Dec 25, the card. Dec 30, Twig meets Molly.'],[K,'Dec 31?'],[D,'This. You\u2019re looking at it.']],
  [[D,'The credits said continuity was nobody.'],[K,'And tonight?'],[D,'Tonight continuity is me, and I\u2019m a hundred and one.'],[K,'So, nobody.'],[D,'So, nobody.']],
  [[K,'The swing is still going.'],[D,'It was going when we got here.'],[K,'It\u2019ll be going when we leave.'],[D,'We\u2019re not leaving, Kathie Lee. We\u2019re a booth.']],
  [[D,'Did you try the thaumatrope?'],[K,'The Wonder-Turner. I spun it until the two pictures were one.'],[D,'What were they?'],[K,'Them. Obviously them.'],[D,'Obviously.']],
  [[K,'A star, top left. A moon, just a dot.'],[D,'Minimal sky.'],[K,'Everything else is her job.'],[D,'She draws the rest.']],
  [[D,'The plan behind the star. Has she opened it tonight?'],[K,'It\u2019s New Year\u2019s Eve, Dick.'],[D,'One thing to do today.'],[K,'Today the one thing is the couch.']],
  [[K,'Hoda would be crying already.'],[D,'Hoda cries at a good sandwich.'],[K,'It was a very good sandwich.']],
  [[D,'Ninety minutes out, Times Square starts the famous people.'],[K,'We are the famous people.'],[D,'We\u2019re drawings of the famous people.'],[K,'Close enough for Minnesota.']],
  [[K,'Cody texted.'],[D,'He did?'],[K,'No. But I like to say it near midnight. It helps.']],
  [[D,'Molly, watching the snow. Her whole Christmas.'],[K,'Twig, listening for a car. His whole Christmas.'],[D,'And then the car came.'],[K,'And then the car came.']],
  [[K,'Brandi solved a two-by-two cube for door seven.'],[D,'With patience.'],[K,'I solved one once. I peeled the stickers.'],[D,'That is not solving.'],[K,'It is where I\u2019m from.']],
  [[D,'The sudoku. Two of them. One easy, one hard.'],[K,'Which one took longer?'],[D,'The easy one. She was being careful.'],[K,'That\u2019s her, isn\u2019t it.'],[D,'That\u2019s her.']],
  [[K,'The nonogram was a heart.'],[D,'Everything was a heart, sooner or later.'],[K,'The crossword?'],[D,'The crossword was about them. So, a heart with clues.']],
  [[D,'John\u2019s dad made wooden puzzles for John\u2019s mom. I keep coming back to it.'],[K,'Because it\u2019s the whole thing.'],[D,'Because it\u2019s the whole thing.']],
  [[K,'What happens at midnight, exactly?'],[D,'Twelve strikes. Fireworks. And then the fireworks turn into things.'],[K,'What things?'],[D,'The year, Kathie Lee. The year turns into things.']],
  [[D,'Seventeen drawings. I counted.'],[K,'Which is your favourite?'],[D,'The last one.'],[K,'What is it?'],[D,'Wait for it.']],
  [[K,'I\u2019m told the ball comes down the pole in the last minute.'],[D,'Above the clock. Sparkling.'],[K,'Who polishes it?'],[D,'Nobody. Very reliable.']],
  [[D,'Chim chim cher-ee.'],[K,'Not yet.'],[D,'I\u2019m pacing myself.'],[K,'That was pacing?'],[D,'That was a warm-up.']],
  [[K,'You know what they\u2019re doing right now? Nothing.'],[D,'Same couch. Same dogs.'],[K,'Best nothing there is.']],
  [[D,'The champagne in the footer has been full since four.'],[K,'It\u2019s animated.'],[D,'It\u2019s aspirational.'],[K,'It\u2019s animated, Dick.']],
  [[K,'Santa Barbara is two hours behind.'],[D,'So in Santa Barbara it\u2019s still cocktail hour.'],[K,'It\u2019s always cocktail hour in Santa Barbara.'],[D,'That\u2019s why nobody\u2019s there tonight.']],
  [[D,'Tonight\u2019s weather: Minnesota, at no charge.'],[K,'With a wind chill.'],[D,'The wind chill is the charge.']],
  [[K,'The Hold Still toy. The stars run from your finger.'],[D,'Until you stop trying.'],[K,'That\u2019s a New Year\u2019s resolution, right there.'],[D,'Stop trying?'],[K,'Stop chasing.'],[D,'Better.']],
  [[D,'The Weave. You slide a grid and a picture comes through.'],[K,'What was the picture?'],[D,'Them, Kathie Lee. It\u2019s always them.'],[K,'I should have guessed.']],
  [[K,'Dick, sing something.'],[D,'Not yet.'],[K,'You\u2019ve been saying not yet since Truman.'],[D,'Truman never asked.']],
  [[D,'A trilogy. Countdown to Brandi. Missing Brandi. Countdown to Brandi.'],[K,'And now?'],[D,'Now there\u2019s no countdown. Just a clock.'],[K,'That\u2019s the happy ending.'],[D,'That\u2019s the happy ending.']],
  [[K,'Eleven-eleven came and went on the trip page. Make a wish.'],[D,'Tonight there\u2019s a twelve-twelve.'],[K,'That\u2019s not a thing.'],[D,'It is in the booth.']],
  [[D,'The mistletoe was at the bottom of the old page.'],[K,'A terrible influence.'],[D,'Where is it now?'],[K,'Gone. Christmas is over.'],[D,'They don\u2019t need it.']],
  [[K,'Let\u2019s check in with the rope.'],[D,'Rope, day nine. Molly by weight. Twig by enthusiasm.'],[K,'Any change?'],[D,'None expected before 2028.']],
  [[D,'When the calendar ended it said I love you, every day.'],[K,'The only ending worth repeating.'],[D,'And we don\u2019t repeat anything else tonight.'],[K,'Not one thing.'],[D,'Not one.']],
  [[K,'I want to thank the star.'],[D,'For what?'],[K,'It\u2019s a firework AND a door to the plan. That\u2019s range.'],[D,'It\u2019s a good star.']],
  [[D,'Did she see the Christmas card on Instagram?'],[K,'Everyone saw it on Instagram.'],[D,'The one you don\u2019t have to solve.'],[K,'I solved it anyway.'],[D,'You can\u2019t solve a video.'],[K,'I did.']],
  [[K,'Bert would have loved this page.'],[D,'Bert would have drawn on the sky with chalk.'],[K,'Would it open anything?'],[D,'For Bert? Everything opens for Bert.']],
  [[D,'I played a doctor for eight years.'],[K,'Diagnosis Murder.'],[D,'Never once read a scan. I pointed at them.'],[K,'John reads them.'],[D,'John reads them. I pointed.']],
  [[K,'A penguin would improve this booth.'],[D,'Everything is improved by a penguin.'],[K,'Brandi, draw a penguin.'],[D,'It won\u2019t open anything.'],[K,'It\u2019ll open my heart.']],
  [[D,'The ottoman. I tripped over it every week for five years.'],[K,'Is there an ottoman here?'],[D,'The rope, Kathie Lee. The rope is the ottoman.']],
  [[K,'The credits listed Twig as difficulty consultant.'],[D,'He wanted it harder.'],[K,'And tonight?'],[D,'Tonight he wants it Molly.']],
  [[D,'Twenty twenty-six. Two trips in December.'],[K,'Three with the one home.'],[D,'Nobody counts the one home.'],[K,'She counts it. She drove it.'],[D,'Fair.']],
  [[K,'A curb in Santa Barbara, seventeen days ago.'],[D,'And now a couch in Minnesota.'],[K,'That\u2019s the whole movie.'],[D,'It\u2019s a short movie.'],[K,'The best ones are.']],
  [[D,'Brandi, the glasses in the footer clink if you tap them.'],[K,'She knows.'],[D,'Tap them at midnight.'],[K,'She knows, Dick.']],
  [[K,'One thing I learned in Times Square.'],[D,'Go on.'],[K,'Nobody remembers the countdown. They remember who they were standing next to.'],[D,'That\u2019s good.'],[K,'It\u2019s mine. I\u2019m keeping it.']],
  [[D,'Sky Club. Time for a cookie.'],[K,'The cookie is load-bearing.'],[D,'Tonight the cookie is champagne.'],[K,'The champagne is load-bearing.']],
  [[K,'Speed strolling to F13.'],[D,'MSP\u2019s own sport.'],[K,'Tonight the gate is the couch.'],[D,'No strolling required.']],
  [[D,'The playlist. Songs added while taxiing.'],[K,'Titles withheld.'],[D,'Why?'],[K,'Because some things are theirs, Dick.'],[D,'Fair enough.']],
  [[K,'Dan\u2019s Jeep. 494 all the way.'],[D,'A quiet hero.'],[K,'Where is Dan tonight?'],[D,'Wherever quiet heroes go on New Year\u2019s Eve. Bed, probably.']],
  [[D,'Seat 1C.'],[K,'Front row.'],[D,'For the couch, they\u2019re both in 1C.'],[K,'There\u2019s only one 1C.'],[D,'That\u2019s the trick.']],
  [[K,'Forty songs was the wait on the trip page.'],[D,'Tonight the wait is {left}.'],[K,'How many songs is that?'],[D,'Enough. Don\u2019t skip the intro.']],
  [[D,'The sleeping John scene. Hearts out of his chest.'],[K,'He\u2019s really been missing her.'],[D,'Not tonight.'],[K,'Not tonight.']],
  [[K,'Props department: one beanie, white star.'],[D,'Is she wearing it?'],[K,'Indoors? It\u2019s Minnesota. Probably.']],
  [[D,'The hot-air balloon. Draw a circle and it lifts off.'],[K,'Where does it go?'],[D,'Up, up and away.'],[K,'That\u2019s not a place.'],[D,'It is on this page.']],
  [[K,'Dick, what\u2019s the first thing you\u2019ll do in 2027?'],[D,'Sing.'],[K,'I was afraid of that.']],
  [[D,'Kathie Lee, what\u2019s the first thing you\u2019ll do in 2027?'],[K,'Draw a square.'],[D,'It won\u2019t open anything.'],[K,'Then I\u2019ll draw a bigger square.']],
  [[K,'Brandi, what\u2019s the first thing you\u2019ll do?'],[D,'She doesn\u2019t have to answer.'],[K,'She\u2019s on the couch. She\u2019s already doing it.']],
  [[D,'Tonight the fireworks get more frequent as we go.'],[K,'Who decided that?'],[D,'Physics.'],[K,'That\u2019s not physics.'],[D,'Booth physics.']],
  [[K,'Balloons keep going up the sky.'],[D,'Somebody keeps letting go.'],[K,'Of what?'],[D,'Of 2026, Kathie Lee. A bunch at a time.']],
  [[D,'The workshop had five toys. They picked the constellation.'],[K,'For the card.'],[D,'Turn the sky until the stars are them.'],[K,'That\u2019s every night, isn\u2019t it.'],[D,'That\u2019s the card.']],
  [[K,'What did the other four toys do?'],[D,'They\u2019re still in the workshop. Draw a B.'],[K,'I thought nobody was supposed to know.'],[D,'Brandi is allowed to know. It\u2019s hers.']],
  [[D,'Auld Lang Syne, at midnight, on a tone synth.'],[K,'Reviews will be mixed.'],[D,'I\u2019ll like it.'],[K,'You like everything.'],[D,'It\u2019s my one trick.']],
  [[K,'I miss Regis.'],[D,'I know.'],[K,'He\u2019d have drawn a star and opened the balloon.'],[D,'And blamed the page.'],[K,'And blamed me.'],[D,'And blamed you.']],
  [[D,'Molly has a pink party hat.'],[K,'Twig, gold.'],[D,'He asked with his eyes.'],[K,'He asks for everything with his eyes.'],[D,'It works.']],
  [[K,'A firework becomes Twig in eight threads at midnight.'],[D,'Red leaning orange to violet.'],[K,'I still have them memorized.'],[D,'You had a long night in here.']],
  [[D,'There\u2019s a drawing of Molly in the show, in her hat.'],[K,'Watching the snow?'],[D,'Watching the fireworks. She\u2019s a drawing. She can look where she likes.']],
  [[K,'When the fireworks finish, the words come.'],[D,'Her name, in his handwriting.'],[K,'The handwriting font.'],[D,'Close enough, Kathie Lee. It\u2019s the thought.']],
  [[D,'The last drawing says I love you.'],[K,'You said to wait for it.'],[D,'I couldn\u2019t.'],[K,'You never can.']],
  [[K,'What do the dogs get at midnight?'],[D,'Hearts. Sixty of them, over the scene.'],[K,'And Twig gets\u2026'],[D,'Twig gets his moment. He always gets his moment.']],
  [[D,'Everyone has a story, Kathie Lee.'],[K,'That\u2019s my line.'],[D,'Theirs is a good one.'],[K,'It is.'],[D,'I\u2019m giving it back now.'],[K,'Thank you.']],
  [[K,'The page says where work becomes play.'],[D,'Tonight there\u2019s no work.'],[K,'So it\u2019s just play.'],[D,'It\u2019s just play.']],
  [[D,'The first thing on this page was a countdown to her.'],[K,'And tonight it\u2019s a countdown with her.'],[D,'Better preposition.'],[K,'Best preposition.']],
  [[K,'Fix your hair, the tracker said, with one minute to go.'],[D,'Tonight, with one minute to go?'],[K,'Nobody has to fix anything.'],[D,'Nobody has to fix anything.']],
  [[D,'A Konami code used to start disco mode for twelve seconds.'],[K,'What starts it now?'],[D,'Midnight, Kathie Lee. Midnight is the code.']],
  [[K,'Brandi, if you\u2019re wondering, we don\u2019t repeat ourselves tonight.'],[D,'Not once.'],[K,'Everything you hear, you hear once.'],[D,'Like a year.']],
  [[D,'The ornaments went in rainbow order on the old page.'],[K,'Finally.'],[D,'Tonight the fireworks come in whatever order they like.'],[K,'Good for them.']],
  [[K,'You know what I\u2019d put in a time capsule from tonight?'],[D,'The rope.'],[K,'The rope.'],[D,'Nobody would understand it.'],[K,'They would.']],
  [[D,'It\u2019s {time}. The sign under the clock says {left}.'],[K,'It\u2019s been saying things all day.'],[D,'It\u2019s nearly done.'],[K,'Then it says 2027 and rests.'],[D,'It\u2019s earned it.']],
  [[K,'Final thought before the last stretch.'],[D,'Go on.'],[K,'Two people, two dogs, one couch, one sky.'],[D,'And a booth.'],[K,'And a booth nobody asked for.'],[D,'Best kind.']]];
/* by the time left to midnight, once each, in order as it falls past them */
const MILESTONES=[
  [6*HOUR,[[D,'Six hours to midnight, Kathie Lee.'],[K,'In Santa Barbara that\u2019s eight.'],[D,'Nobody\u2019s in Santa Barbara.'],[K,'Twig\u2019s heart is in Santa Barbara.']]],
  [5*HOUR,[[K,'Five hours. Pace yourself.'],[D,'I am a hundred and one. I have been pacing myself since Truman.']]],
  [4*HOUR,[[D,'Four hours to go. The dogs have switched ends of the rope.'],[K,'Is that allowed?'],[D,'There are no rules at the rope.']]],
  [3*HOUR,[[K,'Three hours. The sign under the clock is counting.'],[D,'It\u2019s been counting all day, Kathie Lee.'],[K,'I\u2019ve been looking at the champagne.']]],
  [2*HOUR,[[D,'Two hours. Somewhere, Molly has found the one spot on the couch.'],[K,'Twig\u2019s spot?'],[D,'It\u2019s all Twig\u2019s spot. He lets her have it.']]],
  [HOUR,[[K,'One hour to midnight. Dick, how are you feeling?'],[D,'Like it\u2019s 1964 and I\u2019ve got a chimney to sweep.'],[K,'You can\u2019t sweep a chimney here.'],[D,'Watch me draw one.']]],
  [45*MIN,[[D,'Forty-five minutes. The neighbors have started early.'],[K,'Those are our fireworks, Dick.'],[D,'Then we\u2019ve started early.']]],
  [30*MIN,[[K,'Half an hour. This is when Times Square gets loud.'],[D,'This is when the Playground gets\u2026 slightly more lit.'],[K,'The swing is still going.'],[D,'The swing never stops. It is the one thing on this page with no off switch.']]],
  [20*MIN,[[D,'Twenty minutes. I would like to remind everyone that the star, top left, is a firework.'],[K,'You have said that six times.'],[D,'It\u2019s a very good firework.']]],
  [15*MIN,[[K,'Fifteen minutes. Brandi, if you\u2019re reading this, he built this instead of sleeping.'],[D,'Between cases.'],[K,'Between cases!']]],
  [10*MIN,[[D,'Ten minutes to midnight.'],[K,'Ten minutes. The ball comes out at one.'],[D,'The ball?'],[K,'The ball, Dick. Times Square has a ball. We have a ball. It\u2019s on the clock.'],[D,'Of course we have a ball.']]],
  [5*MIN,[[K,'Five minutes. Molly is asleep.'],[D,'Molly is always asleep at five minutes to anything.'],[K,'Twig?'],[D,'Twig is listening for a car.']]],
  [3*MIN,[[D,'Three minutes. Glasses up.'],[K,'They have been up since four o\u2019clock.']]],
  [2*MIN,[[K,'Two minutes, everybody. Find the person you want to kiss.'],[D,'They\u2019re on the same couch, Kathie Lee.'],[K,'Then find the dog you want to kiss.']]],
  [60000,[[D,'One minute! There goes the ball.'],[K,'Look at it sparkle.'],[D,'Sixty seconds, Brandi.'],[K,'Hold on to something. Preferably John.']]],
  [30000,[[K,'Thirty seconds.'],[D,'The dogs can feel it.']]],
  [20000,[[D,'Twenty.'],[K,'Dick, I\u2019m not ready.'],[D,'Nobody is ever ready. That\u2019s what midnight is for.']]],
  [11000,[[K,'Here we go.']]]];
const STRIKE=[[D,'HAPPY NEW YEAR!'],[K,'Happy New Year, Brandi! Happy New Year, John!'],[D,'Happy New Year, Molly. Happy New Year, Twig. Get off her.']];
/* the midnight show: a drawing, its hues for the shell, what the booth says as it resolves */
const SHOW=[
  ['year',[45,50,55],[[K,'There it is. 2027. In gold.']]],
  ['heart',[340,350,0],[[D,'And a heart. Her shape. She drew one on the sky for door seven.']]],
  ['star',[45,50,55],[[K,'The star. The one you draw to open everything.']]],
  ['twig',[0,30,60,120,200,270],[[D,'Oh, Kathie Lee. It\u2019s Twig. In eight threads.'],[K,'Red leaning orange to violet. I told you I memorized them.']]],
  ['molly',[40,45,50],[[K,'And Molly! Watching the snow.'],[D,'In a party hat.']]],
  ['plane',[200,210,220],[[D,'The plane. Towing the good news.'],[K,'Delta 3803, on time for once.']]],
  ['balloon',[45,340,200],[[K,'Up, up and away.'],[D,'I\u2019m a little impressed.']]],
  ['flutes',[45,50,55],[[D,'Glasses up.'],[K,'They have been up since four.']]],
  ['swing',[200,210,220],[[K,'The swing.'],[D,'Spooky-romantic.']]],
  ['b',[45,50,55],[[D,'B.'],[K,'For Brandi.'],[D,'For Bert.'],[K,'For Brandi, Dick.']]],
  ['snowflake',[200,210,220],[[K,'A snowflake. The gold one was the only one that counted.']]],
  ['clock',[45,50,55],[[D,'The clock. Both hands up. Her time.']]],
  ['doors',[140,150,160],[[K,'Eight doors.'],[D,'Eight for eight.']]],
  ['cube',[45,340,200],[[D,'The pocket cube. Solved with patience.'],[K,'Two by two.']]],
  ['dancers',[340,350,0],[[K,'Oh. It\u2019s them.'],[D,'It\u2019s them.'],[K,'Dancing.'],[D,'They have a dance, Kathie Lee. You cried at it.'],[K,'I\u2019m crying at it now.']]],
  ['brandi',[45,50,55],[[D,'Brandi.'],[K,'In his handwriting.'],[D,'In the handwriting font. Close enough.']]],
  ['love',[340,350,0],[[K,'And every day, the same ending.'],[D,'I love you.'],[K,'I love you.'],[D,'From John. Not from us. Well. A little from us.']]]];
const AFTER=[[[D,'That\u2019s the show, Kathie Lee.'],[K,'That\u2019s the show.'],[D,'Go to bed, you two. Take the dogs.'],[K,'Happy 2027, Brandi.'],[D,'Happy 2027. Chim chim cher-ee.'],[K,'Let him have it.']],
  [[K,'Twig celebrated in his own way.'],[D,'He is not a dog, he\u2019s a tradition.']],
  [[D,'Auld Lang Syne, played by a tone synth.'],[K,'Reviews mixed.'],[D,'I liked it.'],[K,'You like everything.'],[D,'I am a hundred and one. I have earned liking everything.']],
  [[K,'The booth is closed. The sky is open.'],[D,'Draw on it, Brandi.'],[K,'We\u2019ll be here next year.'],[D,'God willing.'],[K,'And the dogs.']]];
const MORNING=[
  [[D,'Good morning, Brandi. Happy New Year.'],[K,'We stayed up. For you. All night.'],[D,'You stayed up.'],[K,'The champagne is animated, Dick. It never ran out.']],
  [[K,'If you missed midnight, there\u2019s a button under us. Watch it again.'],[D,'Twig came out in eight colors. Molly came out in a party hat.'],[K,'And then it said I love you.'],[D,'It always says I love you.']],
  [[D,'2027. Day one. Nothing to do today.'],[K,'There\u2019s a button that says one thing.'],[D,'One thing is optional on January first.'],[K,'Everything is optional on January first.']],
  [[K,'How are the dogs this morning?'],[D,'Molly: asleep. Twig: listening for a car.'],[K,'Which car?'],[D,'Any car.']],
  [[D,'Resolutions, Kathie Lee?'],[K,'I am going to draw a square until it opens something.'],[D,'I am going to be a hundred and two.'],[K,'That\u2019s a good one.'],[D,'It\u2019s mostly waiting.']],
  [[K,'Fun fact: the clock on the post is already in 2027.'],[D,'The clock is always in whatever year it is, Kathie Lee.'],[K,'I knew that.']],
  [[D,'The plane this morning is towing \u201cHappy 2027.\u201d'],[K,'Good news only.'],[D,'Good news only.']],
  [[K,'Twig did his thing at midnight. Climbed right on.'],[D,'He\u2019s not a dog, he\u2019s a tradition.']],
  [[D,'To everyone in Minnesota: it\u2019s cold.'],[K,'To everyone in Santa Barbara: don\u2019t tell them.']],
  [[K,'Brandi, happy new year from both of us. As ourselves, more or less.'],[D,'Neither of us was consulted.'],[K,'We would have said yes.']],
  [[D,'A curb in Santa Barbara, two and a half weeks ago. Now, the first morning of a year.'],[K,'That\u2019s a story, Dick.'],[D,'Everyone has one.'],[K,'That\u2019s my line.'],[D,'It\u2019s a good line.']],
  [[K,'It\u2019s {time} on January first. Where is everyone?'],[D,'Asleep, Kathie Lee. Like sensible people.'],[K,'We\u2019re not asleep.'],[D,'We\u2019re not people. We\u2019re a booth.']],
  [[D,'First sunrise of 2027 in Minnesota.'],[K,'Did you see it?'],[D,'I\u2019m a drawing, Kathie Lee. I saw a gradient.']],
  [[K,'Resolution check, Dick.'],[D,'I have not sung.'],[K,'You sang at midnight.'],[D,'Midnight was last year.']],
  [[D,'Breakfast report: the fridge, at two in the morning, has been visited.'],[K,'By whom?'],[D,'Continuity declined to say.']],
  [[K,'Twig\u2019s New Year\u2019s resolution.'],[D,'To get on Molly.'],[K,'That\u2019s not a resolution, that\u2019s a Tuesday.'],[D,'For Twig, every day is a Tuesday.']],
  [[D,'Molly\u2019s resolution.'],[K,'Go on.'],[D,'To find the one spot on the couch.'],[K,'She found it.'],[D,'She found it in 2026. She\u2019s keeping it.']],
  [[K,'Hoda would have loved this.'],[D,'Hoda loves everything.'],[K,'That\u2019s my line about you.'],[D,'It\u2019s a good line. It goes around.']],
  [[D,'The plan is still behind the star. Day one of the year.'],[K,'One thing to do today.'],[D,'The button says so.'],[K,'Today it can wait until noon.'],[D,'The button has no opinion on noon.']],
  [[K,'The New Year\u2019s card went out. You solve the stars, they dance, you count from ten.'],[D,'And then the photos.'],[K,'The two of them by the tree, in the Happy New Year headbands, with the horns.'],[D,'Fourteen photos, Kathie Lee. A whole shoot.'],[K,'I\u2019d have kept all fourteen.'],[D,'He did.']],
  [[D,'The Christmas card was for the family. The New Year\u2019s one is for everyone else.'],[K,'Different list.'],[D,'Different link.'],[K,'Same dance.'],[D,'The dance is the dance.']],
  [[K,'Last night, in order: the ball, the count, seventeen fireworks that turned into drawings, and Twig.'],[D,'Twig was not on the rundown.'],[K,'Twig is never on the rundown.']],
  [[D,'Weather: Minnesota, still provided at no charge.'],[K,'Santa Barbara, still two hours behind and smug about it.']],
  [[K,'The champagne in the footer is still full.'],[D,'It\u2019s animated, Kathie Lee.'],[K,'I know. I\u2019m just saying it\u2019s a good look for January first.']],
  [[K,'Reviews are in for Auld Lang Syne.'],[D,'Mixed.'],[K,'One said \u201ca tone synth with feelings.\u201d'],[D,'That\u2019s me on a good day.']],
  [[D,'The swing is still going.'],[K,'Into the new year.'],[D,'It\u2019s the one thing on this page with no off switch.'],[K,'Besides you.'],[D,'Besides me.']],
  [[K,'I played Times Square for years and never once got a couch.'],[D,'I played a doctor for eight years and never once read a brain.'],[K,'John reads them between cases.'],[D,'Between cases. I had a stunt double for the thinking.']],
  [[D,'The ball went back up the pole overnight.'],[K,'Who put it back?'],[D,'Same person who lets go of the balloons.'],[K,'Nobody.'],[D,'Nobody. Very reliable.']],
  [[K,'Cody called.'],[D,'Did he.'],[K,'No. But it\u2019s a new year, Dick. I\u2019m saying it into the air.'],[D,'The moon heard you.'],[K,'The moon knows.']],
  [[D,'Everything on this page was made between cases, Kathie Lee. The doors, the card, us.'],[K,'Us?'],[D,'Us. We\u2019re the least of it.'],[K,'Speak for yourself.']],
  [[K,'Day one. No doors to open.'],[D,'No puzzles.'],[K,'Just the sky, and whatever she draws on it.'],[D,'That was always the idea.']]];
/* reactions to what happens on the page, one picked at random */
const REACT={
  twig:[[[D,'And there he goes.']],[[K,'Twig! Not on air!']],[[D,'Twig. It\u2019s the first of January.'],[K,'He doesn\u2019t know what a January is.']],[[K,'Molly\u2019s face.'],[D,'She has seen it all before.'],[K,'She has seen it all before.']],[[D,'He\u2019s done it again, Kathie Lee.'],[K,'She\u2019s looking back. She\u2019s stepping out.'],[D,'And they pick up the rope like nothing happened.'],[K,'Like nothing happened.']],[[K,'Is that\u2026'],[D,'It is.'],[K,'Every time.'],[D,'It\u2019s a true story, Kathie Lee. You can\u2019t argue with a true story.']]],
  firework:[[[D,'Oh!'],[K,'Who did that?'],[D,'Brandi did that.'],[K,'Nice flick.']],[[K,'A firework.'],[D,'Someone\u2019s warming up.']],[[D,'That one was gold.']],[[K,'Save some for midnight!']],[[D,'That\u2019s a flick.'],[K,'Straight up. Textbook.']],[[K,'Pink one!'],[D,'They\u2019re all pink if you want them to be.']]],
  star:[[[D,'The star! I told you it was a firework.'],[K,'You told everyone.']],[[K,'She tapped the star.'],[D,'Everyone taps the star.']],[[D,'Top left. Told you.']],[[K,'One star. One firework. The math holds.']]],
  cheers:[[[K,'Did you hear that?'],[D,'The glasses.'],[K,'Cheers to 2027.']],[[D,'Clink.'],[K,'I felt that in my teeth.']],[[K,'Again!'],[D,'She\u2019s going to break them.'],[K,'They\u2019re animated, Dick.']],[[D,'To 2027.'],[K,'To the dogs.'],[D,'To the dogs.']],[[K,'Those glasses have been clinked more than Regis and I ever were.'],[D,'You were never clinked.'],[K,'Not once.']]],
  heart:[[[K,'Hearts!'],[D,'She drew a heart on the sky.'],[K,'Like door seven.'],[D,'Like door seven.']],[[D,'There go the hearts. One hundred and sixty a burst.']],[[K,'Bigger heart.'],[D,'Bigger hearts.'],[K,'I said I\u2019d be here all night.']]],
  'shape:star':[[[D,'A star. The plan\u2019s opening.'],[K,'No pressure.'],[D,'None.']]],
  circle:[[[K,'Up, up and away.'],[D,'I\u2019m a little impressed.']],[[D,'The balloon. Up it goes.'],[K,'Still a little impressed?'],[D,'Still a little.']]],
  B:[[[D,'B!'],[K,'The workshop.'],[D,'Nobody is supposed to know about the workshop.'],[K,'Everybody knows about the workshop.']],[[K,'B again.'],[D,'She\u2019s allowed in, Kathie Lee. It\u2019s her workshop.']]],
  ccw:[[[D,'Wrong way round.'],[K,'The clock way, Brandi.'],[D,'Everything here goes the clock way.']]],
  plane:[[[D,'The plane\u2019s up.'],[K,'What\u2019s on the banner?'],[D,'Good news only.']],[[K,'There goes the plane.']],[[K,'Banner\u2019s up. Read it, Dick.'],[D,'I can\u2019t read it, it\u2019s moving.'],[K,'It says good things.']],[[D,'There\u2019s the plane again. Good news only.']]],
  nothing:[[[K,'What was that?'],[D,'Abstract.'],[K,'I liked it.']],[[D,'Not a shape.'],[K,'Everything is a shape, Dick.'],[D,'Not that.']],[[K,'Was that a square?'],[D,'It was not a square.'],[K,'It was trying.']]],
  muteOff:[[[D,'She\u2019s muted us.'],[K,'She can still read us.'],[D,'Hello, Brandi.']]],
  muteOn:[[[K,'Sound\u2019s back.'],[D,'Chim chim cher-ee!']]],
  balloons:[[[K,'Balloons.'],[D,'Somebody let go.']],[[D,'Gold one. Silver one. Coral one.'],[K,'Somebody\u2019s letting go of 2026.']]]};
const TICKER_EVE=['BREAKING: Twig has climbed on Molly again. Molly has stepped out from under him. Developing.','TRAVEL: Delta 3803 reports no delays into 2027. Santa Barbara still two hours behind.','TRAVEL: Minneapolis to Santa Barbara, the long way round, remains the only way round.','WEATHER: Minnesota, provided at no charge.','WEATHER: Santa Barbara, sunny and unaware of the stakes.','SPORTS: Rope, day nine. Molly leads by weight, Twig by enthusiasm.','ADVENT: eight doors, eight puzzles, eight for eight. Quality control: Brandi.','SKY: the star is still a firework. Officials urge calm.','ARTS: a line drawing of Twig in eight threads, described as \u201cone continuous mistake, corrected eight times.\u201d','FOOD: steak, medium rare. The fridge, at two in the morning.','TRANSPORT: Dan\u2019s Jeep, 494 all the way.','TRANSPORT: speed strolling to F13 confirmed as a thing.','SKY CLUB: cookie status, eaten.','LOST AND FOUND: one beanie with a white star. Not lost. Just noted.','WORKSHOP: a snowflake, a thaumatrope, a barrier grid, a constellation and Hold Still. All five playable.','CARD: Christmas card solved by relatives nationwide. Dance confirmed.','BALLOON: up, up and away. Still away.','SWING: still swinging. No rider. Investigators call it \u201ca mood.\u201d','CLOCK: keeping her time. Second hand sweeps, as it should.','PLANE: banner reports good news only. Union pleased.','HEARTS: one hundred and sixty a burst. Supply unlimited.','LEGAL: Brandi. Please do not sue us.','CONTINUITY: nobody. Mistakes are canon.','CREDITS: Santa did not read the letter. Got the gist.','MISTLETOE: at the very bottom, as always. A terrible influence.','COUNTDOWN: held for three whole seconds on Dec 17. Holding again tonight, longer.','SNOWFLAKE: gold, the only one that counted.','ORNAMENTS: in rainbow order, finally.','MOON: knows.','DOGS: in party hats. Molly\u2019s pink, Twig\u2019s gold. He asked with his eyes.','MIDNIGHT: Central time. Twelve strikes, fireworks, a phrase of Auld Lang Syne. Line drawings expected.','TONIGHT: the fireworks will turn into things. Officials cannot say which things.','HOSTS: Dick Van Dyke, 101, and Kathie Lee, as themselves, more or less. Neither was consulted.','FOOTER: made with love, between cases.','PSST: draw a star on the sky.','WORKSHOP: unlinked. Draw a B. Don\u2019t tell anyone.','2026 IN REVIEW: two trips in December. Three if you count the one home. Nobody counts the one home.','NOW: {time} in Minnesota. {left} to midnight.','DEC 22: scheduled 10:02, landed 11:12. Nobody cared.','PLAYLIST: songs added while taxiing. Titles withheld.'];
const TICKER_AFTER=['HAPPY NEW YEAR, BRANDI.','2027: open.','Twig celebrated in his own way.','Auld Lang Syne, by a tone synth. Reviews mixed.','The fireworks became: 2027, a heart, the star, Twig, Molly, the plane, the balloon, two glasses, the swing, a B, a snowflake, the clock, eight doors, a cube, two dancers, her name, and I love you.','The booth is closed. The sky is open.','Go to bed. Take the dogs.','HOSTS: as themselves, more or less. Neither was consulted. Both would have said yes.','Watch midnight again: the button under the booth.','JAN 1: {time} in Minnesota. Nothing is due.','DOGS: Molly asleep. Twig listening for a car. Any car.','CHAMPAGNE: still full. Animated. A good look for January.','THE SWING: into 2027 without stopping.','CARD: the New Year\u2019s card is out. Stars, a dance, a count from ten, fourteen photos by the tree.','TRAVEL: Dec 22 was scheduled 10:02, landed 11:12. Still nobody cared.','ROPE: day ten. Standings unchanged.','REVIEWS: Auld Lang Syne, by a tone synth: \u201ca tone synth with feelings.\u201d','RESOLUTIONS: Dick, to be a hundred and two. Kathie Lee, a square.','THE STAR: still a firework. Still top left.','THE PLAN: behind the star, where it was. One thing today, whenever.','WEATHER: Minnesota, provided at no charge. Santa Barbara, smug.','HOSTS: off air, technically. Still here.','THE BALL: back up the pole. See you next year.','SEVENTEEN: fireworks that became drawings. The last one said I love you.','THE RUNDOWN: Twig was not on it.','MOON: still knows.','CREDITS: mistakes are canon. Midnight included.','THE CURB: Dec 14. The couch: now.','CODY: has not called. It\u2019s a new year. Kathie Lee is saying it into the air.'];

/* Nothing is said twice. Every exchange, headline and banner spoken is remembered (booth-seen-v1 in localStorage, the booth's
   own key; the calendar's keys are never touched), here and on later visits, and the banks offer only what has not been heard:
   when a bank runs dry the hosts fall quiet rather than repeat themselves, a reaction with nothing new to say is no reaction,
   and the ticker goes dark once every headline has gone by. The milestones and the midnight show are bound to their moment and
   are not filtered (a replay is asked for). Dev: brandi.html?nye=...&fresh forgets it all; &fast makes the banter come quickly. */
const SEEN_KEY='booth-seen-v1',Q=new URLSearchParams(location.search);
const seen=new Set();try{if(!Q.has('fresh'))for(const k of JSON.parse(localStorage.getItem(SEEN_KEY)||'[]'))seen.add(String(k));}catch(e){}
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36);}
const keyOf=ex=>typeof ex==='string'?'s'+hash(ex):'x'+hash(ex.map(l=>l[1]).join('|'));
let saveT=0;function mark(ex){seen.add(keyOf(ex));clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(SEEN_KEY,JSON.stringify([...seen].slice(-900)));}catch(e){}},300);}
const fresh=list=>list.filter(ex=>!seen.has(keyOf(ex)));
const react=list=>{const f=fresh(list);return f.length?pick(f):null;};

/* =====================================================================================================================
   5. THE BOOTH: the desk, the two hosts, the bubbles, the ticker, and the queue that speaks the lines.
   ===================================================================================================================== */
const booth=$('#booth');if(!booth)return;
booth.innerHTML='<div class="bh"><span class="live" id="bLive"><i></i>LIVE</span><span class="bt" id="bTitle">The New Year\u2019s Eve Special</span><span class="bclock" id="bClock"></span></div>'
 +'<div class="desk"><div class="host d" id="hostD"><svg viewBox="0 0 80 80" aria-hidden="true"><path class="hair" d="M18 34 C14 18 28 8 44 10 C58 12 66 22 62 34 C58 26 50 24 40 25 C30 26 22 30 18 34 Z" fill="#f2f2f6"/><path d="M42 68 Q40 74 36 78 M42 68 Q44 74 48 78" stroke="#1a1e4d" stroke-width="2" fill="none"/><ellipse cx="40" cy="42" rx="19" ry="22" fill="#f6d7b8"/><path d="M20 38 C18 24 30 14 42 15 C56 16 62 26 60 38 C56 30 48 29 40 30 C31 31 24 33 20 38 Z" fill="#f2f2f6"/><circle cx="33" cy="42" r="1.9" fill="#1a1e4d"/><circle cx="48" cy="42" r="1.9" fill="#1a1e4d"/><path d="M29 36 q4 -3 8 0 M43 36 q4 -3 8 0" stroke="#d9d9e8" stroke-width="1.6" fill="none" stroke-linecap="round"/><path class="mouth" d="M30 51 Q40 62 50 51" stroke="#b3243f" stroke-width="2.2" fill="#b3243f" stroke-linejoin="round"/><path d="M26 66 L40 72 L54 66 L40 78 Z" fill="#ff6f91"/><circle cx="40" cy="70" r="2.4" fill="#ffd56b"/><ellipse cx="21" cy="45" rx="2.6" ry="4" fill="#f6d7b8"/><ellipse cx="59" cy="45" rx="2.6" ry="4" fill="#f6d7b8"/></svg><b>Dick Van Dyke</b></div>'
 +'<div class="bubbles" id="bubbles"></div>'
 +'<div class="host k" id="hostK"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M16 50 C12 26 26 10 40 10 C56 10 68 26 64 52 L58 54 L58 36 C52 30 46 28 40 28 C34 28 28 30 22 36 L22 54 Z" fill="#ffd56b"/><ellipse cx="40" cy="42" rx="18" ry="21" fill="#f6d7b8"/><path d="M22 36 C26 26 34 22 40 22 C46 22 54 26 58 36 C52 30 46 28 40 28 C34 28 28 30 22 36 Z" fill="#ffd56b"/><circle cx="33" cy="42" r="1.9" fill="#1a1e4d"/><circle cx="48" cy="42" r="1.9" fill="#1a1e4d"/><path d="M29.5 38 q3.5 -2.4 7 0 M43.5 38 q3.5 -2.4 7 0" stroke="#1a1e4d" stroke-width="1.4" fill="none" stroke-linecap="round"/><path class="mouth" d="M31 51 Q40 61 49 51" stroke="#c8323f" stroke-width="2.2" fill="#c8323f" stroke-linejoin="round"/><circle cx="21" cy="52" r="2.6" fill="#ffd56b" stroke="#fff4cf" stroke-width=".8"/><circle cx="59" cy="52" r="2.6" fill="#ffd56b" stroke="#fff4cf" stroke-width=".8"/><g class="glass" transform="translate(63 56)"><path d="M0 0 L1.5 10 Q5 15 8.5 10 L10 0 Z" fill="rgba(255,255,255,.18)" stroke="#dfe3ff" stroke-width="1.1"/><path d="M1 4 L2 10 Q5 14 8 10 L9 4 Z" fill="#ffd56b" opacity=".85"/><path d="M5 15 V21 M1.5 22 H8.5" stroke="#dfe3ff" stroke-width="1.1" stroke-linecap="round"/></g></svg><b>Kathie Lee</b></div></div>'
 +'<div class="ticker" aria-hidden="true"><div class="tk" id="bTick"></div></div>'
 +'<p class="bfoot">as themselves, more or less. Neither was consulted.</p><button class="today replay" id="nyeReplay" type="button" hidden>Watch midnight again <i aria-hidden="true">&#9654;</i></button>';
const bubbles=$('#bubbles'),hostD=$('#hostD'),hostK=$('#hostK'),tick=$('#bTick'),bClock=$('#bClock'),bLive=$('#bLive'),bTitle=$('#bTitle'),replayBtn=$('#nyeReplay');
const SNDW=P.snd;
function words(ms){if(ms<0)ms=0;const s=Math.round(ms/1000),m=Math.round(ms/MIN),h=ms/HOUR;if(s<60)return s+' second'+(s===1?'':'s');if(m<60)return m+' minute'+(m===1?'':'s');if(h<1.75)return 'an hour and '+(m-60)+' minute'+(m-60===1?'':'s');const H=Math.floor(h),r=h-H;return (r<.2?H+' hour'+(H===1?'':'s'):r<.6?H+' and a half hours':'nearly '+(H+1)+' hours');}
function fill(s){const d=new Date(),hr=d.getHours();const time=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});const left=words(P.nye.mid-Date.now());let out=s.replace(/\{time\}/g,time).replace(/\{left\}/g,left).replace(/\{greet\}/g,hr<12?'Good morning':hr<17?'Good afternoon':'Good evening');return out.charAt(0).toUpperCase()+out.slice(1);}
let talkT={D:0,K:0};
function say(who,text){const p=document.createElement('p');p.className='bub '+(who===D?'d':'k');p.textContent=fill(text);bubbles.appendChild(p);while(bubbles.children.length>2)bubbles.firstChild.remove();requestAnimationFrame(()=>p.classList.add('on'));
  const host=who===D?hostD:hostK;host.classList.add('talk');clearTimeout(talkT[who]);talkT[who]=setTimeout(()=>host.classList.remove('talk'),Math.min(2600,700+text.length*28));
  if(P.sound()&&!document.hidden)P.tone(who===D?660:880,0,.05,'sine',.018);}
/* the queue: one exchange at a time, each line held long enough to read; reactions go to the front */
let queue=[],speaking=false,speakT=0,lineGap=1;
function enqueue(ex,front){if(!ex)return;if(front){queue.unshift(ex);if(speaking){clearTimeout(speakT);speaking=false;}}else queue.push(ex);pump();}
function pump(){if(speaking||!queue.length)return;const ex=queue.shift();mark(ex);speaking=true;let i=0;const step=()=>{if(i>=ex.length){speaking=false;speakT=setTimeout(pump,ex.length?400:0);return;}const [who,text]=ex[i++];say(who,text);speakT=setTimeout(step,(1300+text.length*42)*lineGap);};step();}
function clearQueue(){queue=[];clearTimeout(speakT);speaking=false;}
/* the ticker: a handful of headlines, rebuilt with new ones each time it has gone round */
let tickBank=TICKER_EVE;function rebuildTicker(){const left=shuffle(fresh(tickBank)).slice(0,7);tick.parentElement.hidden=!left.length;if(!left.length){tick.textContent='';return;}left.forEach(mark);const items=left.map(fill);tick.textContent='';const s=items.join('  \u2726  ')+'  \u2726  ';const a=document.createElement('span');a.textContent=s;const b=a.cloneNode(true);tick.append(a,b);tick.style.animationDuration=Math.max(28,s.length/6.5)+'s';tick.style.animation='none';void tick.offsetWidth;tick.style.animation='';}
tick.addEventListener('animationiteration',rebuildTicker);
/* banter between the milestones */
let bank=shuffle(fresh(TONIGHT)),banterT=0,banterOn=false;const FAST=Q.has('fast');
function nextBanter(){clearTimeout(banterT);if(!banterOn)return;const left=P.nye.mid-Date.now();const n=Math.max(1,bank.length),gap=FAST?rnd(2500,4000):mode==='morning'?clamp(3*HOUR/n,30000,8*MIN):clamp((left-75000)/(n+1)-15000,6000,45000); /* paced to last until midnight, and not a word twice */banterT=setTimeout(()=>{if(!banterOn)return;if(document.hidden){nextBanter();return;}if(!queue.length&&!speaking){let ex=null;while(bank.length&&!ex){const c=bank.shift();if(!seen.has(keyOf(c)))ex=c;}if(ex)enqueue(ex);}nextBanter();},gap);} /* the bank dry: quiet, not a repeat */
function startBanter(){if(banterOn)return;banterOn=true;nextBanter();}function stopBanter(){banterOn=false;clearTimeout(banterT);}

/* =====================================================================================================================
   6. THE EVENING: modes by the time to midnight, the build-up, the ball, the count, the show, the morning after.
   ===================================================================================================================== */
let mode='off',shown=false,fired=new Set(),struckHere=false,showT=[],fwT=0,balT=0,bannerT=0,lastMid=P.nye.mid;
const BANNERS=['Goodbye 2026','Hello 2027','Happy New Year, Brandi','Twig says hi','Molly says woof','Cheers to 2027','Midnight in {left}','Draw a star','Same couch, same dogs'];
/* the year in review, towed three at a time in order */
const REVIEW=['Dec 11: Minnesota to you','Dec 14: the trip home','Dec 15 to 22: eight doors','Dec 22: wheels down, 11:12','Dec 25: the card','Dec 30: Twig meets Molly','Dec 31: this'];let reviewAt=0;
const busy=()=>document.hidden||document.documentElement.classList.contains('show-open')||(($('#balOv')||{}).classList||{contains(){return false;}}).contains('on');
function setBooth(on){if(on===shown)return;shown=on;booth.hidden=!on;if(on){rebuildTicker();bClock.textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}}
setInterval(()=>{if(shown)bClock.textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});},5000);
function setMode(m){if(m===mode)return;const prev=mode;mode=m;
  if(m==='off'){setBooth(false);stopBanter();clearQueue();return;}
  setBooth(true);const replay=P.nye.state.replay;bLive.textContent='';bLive.appendChild(document.createElement('i'));bLive.append(replay?'REPLAY':'LIVE');bLive.classList.toggle('replay',!!replay);
  if(m==='eve'){bTitle.textContent=replay?'New Year\u2019s Eve, as it happened':'The New Year\u2019s Eve Special';tickBank=TICKER_EVE;rebuildTicker();replayBtn.hidden=true;lineGap=P.nye.mid-Date.now()<4*MIN?.8:1;
    if(prev==='off'||prev==='morning'||prev==='after'){clearQueue();bank=shuffle(fresh(TONIGHT));}startBanter();scheduleFirework();scheduleBalloons();scheduleBanner();}
  if(m==='final'){stopBanter();clearTimeout(bannerT);}
  if(m==='show'){stopBanter();}
  if(m==='after'){bTitle.textContent='Happy New Year, Brandi';tickBank=TICKER_AFTER;rebuildTicker();stopBanter();}
  if(m==='morning'){bTitle.textContent='The morning after';tickBank=TICKER_AFTER;rebuildTicker();replayBtn.hidden=false;clearQueue();bank=shuffle(fresh(MORNING.slice(1)));enqueue(react([MORNING[0]]));startBanter();}}
/* the build-up: fireworks that come more often as midnight nears; balloons; the plane's banners */
function scheduleFirework(){clearTimeout(fwT);if(mode!=='eve'&&mode!=='final')return;const left=P.nye.mid-Date.now();const gap=left>3*HOUR?rnd(80,140):left>HOUR?rnd(50,90):left>30*MIN?rnd(40,70):left>10*MIN?rnd(22,38):left>2*MIN?rnd(11,18):rnd(5,8);
  fwT=setTimeout(()=>{if((mode==='eve'||mode==='final')&&!busy()&&!RM){const [SW,SH]=P.size();P.firework(SW*rnd(.12,.88),SH*rnd(.1,.4));}scheduleFirework();},gap*1000);}
function scheduleBalloons(){clearTimeout(balT);if(mode!=='eve')return;const left=P.nye.mid-Date.now();balT=setTimeout(()=>{if(mode==='eve'&&!busy()&&!RM){letGo();if(Math.random()<.3)enqueue(react(REACT.balloons));}scheduleBalloons();},(left>HOUR?rnd(60,110):rnd(30,55))*1000);}
function scheduleBanner(){clearTimeout(bannerT);if(mode!=='eve')return;bannerT=setTimeout(()=>{if(mode==='eve'&&P.flyWith&&!busy()){const n=P.nye.mid-Date.now()<30*MIN?2:1;const rv=reviewAt<REVIEW.length,bn=shuffle(fresh(BANNERS)).slice(0,n+1);if(rv&&(Math.random()<.5||!bn.length)){P.flyWith(REVIEW.slice(reviewAt,reviewAt+3));reviewAt+=3;}else if(bn.length){bn.forEach(mark);P.flyWith(bn.map(fill));}}scheduleBanner();},rnd(120,200)*1000);}
/* the ball: a pole grows above the clock and a mirror ball comes down it through the last minute, sparkling onto the sky */
const drop=$('#drop'),ball=$('#ball'),sceneSvg=$('#scene svg'),countEl=$('#count');let lastCount=-1,sparkT=0;
function sceneToView(x,y){try{const pt=sceneSvg.createSVGPoint();pt.x=x;pt.y=y;const m=sceneSvg.getScreenCTM();const q=pt.matrixTransform(m);return [q.x,q.y];}catch(e){return null;}}
function ballTick(left){if(!drop)return;if(left>60000||left<=0){if(left<=0&&drop.classList.contains('on')){ball.setAttribute('transform','translate(110 62)');setTimeout(()=>drop.classList.remove('on'),4000);}else if(left>60000)drop.classList.remove('on');return;}
  drop.classList.add('on');const u=1-left/60000;const y=24+38*u;ball.setAttribute('transform','translate(110 '+y.toFixed(2)+') rotate('+(u*360).toFixed(1)+')');
  const now=performance.now();if(now-sparkT>110&&!RM&&!document.hidden){sparkT=now;const v=sceneToView(110,y);if(v){for(let k=0;k<2;k++)P.confetti.push({x:v[0]+rnd(-6,6),y:v[1]+rnd(-6,6),vx:rnd(-.5,.5),vy:rnd(-.3,.5),life:.5+Math.random()*.3,h:45,s:1.4,fw:1,tw:Math.random()*7,sat:90});}}}
function countTick(left){if(!countEl)return;const s=Math.ceil(left/1000);if(left<=0||s>10){if(countEl.textContent&&left<=0){countEl.textContent='';lastCount=-1;}return;}
  if(s!==lastCount){lastCount=s;countEl.textContent=s;countEl.classList.remove('pop');void countEl.offsetWidth;countEl.classList.add('pop');if(P.sound())P.tone(s<=3?1047:784,0,.25,'triangle',.07);}}
/* midnight: the page has struck (chimes, Auld Lang Syne); here, the show */
function runShow(){clearQueue();enqueue(STRIKE);const [SW,SH]=P.size();let t=1800;showT.forEach(clearTimeout);showT=[];
  if(countEl){countEl.textContent='2027';countEl.classList.remove('pop');void countEl.offsetWidth;countEl.classList.add('pop','gold');showT.push(setTimeout(()=>{countEl.textContent='';countEl.classList.remove('gold');},2600));}
  SHOW.forEach((item,i)=>{const [name,hues,lines]=item;const at=t;
    showT.push(setTimeout(()=>{if(document.hidden)return;const x=SW*(i%2?rnd(.52,.72):rnd(.28,.48)),y=SH*rnd(.14,.28);const [cx,cy]=[x,y];P.firework(cx,cy,{morph:name,hues});
      showT.push(setTimeout(()=>enqueue(lines,true),1900));
      if(i%3===1)showT.push(setTimeout(()=>P.firework(SW*rnd(.1,.9),SH*rnd(.1,.3)),rnd(2500,4500)));},at));
    t+=name==='love'?11000:name==='twig'||name==='dancers'?9800:8600;});
  showT.push(setTimeout(()=>{if(P.twig)P.twig();},21000)); /* Twig celebrates in his own way */
  showT.push(setTimeout(()=>{const c=$('#scene').getBoundingClientRect();P.hearts(c.left+c.width*.5,c.top+c.height*.6,60);},t-3000));
  showT.push(setTimeout(()=>{setMode('after');AFTER.forEach((ex,k)=>showT.push(setTimeout(()=>enqueue(ex),k*16000)));showT.push(setTimeout(()=>{replayBtn.hidden=false;bLive.classList.add('off');bLive.textContent='OFF AIR';},AFTER.length*16000+4000));},t+2500));
  if(P.flyWith)showT.push(setTimeout(()=>P.flyWith(['Happy 2027','Same couch, same dogs','I love you']),t+6000));}
/* the clock of it all */
function loop(){const now=Date.now(),mid=P.nye.mid,left=mid-now;
  if(mid!==lastMid){lastMid=mid;struckHere=false;fired=new Set();showT.forEach(clearTimeout);showT=[];groups.length=0;clearQueue();bLive.classList.remove('off');setMode('off');} /* a replay was started */
  if(left>0){if(left>24*HOUR){setMode('off');}
    else{const m=left<=60000?'final':'eve';if(mode!=='eve'&&mode!=='final'){setMode('eve');}if(m==='final'&&mode!=='final')setMode('final');
      for(const [at,ex] of MILESTONES){if(left<=at&&!fired.has(at)){fired.add(at);if(left>at-(at>=HOUR?8*MIN:at>=10*MIN?90000:at>=MIN?20000:6000))enqueue(ex,at<=60000);}}
      if(left<=MIN&&lineGap!==.7)lineGap=.7;ballTick(left);countTick(left);}}
  else{ballTick(left);countTick(left);
    if(now<mid+2*MIN&&!struckHere&&P.nye.state.struck){struckHere=true;setMode('show');runShow();}
    else if(now>=mid+2*MIN&&now<mid+24*HOUR&&!struckHere){struckHere=true;setMode('morning');}
    else if(now>=mid+24*HOUR&&!P.nye.state.replay){setMode('off');}}
  setTimeout(loop,left>HOUR*24?60000:left>2*MIN?500:120);}
loop();
P.nye.hold=()=>{const left=P.nye.mid-Date.now();return (left<10*MIN&&left>-6*MIN)||mode==='show';};
/* what happens on the page */
P.onEvent=function(name,detail){if(!shown)return;
  if(name==='twig'&&mode!=='show'){enqueue(react(REACT.twig),true);}
  else if(name==='shape'){if(detail==='flick')enqueue(react(REACT.firework),true);else if(detail==='heart')enqueue(react(REACT.heart),true);else if(detail==='star')enqueue(react(REACT['shape:star']),true);else if(detail==='circle')enqueue(react(REACT.circle),true);else if(detail==='B')enqueue(react(REACT.B),true);}
  else if(name==='ccw')enqueue(react(REACT.ccw),true);
  else if(name==='nothing'){if(Math.random()<.3)enqueue(react(REACT.nothing));}
  else if(name==='star')enqueue(react(REACT.star),true);
  else if(name==='cheers')enqueue(react(REACT.cheers),true);
  else if(name==='plane'&&mode==='eve'){if(Math.random()<.5)enqueue(react(REACT.plane));}
  else if(name==='mute')enqueue(react(detail?REACT.muteOn:REACT.muteOff),true);};
replayBtn.addEventListener('click',()=>{P.nye.restart(80);booth.scrollIntoView({behavior:'smooth',block:'center'});});
/* once the real midnight has passed, New Year's Eve joins the earlier chapters */
(function(){const real=Date.parse('2027-01-01T06:00:00Z');if(Date.now()<real)return;const ch=$('.chapters');if(!ch||ch.querySelector('a[href*="nye=replay"]'))return;const a=document.createElement('a');a.href='brandi.html?nye=replay';a.innerHTML='New Year\u2019s Eve, replayed<span>Dec 31</span>';ch.appendChild(a);})();
})();
