import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/flag-run.js';
import '../src/drift.js';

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
  expect(first.map(w=>w.load)).toEqual([.25,.25,.25,.25]);
  for(let i=0;i<24;i++)move(g,0,0,true);
  const [fl,fr,rl,rr]=g.trial.probe.wheels;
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
