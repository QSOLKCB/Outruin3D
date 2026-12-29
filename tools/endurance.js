// Deterministic subsystem stress, separate from full races and browser runs.
import {heapStats} from 'bun:jsc';
import {createScenario,open,modes,serialize,verify} from '../agent/sdk.js';
import '../src/render.js';
import '../src/road.js';
import '../src/garage.js';
import '../src/synth.js';
import '../src/revs.js';

const count=1080,states=new Map(),heap=()=>{Bun.gc(true);return heapStats().heapSize;};
function check(ok,seed,label){if(!ok)throw Error(label+' seed '+seed);}
function sample(seed,mode){
  const n=seed-1,r=Ruin.random(seed),slot=n%4;
  const s={mode,seed,ticks:186};
  if(mode!=='flags')s.level=n%3;
  if(mode!=='raid'){
    s.handling=n%2?'classic':'dynamic';
    s.initial={speed:[0,1e-10,85,r()*50][n%4],offset:n%3-1,countdown:false};
    if(mode!=='career')s.model=Math.floor(n/3)%3;
  }
  if(mode==='career'){s.stage=n%15;s.unit=Math.floor(n/15)%6;}
  else if(mode==='pursuit')s.case=n%5;
  else s.route=Math.floor(n/9)%3;
  if(['combat','pursuit','career'].includes(mode)&&n%7===0)s.initial.armour=1;
  const a=open(createScenario(s));
  const steer=n%2?1:-1;
  if(mode.startsWith('raid')){
    a.step({fire:true,forward:1,turn:r()-.5},36);
    a.step({reload:true},12);
    a.step({slot:1+slot%3,side:steer},56);
    if(mode==='raidRace')a.step({abort:true});
  }else{
    const u={gas:true,steer};
    if(mode==='combat')Object.assign(u,{rocket:true,fire:true,ordnance:slot});
    if(mode==='rally')u.lights=true;
    if(mode==='drift')u.handbrake=true;
    a.step(u,72);
    a.step({brake:true,steer:-steer},32);
  }
  a.step(mode==='raid'?{slot,fire:true,ads:true}:{gas:true,steer:r()*2-1},82);
  const t=a.record();
  check(t.through===s.ticks||t.result.done,seed,mode);
  return serialize(t);
}
const stats=[];
function cycle(restart){
  for(let seed=1;seed<=count;seed++){
    // Rotate the entry point on every restart to expose shared state.
    for(let j=0;j<modes.length;j++){
      const mode=modes[(j+seed+(restart?3:0))%modes.length],key=seed+mode;
      const tag=Bun.hash(sample(seed,mode));
      if(restart)check(states.get(key)===tag,seed,mode);
      else states.set(key,tag);
    }
  }
  stats.push(heap());
}
cycle(false);
cycle(true);
for(let seed=1;seed<=count;seed++){
  const g=Ruin.create(seed%3,Math.floor(seed/3)%3),p=g.cars[0],motor=Ruin.revs.create();
  for(let i=0;i<80;i++){
    p.v=i%2?85:1e-10;
    Ruin.revs.motor(motor,g,i%2);
    check(motor.gear===(i%2?6:1)&&Number.isFinite(motor.rate),seed,'shift');
  }
  const data=JSON.stringify({unit:6,scores:[seed,seed,null,seed]});
  const book=Ruin.career.records(()=>data,()=>{}),file=book.load(1);
  check(!file.unit && file.scores.length===2 && !book.launch(1,3,0),seed,'career');
  check(!Ruin.flagRun.decode(data,0,0),seed,'ghost');
  check(Ruin.livery(0,seed+'!').colour===0,seed,'livery');
  const t=open(createScenario({seed})).record();
  t.result.tick=seed;
  check(!verify(t).ok,seed,'invalid tape');
}
stats.push(heap());
// Two hours on the game clock with revving, weapons and a stationary player.
const g=Ruin.create(1,2,2);
g.clock=0;
let peakShots=0,peakEvents=0;
for(let i=0;i<864000;i++){
  Ruin.step(g,{brake:true,fire:true,rocket:i%120===0,ordnance:Math.floor(i/120)%4});
  peakEvents=Math.max(peakEvents,g.events.length);
  peakShots=Math.max(peakShots,g.shots.length);
  g.events.length=0;
}
check(!g.done && Number.isFinite(g.clock) && peakShots<100 && peakEvents<100,0,'two hours');
console.log(JSON.stringify({perPath:count,paths:modes.length,repeated:states.size,shifts:count*80,
  corrupt:count,retainedHeap:[...stats,heap()],clock:g.clock,peakShots,peakEvents}));
