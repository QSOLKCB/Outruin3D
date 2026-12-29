// Isolate the first taper. Keep patrol and suspect out of the merge,
// and keep the group inside the ordinary 750 m traffic window.
export function arrival(index,lanes,distances){
  const g=Ruin.pursuit.start(0,1,index),q=g.pursuit;
  g.clock=0;g.cars[0].s=600;g.cars[1].s=1090;q.spawn=999;
  q.traffic=lanes.map((lane,i)=>({
    s:q.blocks[0].s-distances[i],x:-6+4*lane,lane,v:44-4*lane,van:true
  }));
  return g;
}

export function stressMerges(){
  const roll=Ruin.random(5553);
  let overlaps=0,blocked=0,timeout=0,latest=0;
  for(let run=0;run<1000;run++){
    const lanes=[0,1,2,3],d=run<2?148:100+roll()*55;
    const g=arrival(run%2,lanes,lanes.map(()=>run<2?d:d-roll()*6));
    const q=g.pursuit,b=q.blocks[0],cars=q.traffic.slice();
    let conflict=false,obstruction=false;
    for(let tick=1;tick<=1200;tick++){
      Ruin.step(g);
      for(let i=0;i<cars.length;i++){
        const c=cars[i];
        if(Math.abs(c.s-b.s)<5 && Math.abs(c.x-6*b.side)>.01)obstruction=true;
        for(let j=0;j<i;j++){
          if(Math.abs(c.s-cars[j].s)<5.05 && Math.abs(c.x-cars[j].x)<2.1)conflict=true;
        }
      }
      if(cars.every(c=>c.s>b.s+5)){
        latest=Math.max(latest,tick);
        break;
      }
      if(tick===1200)timeout++;
    }
    if(conflict)overlaps++;
    if(obstruction)blocked++;
  }
  return {overlaps,blocked,timeout,latest};
}
