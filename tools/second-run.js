// Source-only Flag Run instrumentation. No game UI, storage or rendering clock.
import '../src/race.js';
import '../src/flag-run.js';
import {slalom} from '../tests/flag-driver.js';

const {flagRun,step,STEP,bend}=Ruin;
const format='outruin3d.controls.v1',rules='flags.v1.0.0',limit=120*180;
export const sweep=[60,95,100,105,140];
const buttons=['gas','brake','boost','handbrake'];

function check(ok){
  if(!ok)throw RangeError('Invalid or incompatible Flag Run tape');
}
function command(input,tick){
  const {steer=0,gas=false,brake=false,boost=false,handbrake=false}=input;
  const row={tick,steer,gas,brake,boost,handbrake};
  check(Number.isFinite(steer)&&Math.abs(steer)<=1&&buttons.every(k=>typeof row[k]==='boolean'));
  return row;
}
function setup(route,model,percent,handling){
  check([route,model].every(n=>Number.isInteger(n)&&n>=0&&n<3));
  check(Number.isFinite(percent)&&percent>=60&&percent<=140);
  check(handling===undefined||handling===Ruin.DYNAMIC);
  const g=flagRun.start(route,model,null,handling);
  // Include all initial fields, even countdown and obstacle geometry. Never
  // hydrate runtime objects from a file or borrow the live garage's state.
  const tape={format,rules:handling?'flags.'+handling:rules,hz:120,sampleTicks:6,percent,initial:structuredClone(g),ticks:0,commands:[]};
  g.trial.probe={lateral:percent/100,clearance:Infinity};
  return {g,tape};
}
function validate(source,expected){
  check(source.format===format&&source.rules===expected.rules&&source.hz===120&&source.sampleTicks===6);
  check(Number.isInteger(source.ticks)&&source.ticks>0&&source.ticks<=limit);
  check(Number.isFinite(source.percent)&&source.percent>=60&&source.percent<=140);
  check(JSON.stringify(source.initial)===JSON.stringify(expected.initial));
  check(Array.isArray(source.commands)&&source.commands.length===Math.ceil(source.ticks/6));
  for(const [i,c] of source.commands.entries()){
    check(c?.tick===1+6*i&&Object.hasOwn(c,'steer')&&buttons.every(k=>Object.hasOwn(c,k)));
    command(c,c.tick);
  }
}

// One-based tick T is the step that consumes the command and produces row T.
// A fixed tape holds its last command to the finish or the safety cap. Report
// the tail separately, including a snapshot at the end of recorded coverage.
function drive({g,tape},driver,source){
  const p=g.cars[0],f=g.trial,probe=f.probe,rows=[],gates=[],events=[];
  // Coverage belongs to the input, even if the receiving car finishes
  // early or coasts past the last recorded sample.
  if(source){
    tape.commands=source.commands.map(c=>command(c,c.tick));
    tape.ticks=source.ticks;
  }
  let u,shoulderTime=0,rails=0,covered=null;
  for(let tick=1;tick<=limit&&!g.done;tick++){
    if((tick-1)%6===0){
      const i=(tick-1)/6;
      if(source)u=tape.commands[i]??tape.commands.at(-1);
      else{
        u=command(driver(g),tick);
        tape.commands.push(u);
      }
    }
    const {s,v,vx,x}=p,flag=f.flags[f.cursor],misses=g.missed;
    step(g,u);
    const shoulder=g.handling===Ruin.DYNAMIC?p.rough>0:Math.abs(x)>8.1;
    if(!source)tape.ticks=tick;
    const driving=g.clock>=0;
    const rail=Math.abs(p.x)>=9.15;
    if(rail&&!rows.at(-1)?.rail)rails++;
    if(shoulder&&driving)shoulderTime+=STEP;
    for(const event of g.events){
      const obstacle=event.type==='impact'?f.obstacles.find(o=>o.hit===g.clock):null;
      events.push({tick,frame48k:(tick-1)*400,time:g.clock,...event,kind:obstacle?.kind});
    }
    g.events.length=0;
    const clearance=Number.isFinite(probe.clearance)?probe.clearance:null;
    if(flag&&flag!==f.flags[f.cursor]){
      gates.push({pair:f.cursor,tick,s:flag.s,x:flag.x,half:flag.half,clearance:probe.clearance,
        missed:g.missed!==misses,adjusted:f.splits.at(-1),raw:f.splits.at(-1)-g.missed*flagRun.missCost,
        v:p.v});
      probe.clearance=Infinity;
    }
    rows.push({tick,time:g.clock,s:p.s,x:p.x,v:p.v,vx:p.vx,ax:(p.v-v)/STEP,ay:(p.vx-vx)/STEP,
      steer:u.steer,gas:u.gas,brake:u.brake,boost:u.boost,handbrake:u.handbrake,
      rack:p.wheel,command:p.steer,curve:bend(g.r,s),capacity:probe.capacity??0,
      utilisation:probe.utilisation??0,rejected:p.slip,shoulder,rail,hits:f.hits,misses:g.missed,
      clearance});
    if(g.handling===Ruin.DYNAMIC)Object.assign(rows.at(-1),{
      pitch:p.pitch,roll:p.lean,cut:probe.cut??0,wheels:probe.wheels??null
    });
    if(source&&tick===source.ticks)covered=p.s;
  }
  const raw=g.done?g.clock:null,penalty=g.missed*flagRun.missCost;
  const summary={raw,penalty,adjusted:g.done?raw+penalty:null,pairs:f.cursor,misses:g.missed,
    hits:f.hits,rails,shoulderTime,distance:p.s,ticks:rows.length,
    heldTicks:Math.max(0,rows.length-tape.ticks),distanceAtTapeEnd:covered??p.s};
  return {summary,tape,rows,gates,events};
}

export function record(route=0,model=0,percent=100,driver=slalom,handling){
  return drive(setup(route,model,percent,handling),driver,null);
}
export function replay(source,percent=source.percent,handling=source.initial?.handling){
  const {route,model,handling:original}=source.initial??{};
  const run=setup(route,model,percent,handling);
  // Validate the recorded rules before substituting a different chassis response.
  validate(source,handling===original?run.tape:setup(route,model,source.percent,original).tape);
  return drive(run,null,source);
}
export function atDistance(run,s){
  const a=run.rows;
  let lo=0,hi=a.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(a[mid].s<s)lo=mid+1;else hi=mid;
  }
  return a[lo]??null;
}
export function compare(a,b){
  // Capacity differs by construction. Find the first changed motion or
  // result, independent of paint, countdown metadata and probe settings.
  const keys=['s','x','v','vx','rack','command','hits','misses','time'];
  const first=a.rows.findIndex((r,i)=>!b.rows[i]||keys.some(k=>r[k]!==b.rows[i][k]));
  const firstTick=first>=0?first+1:b.rows[a.rows.length]?.tick??null;
  const pairs=b.gates.slice(0,a.gates.length).map((gate,i)=>{
    const ref=a.gates[i];
    const entry=atDistance(b,gate.s-60),exit=atDistance(b,gate.s+30);
    return {pair:gate.pair,changed:ref.missed!==gate.missed,
      deltaClearance:gate.clearance-ref.clearance,deltaRaw:gate.raw-ref.raw,
      deltaAdjusted:gate.adjusted-ref.adjusted,entry:entry.v,exit:exit?.v??null};
  });
  const worst=b.gates.reduce((w,g)=>!w||g.clearance<w.clearance?g:w,null);
  const firstMillimetre=b.rows.find((r,i)=>a.rows[i]&&Math.abs(r.x-a.rows[i].x)>=.001)?.tick??null;
  return {firstTick,firstMillimetre,firstFlag:pairs.find(p=>p.changed)?.pair??null,worst:worst?.pair??null,pairs};
}

if(import.meta.main){
  const args=Bun.argv.slice(2);
  if(args[0]==='replay'){
    const data=await Bun.file(args[1]).json(),tape=data.run?.tape??data.tape??data;
    console.log(JSON.stringify(replay(tape,args[2]===undefined?tape.percent:Number(args[2]))));
  }else if(args[0]==='export'){
    console.log(JSON.stringify(record(...args.slice(1).map(Number))));
  }else{
    console.log('route,car,method,percent,raw,penalty,adjusted,hits,rails,shoulder_s,held_ticks,first_tick,first_flag,worst_pair,min_clearance_m');
    for(const route of (args.includes('--all')?[0,1,2]:[0]))for(const model of [0,1,2]){
      const original=record(route,model),tape=JSON.parse(JSON.stringify(original.tape));
      const reference=replay(tape);
      if(JSON.stringify(original)!==JSON.stringify(reference))throw Error('Reference diverged');
      for(const method of ['fixed','adaptive'])for(const percent of sweep){
        const run=method==='fixed'?replay(tape,percent):record(route,model,percent);
        const {firstTick,firstFlag,worst}=compare(reference,run);
        const s=run.summary;
        console.log([Ruin.routes[route].name,Ruin.garage[model].name,method,percent,s.raw,s.penalty,
          s.adjusted,s.hits,s.rails,s.shoulderTime,s.heldTicks,firstTick,firstFlag,worst,
          run.gates[worst-1]?.clearance].join(','));
      }
    }
  }
}
