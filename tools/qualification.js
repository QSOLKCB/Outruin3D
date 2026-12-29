// bun /path/to/tools/qualification.js from the checkout to measure.
// Drivers come from the harness. Simulation sources come from cwd.
import {slalom} from '../tests/flag-driver.js';
import {courierDriver} from '../tests/courier-driver.js';
import {lastCarDriver} from '../tests/last-car-driver.js';
import {pilot} from '../tests/patrol-driver.js';
import {driftDriver} from '../tests/drift-driver.js';
import {relayDriver} from '../tests/relay-driver.js';
import {rallyDriver} from '../tests/rally-driver.js';
for(const file of ['race','flag-run','courier','pursuit','last-car','drift','relay','rally']){
  await import(process.cwd()+'/src/'+file+'.js');
}
const {step,create,garage,STEP}=Ruin;
function straight(model,v=0,x=0){
  const g=create(0,model,1);
  g.cars.length=1;g.gates=[];g.items=[];g.clock=0;
  g.r={...g.r,bend:0};
  Object.assign(g.cars[0],{x,v});
  return g;
}
function trial(model){
  const launch=straight(model),brake=straight(model,55),steer=straight(model,55);
  const shoulder=straight(model,55,8.8),boost=straight(model,35),plain=straight(model,35);
  const drift=Ruin.drift.start(0,model),drive=driftDriver();
  const right={gas:true,steer:1},gas={gas:true};
  const p=launch.cars[0];
  while(p.v<100/3.6)step(launch,gas);
  while(brake.cars[0].v)step(brake,{brake:true});
  for(let i=0;i<24;i++){step(steer,right);step(shoulder,gas);}
  const vx=steer.cars[0].vx;
  for(let i=0;i<120;i++){step(steer,gas);step(boost,{gas:true,boost:true});step(plain,gas);}
  for(let i=0;!drift.done&&i<2000;i++){
    const u=drive(drift);
    for(let j=0;j<6;j++)step(drift,u);
  }
  const strike=straight(model,55);
  strike.items=[{s:1,x:0,type:'barrier'}];
  step(strike,gas);
  while(strike.cars[0].v<55)step(strike,gas);
  return {car:p.spec.name,launch:launch.clock,braking:brake.cars[0].s,vx,release:steer.cars[0].vx,
    boostDelta:boost.cars[0].v-plain.cars[0].v,rough:shoulder.cars[0].v,
    recovery:strike.clock-STEP,drift:drift.drift.score};
}
function courier(name){
  let g=Ruin.courier.start(),q=g.courier;
  if(name==='occupied'){
    // Put a civilian in the player's lane on the approach to the first bay.
    q.traffic=[{s:320,x:5,lane:2,v:22,van:true}];
  }
  let min=Infinity,overtakes=0,brake=null;
  for(let i=0;i<1800&&!g.done;i++){
    const p=g.cars[0],b=Ruin.courier.destination(q),u=courierDriver(g);
    if(name==='late'&&p.s<b.s-36)u.brake=false;
    if(u.brake&&brake===null)brake=b.s-p.s;
    for(let j=0;j<6&&!g.done;j++){
      const old=p.s;
      step(g,u);
      for(const c of q.traffic){
        if(b.s-p.s>250)continue;
        min=Math.min(min,Math.hypot(p.x-c.x,p.s-c.s));
        if(old<=c.s-c.v*STEP&&p.s>c.s)overtakes++;
      }
      if(q.receipts.length===1&&name==='retry'&&b===q.stops[0]){
        g=Ruin.courier.retry(g);q=g.courier;min=Infinity;brake=null;overtakes=0;break;
      }
      if(q.receipts.length>Number(name==='retry'))break;
    }
    if(q.receipts.length>Number(name==='retry'))break;
  }
  return {name,min,brake,overtakes,crashes:q.crashes,health:q.health,drops:q.receipts.length,reason:q.reason};
}
function merge(){
  const g=Ruin.pursuit.start(),q=g.pursuit;
  g.cars[0].s=600;g.cars[1].s=1090;g.clock=0;q.spawn=999;
  q.traffic=[0,1].map(lane=>({s:q.blocks[0].s-148,x:-6+4*lane,lane,v:44-4*lane,van:true}));
  let overlaps=0,min=Infinity,clear,minSpeed=40;
  for(let i=1;i<=600;i++){
    step(g);
    const [a,b]=q.traffic;
    minSpeed=Math.min(minSpeed,b.v);
    if(a.s-b.s>=5.05)clear??=i;
    if(Math.abs(a.x-b.x)<2.1){
      min=Math.min(min,a.s-b.s);
      if(a.s-b.s<5.05)overlaps++;
    }
  }
  return {overlaps,min,clear,minSpeed,crashes:q.crashes};
}
function duel(metres){
  const g=Ruin.lastCar.start(),q=g.lastCar;
  let draft=0,opening=0,passes=0,losses=0;
  for(let i=0;i<3000&&!g.done;i++){
    const u=lastCarDriver(g,metres);
    for(let j=0;j<6&&!g.done;j++){
      const p=g.cars[0],old=g.cars.map(c=>[c,c.s-p.s]);
      for(const c of g.cars)if(c.id){
        const ahead=g.cars.find(o=>o.s-c.s>5&&o.s-c.s<36&&Math.abs(o.x-c.x)<2.55);
        if(ahead){draft++;if(ahead.v>=c.v)opening++;}
      }
      step(g,u);
      for(const [c,d] of old)if(c.id){
        if(d>0&&c.s<=p.s)passes++;
        if(d<=0&&c.s>p.s)losses++;
      }
    }
  }
  return {metres,passes,losses,draft,opening,contacts:q.contacts,phase:q.phase,margins:q.cuts.map(c=>c.margin)};
}
console.log(JSON.stringify({vehicles:garage.map((_,i)=>trial(i)),merge:merge(),
  courier:['clean','late','occupied','retry'].map(courier),duels:[245,365].map(duel)},null,2));

// Warm one drive per workload. Wall time includes driver decisions and event
// disposal. Use equal 4,800-step budgets unless a discipline finishes earlier.
const dynamic=process.argv.includes('--dynamic-timing');
if(dynamic)console.log('Timing only ·',Ruin.DYNAMIC);
for(const [key,start,driver] of [
  ['combat',()=>create(0,0,2),()=>({gas:true,fire:true,boost:true})],
  ['pursuit',()=>Ruin.pursuit.start(0,2,4),pilot],
  ['courier',()=>Ruin.courier.start(0,0,2),courierDriver],
  ['rally',()=>Ruin.rally.start(),rallyDriver],
  ['relay',()=>Ruin.relay.start(),relayDriver],
  ['last',()=>Ruin.lastCar.start(),lastCarDriver],
  ['flags',()=>Ruin.flagRun.start(0),slalom],
  ['drift',()=>Ruin.drift.start(),null]
]){
  const times=[];
  for(let i=0;i<8;i++){
    const g=start(),drive=driver??driftDriver();
    if(dynamic)g.handling=Ruin.DYNAMIC;
    const begin=performance.now();
    let ticks=0,u;
    while(!g.done&&ticks<4800){
      if(ticks%6===0)u=drive(g);
      step(g,u);g.events.length=0;ticks++;
    }
    if(i)times.push((performance.now()-begin)*1000/ticks);
  }
  console.log(key,'median µs/tick',times.sort((a,b)=>a-b)[3].toFixed(3));
}
