import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/flag-run.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/car.js';
import '../src/flag-view.js';
import {slalom} from './flag-driver.js';

const {step,STEP,flagRun:run,flagView,depot}=Ruin;
function finish(g,driver=slalom){
  const deadline=g.clock+160;
  while(!g.done && g.clock<deadline){
    const input=driver(g);
    for(let i=0;i<6;i++)step(g,input);
    g.events.length=0;
  }
  expect(g.done).toBe(true);
  return g.trial.record;
}
function solo(){
  const g=run.start();
  g.clock=0;
  return g;
}

test('one unarmed car with no depot, weapons, rivals or pickups, including during countdown',()=>{
  const g=run.start(),p=g.cars[0];
  expect(g.cars).toHaveLength(1);
  expect(depot.enter(g)).toBeNull();
  for(let i=0;i<300;i++)step(g,{gas:true});
  expect([p.s,p.v,g.trial.trace.length]).toEqual([0,0,3]);
  for(let i=0;i<240;i++)step(g,{gas:true,boost:true,fire:true,rocket:true,ordnance:2});
  expect([p.slot,p.boost,p.nitro,p.heat,p.hp]).toEqual([0,1,false,0,p.spec.hp]);
  expect([...g.shots,...g.items,...g.gates]).toHaveLength(0);
  p.s=g.end*.4;
  expect(depot.available(g)).toBe(false);
  expect(depot.enter(g)).toBeNull();
});

test('all nine combinations can clear every pair without touching a single obstacle',()=>{
  for(let r=0;r<3;r++)for(let m=0;m<3;m++){
    const g=run.start(r,m),f=g.trial;
    expect(f.flags).toEqual(run.layout(r).flags);
    expect(f.obstacles).toEqual(run.layout(r).obstacles);
    const record=finish(g);
    expect([g.cleared,g.missed,f.hits]).toEqual([f.flags.length,0,0]);
    expect(record.splits).toHaveLength(f.flags.length);
    expect(record.raw).toBeLessThan(60);
    const decoded=run.decode(JSON.stringify(record),r,m);
    expect(decoded).toEqual(record);
    const again=run.start(r,m,decoded);
    expect(finish(again)).toEqual(record);
    expect(again.trial.delta).toBe(0);
    expect(again.trial.ghost.s).toBe(g.end);
  }
});

test('a post clipped by the nose or the tail counts once even if the centre crosses cleanly',()=>{
  for(const d of [-1,1])for(const clip of ['nose','tail','clean']){
    const g=solo(),p=g.cars[0],flag=g.trial.flags[0];
    const edge=flag.half-run.halfWidth;
    p.s=flag.s-2.55;p.v=66;
    p.x=d*(edge+(clip==='nose'?.11:-.11));
    p.vx=d*(clip==='nose'?-7:clip==='tail'?2:0);
    for(let i=0;i<5;i++)step(g,{gas:true});
    expect(Math.abs(p.x)).toBeLessThan(edge);
    for(let i=0;i<60;i++)step(g,{gas:true});
    const miss=clip==='clean'?0:1;
    expect([g.cleared,g.missed,g.trial.splits.length]).toEqual([1-miss,miss,1]);
    expect(g.trial.splits[0]).toBeCloseTo(4.95/66+2*miss,6);
    expect(p.v).toBe(66);
  }
});

test('a glancing strike costs less speed than a direct hit and a broken barrier cannot trap a car',()=>{
  for(const kind of ['wall','tyres']){
    function drive(offset){
      const g=solo(),p=g.cars[0],o=g.trial.obstacles.find(b=>b.kind===kind);
      p.s=o.s-3.05;p.x=o.x+offset*(o.half+run.halfWidth);p.v=65;
      step(g,{gas:true});
      const speed=p.v;
      if(offset<=1){
        expect(g.trial.hits).toBe(1);
        expect(p.vx).not.toBe(0);
        for(let i=0;i<145;i++)step(g,{gas:true});
        expect(p.s).toBeGreaterThan(o.s+10);
        expect(g.trial.hits).toBe(1);
        expect(p.hp).toBe(p.spec.hp);
      }else expect(g.trial.hits).toBe(0);
      return speed;
    }
    const head=drive(0),graze=drive(.98),clear=drive(1.1);
    expect(head).toBeLessThan(graze);
    expect(graze).toBeLessThan(clear);
    expect(clear).toBeGreaterThan(65);
  }
});

test('finish interpolates within a tick and further input cannot change the time or trace',()=>{
  const g=solo(),p=g.cars[0];
  g.clock=40;p.s=g.end-.16;p.v=66;
  g.trial.cursor=g.trial.flags.length;
  step(g,{gas:true});
  expect(p.finished).toBeCloseTo(40+.16/66,10);
  expect(p.finished).toBeLessThan(40+STEP);
  const state=JSON.stringify(g);
  step(g,{gas:true,steer:1});
  expect(JSON.stringify(g)).toBe(state);
});

test('slower raw time can beat a penalised run, ties and slower results preserve the entire record',()=>{
  const disk=new Map(),records=run.records(k=>disk.get(k),(k,v)=>disk.set(k,v));
  const penalised=run.start(),clean=run.start();
  // Deliberately miss one pair without changing speed or the steering tape.
  penalised.trial.flags[0].half=.6;
  finish(penalised);
  expect(penalised.missed).toBe(1);
  expect(records.submit(penalised)).toBe(true);
  for(let i=0;i<480;i++)step(clean);
  finish(clean);
  expect(clean.clock).toBeGreaterThan(penalised.clock);
  expect(records.submit(clean)).toBe(true);
  expect(records.submit(clean)).toBe(false);
  expect(records.submit(penalised)).toBe(false);
  expect(records.submit(run.start())).toBe(false);
  expect(records.best(0,0)).toBeNull();
  expect(records.best(1,1)).toBeNull();
  const cold=run.records(k=>disk.get(k),()=>{});
  expect(cold.best(1,0)).toEqual(clean.trial.record);
  const session=run.records(()=>null,()=>{});
  expect(session.submit(clean)).toBe(true);
  expect(session.best(1,0)).toEqual(clean.trial.record);
});

test('ghost follows the elapsed timeline, including waiting, and is isolated from collisions and penalties',()=>{
  const a=run.start(0,1),best=finish(a),b=run.start(0,1,best);
  for(let i=0;i<600;i++)step(b);
  expect(b.cars[0].s).toBe(0);
  expect(b.trial.ghost.s).toBeGreaterThan(12);
  expect(b.cars).toHaveLength(1);
  const second=finish(b);
  expect(b.trial.delta).toBeCloseTo(2,5);
  expect(run.playback(second,1).s).toBe(0);
  expect(run.playback(second,5).s).toBeCloseTo(run.playback(best,3).s,3);
  expect(run.playback(best,best.raw+.01)).toBeNull();
  const crash=run.start(0,1,best);
  const record=finish(crash,()=>({gas:true}));
  expect(record.misses).toBeGreaterThan(0);
  expect(run.total(record)).toBeGreaterThan(run.total(best));
  expect(record).toEqual(finish(run.start(0,1),()=>({gas:true})));
});

test('long waits bound the recording and malformed or stale storage cannot inject invalid ghost poses',()=>{
  const g=run.start();
  for(let i=0;i<30000;i++)step(g);
  const saved=finish(g);
  expect(saved.trace.length).toBeLessThanOrEqual(4096*3);
  expect(run.decode(JSON.stringify(saved),1,0)).toEqual(saved);
  for(const data of ['{','null','[]','0'.repeat(250001),...[
    {misses:-1},{raw:-5},{splits:[]},{trace:[]},{key:'flags.v0.1.0'},
    {trace:[0,0,0,5,90,917,saved.raw,216000,0]},
    {trace:[0,0,0,0,90,0,saved.raw,216000,0]},
    {trace:[0,0,0,1,-90,0,saved.raw,216000,0]}
  ].map(change=>JSON.stringify({...saved,...change}))]){
    expect(run.decode(data,1,0)).toBeNull();
  }
});

test('visible walls, tyres and ghost shells use finite geometry at both detail levels',()=>{
  for(const low of [false,true])for(const kind of ['tyres','wall']){
    const mesh=flagView.obstacle(kind,low);
    expect(mesh.every(Number.isFinite)).toBe(true);
    const x=[];
    for(let i=0;i<mesh.length;i+=10)if(mesh[i+9]!==6)x.push(mesh[i]);
    expect(Math.max(...x)).toBeCloseTo(run.layout(1).obstacles.find(o=>o.kind===kind).half,3);
    for(const d of [-1,1])for(let frame=0;frame<8;frame++){
      expect(flagView.pennant(d,frame,low).every(Number.isFinite)).toBe(true);
    }
  }
  for(let model=0;model<3;model++){
    const mesh=flagView.ghostMesh(model);
    expect(mesh.every(Number.isFinite)).toBe(true);
    expect(mesh[9]).toBe(17);
    expect(mesh.length%30).toBe(0);
  }
});

test('renderers submit the solid obstacles at their collision coordinates, including before the first hit',()=>{
  for(const low of [false,true])for(let route=0;route<3;route++){
    const g=run.start(route),p=g.cars[0],seen=[],cache=new Map();
    const renderer={low,draw(mesh,at,frame=[]){
      if(![...at,...frame.flat()].every(Number.isFinite))throw Error('Invalid placement');
      seen.push(at);
    }};
    const memo=(name,make)=>{
      if(!cache.has(name))cache.set(name,make());
      return cache.get(name);
    };
    const draw=()=>flagView.drawCourse(g,renderer,(x,s,y=0)=>[x,y,s],memo,low);
    for(const o of g.trial.obstacles){
      seen.length=0;p.s=o.s-40;draw();
      expect(seen).toContainEqual([o.x,0,o.s]);
      o.hit=5;o.side=-1;g.clock=5.1;draw();
      g.clock=6;seen.length=0;draw();
      expect(seen).not.toContainEqual([o.x,0,o.s]);
    }
  }
});
