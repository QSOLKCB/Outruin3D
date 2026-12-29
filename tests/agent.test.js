import {expect,test} from 'bun:test';
import {createScenario,open,run,replay,verify,compare,runBatch,serialize,parse,drive,
  fromFlagRun,request,limits,validateScenario,modes} from '../agent/sdk.js';
import {sample,exercise} from '../tools/agent-check.js';
import {record as legacy} from '../tools/second-run.js';

const mesa=await Bun.file(new URL('fixtures/mesa-v1.json',import.meta.url)).json();
const change=(tick,input)=>({tick,input});

test('1,100 seeded JSON round trips include interrupted prefixes, random seeks and replay at the end',()=>{
  const counts=Object.fromEntries(modes.map(k=>[k,0]));
  let terminal=0;
  for(let i=0;i<1100;i++){
    const s=sample(i);
    try{
      const tape=exercise(s);
      counts[tape.result.mode]++;
      if(tape.result.done)terminal++;
      expect(tape.through).toBe(tape.result.tick);
    }catch(error){throw Error('seed '+s.seed+' '+s.mode,{cause:error});}
  }
  expect(Object.values(counts)).toEqual(Array(11).fill(100));
  expect(terminal).toBeGreaterThanOrEqual(50);
},120000);

test('timeline, reset, independent sessions, one-based input, seek and fork',()=>{
  const s=createScenario({ticks:607,initial:{countdown:false},
    commands:[change(1,{gas:true}),change(302,{brake:true})]});
  const a=open(s),b=open(s);
  const start=a.observe();
  s.commands[0].input.gas=false;
  expect(a.step().v).toBeGreaterThan(0);
  expect(b.observe()).toEqual(start);
  expect(a.seek(301)).toEqual(b.seek(301));
  const partial=a.record();
  expect(partial.checkpoints.map(c=>c.tick)).toEqual([0,300,301]);
  expect(partial.scenario.commands.length).toBe(1);
  expect(replay(partial).result().outcome).toBe('interrupted');
  const fork=a.step({gas:true},400);
  expect(fork.v).toBeGreaterThan(b.seek(607).v);
  expect(a.record().scenario.commands[1].tick).toBe(302);
  expect(a.exportTelemetry().rows.at(-1).tick).toBe(607);
  fork.rivals.length=0;
  partial.scenario.commands[0].input.gas=false;
  expect(a.observe().rivals.length).toBe(5);
  expect(a.reset()).toEqual(start);
  expect(a.seek(607)).toEqual(b.observe());
  expect(serialize(replay(a.record()).record())).toBe(serialize(b.record()));
  expect(()=>a.seek(-1)).toThrow();
  expect(()=>a.seek(608)).toThrow();
  expect(()=>a.step({},.5)).toThrow();
});

test('direct simulation agrees with a full Dynamic race, including interpolated finish time',()=>{
  const s=createScenario({model:2,level:2,handling:'dynamic',ticks:21600,
    commands:[change(1,{gas:true,fire:true,rocket:true})]});
  const tape=run(s),g=Ruin.create(0,2,2);
  g.handling=Ruin.DYNAMIC;
  let tick=0;
  while(!g.done && tick<s.ticks){
    tick++;
    Ruin.step(g,s.commands[0].input);
    g.events.length=0;
  }
  expect(tape.through).toBe(tick);
  expect(g.done).toBe(true);
  expect(tape.result.time).toBe(g.cars[0].finished);
  expect(tape.result.armour).toBe(g.cars[0].hp);
  expect(tape.result.place).toBe(g.cars[0].place);
  expect(replay(parse(serialize(tape))).step({brake:true})).toEqual(tape.checkpoints.at(-1));
});

test('mid-race supply window, arsenal controls, frozen road and no second entry',()=>{
  const a=open(createScenario({ticks:12000,initial:{countdown:false,speed:60}}));
  expect(()=>a.step({enter:true})).toThrow();
  expect(()=>a.step({forward:1})).toThrow();
  let state=a.step({gas:true},120);
  while(!state.supplyWindow && state.tick<12000)state=a.step(undefined,120);
  expect(state.supplyWindow).toBe(true);
  expect(a.step({enter:true}).phase).toBe('raid');
  expect(()=>a.step({gas:true})).toThrow();
  expect(a.step({fire:true,slot:3},80).slot).toBe(3);
  expect(a.step({abort:true}).time).toBe(state.time);
  expect(()=>a.step({enter:true})).toThrow();
  expect(a.result().raid.outcome).toBe('abort');
  expect(verify(a.record()).ok).toBe(true);
  expect(a.record().events.filter(e=>e.type==='enter'||e.type==='settle').length).toBe(2);
});

test('SDK adaptive decisions, batch budgets and scenarios differing only after the first checkpoint',()=>{
  const s=createScenario({mode:'rally',ticks:601,initial:{countdown:false}});
  let calls=0;
  const a=drive(s,o=>{calls++;return {gas:true,lights:o.tick===0};},300);
  expect(calls).toBe(3);
  expect(a.checkpoints.at(-1).rally.high).toBe(true);
  const b=run({...a.scenario,commands:a.scenario.commands.slice(0,1)});
  expect(compare(a,b).firstCheckpoint).toBe(null);
  expect(compare(a,b).equal).toBe(false);
  expect(compare(a,run(s)).firstCheckpoint).toBe(300);
  expect(request('compare',[s,s]).equal).toBe(true);
  expect(runBatch([s,s]).results).toEqual([run(s).result,run(s).result]);
  expect(()=>runBatch([])).toThrow();
  expect(()=>runBatch(Array(65).fill(s))).toThrow();
  expect(()=>runBatch(Array(17).fill({...s,ticks:21600}))).toThrow();
  expect(()=>drive(s,()=>({}),0)).toThrow();
});

test('Mesa, Dynamic controls, held tails, compatible ghosts and isolation from personal bests',()=>{
  const s=fromFlagRun(mesa),a=open(s);
  a.seek(s.ticks);
  expect(a.result()).toMatchObject({tick:6163,cleared:18,hits:0,missed:0,adjusted:48.356060026413594});
  expect(request('verify',[mesa]).scope).toContain('legacy');
  expect(run({...s,grip:60}).through).toBe(6179);
  const ghost=a.ghost();
  expect(open({...s,ghost}).seek(604).flags.ghost).toBeTruthy();
  expect(()=>open({...s,ghost,model:1})).toThrow();
  expect(()=>open({...s,ghost,handling:'dynamic'})).toThrow();
  ghost.trace[3]=-1;
  expect(()=>open({...s,ghost})).toThrow();
  const d=legacy(0,1,100,undefined,Ruin.DYNAMIC);
  expect(run(fromFlagRun(d.tape)).result.time).toBe(d.summary.raw);
  const damaged=structuredClone(mesa);
  damaged.initial.cars[0].s=4;
  expect(()=>fromFlagRun(damaged)).toThrow();
  expect(()=>fromFlagRun({...mesa,commands:mesa.commands.slice(1)})).toThrow();
});

test('malformed JSON, code-like properties, getters, foreign versions and impossible inputs',()=>{
  for(const text of ['{',' '.repeat(limits.bytes+1),'1e999','{"__proto__":{"x":1}}',
    '['.repeat(33)+']'.repeat(33)])expect(()=>parse(text)).toThrow();
  let called=false;
  const trap={get gas(){called=true;return true;}};
  const cycle={};cycle.commands=cycle;
  for(const bad of [trap,cycle,()=>1,NaN,Infinity,Array(2),new Date()])expect(()=>serialize(bad)).toThrow();
  expect(called).toBe(false);
  for(const bad of [{format:'outruin3d.scenario/2'},{mode:'toString'},{seed:-1},{ticks:21601},
    {level:3},{ticks:0},{seed:2**32},{route:-1},{model:3},{seed:NaN},{ticks:1.1},
    {url:'https://invalid.example/'},{handling:'auto'},{initial:{speed:86}},{initial:{armour:0}},
    {mode:'career',stage:15},{mode:'career',unit:6},{mode:'pursuit',case:5},{mode:'flags',grip:59},
    {mode:'raid',initial:{yaw:4}},{mode:'raid',model:0},{mode:'raid',initial:{speed:0}},
    {commands:[change(1,trap)]},{commands:[change(0,{})]},{commands:[change(1.25,{})]},
    {commands:[change(1,{}),change(1,{})]},{commands:[change(5,{}),change(4,{})]},
    {commands:[change(1201,{})]},{commands:[change(1,{steer:-1.01})]},
    {commands:[change(1,{fire:1})]},{commands:[change(1,{enter:true,gas:true})]},
    {mode:'raid',commands:[change(1,{abort:true,fire:true})]},
    {commands:[change(1,{slot:0,cycle:1})]},{commands:[change(1,{ordnance:4})]}])
    expect(()=>createScenario(bad)).toThrow();
  expect(called).toBe(false);
  expect(()=>validateScenario({mode:'combat',commands:[],ticks:1})).toThrow();
  expect(()=>request('validate',[createScenario({commands:[change(1,{enter:true})]})])).toThrow();
  expect(()=>request('https://invalid.example/',[createScenario()])).toThrow();
  expect(serialize(parse('{"z":0,"a":1}'))).toBe('{"a":1,"z":0}');
});

test('reconstruction checks inputs during countdown, exact counters, events, versions and tolerances',()=>{
  const a=run(createScenario({ticks:602,commands:[change(1,{gas:true})]}));
  expect(verify(a).ok).toBe(true);
  for(const edit of [v=>v.events.pop(),v=>v.result.tick+=1e-8,v=>v.checkpoints[1].v+=1e-6,
    v=>v.scenario.commands[0].input.steer=0,v=>v.result.outcome='finished',v=>delete v.inputTag]){
    const b=structuredClone(a);
    edit(b);
    expect(verify(b).ok).toBe(false);
    expect(()=>replay(b)).toThrow();
  }
  for(const bad of [{hz:60},{through:603},{format:'bad'},{checkpoints:[]},{through:0}])
    expect(()=>verify({...a,...bad})).toThrow();
  a.checkpoints.at(-1).x+=1e-8;
  expect(verify(a).ok).toBe(true);
  const b=open(createScenario({ticks:1,seed:4294967295}));
  expect(verify(b.record()).through).toBe(0);
  expect(b.step().tick).toBe(1);
});

test('full 180 seconds with simultaneous light and countdown events remain replayable',()=>{
  const commands=Array.from({length:limits.ticks},(_,i)=>change(i+1,{lights:true}));
  const tape=run(createScenario({mode:'rally',commands,ticks:limits.ticks}));
  expect(tape.events.length).toBeGreaterThan(limits.ticks);
  expect(verify(parse(serialize(tape))).ok).toBe(true);
},30000);

test('Bun CLI reads local JSON, preserves batch order and reports errors on stderr',()=>{
  const call=(...args)=>Bun.spawnSync(['bun','agent/cli.js',...args]);
  const batch=call('batch','examples/agent');
  expect(batch.exitCode).toBe(0);
  expect(parse(batch.stdout.toString()).results.map(r=>r.mode)).toEqual(['combat','raidRace','pursuit']);
  const file='examples/agent/combat.json';
  const tape=parse(call('run',file).stdout.toString());
  expect(replay(tape).result().wrecks).toBe(2);
  const error=call('verify',file);
  expect(error.exitCode).toBe(2);
  expect(parse(error.stderr.toString()).format).toBe('outruin3d.error/1');
  expect(error.stdout.length).toBe(0);
});
