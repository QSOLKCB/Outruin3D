import '../src/race.js';
import '../src/pursuit.js';
import '../src/career.js';
import {pilot} from './patrol-driver.js';

// Ordinary 20 Hz input. Use the HUD lane, the distance to the suspect and
// the chase driver's traffic avoidance. Brake to settle into the tail band.
export function officer(g){
  const c=g.casework,q=g.pursuit,[p,t]=g.cars;
  if(c.stage===2)return pilot(g);
  const gate=c.gates?.[c.cursor],gap=t?t.s-p.s:0;
  let aim=gate?.x??0;
  const danger=q.traffic.find(a=>{
    const eta=(a.s-p.s)/(p.v-a.v);
    return !a.hit && a.v<p.v && eta>0 && eta<1.8 && Math.abs(a.x-aim)<2.55;
  });
  if(danger && (!gate||gate.s-p.s>135))aim=danger.x+(danger.x>0?-3.6:3.6);
  const block=Ruin.pursuit.nextBlock(q);
  if(block && block.s-p.s<156)aim=block.side*3;
  const steer=Ruin.clamp((aim-p.x)*.43-.14*p.vx+Ruin.bend(g.r,p.s+6)*43,-1,1);
  const brake=!!t && p.v>t.v+(gap-(c.near+c.far)*.5)*.5;
  return {gas:true,steer:Math.abs(steer)>.13?steer:0,brake,boost:!!gate && q.spent===0 && p.v>46};
}

// Feed the optional Chromium check. Only ordinary input samples cross
// into the browser. No game state or completed save is injected.
if(import.meta.main){
  const book=Ruin.career.records(()=>null,()=>{}),stages=[];
  for(let slot=0;slot<Ruin.career.count;slot++){
    const g=book.launch(1,slot,book.load(1).arrests),samples=[];
    while(!g.done && g.clock<165){
      const input=officer(g);
      samples.push([input.steer,!!input.boost,!!input.brake]);
      for(let j=0;j<6;j++)Ruin.step(g,input);
      g.events.length=0;
    }
    const award=book.submit(g);
    if(!award)throw Error('Lost stage '+slot);
    stages.push({samples,total:award.file.total});
  }
  console.log(JSON.stringify(stages));
}
