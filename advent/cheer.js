/* A cheered "woo-hoo!", synthesised with Web Audio: a sawtooth glottal source through three formant
   filters, a breath of noise for the h, a little vibrato, and two quieter voices behind the lead.
   window.Cheer.woohoo(ctx, t0, out) schedules it at ctx time t0 and returns its length in seconds. */
(function(){
  function voice(ctx,out,t0,pitch,level){
    /* one voice: two syllables, "woo" rising and "hoo" leaping up then settling */
    const bus=ctx.createGain();bus.gain.value=level;bus.connect(out);
    function syl(start,dur,f0,formants,amp,breath){
      const src=ctx.createOscillator();src.type='sawtooth';
      f0.forEach(([t,f],i)=>{f*=pitch;i?src.frequency.exponentialRampToValueAtTime(f,start+t):src.frequency.setValueAtTime(f,start+t);});
      const vib=ctx.createOscillator(),vg=ctx.createGain();vib.frequency.value=5.8;vg.gain.setValueAtTime(0,start);vg.gain.linearRampToValueAtTime(f0[0][1]*pitch*.03,start+dur*.5);vib.connect(vg);vg.connect(src.frequency);
      const env=ctx.createGain();env.gain.setValueAtTime(0,start);amp.forEach(([t,a])=>env.gain.linearRampToValueAtTime(a,start+t));
      src.connect(env);
      formants.forEach(([path,g,q])=>{const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=q;
        path.forEach(([t,f],i)=>i?bp.frequency.linearRampToValueAtTime(f,start+t):bp.frequency.setValueAtTime(f,start+t));
        const fg=ctx.createGain();fg.gain.value=g;env.connect(bp);bp.connect(fg);fg.connect(bus);});
      if(breath){/* the h: a short puff of filtered noise just before the vowel */
        const n=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*.12,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=b;
        const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=.8;const ng=ctx.createGain();ng.gain.setValueAtTime(0,start-.05);ng.gain.linearRampToValueAtTime(.35,start-.01);ng.gain.linearRampToValueAtTime(0,start+.06);
        n.connect(bp);bp.connect(ng);ng.connect(bus);n.start(start-.05);}
      src.start(start-.06);src.stop(start+dur+.05);vib.start(start-.06);vib.stop(start+dur+.05);}
    /* "woo": w glides into oo, pitch rising */
    syl(t0,.32,[[0,230],[.26,330]],
      [[[[0,280],[.08,320]],1,8],[[[0,560],[.1,860],[.32,900]],.6,10],[[[0,2200],[.32,2300]],.18,12]],
      [[.04,.9],[.24,.95],[.32,0]]);
    /* "hoo!": breath, a leap up, then settling down with the vibrato blooming */
    syl(t0+.36,.62,[[0,430],[.07,500],[.3,470],[.62,330]],
      [[[[0,320],[.6,330]],1,8],[[[0,900],[.2,1050],[.6,950]],.6,10],[[[0,2350],[.6,2400]],.18,12]],
      [[.05,1],[.3,1],[.45,.8],[.62,0]],true);
  }
  function woohoo(ctx,t0,out){
    out=out||ctx.destination;t0=Math.max(t0||0,ctx.currentTime+.1); /* the voices start a little before t0, which must never land before time zero on a fresh context */
    const master=ctx.createGain();master.gain.value=.55;
    const warm=ctx.createBiquadFilter();warm.type='lowpass';warm.frequency.value=4200;
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    master.connect(warm);warm.connect(comp);comp.connect(out);
    voice(ctx,master,t0,1,1);            /* lead */
    voice(ctx,master,t0+.035,1.19,.45);  /* a higher voice, a touch behind */
    voice(ctx,master,t0+.06,.89,.35);    /* a lower one */
    return 1.1;
  }
  window.Cheer={woohoo};
})();
