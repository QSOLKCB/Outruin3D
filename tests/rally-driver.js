// Ordinary analogue samples at 20 Hz. Counter the bend, brake on approach
// and use the high beam in clear sections. No stage state is changed here.
export function rallyDriver(g){
  const p=g.cars[0],q=g.rally,n=q.note;
  const d=n?.s-p.s,limit=n?.speed/3.6;
  const steer=Ruin.clamp(-p.x*.5-p.vx*.13+Ruin.bend(g.r,p.s+6)*p.v*p.v*.054,-1,1);
  const brake=!!limit && d<(p.v*p.v-limit*limit)/30+32 && d>0 && p.v>limit;
  return {gas:true,steer:Math.abs(steer)>.13?steer:0,brake,high:q.fog<.24};
}
