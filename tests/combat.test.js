import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/road.js';
import '../src/car.js';
import '../src/raid.js';

const {create,step,classes,depot,routes,ammo,gateMesh,nextGate,coilTarget}=Ruin;

function grid(n=1,level=1) {
  const g=create(0,0,level);
  g.clock=0;g.items=[];g.cars.length=n;
  g.cars.forEach((c,i)=>Object.assign(c,{x:0,s:100+i*16,burst:0,reload:i?10:0}));
  return g;
}
function run(g,n,input={}){for(let i=0;i<n;i++)step(g,input);}

test('EMP spends nitro once, clears nearby enemy shots and respects range and shields',()=>{
  const g=grid(4),[p,near,shield,far]=g.cars;
  shield.shield=2;
  p.boost=.2;
  step(g,{ordnance:1,rocket:true});
  expect(near.jam).toBe(0);
  expect(p.specialDelay).toBe(0);
  step(g);
  p.boost=.5;
  g.shots=[{s:101,owner:1},{s:153,owner:1},{s:116,owner:0}].map(b=>({
    kind:'bolt',x:5,vx:0,v:0,life:2,...b
  }));
  step(g,{rocket:true});
  expect(g.shots.map(b=>b.s)).toEqual([153,116]);
  expect(near.jam).toBeGreaterThan(1.8);
  expect(near.nitro).toBe(false);
  expect([shield.jam,far.jam,ammo(p)]).toEqual([0,0,'20%']);
  run(g,235);
  expect(near.jam).toBe(0);
});

test('coil pierces the lane up to 155 m, never behind, out of lane or beyond range',()=>{
  const g=grid(6),[p,first,second,behind,wide,distant]=g.cars;
  second.s=255;behind.s=90;wide.x=1.83;distant.s=255.01;
  expect(coilTarget(g,p)).toBe(first);
  step(g,{ordnance:3,rocket:true});
  expect(first.down).toBeGreaterThan(0);
  expect(second.hp).toBe(second.spec.hp-104);
  expect([behind,wide,distant].every(c=>c.hp===c.spec.hp)).toBe(true);
  expect([p.coils,g.kills]).toEqual([2,1]);
  expect(g.events.filter(e=>e.voice).map(e=>e.voice)).toEqual(['down'+first.model]);
  run(g,2);
  step(g,{rocket:true,ordnance:2});
  expect(p.mines).toBe(3);
  run(g,220,{rocket:true});
  expect(p.mines).toBe(3);
  step(g);step(g,{rocket:true});
  expect(p.mines).toBe(2);
});

test('a rear mine arms after a delay, detonates once and can expire harmlessly',()=>{
  const g=grid(2),[p,rival]=g.cars;
  rival.s=96;
  step(g,{ordnance:2,rocket:true});
  expect(g.shots[0].s).toBe(97);
  run(g,8);
  expect(rival.hp).toBe(rival.spec.hp);
  rival.shield=.07;
  run(g,6);
  expect(g.shots.length).toBe(1);
  run(g,12);
  expect([g.shots.length,rival.hp,p.hp]).toEqual([0,rival.spec.hp-92,p.spec.hp]);
  expect(g.events.filter(e=>e.type==='blast').length).toBe(1);
  const solo=grid();
  step(solo,{rocket:true,ordnance:2});
  solo.cars[0].s=97;
  run(solo,970,{rocket:true});
  expect(solo.shots).toHaveLength(0);
  expect([solo.cars[0].mines,solo.cars[0].hp]).toEqual([2,120]);
});

test('specials share a cooldown, refill within caps and never fire on held input',()=>{
  const g=grid(2),p=g.cars[0];
  run(g,222,{rocket:true});
  expect(p.rockets).toBe(3);
  step(g);step(g,{ordnance:2,rocket:true});
  expect(p.mines).toBe(2);
  Object.assign(p,{hot:true,heat:1});
  g.items=Array.from({length:8},()=>({type:'ammo',s:p.s,x:p.x}));
  step(g);
  expect([p.rockets,p.mines,p.coils,p.heat,p.hot]).toEqual([9,5,5,0,false]);
  step(g,{ordnance:42});
  expect(p.slot).toBe(2);
});

test('gates reward clean runs, penalise a hit once and apply to rivals',()=>{
  const g=grid(2),[p,ai]=g.cars,gate=nextGate(g);
  const line={s:gate.s-.11,v:65,boost:.4};
  Object.assign(p,line,{x:gate.x});
  Object.assign(ai,line,{x:4});
  step(g);
  expect(g.cleared).toBe(1);
  expect(p.boost).toBeCloseTo(.57);
  expect(ai.hp).toBe(ai.spec.hp-22);
  expect(ai.jam).toBeGreaterThan(1);
  Object.assign(p,line,{s:nextGate(g).s-.12,x:0});
  step(g);
  expect(p.v).toBeLessThan(40);
  run(g,52,{boost:true,rocket:true,ordnance:2,fire:true});
  expect([g.missed,p.hp,p.nitro,p.mines,p.heat]).toEqual([1,p.spec.hp-22,false,3,0]);
});

test('each route has a clear slalom line with shorter intervals on Redline',()=>{
  for(const route of routes.keys()){
    const rival=create(route),red=create(route,0,2);
    expect(create(route,0,0).gates).toHaveLength(0);
    expect(red.gates.length).toBeGreaterThan(rival.gates.length);
    for(const g of [rival,red])for(const gate of g.gates){
      expect(Math.abs(gate.x)+gate.half).toBeLessThan(9.15);
      expect(g.items.some(o=>o.type==='barrier' && Math.abs(o.s-gate.s)<90 && Math.abs(o.x-gate.x)<gate.half+1.27)).toBe(false);
      expect(gateMesh(gate).every(Number.isFinite)).toBe(true);
    }
  }
});

test('class adjusts depot shot damage and recovery without changing the telegraph',()=>{
  const rates=classes.map((rules,i)=>{
    const g=create(0,0,i),r=depot.enter(g),e=r.enemies[0];
    expect(r.rules).toBe(rules);
    Object.assign(e,{x:0,z:5,role:0,ready:0});
    depot.raidStep(r,{});
    expect(e.aim.left).toBe(depot.roles[0].wind);
    runRaidUntilHit(r);
    return [r.p.hp,e.ready-r.t];
  });
  function runRaidUntilHit(r){
    for(let i=0;i<120 && r.p.hp===100;i++)depot.raidStep(r,{});
  }
  for(let i=1;i<3;i++)for(let k=0;k<2;k++)expect(rates[i][k]).toBeLessThan(rates[i-1][k]);
});

test('suspension settles after braking and all weapon mounts have finite geometry',()=>{
  const g=grid(),p=g.cars[0];
  g.r={...g.r,bend:0}; // No residual centripetal load on the settling interval.
  p.v=50;
  run(g,40,{brake:true,steer:1});
  expect(p.pitch).toBeLessThan(0);
  expect(p.lean).toBeGreaterThan(0);
  run(g,166,{gas:true});
  expect(Math.abs(p.lean)).toBeLessThan(.001);
  for(const heavy of [false,true])for(const slot of Ruin.weapons.keys()){
    const data=Ruin.mount(slot,heavy);
    expect(data.length).toBeGreaterThan(0);
    expect(data.length%30).toBe(0);
    expect(data.every(Number.isFinite)).toBe(true);
  }
});
