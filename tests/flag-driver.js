// Test line for analogue controllers. No knowledge of obstacles or collisions.
// Aim for the next pair using ordinary stick inputs sampled at 20 Hz.
export function slalom(g){
  const {clamp,bend}=Ruin,p=g.cars[0],f=g.trial;
  const flag=f.flags[f.cursor],aim=flag?Math.sign(flag.x)*Math.min(Math.abs(flag.x),3.12):0;
  const steer=clamp((aim-p.x)*.59-.12*p.vx+bend(g.r,p.s+6)*46,-1,1);
  return {gas:p.v<[53,57,49][g.route],steer:Math.abs(steer)>.13?steer:0};
}
