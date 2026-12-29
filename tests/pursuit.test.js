import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/pursuit.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/car.js';
import '../src/patrol.js';
import '../src/road.js';
import {pilot} from './patrol-driver.js';
import {arrival,stressMerges} from './merge-driver.js';

const {pursuit,step,STEP,depot}=Ruin;
function quiet(){
  const g=pursuit.start();
  g.clock=0;g.pursuit.traffic=[];g.pursuit.spawn=999;
  return g;
}
function run(g,n,input={}){
  for(let i=0;i<n;i++)step(g,input);
}

test('patrol freezes on the grid, blocks all weapons and cannot enter a depot',()=>{
  const g=pursuit.start(),[p,t]=g.cars;
  expect(depot.enter(g)).toBeNull();
  const input={gas:true,fire:true,rocket:true,ordnance:3};
  run(g,345,input);
  expect([p.s,t.s,g.pursuit.remaining]).toEqual([0,460,70]);
  run(g,450,input);
  expect(p.v).toBeGreaterThan(0);
  expect([g.shots.length,p.heat,p.slot,p.rockets,p.mines,p.coils]).toEqual([0,0,0,4,3,3]);
  expect(g.events.some(e=>['gun','bolt','rocket','mine','coil','emp'].includes(e.type))).toBe(false);
  expect([g.cars.length,g.items.length,g.gates.length]).toEqual([2,0,0]);
  p.s=g.end*.4;
  expect(depot.available(g)).toBe(false);
  expect(depot.enter(g)).toBeNull();
});

test('three independent turbo presses, holding cannot auto-spend or refill',()=>{
  const g=quiet(),q=g.pursuit;
  for(let i=0;i<4;i++){
    step(g,{gas:true});
    run(g,441,{boost:true,gas:true});
    expect(q.turbo).toBe(0);
    expect(q.spent).toBe(Math.min(3,i+1));
  }
  expect(g.events.filter(e=>e.type==='turbo')).toHaveLength(3);
});

test('one clock reset, a clean miss and an overtaken target that recovers without scoring',()=>{
  const g=quiet(),q=g.pursuit,[p,t]=g.cars;
  p.v=81;t.s=150.05;q.remaining=2;
  step(g,{gas:true});
  expect([q.phase,q.remaining]).toEqual(['contact',60]);
  t.s=p.s+5;t.x=5;
  run(g,40,{gas:true});
  expect(q.recover).toBe(true);
  expect(t.s).toBeLessThan(p.s);
  run(g,260,{brake:true});
  expect(t.s).toBeGreaterThan(p.s);
  expect(q.hits).toBe(0);
  expect(q.remaining).toBeLessThan(58);
  expect(g.events.filter(e=>e.type==='sighted')).toHaveLength(1);
});

test('a bump separates the vehicles and a final contact pulls both to rest',()=>{
  const g=quiet(),q=g.pursuit,[p,t]=g.cars;
  p.v=82;t.s=4.76;
  step(g,{gas:true});
  expect(q.hits).toBe(1);
  expect(t.s-p.s).toBeGreaterThanOrEqual(4.74);
  run(g,30,{gas:true});
  expect(q.hits).toBe(1);
  q.hits=q.file.hits-1;
  t.x=p.x;t.s=p.s+4.76;t.v=55;t.burst=0;q.latched=false;p.v=80;
  step(g,{gas:true});
  expect(q.phase).toBe('stopping');
  expect(pursuit.next(g)).toBeNull();
  run(g,310,{gas:true});
  expect([q.phase,p.v,t.v,g.done]).toEqual(['cleared',0,0,true]);
  expect(t.s).toBeGreaterThan(p.s);
  const before=JSON.stringify(g);
  run(g,100,{boost:true});
  expect(JSON.stringify(g)).toBe(before);
  const second=pursuit.next(g);
  expect([second.pursuit.index,second.pursuit.score,second.cars[0].hp]).toEqual([1,q.score,100]);
});

test('traffic penalties, combo, case retries and both failure paths',()=>{
  const g=quiet(),q=g.pursuit,p=g.cars[0];
  p.v=65;
  const obstacle=(x,s)=>({x,s,v:32,hit:false,passed:false});
  q.traffic=[obstacle(-4,-7.91),obstacle(4,-7.91)];
  run(g,10,{gas:true});
  expect([q.score,q.chain,q.passed]).toEqual([300,2,2]);
  q.traffic=[obstacle(p.x,p.s+4.55)];
  run(g,10,{gas:true});
  expect([p.hp,q.crashes,q.chain]).toEqual([88,1,0]);
  q.immune=0;p.hp=1;
  q.traffic=[obstacle(p.x,p.s+2)];
  step(g,{gas:true});
  expect([q.phase,q.reason,g.done]).toEqual(['lost','Patrol car disabled',true]);
  expect(pursuit.next(g)).toBeNull();
  const later=pursuit.start(1,2,3,5000,42);
  later.clock=0;later.pursuit.score+=800;later.cars[0].hp=12;
  later.pursuit.remaining=STEP/2;
  step(later);
  expect(later.pursuit.reason).toBe('Target escaped');
  const retry=pursuit.retry(later);
  expect([retry.pursuit.index,retry.level,retry.model,retry.pursuit.score,retry.cars[0].hp])
    .toEqual([3,2,1,5000,42]);
  expect(retry.pursuit.traffic).toEqual(pursuit.start(1,2,3).pursuit.traffic);
});

test('weaponless meshes, traffic and each case environment have finite vertices',()=>{
  for(const model of [0,1,2]){
    const base=Ruin.body(model,0xffffff,false,'patrol');
    expect(base.length).toBeLessThan(Ruin.body(model,0xffffff).length);
    for(const geo of [base,Ruin.patrol.patrolKit(model),Ruin.body(model,0xff0000,false,'suspect')]){
      expect(geo.every(Number.isFinite)).toBe(true);
    }
  }
  for(const van of [false,true])expect(Ruin.patrol.trafficBody(0x333333,van).every(Number.isFinite)).toBe(true);
  for(const [i,c] of pursuit.cases.entries()){
    const r=Ruin.routes[c.route];
    const section=Math.floor(r.km*1000/96);
    for(const low of [false,true]){
      const data=Ruin.road(r,c.route,section,low,i);
      expect(data.every(Number.isFinite)).toBe(true);
    }
  }
});

test('all three chassis and classes can complete the five cases on normal gamepad inputs',()=>{
  for(let level=0;level<3;level++)for(let model=0;model<3;model++){
    let g=pursuit.start(model,level);
    for(let i=0;i<5;i++){
      const q=g.pursuit;
      while(!g.done && g.clock<180){
        run(g,6,pilot(g));
        g.events.length=0;
      }
      expect([level,model,i,q.phase]).toEqual([level,model,i,i===4?'won':'cleared']);
      expect(q.hits).toBe(q.file.hits);
      expect(q.traffic.length).toBeLessThanOrEqual(24);
      expect(q.score).toBeGreaterThan(q.entry.score);
      const armour=g.cars[0].hp;
      g=pursuit.next(g);
      if(g)expect(g.cars[0].hp).toBe(Math.min(100,armour+30));
    }
    expect(g).toBeNull();
  }
},60000);

test('a simultaneous merge waits for space on both sides in either spawn order',()=>{
  for(const index of [0,1]){
    function replay(lanes){
      const g=arrival(index,lanes,[148,148]),q=g.pursuit;
      const frames=[];
      for(let i=0;i<600;i++){
        step(g);
        const [front,back]=q.traffic;
        if(front.s-back.s<6.4){
          for(const c of q.traffic)expect(c.x).toBe(c.lane*4-6);
        }
        frames.push(q.traffic.map(c=>[c.x,c.s,c.v]));
      }
      expect(q.crashes).toBe(0);
      expect(q.traffic.every(c=>c.s>q.blocks[0].s)).toBe(true);
      return frames;
    }
    expect(replay([0,3])).toEqual(replay([3,0]));
  }
});

test('four converging vans leave the inner lane clear in 1,000 seeded arrivals',()=>{
  const result=stressMerges();
  expect(result).toMatchObject({overlaps:0,blocked:0,timeout:0});
  expect(result.latest).toBeLessThan(1200);
},30000);

test('traffic spawned at a barricade already occupies the outside lane',()=>{
  const g=quiet(),q=g.pursuit;
  q.blocks[0].s=420;q.spawn=0;q.roll=()=>0;
  step(g);
  expect(q.traffic[0].x).toBe(-6);
  expect(q.traffic[0].lane).toBe(0);
  q.traffic=[];q.spawn=0;q.blocks[0].side=1;
  step(g);
  expect(q.traffic[0].x).toBe(6);
});

test('the second cordon can appear around an existing offscreen civilian',()=>{
  const g=quiet(),q=g.pursuit,[p,t]=g.cars;
  p.s=1400;t.s=1549;
  const c={s:t.s+412,x:-6,lane:0,v:44};
  q.traffic=[c];
  step(g);
  expect(q.phase).toBe('contact');
  expect(Math.abs(c.s-q.blocks[1].s)).toBeLessThan(1);
  expect(c.x).toBe(6*q.blocks[1].side);
});

test('one sustained contact costs one impact and the rolling stop adds no penalties',()=>{
  const g=quiet(),q=g.pursuit,p=g.cars[0];
  q.traffic=[{s:2,x:0,v:0,van:true}];
  run(g,150);
  expect([q.crashes,p.hp]).toEqual([1,88]);
  q.phase='stopping';q.stop=0;
  const score=q.score;
  q.traffic=[{s:p.s,x:p.x,v:0,lane:2}];
  run(g,300);
  expect([g.done,q.score,p.hp,q.crashes]).toEqual([true,score,88,1]);
});
