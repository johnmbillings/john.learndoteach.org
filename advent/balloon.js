/* Balloon: a line drawing of John and Brandi rising in a hot air balloon.
   window.Balloon.mount(el,{caption}) draws it on stroke by stroke, then lets it climb. Returns {destroy}. */
(function(){
const INNER=`<g id="envelope">
 <path d="M300,90 C420,90 490,190 490,300 C490,420 380,500 345,560 L255,560 C220,500 110,420 110,300 C110,190 180,90 300,90 Z" stroke-width="4"/>
  <path d="M300,90 C260,130 234,230 237,300 C239,400 274,500 285,560" stroke="#ff5c7a"/>
 <path d="M300,90 C220,130 170,230 175,300 C178,400 248,500 270,560" stroke="#ffb14a"/>
 <path d="M300,90 C340,130 366,230 363,300 C361,400 326,500 315,560" stroke="#49d08a"/>
 <path d="M300,90 C380,130 430,230 425,300 C422,400 352,500 330,560" stroke="#4aa8ff"/>
  <path d="M110,300 Q300,350 490,300" stroke="#ffcf5c" stroke-width="2.5"/>
 <path d="M150,410 Q300,455 450,410" stroke="#ffcf5c" stroke-width="2.5"/>
  <path d="M255,560 L248,592 L352,592 L345,560"/>
</g>
<g id="ropes" stroke-width="2.2">
 <path d="M248,592 L238,714"/><path d="M258,592 L247,714"/>
 <path d="M352,592 L362,714"/><path d="M342,592 L353,714"/>
</g>
<g id="people">
  <circle cx="272" cy="648" r="27"/>
 <path d="M245,648 C243,614 300,610 299,646 C302,668 306,692 312,706 M245,648 C242,668 238,692 232,706" stroke-width="3"/>
 <circle cx="263" cy="646" r="2" fill="#f3efff" stroke="none"/><circle cx="281" cy="646" r="2" fill="#f3efff" stroke="none"/>
 <path d="M263,659 Q272,667 281,659"/>
 <path d="M260,675 C250,686 244,700 243,714"/>
 <path d="M284,675 C292,684 296,700 296,714"/>
 <path d="M252,690 C232,680 216,662 210,640" stroke-width="3"/><circle cx="207" cy="633" r="6.5"/>
  <circle cx="330" cy="646" r="27"/>
 <path d="M303,640 C306,614 354,612 357,642" stroke-width="3.5"/>
 <circle cx="321" cy="644" r="2" fill="#f3efff" stroke="none"/><circle cx="339" cy="644" r="2" fill="#f3efff" stroke="none"/>
 <path d="M321,657 Q330,665 339,657"/>
 <path d="M318,673 C310,684 305,700 304,714"/>
 <path d="M342,673 C352,682 358,700 359,714"/>
 <path d="M350,690 C370,680 386,662 392,640" stroke-width="3"/><circle cx="395" cy="633" r="6.5"/>
  <path d="M301,612 c-5,-8 -16,-4 -12,5 c2,6 12,12 12,12 c0,0 10,-6 12,-12 c4,-9 -7,-13 -12,-5 z" stroke="#ff6f91" stroke-width="2.5"/>
</g>
<g id="basket">
 <path d="M232,714 L368,714 L378,804 Q300,818 222,804 Z" stroke-width="4"/>
 <path d="M234,738 Q300,750 366,738 M236,762 Q300,774 364,762 M238,786 Q300,798 362,786" stroke-width="2"/>
 <path d="M262,714 L256,806 M300,716 L300,812 M338,714 L344,806" stroke-width="2" stroke-dasharray="10 8"/>
</g>
<g id="clouds" stroke-width="2.5">
 <path transform="translate(0,50)" d="M70,700 c-10,-25 30,-40 45,-18 c10,-25 55,-20 55,8 c25,-2 30,30 2,32 L75,724 c-25,0 -25,-26 -5,-24 z"/>
 <path transform="translate(40,40)" d="M400,790 c-8,-20 28,-32 40,-14 c12,-24 60,-18 56,10 c26,0 26,32 0,32 L402,818 c-24,0 -24,-28 -2,-28 z"/>
 <path d="M150,850 c-6,-16 22,-26 32,-12 c10,-18 46,-14 44,8 c20,0 20,26 0,26 L152,872 c-18,0 -18,-22 -2,-22 z"/>
</g>
<g id="birds" stroke-width="2">
 <path d="M500,200 q10,-8 20,0 q10,-8 20,0"/><path d="M540,240 q7,-6 14,0 q7,-6 14,0"/>
</g>
`;
const SVG=`<svg class="bal" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" fill="none" stroke="#f3efff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g class="bal-rise"><g class="bal-sway">${INNER.replace(/<g id="(clouds|birds)"[\s\S]*?<\/g>\n?/g,'')}</g></g>${INNER.match(/<g id="clouds"[\s\S]*?<\/g>/)[0]}${INNER.match(/<g id="birds"[\s\S]*?<\/g>/)[0]}</svg>`;
const ORDER=['envelope','ropes','basket','people','clouds','birds'];
function mount(el,opts){opts=opts||{};el.innerHTML=SVG;const svg=el.querySelector('svg');
  let t=200;const timers=[];
  for(const id of ORDER){const g=svg.querySelector('#'+id);if(!g)continue;
    for(const s of g.querySelectorAll('path,circle')){
      if(s.getAttribute('fill')&&s.getAttribute('fill')!=='none'){s.style.opacity=0;const at=t;timers.push(setTimeout(()=>{s.style.transition='opacity .4s';s.style.opacity=1;},at));t+=60;continue;}
      const L=s.getTotalLength();s.style.strokeDasharray=L+' '+L;s.style.strokeDashoffset=L;s.style.visibility='hidden';
      const ms=Math.min(1400,Math.max(220,L*1.6));const at=t;
      timers.push(setTimeout(()=>{s.style.visibility='';s.style.transition='stroke-dashoffset '+ms+'ms ease-in-out';s.style.strokeDashoffset=0;},at));
      t+=ms*(id==='envelope'?0.55:0.35);}}
  timers.push(setTimeout(()=>{svg.classList.add('bal-go');if(opts.onDrawn)opts.onDrawn();},t+300));
  return {destroy(){timers.forEach(clearTimeout);el.innerHTML='';},drawMs:t+300};}
window.Balloon={mount,SVG};
})();
