// Read the formation at 20 Hz. Move towards the following lane before
// requesting boost. No simulation state or vehicle positions are changed.
export function relayDriver(g){
  const {clamp,bend}=Ruin,p=g.cars[0],c=g.relay.target;
  const gap=c.s-p.s,next=g.cars[c.id+1];
  const sign=next?Math.sign(next.x-c.x):c.x>0?-1:1;
  const exit=gap<22 || (gap<35 && p.boost>.54) || p.nitro;
  let aim=exit?c.x+sign*5.1:c.x;
  const last=g.cars[c.id-1];
  if(last.id && p.s-last.s<7)aim=last.x+Math.sign(p.x-last.x)*4.3;
  const steer=clamp((aim-p.x)*.56-.125*p.vx+bend(g.r,p.s+6)*63,-1,1);
  const boost=p.v<c.v+19 && gap>7 && exit && (p.nitro || Math.abs(p.x-c.x)>2.6);
  return {steer:Math.abs(steer)>.13?steer:0,gas:true,boost};
}
