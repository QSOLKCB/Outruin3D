// Run the shipped drivers at 20 Hz on each handling profile.
import '../src/race.js';
import '../src/relay.js';
import '../src/rally.js';
import '../src/drift.js';
import '../src/courier.js';
import '../src/last-car.js';
import {relayDriver} from '../tests/relay-driver.js';
import {rallyDriver} from '../tests/rally-driver.js';
import {driftDriver} from '../tests/drift-driver.js';
import {courierDriver} from '../tests/courier-driver.js';
import {lastCarDriver} from '../tests/last-car-driver.js';
import {pilot} from '../tests/patrol-driver.js';
import {officer} from '../tests/career-driver.js';
import {record,replay,compare} from './second-run.js';
const {DYNAMIC,step,garage,career,pursuit,courier,rally,relay,drift,lastCar}=Ruin;

function drive(g,handling,driver){
  if(handling)g.handling=handling;
  let u;
  for(let i=0;!g.done && i<21600;i++){
    if(i%6===0)u=driver(g);
    step(g,u);g.events.length=0;
  }
  if(!g.done)throw Error('Drive timed out');
  return g;
}

function grid(handling){
  const result={handling:handling||'classic',rallyGold:0,driftGold:0,spins:0,clean:0,drops:0,
    relays:0,wins:0,winningOptions:0,cases:0,stages:0,missed:[]};
  for(let level=0;level<3;level++){
    for(let model=0;model<3;model++){
      for(let g=pursuit.start(model,level);g;g=pursuit.next(g)){
        drive(g,handling,pilot);
        if(g.pursuit.phase==='lost')result.missed.push(['pursuit',model,level,g.pursuit.index]);
        else result.cases++;
      }
      for(let route=0;route<3;route++){
        const args=[route,model,level];
        const run=(mode,driver)=>drive(mode.start(...args),handling,driver);
        const note=(key,ok)=>{if(ok)result[key]++;else result.missed.push([key,...args]);};
        const d=run(drift,driftDriver()).drift;
        note('driftGold',drift.grade(d)==='Gold');
        result.spins+=d.spins;result.clean+=d.clean;
        note('rallyGold',rally.medal(run(rally,rallyDriver).rally)==='Gold');
        note('relays',run(relay,relayDriver).relay.phase==='won');
        result.drops+=run(courier,courierDriver).courier.receipts.length;
        let wins=0;
        for(const [m,x] of [[245,0],[365,0],[245,-1.5]]){
          if(run(lastCar,g=>lastCarDriver(g,m,x)).lastCar.phase==='won')wins++;
        }
        result.wins+=wins;
        note('winningOptions',wins>0);
      }
    }
    for(const latest of [false,true]){
      const book=career.records(()=>null,()=>{},handling);
      for(let slot=0;slot<career.count;slot++){
        const game=book.launch(level,slot,latest?book.load(level).arrests:0);
        if(!book.submit(drive(game,handling,officer))){
          result.missed.push(['career',level,latest,slot]);break;
        }
        result.stages++;
      }
    }
  }
  return result;
}

function trials(){
  const rows=[];
  for(let route=0;route<3;route++)for(const model of garage.keys()){
    const classic=record(route,model);
    const fixed=replay(classic.tape,100,DYNAMIC),adaptive=record(route,model,100,undefined,DYNAMIC);
    for(const [method,run] of Object.entries({classic,fixed,adaptive})){
      const {firstTick,firstMillimetre,firstFlag,worst}=compare(classic,run);
      rows.push({route,model,method,...run.summary,firstTick,firstMillimetre,firstFlag,worst,
        min:run.gates[worst-1]?.clearance});
    }
  }
  return rows;
}

function chassis(model,handling){
  function straight(v,x=0){
    const g=Ruin.flagRun.start(0,model,null,handling);
    g.clock=0;
    Object.assign(g.cars[0],{v,x});
    return g;
  }
  const brake=straight(55),turn=straight(55),split=straight(40,7.32);
  const stop=brake.cars[0],car=turn.cars[0];
  for(let i=0;i<1200 && stop.v;i++)Ruin.motion(brake,stop,0,0,true,66,Ruin.STEP,0);
  if(stop.v)throw Error('Failed to stop');
  for(let i=0;i<24;i++){
    Ruin.motion(turn,car,1,0,true,66,Ruin.STEP,0);
    Ruin.motion(split,split.cars[0],0,0,false,66,Ruin.STEP,0);
  }
  function catchTicks(counter){
    const g=drift.start(0,model);
    if(handling)g.handling=handling;
    g.clock=0;g.cars[0].v=48;
    for(let i=0;i<66;i++)step(g,{gas:true,handbrake:true,steer:1});
    for(let i=1;i<=180;i++){
      step(g,{steer:i<=32?-counter:0});
      if(g.drift.spin)return null;
      if(Math.abs(g.drift.angle)<=8)return i;
    }
    return null;
  }
  return {car:car.spec.name,braking:stop.s,turnV:car.v,turnVx:car.vx,edgeV:split.cars[0].v,
    catchTicks:[0,.5,1].map(catchTicks)};
}

const report={trials:trials()};
for(const handling of [undefined,DYNAMIC]){
  report[handling||'classic']={chassis:garage.map((_,i)=>chassis(i,handling)),...grid(handling)};
}
console.log(JSON.stringify(report,null,2));
