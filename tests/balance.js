// bun tests/balance.js [--dynamic] [0|1|2]   (omit the class to run all 81 sprints)
// Only ordinary input goes into step(). The tactical driver can see exact state
// at 120 Hz. These are regression probes, not human win probabilities.
import '../src/race.js';

const {clamp,bend,create,step,nextGate,classes,garage,routes,target}=Ruin;

function drive(g,policy){
  const p=g.cars[0],held={gas:true,fire:true,rocket:true,boost:true};
  if(policy==='Hold')return held;
  const gate=nextGate(g);
  const aim=gate && gate.s-p.s<180?gate.x:0;
  let steer=clamp(.37*(aim-p.x)-.132*p.vx+bend(g.r,p.s+10)*47,-1,1);
  if(policy==='Steer')return {...held,steer};

  const danger=g.shots.find(b=>b.kind==='bolt' && b.target===0 &&
    Math.abs(b.s-p.s)<50 && Math.abs(b.x-p.x)<3);
  if(danger && (!gate || gate.s-p.s>120)){
    steer=clamp(.42*((danger.x>0?-4:4)-p.x)-.13*p.vx,-1,1);
  }
  const near=g.cars.some(o=>o!==p && !o.place && !o.down &&
    o.s<p.s-10 && p.s-o.s<48 && Math.abs(o.x-p.x)<2);
  const lock=target(g,p,true);
  const linedUp=lock && lock.s-p.s<150 && Math.abs(p.x-lock.x)<1.6;
  const ordnance=linedUp && p.coils?3:near && p.mines && !lock?2:0;
  return {gas:true,steer,ordnance,fire:!!target(g),boost:p.boost>.18,
    rocket:(!!lock || near) && !p.held && !p.specialDelay};
}

function measure(level,policy){
  const places=[];
  let wrecks=0,misses=0;
  for(const route of routes.keys())for(const model of garage.keys()){
    const g=create(route,model,level);
    if(dynamic)g.handling=Ruin.DYNAMIC;
    while(!g.done && g.clock<165){
      step(g,drive(g,policy));
      g.events.length=0;
    }
    if(!g.done)throw Error('Race timed out '+[level,policy,route,model]);
    places.push(g.cars[0].place);
    wrecks+=g.wrecks;
    misses+=g.missed;
  }
  const wins=places.filter(x=>x===1).length;
  console.log(classes[level].name,policy,places.join(' '),wins,wrecks,misses);
}

const args=process.argv.slice(2),dynamic=args.includes('--dynamic');
const selected=args.filter(k=>k!=='--dynamic');
const levels=selected.length?selected.map(Number):[...classes.keys()];
if(dynamic)console.log(Ruin.DYNAMIC);
console.log('Class / inputs / places by route then car / wins / wrecks / missed gates');
for(const level of levels){
  if(!classes[level])throw Error('Expected 0, 1 or 2');
  for(const policy of ['Hold','Steer','Tactical'])measure(level,policy);
}
