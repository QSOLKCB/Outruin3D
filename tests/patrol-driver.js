// Deterministic 20 Hz gamepad inputs. The driver reads exact world state.
// It uses the same throttle, stick and turbo controls as a human player.
export function pilot(g){
  const {clamp,bend}=Ruin;
  const q=g.pursuit,[p,t]=g.cars,gap=t.s-p.s;
  // Take the outside lane with the heavy car in Redline's final traffic pattern.
  const line=g.level===2 && g.model===2 && q.index===4?-5.8:0;
  let aim=q.phase==='catch'?line:t.x+.41*t.vx;
  const danger=q.traffic.filter(c=>{
    const eta=(c.s-p.s)/(p.v-c.v);
    return !c.hit && c.v<p.v && eta>0 && eta<2.05 && Math.abs(c.x-aim)<2.7;
  }).sort((a,b)=>a.s-b.s)[0];
  if(danger && gap>18)aim=danger.x+(danger.x>0?-3.74:3.74);
  // Read the signed opening, as on the HUD. Leave the outer lane for traffic.
  const block=q.blocks.find(b=>b.s-p.s<175&&b.s-p.s> -5);
  if(block)aim=block.side*2.95;
  const steer=clamp((aim-p.x)*.42-.14*p.vx+bend(g.r,p.s+6)*46,-1,1);
  const boost=!q.turbo && (q.phase==='catch' && q.spent<(q.index>=3?2:1) ||
    q.phase==='contact' && gap>48 && p.v>48);
  return {gas:true,steer:Math.abs(steer)>.13?steer:0,boost};
}
