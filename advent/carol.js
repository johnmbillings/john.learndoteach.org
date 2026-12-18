/* Carol: an expressive Web Audio rendition of Silent Night.
   Not a MIDI player. Every melody note is a bowed-string voice with its own swelling envelope, delayed
   vibrato, bow noise and small pitch drift; slurred notes glide into each other; phrases breathe, slow
   at their ends and have their own dynamics. A harp-like accompaniment plays broken chords underneath.
   Everything goes through a generated stereo reverb.
   window.Carol.plan() gives the timeline; window.Carol.play(ctx, t0) schedules it. */
(function(){
const mf=m=>440*Math.pow(2,(m-69)/12);
/* ---- Silent Night, C major, 6/8. Units are eighth notes; a bar is 6. [midi, units] ---- */
const MEL=[[67,3],[69,1],[67,2],[64,6], [67,3],[69,1],[67,2],[64,6], [74,4],[74,2],[71,6], [72,4],[72,2],[67,6],
  [69,4],[69,2],[72,3],[71,1],[69,2], [67,3],[69,1],[67,2],[64,6], [69,4],[69,2],[72,3],[71,1],[69,2], [67,3],[69,1],[67,2],[64,6],
  [74,4],[74,2],[77,3],[74,1],[71,2], [72,6],[76,6], [72,2],[67,2],[64,2],[67,3],[65,1],[62,2], [60,6],[60,6]];
/* phrase ends (index of last note in each phrase) and a dynamic level per phrase, 0..1 */
const PH=[3,7,10,13,18,22,27,31,36,38,44,46];
const DYN=[.50,.55,.66,.58,.60,.52,.64,.55,.80,.90,.62,.42];
/* chords per bar: root midi (bass) and chord tones */
const CH=['C','C','C','C','G','G','C','C','F','F','C','C','F','F','C','C','G','G','C','C','C','G','C','C'];
const TONES={C:[36,43,52,55,60,64],G:[31,43,50,53,59,62],F:[29,41,48,53,57,60]};
const EIGHTH=0.46; /* seconds; dotted quarter about 43 bpm */
const PI=Math.PI;
function rnd(a,b){return a+Math.random()*(b-a);}

/* ---- timeline: returns notes with absolute start/dur, bars with starts, for both verses ---- */
function plan(){
  const notes=[],bars=[];let t=0;
  for(let v=0;v<2;v++){
    const tr=v?12:0;let i=0,u=0,barStart=t,bar=0;
    const phraseOf=k=>PH.findIndex(e=>k<=e);
    let barT=0;
    for(let k=0;k<MEL.length;k++){
      const [m,len]=MEL[k];const ph=phraseOf(k);const last=PH[ph]===k;
      /* tempo: slow a little into each phrase end, more at the verse end */
      let stretch=1;if(last)stretch=ph===PH.length-1?1.55:ph===PH.length-2?1.2:1.12;else if(PH[ph]===k+1)stretch=1.06;
      if(u%6===0)stretch*=1.04; /* lean on downbeats */
      const dur=len*EIGHTH*stretch;
      const breath=last?(ph===PH.length-1?0:0.22):0;
      const contour=(m-67)/10; /* higher sings louder */
      const dyn=Math.min(1,DYN[ph]*(v?1.18:1)+contour*.08+(v&&ph>=8?.06:0));
      notes.push({m:m+tr,t,dur:dur-breath,gap:breath,dyn,legato:!last&&k>0&&PH[ph-1]!==k-1&&!(PH.includes(k-1)),first:k===0||PH.includes(k-1),last,verse:v,phrase:ph});
      /* bars */
      while(u+len>bar*6&&bar<24){if(u>=bar*6){bars.push({t:t,chord:CH[bar],verse:v,stretch});bar++;}else break;}
      t+=dur;u+=len;
    }
  }
  const end=t;
  /* intro bars before verse 1 and a tail */
  return {notes,bars,end,bar:EIGHTH*6};
}

/* ---- reverb impulse ---- */
function impulse(ctx,sec,decay){const n=Math.floor(ctx.sampleRate*sec);const b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){const x=i/n;d[i]=(Math.random()*2-1)*Math.pow(1-x,decay)*(i<ctx.sampleRate*.012?.35:1);}
    /* a few early reflections */
    for(const [ms,g] of [[11,.5],[23,.35],[37,.3],[53,.22]]){const k=Math.floor(ctx.sampleRate*ms/1000+(c?7:0));if(k<n)d[k]+=g*(c?-1:1);}}
  return b;}

/* ---- the bowed voice ---- */
let _nb=null;function noiseBuf(ctx){if(_nb&&_nb.sampleRate===ctx.sampleRate)return _nb;_nb=ctx.createBuffer(1,ctx.sampleRate*.6,ctx.sampleRate);const d=_nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return _nb;}
function bow(ctx,out,n,prev,when){
  const t0=when+n.t,dur=n.dur;const f0=mf(n.m);
  const g=ctx.createGain();g.gain.value=0;
  const trem=ctx.createGain();trem.gain.value=1;
  const lp1=ctx.createBiquadFilter(),lp2=ctx.createBiquadFilter();lp1.type=lp2.type='lowpass';lp1.Q.value=.7;lp2.Q.value=.5;
  const body1=ctx.createBiquadFilter();body1.type='peaking';body1.frequency.value=230;body1.Q.value=1.1;body1.gain.value=5;
  const body2=ctx.createBiquadFilter();body2.type='peaking';body2.frequency.value=520;body2.Q.value=1.4;body2.gain.value=3.5;
  const body3=ctx.createBiquadFilter();body3.type='peaking';body3.frequency.value=1250;body3.Q.value=1.6;body3.gain.value=2.5;
  const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;
  const pan=ctx.createStereoPanner();pan.pan.value=-0.08;
  g.connect(trem);trem.connect(lp1);lp1.connect(lp2);lp2.connect(body1);body1.connect(body2);body2.connect(body3);body3.connect(hp);hp.connect(pan);pan.connect(out);
  const oscs=[];const mk=(type,det,lvl)=>{const o=ctx.createOscillator();o.type=type;o.detune.value=det;const og=ctx.createGain();og.gain.value=lvl;o.connect(og);og.connect(g);oscs.push(o);return o;};
  const o1=mk('sawtooth',-6,.42),o2=mk('sawtooth',6,.42),o3=mk('triangle',0,.35),o4=mk('sine',-1200,.18);
  /* pitch: start from the previous note when slurred, glide in */
  const startF=n.legato&&prev?mf(prev.m):f0*(1+rnd(-.004,.004));
  const glide=n.legato?Math.min(.09,.03+Math.abs(n.m-(prev?prev.m:n.m))*.008):.02;
  for(const o of oscs){const base=o===o4?f0:f0;o.frequency.setValueAtTime(startF*(o===o4?1:1),t0);o.frequency.exponentialRampToValueAtTime(base,t0+glide);
    /* slow drift of a few cents over the note */
    o.frequency.setTargetAtTime(base*(1+rnd(-.0025,.0025)),t0+glide,dur*.6);}
  /* vibrato: starts late, grows, a little faster and deeper when louder */
  const lfo=ctx.createOscillator();lfo.type='sine';lfo.frequency.value=rnd(5.0,5.9);const lg=ctx.createGain();lg.gain.value=0;lfo.connect(lg);
  for(const o of oscs)lg.connect(o.detune);
  const vdepth=(dur>1.1?13:dur>.6?8:4)*(.7+n.dyn*.5);const vdelay=Math.min(.55,dur*.3);
  lg.gain.setValueAtTime(0,t0);lg.gain.linearRampToValueAtTime(vdepth*.3,t0+vdelay);lg.gain.linearRampToValueAtTime(vdepth,t0+vdelay+Math.min(.5,dur*.3));lg.gain.setValueAtTime(vdepth,t0+dur-.05);lg.gain.linearRampToValueAtTime(vdepth*.4,t0+dur+.2);
  const tl=ctx.createGain();tl.gain.value=.035;lfo.connect(tl);tl.connect(trem.gain);
  /* bow noise at the start and softly throughout */
  const nb=noiseBuf(ctx);
  const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;const nf=ctx.createBiquadFilter();nf.type='bandpass';nf.frequency.value=2600+f0*.5;nf.Q.value=.8;const ng=ctx.createGain();
  ns.connect(nf);nf.connect(ng);ng.connect(g);
  const nl=n.legato?.012:.05;ng.gain.setValueAtTime(nl,t0);ng.gain.exponentialRampToValueAtTime(.006,t0+.18);ng.gain.setValueAtTime(.006,t0+dur-.05);ng.gain.linearRampToValueAtTime(0,t0+dur+.1);
  /* filter opens with dynamics */
  const cut=900+n.dyn*2600;lp1.frequency.setValueAtTime(cut*.6,t0);lp1.frequency.linearRampToValueAtTime(cut,t0+Math.min(.4,dur*.4));lp1.frequency.setTargetAtTime(cut*.8,t0+dur*.7,dur*.3);lp2.frequency.value=cut*1.6;
  /* amplitude: a drawn curve. long notes swell to the middle, short notes bloom and settle */
  const N=64,cv=new Float32Array(N);const a=n.legato?.05:(n.dyn<.55?.14:.09);const peakAt=dur>1.1?.5:.38;
  for(let i=0;i<N;i++){const x=i/(N-1)*dur;let y;
    if(x<a)y=Math.pow(x/a,1.6);
    else{const u=(x-a)/Math.max(.001,dur-a);const sw=dur>1.1?(.78+.22*Math.sin(PI*Math.min(1,u/peakAt/2))):(1-.12*u);const tail=u>.86?1-(u-.86)/.14*(n.last?.35:.18):1;y=sw*tail;}
    cv[i]=y*n.dyn*.55;}
  g.gain.setValueCurveAtTime(cv,t0,dur);g.gain.setTargetAtTime(0,t0+dur,n.last?.16:.07);
  const stop=t0+dur+(n.last?.9:.4);
  for(const o of oscs){o.start(t0);o.stop(stop);}lfo.start(t0);lfo.stop(stop);ns.start(t0);ns.stop(stop);
}

/* ---- the harp ---- */
function pluck(ctx,out,m,t,vel,pan){
  const f=mf(m);const g=ctx.createGain();const o=ctx.createOscillator();o.type='triangle';o.frequency.value=f;o.detune.value=rnd(-4,4);
  const o2=ctx.createOscillator();o2.type='sine';o2.frequency.value=f*2;const g2=ctx.createGain();g2.gain.value=.25;
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800+vel*2500;lp.Q.value=.4;const p=ctx.createStereoPanner();p.pan.value=pan;
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(lp);lp.connect(p);p.connect(out);
  const dec=m<48?2.8:m<60?2.2:1.6;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.22,t+.006);g.gain.exponentialRampToValueAtTime(vel*.06,t+.25);g.gain.exponentialRampToValueAtTime(.0005,t+dec);
  lp.frequency.setTargetAtTime(600,t+.05,.5);
  o.start(t);o2.start(t);o.stop(t+dec+.1);o2.stop(t+dec+.1);
}

function play(ctx,t0,opts){opts=opts||{};const P=plan();
  const master=ctx.createDynamicsCompressor();master.threshold.value=-16;master.knee.value=12;master.ratio.value=3;master.attack.value=.01;master.release.value=.25;
  const outGain=ctx.createGain();outGain.gain.value=opts.gain||.9;master.connect(outGain);outGain.connect(ctx.destination);
  const dry=ctx.createGain();dry.gain.value=.78;dry.connect(master);
  const conv=ctx.createConvolver();conv.buffer=impulse(ctx,3.2,2.6);const wet=ctx.createGain();wet.gain.value=.42;conv.connect(wet);wet.connect(master);
  const bus=ctx.createGain();bus.connect(dry);bus.connect(conv);
  const harp=ctx.createGain();harp.gain.value=.8;harp.connect(bus);const cello=ctx.createGain();cello.gain.value=1;cello.connect(bus);
  const intro=opts.introBars==null?2:opts.introBars;const base=t0+intro*P.bar;
  /* Every note is an event; nodes are built only a little ahead of time. Building the whole song at once
     left a few thousand filters running from the first second, which stuttered on a phone. */
  const ev=[];const at=(t,fn)=>ev.push([t,fn]);
  /* harp: intro bars on C, then one broken chord per bar, a little softer under the quiet phrases */
  const arp=(chord,t,barLen,lvl)=>{const T=TONES[chord];const order=[0,1,2,3,4,5];const step=barLen/6;
    order.forEach((ix,j)=>{const v=lvl*(j===0?1:j===3?.8:.6)*rnd(.9,1.05);const tt=t+j*step+rnd(-.008,.008)+(j===0?0:.012);at(tt,()=>pluck(ctx,harp,T[ix],tt,v,(j%2?.35:-.35)*(j/6)));});};
  for(let b=0;b<intro;b++)arp('C',t0+b*P.bar,P.bar,.75);
  P.bars.forEach((B,i)=>{const next=P.bars[i+1];const len=next?next.t-B.t:P.bar*1.6;arp(B.chord,base+B.t,len,.62+(B.verse?.12:0));});
  /* final chord, let it ring */
  const endT=base+P.end;[36,43,52,60,64,67].forEach((m,j)=>{const tt=endT+j*.06;at(tt,()=>pluck(ctx,harp,m,tt,.7,(j%2?.3:-.3)));});
  /* melody */
  P.notes.forEach((n,i)=>at(base+n.t,()=>bow(ctx,cello,n,P.notes[i-1],base)));
  ev.sort((a,b)=>a[0]-b[0]);let next=0,timer=0;const LOOK=1.8;
  const offline=typeof OfflineAudioContext!=='undefined'&&ctx instanceof OfflineAudioContext;
  function pump(){const until=offline?Infinity:ctx.currentTime+LOOK;while(next<ev.length&&ev[next][0]<until){ev[next][1]();next++;}if(next>=ev.length){clearInterval(timer);document.removeEventListener('visibilitychange',pump);}}
  pump();if(next<ev.length){timer=setInterval(pump,200);document.addEventListener('visibilitychange',pump);}
  const total=intro*P.bar+P.end+4.5;
  return {total,base,plan:P,scheduled:()=>next,stop(){clearInterval(timer);document.removeEventListener('visibilitychange',pump);next=ev.length;try{outGain.gain.setTargetAtTime(0,ctx.currentTime,.4);}catch(e){}}};
}
window.Carol={plan,play,EIGHTH};
})();
