import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/flag-run.js';
import '../src/drift.js';
import '../src/courier.js';
import {officer} from './career-driver.js';
import {slalom} from './flag-driver.js';

const {STEP,DYNAMIC,motion,step,flagRun}=Ruin;
function straight(v=55,x=0,model=0){
  const g=flagRun.start(0,model);
  g.handling=DYNAMIC;
  g.clock=0;
  Object.assign(g.cars[0],{v,x});
  g.trial.probe={lateral:1};
  return g;
}
function move(g,steer=0,gas=0,brake=false){
  const p=g.cars[0];
  motion(g,p,steer,gas,brake,p.spec.max,STEP,0);
  return g.trial.probe.wheels;
}

test('load follows delivered acceleration with a delay and relaxes at rest',()=>{
  const g=straight(),p=g.cars[0];
  const first=move(g,0,0,true);
  const initial=.25+.55*17*.54/(2*2.65*9.81*1.68);
  expect(first[0].load).toBeCloseTo(initial,12);
  for(let i=0;i<24;i++)move(g,0,0,true);
  const [fl,fr,rl,rr]=g.trial.probe.wheels;
  expect(fl.load).toBeGreaterThan(initial);
  expect(fl.load).toBeGreaterThan(rl.load);
  expect([fr.load,rr.load]).toEqual([fl.load,rl.load]);
  for(let i=0;i<720;i++)move(g,0,0,true);
  expect(p.v).toBe(0);
  expect(p.pitch).toBeCloseTo(0,7);
  expect(p.slip).toBe(0);
  expect(g.trial.probe.wheels[0].load).toBeCloseTo(.25,6);
});

test('split surfaces reduce only the outside tyre budgets, with continuous speed',()=>{
  const on=straight(40,7.3),split=straight(40,7.32),other=straight(40,-7.32);
  const dry=move(on),splitTyres=move(split),mirror=move(other);
  expect(splitTyres.map(w=>w.loose)).toEqual([false,true,false,true]);
  expect(mirror.map(w=>w.loose)).toEqual([true,false,true,false]);
  expect(splitTyres[0].capacity).toBe(dry[0].capacity);
  expect(splitTyres[1].capacity/dry[1].capacity).toBeCloseTo(.57,12);
  expect(split.cars[0].v).toBeCloseTo(other.cars[0].v,12);
  expect(on.cars[0].v-split.cars[0].v).toBeCloseTo(40*.12*STEP,10);
});

test('a hard turn meters drive and braking without eliminating lateral force',()=>{
  for(const brake of [false,true]){
    const g=straight(50),p=g.cars[0];
    p.nitro=!brake;
    for(let i=0;i<20;i++)move(g,1,1,brake);
    const {wheels,cut}=g.trial.probe;
    expect(cut).toBeGreaterThan(0);
    expect(wheels[0].load).toBeGreaterThan(wheels[1].load);
    expect(p.lateral).toBeGreaterThan(5);
    expect(Math.sign(p.drive)).toBe(brake?-1:1);
  }
});

test('1,000 seeded chassis states conserve support and bound each combined impulse',()=>{
  const roll=Ruin.random(3012);
  for(let i=0;i<1000;i++){
    const v=i%10===0?0:roll()*80,g=straight(v,roll()*18-9,i%3),p=g.cars[0];
    p.lean=(roll()-.5)*.13;p.pitch=(roll()-.5)*.1;
    const wheels=move(g,roll()*2-1,i%2,i%3===0);
    const sum=key=>wheels.reduce((n,w)=>n+w[key],0);
    const normal=9.81*(1+.68*Math.min(1,(v/42)**2));
    expect(sum('load')).toBeCloseTo(1,12);
    expect(Math.hypot(p.drive,p.lateral)).toBeCloseTo(sum('force'),10);
    for(const w of wheels){
      const limit=w.load*normal*p.spec.grip*(w.loose?.57:1);
      expect(w.force).toBeCloseTo(Math.min(limit,w.request),11);
    }
    expect(p.v>=0 && p.slip>=0 && p.slip<=1 && Number.isFinite(p.x+p.v)).toBe(true);
  }
});

test('catching a slide damps outward yaw without fighting recovery in either direction',()=>{
  function catchTime(side,counter){
    const g=Ruin.drift.start();
    g.handling=DYNAMIC;g.clock=0;g.cars[0].v=48;
    for(let i=0;i<66;i++)step(g,{gas:true,steer:side,handbrake:true});
    expect(side*g.drift.angle).toBeGreaterThan(20);
    for(let i=1;i<=180;i++){
      step(g,{steer:i<=32?-side*counter:0});
      expect(g.drift.spins).toBe(0);
      if(Math.abs(g.drift.angle)<=8)return i;
    }
    throw Error('Failed to recover');
  }
  for(const side of [-1,1]){
    expect(catchTime(side,1)).toBeLessThan(catchTime(side,.5));
    expect(catchTime(side,.5)).toBeLessThan(catchTime(side,0));
  }
});


function finish(g,driver){
  for(let i=0,u;i<20000&&!g.done;i++){
    if(i%6===0)u=driver(g);
    step(g,u);
    g.events.length=0;
  }
  expect(g.done).toBe(true);
  return g;
}

test('Dynamic cannot read or overwrite Classic ghosts, even via a cold store or wrong ledger',()=>{
  const disk=new Map(),read=k=>disk.get(k),save=(k,v)=>disk.set(k,v);
  const classic=flagRun.records(read,save),dynamic=flagRun.records(read,save,DYNAMIC);
  const a=finish(flagRun.start(0),slalom);
  expect(classic.submit(a)).toBe(true);
  expect(dynamic.submit(a)).toBe(false);
  const before=disk.get('flags.v1.0.0');
  const b=flagRun.start(0,0,a.trial.record,DYNAMIC);
  expect(b.trial.best).toBeNull();
  finish(b,slalom);
  expect(classic.submit(b)).toBe(false);
  expect(dynamic.submit(b)).toBe(true);
  expect(disk.get('flags.v1.0.0')).toBe(before);
  expect(flagRun.records(read,save,DYNAMIC).best(0,0)).toEqual(b.trial.record);
  expect(flagRun.decode(before,0,0,DYNAMIC)).toBeNull();
  expect(flagRun.start(0,0,b.trial.record).trial.best).toBeNull();
});

test('career progression is independent and retry retains the rules and sprung state',()=>{
  const disk=new Map(),read=k=>disk.get(k),save=(k,v)=>disk.set(k,v);
  const classic=Ruin.career.records(read,save),dynamic=Ruin.career.records(read,save,DYNAMIC);
  const g=dynamic.launch(1,0,0);
  expect(g.handling).toBe(DYNAMIC);
  const replay=Ruin.pursuit.retry(g);
  expect(replay.handling).toBe(DYNAMIC);
  finish(replay,officer);
  expect(classic.submit(replay)).toBeNull();
  expect(dynamic.submit(replay).file.next).toBe(1);
  expect(classic.load(1).next).toBe(0);
  expect(Ruin.career.records(read,save,DYNAMIC).load(1).next).toBe(1);
  const h=Ruin.courier.start(),p=h.cars[0];
  h.clock=0;h.handling=DYNAMIC;
  Object.assign(p,{s:841,x:5,v:12});
  for(let i=0;i<72;i++)step(h);
  expect(p.pitch).not.toBe(0);
  const next=Ruin.courier.retry(h);
  expect(next.handling).toBe(DYNAMIC);
  expect(next.cars[0]).toEqual(p);
});

test('boost biases demand towards the loaded end without spending extra tyre capacity',()=>{
  const g=straight(32),p=g.cars[0];
  p.nitro=true;
  const [front,,rear]=move(g,0,1);
  expect(rear.load).toBeGreaterThan(front.load);
  expect(rear.request).toBeGreaterThan(front.request);
  expect(front.force).toBeLessThanOrEqual(front.capacity);
  expect(rear.force).toBeLessThanOrEqual(rear.capacity);
});
