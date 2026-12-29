import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/software.js';
import '../src/car.js';
import '../src/garage.js';
import '../src/damage.js';
import '../src/raid.js';
import '../src/pyro.js';
import '../src/armour.js';
import '../src/arsenal.js';

const {create,step,wear,dent,depot,axes}=Ruin;
function road(count=1){
  const g=create();
  g.cars.length=count;g.gates=[];g.items=[];g.clock=1;
  g.r={...g.r,bend:0};
  for(const c of g.cars)Object.assign(c,{x:0,s:100,v:40,burst:0,reload:c.id?10:0});
  return g;
}
function shoot(g,x,front,kind='bolt'){
  g.shots.push({kind,target:0,owner:1,x,s:100+(front?3:-3),v:front?-295:295,vx:0,life:1});
  step(g);
}

test('moving hits mark the struck corner, accumulate, saturate and leave the opposite end alone',()=>{
  for(const side of [-1,1])for(const end of [-1,1]){
    const g=road(),p=g.cars[0];
    for(let n=1;n<=5;n++){
      p.s=100;shoot(g,side*.71,end>0);
      expect(wear(p,side,end)).toBe(Math.min(3,n));
      expect([wear(p,-side,end),wear(p,side,-end)]).toEqual([0,0]);
    }
    expect(p.hp).toBe(p.spec.hp-5*g.rules.damage);
  }
  const g=road(),p=g.cars[0];
  p.shield=.3;shoot(g,0,true);
  expect(p.scars||0).toBe(0);
  expect(p.hp).toBe(p.spec.hp);
});

test('repairs ease dents, raid armour keeps its surplus, reboot resets with a live shield',()=>{
  const g=road(),p=g.cars[0];
  shoot(g,.98,false,'rocket');
  expect(wear(p,1,-1)).toBe(3);
  g.items=[{s:p.s,x:0,type:'repair'}];step(g);
  expect(wear(p,1,-1)).toBe(2);
  const r=g.raid=depot.createRaid();
  r.result='extracted';r.cases[0].taken=true;
  depot.settle(g);
  expect([p.hp,p.scars]).toEqual([134,0]);
  p.s=100;p.hp=1;shoot(g,0,true);
  expect([p.down,g.wrecks]).toEqual([1.9,1]);
  for(let n=0;n<230;n++)step(g);
  expect([p.scars,p.down,p.hp]).toEqual([0,0,p.spec.hp]);
  expect(p.shield).toBeGreaterThan(2.9);
});

test('the sweep catches each high-speed crossing and rejects a diagonal near miss',()=>{
  for(const handling of [undefined,Ruin.DYNAMIC])for(const type of ['barrier','mine','rear','side']){
    const g=road(type==='rear'||type==='side'?2:1),[p,b]=g.cars;
    g.handling=handling;
    p.v=1700;
    if(type==='barrier')g.items=[{type,x:1,s:106}];
    if(type==='mine')g.shots=[{kind:type,x:0,s:106,owner:1,life:5}];
    if(type==='rear')b.s=106;
    if(type==='side')Object.assign(p,{x:-5,v:40,vx:1300});
    step(g);
    if(type==='barrier'){
      expect(p.hp).toBe(p.spec.hp-12);
      expect(g.events.find(e=>e.barrier)?.barrier).toBe(g.items[0]);
      step(g);expect(p.hp).toBe(p.spec.hp-12);
    }
    if(type==='mine')expect([p.hp,g.shots.length]).toEqual([p.spec.hp-92,0]);
    if(type==='rear'){
      expect(b.hp).toBe(b.spec.hp-7);
      expect(b.v).toBeCloseTo(p.v,10);
    }
    if(type==='side'){
      expect(b.vx).toBeGreaterThan(0);
      expect(wear(p,1,1)).toBe(1);
      expect(p.hp).toBe(p.spec.hp);
    }
  }
  const g=road(),p=g.cars[0];
  Object.assign(p,{v:1700,vx:1300,x:-5});
  g.items=[{type:'barrier',s:113,x:-4}];
  step(g);
  expect(p.hp).toBe(p.spec.hp);
});

test('a brief diagonal overlap counts, a separating pair gets no extra lateral kick',()=>{
  // Both endpoints miss. The side enters while the rear still overlaps.
  const g=road(2),[p,b]=g.cars;
  Object.assign(p,{v:64,x:-2.19,vx:6});
  Object.assign(b,{s:95.5,v:54});
  step(g);
  expect(Math.abs(p.s-b.s)).toBeGreaterThan(4.55);
  expect(b.vx).toBeGreaterThan(.2);
  const h=road(2),[front,back]=h.cars;
  Object.assign(front,{v:64,x:-2.15});
  Object.assign(back,{s:95.5,v:54});
  step(h);
  expect(front.vx).toBe(0);
  expect(back.vx).toBeLessThan(.1);
});

test('sustained bumper contact equalises speeds and applies one armour loss',()=>{
  const g=road(2),[p,b]=g.cars;
  p.v=60;b.s=104.6;
  for(let i=0;i<12;i++)step(g);
  expect(b.hp).toBe(b.spec.hp-7);
  expect(g.events.filter(e=>e.type==='impact' && e.id===b.id)).toHaveLength(1);
});

test('a wreck cannot spend a repair or push the next car in a simultaneous pileup',()=>{
  const g=road(3),[p,b,c]=g.cars;
  p.hp=1;Object.assign(b,{v:65,s:95.6});Object.assign(c,{s:104.4,v:12});
  g.items=[{s:100,x:0,type:'repair'}];
  step(g);
  expect([g.wrecks,p.hp,g.supplies,!!g.items[0].used,c.hp]).toEqual([1,0,0,false,c.spec.hp]);
});

test('mine entry respects arming time, first crossing and one detonation',()=>{
  const g=road(3),[p,b]=g.cars;
  b.s=104;p.v=1660;b.v=1700;
  g.cars[2].x=-8;
  g.shots=[{kind:'mine',owner:2,x:0,s:109,life:5}];
  step(g);
  expect([p.hp,b.hp]).toEqual([p.spec.hp,b.spec.hp-92]);
  expect(g.events.filter(e=>e.type==='blast')).toHaveLength(1);
  const h=road(),a=h.cars[0];
  a.v=1700;h.shots=[{kind:'mine',owner:2,x:0,s:104,life:7.908}];
  step(h);
  expect(a.hp).toBe(a.spec.hp);
});

test('wall scrapes leave side wear without HP loss and suppress immediate repeats',()=>{
  const g=road(),p=g.cars[0];
  p.x=9.13;p.vx=22;
  step(g);
  expect([wear(p,1,-1),wear(p,-1,-1),p.hp]).toEqual([2,0,p.spec.hp]);
  p.vx=22;step(g);
  expect(g.events.filter(e=>e.type==='scrape')).toHaveLength(1);
});

test('damaged finishes keep pristine Garage buffers and never alias another slot',()=>{
  for(let i=0;i<3;i++){
    const released=[],cache=Ruin.damageMeshes({release:a=>released.push(a)});
    const style=Ruin.livery(i,'6212'),base=Ruin.body(i,style.paint,false,'race',style);
    const digest=Bun.hash(new Uint8Array(base.buffer));
    const a={id:0},b={id:1};
    dent(a,1,1,3);dent(b,-1,-1,2);
    const first=cache.get(a,base,true),other=cache.get(b,base,true);
    expect(first.length).toBeGreaterThan(base.length);
    expect(first.every(Number.isFinite)).toBe(true);
    expect(cache.get(a,base,true)).toBe(first);
    let lamps=0;
    for(let j=0;j<base.length;j+=10){
      if(base[j+9]===3 && base[j]>.4 && base[j+2]>2.44){
        lamps++;
        expect(first[j+9]).toBe(0);
        expect(other[j+9]).toBe(3);
        break;
      }
    }
    expect(lamps).toBe(1);
    a.scars=0;
    expect(cache.get(a,base,true)).toBe(base);
    expect(released[0]).toBe(first);
    cache.clear();
    expect(released[1]).toBe(other);
    expect(released).toHaveLength(2);
    expect(Bun.hash(new Uint8Array(base.buffer))).toBe(digest);
    expect(Ruin.rearPool(false,true,false,0,true,10)).toHaveLength(0);
  }
});

test('bursts reuse bounded storage, coalesce lethal blasts and expire before light or draw',()=>{
  const pool=Ruin.effectPool(9),slots=new Set();
  for(let i=0;i<1000;i++){
    slots.add(pool.take());
    if(i%20===19)pool.clear();
  }
  expect(slots.size).toBe(9);
  const world=(x,z,y)=>[x,y,z];
  let draws=0;
  const pyro=Ruin.pyro({draw(){draws++;}},{canvas:{width:64,height:64}},world,()=>[999,999,1],()=>{});
  const e={x:1,s:120,id:1,at:1};
  pyro.ignite({...e,type:'wreck'});
  expect(pyro.ignite({...e,type:'blast'})).toBe(false);
  expect(pyro.count()).toBe(1);
  pyro.age(1.1);
  const light=pyro.light(120);
  pyro.age(1.1);
  expect(pyro.light(120)).toEqual(light);
  for(let n=0;n<40;n++)pyro.ignite({...e,type:'impact',barrier:e});
  expect(pyro.count()).toBe(9);
  pyro.age(1.25);pyro.draw();
  expect(draws).toBe(0);
  pyro.age(2);pyro.draw();
  expect([pyro.count(),pyro.light(120)[3],draws]).toEqual([0,0,0]);
});

test('CPU contact shadows leave depth open for opaque geometry drawn afterwards',()=>{
  let pixels;
  const ctx={createImageData:()=>({data:new Uint8ClampedArray(64*64*4)}),putImageData:p=>pixels=p.data};
  const pass=Ruin.software({width:64,height:64,getContext:()=>ctx});
  const mark=Ruin.mesh(),probe=Ruin.mesh();
  mark.box(0,0,1,1,1,.01,[.4,0,0],6);
  probe.box(0,0,2,1,1,.1,0x00ff00,3);
  pass.begin({eye:[0,0,0],basis:axes(),aspect:1,f:2},2,0);
  pass.draw(mark.finish());pass.draw(probe.finish());pass.end();
  expect(pixels[4*(32*64+32)+1]).toBeGreaterThan(200);
});

test('a confirmation belongs to its volley, and incoming direction stays in world space',()=>{
  const r=depot.createRaid(),e=r.enemies[0];
  r.slot=2;r.p.pitch=0;depot.raidStep(r,{fire:true});
  expect(r.marker).toBeGreaterThan(0);
  expect(r.confirm).toBe(2);
  r.p.yaw=1;
  for(let n=0;n<8;n++)depot.raidStep(r,{fire:true});
  expect([r.marker,r.confirm]).toEqual([0,0]);
  Object.assign(e,{x:0,aim:{dx:0,dz:-1,left:.001}});
  depot.raidStep(r);
  expect(r.incoming).toBeCloseTo(0);
  expect(r.damage).toBe(.34);
});

test('all four reload cycles return to the original sight line with independent depth',()=>{
  const calls=[],draw=Ruin.arsenal({
    begin(cam,stage,t,foreground){if(!foreground)throw Error('Missing weapon pass');},
    draw(data,pos,basis){calls.push([...pos,...basis.flat()]);}
  });
  for(let slot=0;slot<4;slot++){
    const r=depot.createRaid();r.slot=slot;
    const render=()=>{draw(r,1.6);return calls.splice(0);};
    const rest=render();depot.raidStep(r,{fire:true});
    expect(render().length).toBeGreaterThan(rest.length);
    depot.raidStep(r,{reload:true});
    for(let t=0;t<260;t++){
      depot.raidStep(r);
      if(t%8===0)expect(render().flat().every(Number.isFinite)).toBe(true);
    }
    expect(render()).toEqual(rest);
    expect(r.ammo.loaded).toBe(r.weapon.rounds);
  }
});
