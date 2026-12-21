/* Letter B on the sky. window.isLetterB(strokes) takes one or two strokes (arrays of [x,y] in CSS px) and says whether,
   together, they read as a capital B: a near-vertical stem on the left, two bowls on the right, and a waist between
   the bowls that comes back toward the stem. Point-cloud geometry, so stroke count, order and direction do not matter.
   Tuned to miss a sloppy B rather than to fire by accident: 3, 8, D, P, R, scribbles, scroll flicks and the page's own
   star, heart and enso all fail at least one of the tests below. Regression samples: tools/gestures/. */
(function(root){
  function resample(p,step){const out=[p[0]];let acc=0;for(let i=1;i<p.length;i++){let a=p[i-1];const b=p[i];let d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<1e-6)continue;
      while(acc+d>=step){const u=(step-acc)/d;a=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];out.push(a);d=Math.hypot(b[0]-a[0],b[1]-a[1]);acc=0;}acc+=d;}
    out.push(p[p.length-1]);return out;}
  function test(pts){
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of pts){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];}
    const w=x1-x0,h=y1-y0;if(h<50||w<22||w/h<.3||w/h>1.05)return 'size';
    /* stem: points in the left third must run nearly the whole height, roughly in a line (a thumb's stem leans and bows) */
    const stem=pts.filter(q=>q[0]<x0+.33*w);if(stem.length<8)return 'stem';
    const bins=new Array(12).fill(0);for(const q of stem)bins[Math.min(11,Math.floor((q[1]-y0)/h*12))]++;
    if(bins.filter(b=>b>0).length<9||!(bins[4]||bins[5])||!(bins[6]||bins[7]))return 'stem-gap'; /* and it runs through the middle, where an 8 pinches in to the centre */
    const sx=stem.map(q=>q[0]).sort((a,b)=>a-b),stemX=sx[sx.length>>1];
    {let mx=0,my=0;for(const q of stem){mx+=q[0];my+=q[1];}mx/=stem.length;my/=stem.length;let sxx=0,syy=0,sxy=0;for(const q of stem){const dx=q[0]-mx,dy=q[1]-my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy;}
      const tr=sxx+syy,det=sxx*syy-sxy*sxy,lmin=tr/2-Math.sqrt(Math.max(0,tr*tr/4-det));if(Math.sqrt(lmin/stem.length)>Math.max(.055*h,4))return 'stem-wobble';
      if(Math.abs(sxy)>.27*syy)return 'stem-lean';} /* within about 15 degrees of upright; a tilted letter is tried re-leaned below */
    /* waist: the narrowest band between 34% and 66% of the height */
    const maxIn=(a,b)=>{let m=-1e9;for(const q of pts)if(q[1]>=a&&q[1]<b&&q[0]>m)m=q[0];return m;};
    let waistY=0,xm=1e9;for(let f=.34;f<=.66;f+=.02){const y=y0+f*h,m=maxIn(y-.035*h,y+.035*h);if(m<xm){xm=m;waistY=y;}}
    if(xm===-1e9)return 'waist';
    /* the stem is the leftmost ink at the waist (an 8 pinches to its centre there) */
    {let mn=1e9;for(const q of pts)if(q[1]>=waistY-.05*h&&q[1]<waistY+.05*h&&q[0]<mn)mn=q[0];if(mn>stemX+.12*w)return 'waist-stem';}
    /* bowls: both must reach well to the right, and the waist must come back toward the stem */
    const xt=maxIn(y0+.05*h,waistY-.06*h),xb=maxIn(waistY+.06*h,y0+.95*h);
    if(xt<x0+.5*w||xb<x0+.5*w)return 'bowl-reach';
    const reach=Math.min(xt,xb)-stemX;if(reach<.38*w)return 'bowl-small';
    if(xm-stemX>.8*reach)return 'waist-wide';
    /* each bowl bulges right away from the waist (a line, like the leg of an R, does not) */
    const lobeT=waistY-y0,lobeB=y1-waistY;
    if(maxIn(waistY-.45*lobeT,waistY-.12*lobeT)<x0+.5*w)return 'top-flat';
    if(maxIn(waistY+.12*lobeB,waistY+.45*lobeB)<x0+.5*w)return 'bottom-flat';
    /* and closes back toward the stem at the top and bottom instead of running off */
    if(maxIn(y0+.94*h,y1+1)>x0+.72*w)return 'bottom-open';
    if(maxIn(y0-1,y0+.06*h)>x0+.78*w)return 'top-open';
    /* the bottom bowl is a curve, not the straight leg of an R */
    const leg=pts.filter(q=>q[0]>stemX+.3*w&&q[1]>waistY+.05*h);if(leg.length<6)return 'leg';
    let mx=0,my=0;for(const q of leg){mx+=q[0];my+=q[1];}mx/=leg.length;my/=leg.length;let sxx=0,syy=0,sxy=0;for(const q of leg){const dx=q[0]-mx,dy=q[1]-my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy;}
    const tr=sxx+syy,det=sxx*syy-sxy*sxy,disc=Math.sqrt(Math.max(0,tr*tr/4-det)),lmin=tr/2-disc,lmax=tr/2+disc;if(Math.sqrt(Math.max(0,lmin)/Math.max(1e-9,lmax))<.14)return 'leg-straight';
    /* the right half carries real ink in both halves */
    let top=0,bot=0;for(const q of pts)if(q[0]>x0+.55*w){if(q[1]<waistY)top++;else bot++;}
    if(top<4||bot<4)return 'ink';
    return null;}
  function isLetterB(strokes){
    if(!strokes||!strokes.length||strokes.length>2)return false;
    const ss=strokes.filter(s=>s&&s.length>=2);if(!ss.length)return false;
    let pts=[];for(const s of ss)pts=pts.concat(resample(s,2));if(pts.length<24)return false;
    /* a slight tilt is allowed: try the cloud as drawn and leaned a little either way */
    let cx=0,cy=0;for(const q of pts){cx+=q[0];cy+=q[1];}cx/=pts.length;cy/=pts.length;
    const why=[];for(const a of [0,-.13,.13,-.26,.26]){const c=Math.cos(a),s=Math.sin(a);
      const r=a?pts.map(q=>{const dx=q[0]-cx,dy=q[1]-cy;return [cx+dx*c-dy*s,cy+dx*s+dy*c];}):pts;
      const f=test(r);if(!f){isLetterB.why='';return true;}why.push(f);}
    isLetterB.why=why.join(',');return false;}
  /* stemmed(strokes): does the ink have a B-like stem, a straight near-vertical run the whole height of the shape along its left
     edge? Looser than the full test. The calendar uses it to keep a B that this recognizer is unsure of from passing as a star. */
  function stemmed(strokes){if(!strokes||!strokes.length)return false;let pts=[];for(const s of strokes)if(s&&s.length>=2)pts=pts.concat(resample(s,2));if(pts.length<24)return false;
    let cx=0,cy=0;for(const q of pts){cx+=q[0];cy+=q[1];}cx/=pts.length;cy/=pts.length;
    for(const a of [0,-.13,.13]){const c=Math.cos(a),s=Math.sin(a);const r=a?pts.map(q=>{const dx=q[0]-cx,dy=q[1]-cy;return [cx+dx*c-dy*s,cy+dx*s+dy*c];}):pts;
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of r){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];}const w=x1-x0,h=y1-y0;if(h<50||w<22||w/h<.25||w/h>1.2)continue;
      const stem=r.filter(q=>q[0]<x0+.28*w);if(stem.length<8)continue;const bins=new Array(12).fill(0);for(const q of stem)bins[Math.min(11,Math.floor((q[1]-y0)/h*12))]++;if(bins.filter(b=>b>0).length<9)continue;
      const sx=stem.map(q=>q[0]).sort((a,b)=>a-b),stemX=sx[sx.length>>1];let v=0;for(const q of stem)v+=(q[0]-stemX)*(q[0]-stemX);if(Math.sqrt(v/stem.length)<=.06*h)return true;}
    return false;}
  isLetterB.test=test;isLetterB.resample=resample;isLetterB.stemmed=stemmed;root.isLetterB=isLetterB;
})(typeof window!=='undefined'?window:(typeof module!=='undefined'?module.exports:this));
