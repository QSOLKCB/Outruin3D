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
  expect(fixed.tape.commands.slice(0,a.tape.commands.length)).toEqual(a.tape.commands);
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
