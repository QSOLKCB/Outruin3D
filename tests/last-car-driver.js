// Aim for a fixed lane, hold throttle and start boosting at a chosen
// distance to each line. Uses ordinary analogue controls at 20 Hz.
export function lastCarDriver(g,metres=245,lane=0){
  const p=g.cars[0],d=(g.r.lines[p.passed]??g.end)-p.s;
  const x=(lane-p.x)*.42-p.vx*.138+Ruin.bend(g.r,p.s+6)*50;
  const steer=Math.abs(x)>.13?Ruin.clamp(x,-1,1):0;
  const boost=p.nitro || p.boost>.20 && (d<metres || !metres || !p.passed && d>620);
  return {gas:true,steer,boost};
}
