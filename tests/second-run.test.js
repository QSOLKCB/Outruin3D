import {test,expect} from 'bun:test';
import {record,replay,compare,atDistance,sweep} from '../tools/second-run.js';
import {slalom} from './flag-driver.js';

const json=x=>JSON.parse(JSON.stringify(x));
const {step,flagRun,STEP}=Ruin;
const a=record();

test('Mesa from countdown, exact control ticks and fixed playback without the driver',()=>{
  let calls=0;
  const run=record(0,0,100,g=>{calls++;return slalom(g);});
  expect(run.tape.initial.trial.course.name).toBe('Mesa Slalom');
  expect(run.tape.ticks).toBe(6163);
  expect(run.summary.raw).toBeCloseTo(48.356060026413594,9);
  expect(run.gates.length).toBe(18);
  expect(calls).toBe(1028);
  expect(replay(json(run.tape))).toEqual(run);
  expect(calls).toBe(1028);
  expect(compare(a,run).firstTick).toBeNull();
  expect(a.events.every(e=>e.frame48k===(e.tick-1)*48000*STEP)).toBe(true);
  expect(a.rows[359].s).toBe(0);
  expect(a.rows[360].s).toBeGreaterThan(0);
});

test('same controls, one lateral multiplier, and an independent second driver',()=>{
  const fixed=replay(a.tape,60),adaptive=record(0,0,60);
  expect(fixed.tape.commands).toEqual(a.tape.commands);
  expect(replay(json(fixed.tape))).toEqual(fixed);
  expect(replay(a.tape,140).tape.commands).toEqual(a.tape.commands);
  expect(fixed.summary.heldTicks).toBe(16);
  expect(fixed.summary.distanceAtTapeEnd).toBeLessThan(2400);
  expect(fixed.gates[15].clearance).toBeCloseTo(.649813,5);
  expect(adaptive.gates[15].clearance).toBeCloseTo(1.176137,5);
  expect(adaptive.events.find(e=>e.kind==='wall').tick).toBe(4402);
  expect(fixed.summary.hits).toBe(0);
  expect(compare(a,fixed)).toMatchObject({firstMillimetre:982,firstFlag:null,worst:16});
  expect(adaptive.tape.commands).not.toEqual(fixed.tape.commands);
  expect(replay(json(adaptive.tape)).rows).toEqual(adaptive.rows);
  expect(Ruin.garage[0].grip).toBe(1.14);
  for(const percent of sweep){
    expect(Ruin.grip(11,0,1.14,1,1,{lateral:percent/100})).toBe(Ruin.grip(11,0,1.14));
  }
});

test('every course and model agrees with live step and exposes missed results separately',()=>{
  for(let r=0;r<3;r++)for(let m=0;m<3;m++){
    const g=flagRun.start(r,m),run=record(r,m);
    let u;
    for(const row of run.rows){
      if(row.tick%6===1)u=slalom(g);
      step(g,u);
      if(row.x!==g.cars[0].x||row.s!==g.cars[0].s)throw Error('Live car diverged at '+row.tick);
    }
    expect(run.summary.raw).toBe(g.clock);
    expect(run.gates.map(pair=>pair.adjusted)).toEqual(g.trial.splits);
    const fixed=replay(json(run.tape),60);
    expect(compare(run,fixed).firstFlag).toBe([null,15,21][r]);
    expect(fixed.summary.penalty).toBe(r?2:0);
    expect(fixed.summary.adjusted).toBe(fixed.summary.raw+fixed.summary.penalty);
    expect(fixed.rows.every(row=>row.utilisation>=0&&row.utilisation<1.000000001)).toBe(true);
  }
});

test('reject corrupt controls, rules, missing decisions and edits to the starting state',()=>{
  for(const patch of [{rules:'future'},{hz:60},{ticks:0},{ticks:1e9},{percent:NaN},
    {commands:a.tape.commands.slice(1)},{initial:{...a.tape.initial,clock:0}}]){
    expect(()=>replay({...a.tape,...patch})).toThrow();
  }
  for(const patch of [{tick:2},{steer:Infinity},{gas:1},{brake:null},{steer:-1.001}]){
    const tape=json(a.tape);
    Object.assign(tape.commands[0],patch);
    expect(()=>replay(tape)).toThrow();
  }
  const g=flagRun.start(0);
  g.trial.probe={lateral:.6};g.done=true;g.trial.record={};
  expect(flagRun.records(()=>null,()=>{throw Error('saved');}).submit(g)).toBe(false);
});

test('recorded state and distance seeks are stable through contact and catch injected faults',()=>{
  const b=record(0,0,60);
  for(const s of [1621,100,1620.3,2400,1620.3,0,440,1621]){
    expect(atDistance(b,s)).toBe(b.rows.find(r=>r.s>=s));
  }
  expect(atDistance(b,2401)).toBeNull();
  const fault=replay(b.tape);
  fault.rows[4401].hits=0;
  expect(compare(b,fault).firstTick).toBe(4402);
  fault.gates[3].missed=true;
  expect(compare(b,fault).firstFlag).toBe(4);
  const tape=json(a.tape);
  tape.commands[100].steer=1;
  expect(compare(a,replay(tape)).firstTick).toBe(601);
});

test('1,000 seeded six-tick control blocks survive JSON and independent presentation clocks',()=>{
  const rng=Ruin.random(947);
  const inputs=Array.from({length:1000},()=>({steer:rng()*2-1,gas:rng()>.13,
    brake:rng()<.05,boost:rng()<.2,handbrake:rng()<.1}));
  const run=record(2,2,100,g=>inputs[Math.round((g.clock+3)*20)]??slalom(g));
  const tape=json(run.tape);
  expect(tape.ticks).toBeGreaterThan(6000);
  expect(replay(tape).rows).toEqual(run.rows);
  for(const hz of [30,60,75,144]){
    const g=flagRun.start(2,2);
    let tick=0;
    for(let frame=1;tick<tape.ticks;frame++){
      const until=Math.min(tape.ticks,Math.floor(frame*120/hz));
      while(tick<until){
        step(g,tape.commands[Math.floor(tick/6)]);
        const row=run.rows[tick++],p=g.cars[0];
        if(row.s!==p.s||row.x!==p.x||row.v!==p.v||row.hits!==g.trial.hits)throw Error('Mismatch '+tick);
      }
    }
    expect(g.clock).toBe(run.summary.raw);
  }
});

test('archived pre-change controls match computed rear-plane times and swept clearances',async()=>{
  const tape=await Bun.file(new URL('./fixtures/mesa-v1.json',import.meta.url)).json();
  const run=replay(tape);
  expect(run.summary.raw).toBeCloseTo(48.356060026413594,9);
  // Independent centre-space reference. Collect interpolated endpoints plus
  // all sample centres inside the interval. No use of flagRun.sweep.
  function audit(gate){
    const {s,x,half}=tape.initial.trial.flags[gate.pair-1];
    function interpolate(target,key){
      const b=atDistance(run,target),a=run.rows[b.tick-2];
      return (a[key]*(b.s-target)+b[key]*(target-a.s))/(b.s-a.s);
    }
    const centres=run.rows.filter(r=>Math.abs(r.s-s)<2.4).map(r=>r.x);
    centres.push(interpolate(s-2.4,'x'),interpolate(s+2.4,'x'));
    const gap=half-1.15-Math.max(...centres.map(v=>Math.abs(v-x)));
    return Math.abs(interpolate(s+2.4,'time')-gate.raw)<1e-10&&
      Math.abs(gap-gate.clearance)<1e-10&&gate.missed===(gap<0);
  }
  expect(run.gates.every(audit)).toBe(true);
  const gate=run.gates[15];
  expect(audit({...gate,raw:gate.raw+STEP})).toBe(false);
  expect(audit({...gate,clearance:gate.clearance+.01})).toBe(false);
  expect(audit({...gate,missed:true})).toBe(false);
});

test('a million idle ticks retain a finite bounded ghost and still allow a timed run',()=>{
  const g=flagRun.start(0);
  for(let i=0;i<1_000_000;i++)step(g);
  expect(g.trial.trace.length).toBeLessThanOrEqual(4096*3);
  expect(g.cars[0].s).toBe(0);
  for(let n=0;n<2000&&!g.done;n++){
    const u=slalom(g);
    for(let j=0;j<6;j++)step(g,u);
  }
  expect(g.done).toBe(true);
  expect(flagRun.decode(JSON.stringify(g.trial.record),0,0)).toEqual(g.trial.record);
},30000);

test('archived commands run on Dynamic and exported controls replay under their own rules',async()=>{
  const archived=await Bun.file(new URL('./fixtures/mesa-v1.json',import.meta.url)).json();
  const fixed=replay(archived,100,Ruin.DYNAMIC);
  expect(fixed.tape.rules).toBe('flags.dynamic.v1');
  expect(fixed.tape.commands).toEqual(archived.commands);
  expect(fixed.summary).toMatchObject({hits:0,misses:0,pairs:18,heldTicks:0});
  expect(fixed.gates[16].clearance).toBeGreaterThan(.1);
  expect(fixed.rows[360].wheels).toHaveLength(4);
  expect(replay(json(fixed.tape))).toEqual(fixed);
  expect(()=>replay({...archived,rules:fixed.tape.rules})).toThrow();
  expect(()=>replay({...fixed.tape,rules:archived.rules})).toThrow();
  expect(()=>replay(archived,100,'unknown')).toThrow();
});

test('each Dynamic adaptive run reproduces live motion, flags and tyre budgets',()=>{
  for(let route=0;route<3;route++)for(let model=0;model<3;model++){
    const run=record(route,model,100,slalom,Ruin.DYNAMIC);
    const game=flagRun.start(route,model,null,Ruin.DYNAMIC);
    for(const row of run.rows){
      step(game,run.tape.commands[Math.floor((row.tick-1)/6)]);
      const p=game.cars[0];
      if(row.x!==p.x||row.s!==p.s||row.v!==p.v||row.pitch!==p.pitch||row.roll!==p.lean||
        row.utilisation<0||row.utilisation>1+1e-12)throw Error('Dynamic diverged on tick '+row.tick);
    }
    expect(game.done).toBe(true);
    expect(run.summary).toMatchObject({hits:0,misses:0,raw:game.clock});
    expect(run.gates.map(g=>g.adjusted)).toEqual(game.trial.splits);
  }
});

test('Dynamic shoulder time starts when the first tyre leaves the road',()=>{
  const run=record(0,0,100,g=>g.cars[0].s<120?{steer:1,gas:true}:slalom(g),Ruin.DYNAMIC);
  const first=run.rows.find(r=>r.shoulder);
  expect(first.wheels.filter(w=>w.loose)).toHaveLength(2);
  expect(Math.abs(run.rows[first.tick-2].x)).toBeLessThan(8.1);
  const ticks=run.rows.filter(r=>r.wheels?.some(w=>w.loose)).length;
  expect(run.summary.shoulderTime).toBeCloseTo(ticks*STEP,10);
});
