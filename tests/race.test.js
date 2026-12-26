import {test, expect} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/road.js';
import '../src/car.js';
const {STEP,create,step,clamp,grip,position,target,bend,garage,random,routes}=Ruin;

function run(g,frames,input={}) {
  for(let i=0;i<frames;i++)step(g,input);
}
function clearRoad() {
  const g=create();
  g.clock=0;g.cars.length=1;g.items=[];
  return g;
}

test('grid freezes during countdown, launches six distinct cars and ranks ties consistently',()=>{
  const g=create();
  run(g,350,{gas:true,fire:true});
  expect(g.cars[0].s).toBe(0);
  expect(g.shots).toHaveLength(0);
  expect(position(g)).toBe(6);
  expect(new Set(g.cars.map(c=>position(g,c))).size).toBe(6);
  run(g,100,{gas:true});
  expect(g.cars.every(c=>c.v>0)).toBe(true);
});

test('load transfer and combined demand limit the available tyre forces',()=>{
  expect(grip(0,0,1)).toBe(1);
  expect(grip(3,1,1)).toBe(1);
  expect(grip(9,8,1)).toBeLessThan(grip(9,0,1));
  expect(grip(6,-7,1)).toBeCloseTo(grip(6,7,1),11);
  expect(grip(8,3,.5)).toBeLessThan(grip(8,3,1));
});

test('a stationary car on the shoulder can drive away and brake to rest',()=>{
  const g=clearRoad(),p=g.cars[0];
  p.x=9.15;
  run(g,280,{gas:true,steer:-.35});
  expect(p.v).toBeGreaterThan(8);
  expect(p.x).toBeLessThan(8);
  run(g,300,{brake:true});
  expect(p.v).toBe(0);
});

test('gun and seeker have distinct firing envelopes and cooldowns',()=>{
  const g=clearRoad(),p=g.cars[0];
  step(g,{rocket:true});
  expect(p.rockets).toBe(4);
  step(g); // Release after the failed lock. Specials require a fresh press.
  const rival=create().cars[1];
  rival.s=181;rival.x=6;
  g.cars.push(rival);
  expect(target(g)).toBe(null);
  expect(target(g,p,true)).toBe(rival);
  run(g,60,{rocket:true});
  expect(p.rockets).toBe(3);
  run(g,105);
  expect(rival.hp).toBe(rival.spec.hp-86);
  run(g,192,{fire:true});
  expect(p.hot).toBe(false);
  step(g,{fire:true});
  expect(p.hot).toBe(true);
  run(g,330);
  expect(p.heat).toBe(0);
  expect(p.hot).toBe(false);
});

test('a moving bolt can be dodged and a wreck yields to shielded recovery',()=>{
  const bolt={owner:1,target:0,s:9,x:-3,v:-68,vx:0,kind:'bolt',life:1,sign:-1};
  const g=clearRoad(),p=g.cars[0];
  p.x=3;g.shots.push({...bolt});run(g,40);
  expect(p.hp).toBe(p.spec.hp);
  p.x=-3;p.hp=8;g.shots.push({...bolt});run(g,40);
  expect(g.wrecks).toBe(1);expect(p.down).toBeGreaterThan(0);
  run(g,215);
  expect(p.hp).toBe(p.spec.hp);
  expect(p.shield).toBeGreaterThan(0);
  g.shots.push({...bolt,s:p.s+9,x:p.x});run(g,22);
  expect(p.hp).toBe(p.spec.hp);
});

test('drafting recharges nitro and one-use supplies never exceed capacity',()=>{
  const g=create(),p=g.cars[0];g.clock=0;p.boost=0;
  run(g,60,{gas:true});
  expect(g.draft).toBe(true);
  expect(p.boost).toBeGreaterThan(.05);
  p.hp-=24;p.rockets=8;g.items=['repair','boost','ammo'].map(type=>({type,x:p.x,s:p.s}));
  step(g);
  expect([g.supplies,p.hp,p.boost,p.rockets]).toEqual([3,p.spec.hp,1,9]);
  step(g,{boost:true});expect(g.supplies).toBe(3);expect(p.boost).toBeLessThan(1);
});

test('interpolated finish order is independent of vehicle array order and stays frozen',()=>{
  const g=create();g.clock=55;
  g.cars[0].s=g.end-.25;g.cars[0].v=50;
  g.cars[1].s=g.end-.07;g.cars[1].v=50;
  step(g,{gas:true});
  expect(g.results).toEqual([1,0]);
  expect(g.cars[0].finished).toBeLessThan(55+STEP);
  const before=JSON.stringify(g);run(g,10,{fire:true,boost:true});
  expect(JSON.stringify(g)).toBe(before);
});

test('1,000 seeded handling cases keep speed, grip, armour and ammunition bounded',()=>{
  const rand=random(362);
  for(let i=0;i<1000;i++){
    const g=create(i%3,Math.floor(rand()*3)),p=g.cars[0];
    g.clock=12;p.x=rand()*18-9;p.s=100+rand()*3000;p.v=82*rand();
    const input={gas:true,steer:rand()*2-1,boost:rand()>.6,brake:rand()<.1,fire:true,rocket:rand()>.2};
    run(g,120,input);
    expect(g.cars.every(c=>c.v>=0 && c.v<=Math.max(...garage.map(car=>car.max))+19 && Math.abs(c.x)<=9.15 && c.hp>=0 &&
      c.hp<=c.spec.hp && c.heat>=0 && c.heat<=1 && c.boost>=0 && c.boost<=1 &&
      c.slip>=0 && c.slip<=1 && c.rockets>=0 && c.rockets<=9)).toBe(true);
  }
},30000);

function sprint(route,model,armed) {
  const g=create(route,model),p=g.cars[0];
  while(!g.done && g.clock<180){
    const steer=clamp(-.33*p.x-.12*p.vx+bend(g.r,p.s+10)*40,-1,1);
    step(g,{gas:true,steer,fire:armed,rocket:armed,boost:armed && p.boost>.18});
    g.events.length=0;
  }
  expect(g.done).toBe(true);
  expect(p.s).toBeGreaterThanOrEqual(g.end);
  expect(new Set(g.results).size).toBe(g.results.length);
  return [p.finished,p.place,g.kills,g.wrecks];
}
test('all nine vehicle and course combinations finish and repeated inputs replay exactly',()=>{
  for(const route of routes.keys()){
    for(const model of garage.keys()){
      const armed=sprint(route,model,true);
      if(!model){
        expect(armed).toEqual(sprint(route,model,true));
        expect(armed[0]).toBeLessThan(sprint(route,model,false)[0]);
        expect(armed[2]).toBeGreaterThan(0);
      }
    }
  }
},60000);

test('vehicle detail tiers and road chunks contain finite, repeatable triangle data',()=>{
  for(let i=0;i<3;i++){
    const car=Ruin.body(i,garage[i].paint);
    expect(car.length%30).toBe(0);
    expect(car.every(Number.isFinite)).toBe(true);
    expect(Ruin.body(i,garage[i].paint,true).length).toBeLessThan(car.length);
    const chunk=Ruin.road(routes[i],i,0);
    expect(chunk.every(Number.isFinite)).toBe(true);
    expect(chunk).toEqual(Ruin.road(routes[i],i,0));
  }
});
