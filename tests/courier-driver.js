// Ordinary analogue inputs at 20 Hz. Follow the delivery side, avoiding
// a slower vehicle by taking the centre lane until the pass is complete.
export function courierDriver(g){
  const {courier,clamp,bend}=Ruin,p=g.cars[0],q=g.courier;
  const b=courier.destination(q),d=b.s-p.s;
  let aim=b.x;
  for(const c of q.traffic){
    const gap=c.s-p.s;
    if(gap< -10||gap>110||c.hit)continue;
    if(Math.abs(c.x-b.x)<2.8)aim=0;
  }
  const steer=clamp((aim-p.x)*.42-.14*p.vx+bend(g.r,p.s+6)*44,-1,1);
  const brake=d<(p.v*p.v-14*14)/32 && p.v>14;
  return {steer:Math.abs(steer)>.13?steer:0,gas:p.v<(d<=0?14:56),brake};
}
