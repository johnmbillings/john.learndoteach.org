// The scripted solve, shared by the picture run (stepped clock) and the sound run (real time): a tap on "sound on", then three drags.
export const Y=525,STEP=1000/60;
const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
export function plan(dir,W,btn){const mx=x=>dir>0?x:W-x;return [
  {kind:'tap',t0:1.25,t1:1.5,t2:1.62,x0:btn.x,y:btn.y},
  {kind:'drag',t0:2.55,t1:3.45,x0:mx(205),dx:-dir*55,y:Y},
  {kind:'drag',t0:4.05,t1:5.35,x0:mx(85),dx:dir*135,y:Y},
  {kind:'drag',t0:5.95,t1:7.4,x0:mx(125),dx:null,y:Y}];}
// what the finger is doing at time t (seconds): {show 0..1, down, x, y}
export function finger(P,t){for(const g of P){const a=g.kind==='tap'?g.t0:g.t0-.22,b=(g.kind==='tap'?g.t2:g.t1)+.25;if(t<a||t>b)continue;
    if(g.kind==='tap'){const down=t>=g.t1&&t<g.t2;return {g,show:Math.min(1,(t-a)/.15)*Math.min(1,(b-t)/.2),down,x:g.x0,y:g.y};}
    const down=t>=g.t0&&t<g.t1,u=Math.max(0,Math.min(1,(t-g.t0)/(g.t1-.16-g.t0)));return {g,show:Math.min(1,(t-a)/.15)*Math.min(1,(b-t)/.2),down,x:g.x0+(g.dx||0)*ease(u),y:g.y};}
  return {g:null,show:0,down:false,x:0,y:0};}
