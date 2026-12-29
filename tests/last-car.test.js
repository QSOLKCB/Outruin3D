import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/last-car.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/road.js';
import '../src/last-car-view.js';
import {lastCarDriver} from './last-car-driver.js';

const {lastCar,step,STEP}=Ruin;
function ticks(g,n,input){
  for(let j=0;j<n;j++)step(g,input);
}
function run(g,metres=245,lane=0){
  for(let j=0;j<3000 && !g.done;j++){
    ticks(g,6,lastCarDriver(g,metres,lane));
    g.events.length=0;
  }
  expect(g.done).toBe(true);
  return g.lastCar;
}

test('six rolling cars wait for the countdown and never mount or fire weapons',()=>{
  const g=lastCar.start(),p=g.cars[0],before=g.cars.map(c=>c.s);
  const input={gas:true,fire:true,rocket:true,ordnance:3};
  expect(g.cars).toHaveLength(6);
  expect([Ruin.combat(g),Ruin.depot.enter(g)]).toEqual([false,null]);
  ticks(g,300,input);
  expect(g.cars.map(c=>c.s)).toEqual(before);
  ticks(g,450,input);
  expect(p.s).toBeGreaterThan(100);
  expect(g.cars.every(c=>c.solo && c.hp===c.spec.hp && !c.heat && !c.flash &&
    !c.rockets && !c.coils && !c.mines && !c.slot)).toBe(true);
  expect([...g.shots,...g.items,...g.gates]).toHaveLength(0);
  p.s=.4*g.end;
  expect(Ruin.depot.enter(g)).toBeNull();
  expect(Ruin.combat(Ruin.create())).toBe(true);
});

test('distance to safety follows the nearest qualifying car and then the last car',()=>{
  const g=lastCar.start(),p=g.cars[0];
  let view=lastCar.safety(g);
  expect([view.rank,view.risk,view.rival.name,view.gap,view.distance]).toEqual([6,true,'VOLT',8,960]);
  p.s=10;
  view=lastCar.safety(g);
  expect([view.rank,view.risk,view.rival.name,view.gap]).toEqual([5,false,'VOLT',2]);
  p.s=54;g.cars[1].s=24;
  view=lastCar.safety(g);
  expect([view.rank,view.risk,view.rival.name,view.gap]).toEqual([1,false,'ROOK',38]);
  p.s=16;
  expect(lastCar.safety(g).risk).toBe(false);
  p.s-=.01;
  expect(lastCar.safety(g).risk).toBe(true);
  expect(lastCar.safety(g).gap).toBeCloseTo(.01);
});

test('crossing locks safety and restores nitro just once, even before the cut',()=>{
  const g=lastCar.start(),p=g.cars[0],q=g.lastCar;
  g.clock=12;p.s=g.r.lines[0]-.1;p.v=40;p.boost=.15;
  step(g,{gas:true});
  expect(lastCar.safety(g).locked).toBe(true);
  expect(q.splits).toHaveLength(1);
  expect(q.splits[0]).toBeCloseTo(12+STEP*.1/(p.s-959.9),9);
  expect(p.boost).toBeCloseTo(.15+.28+.013*STEP,8);
  ticks(g,12,{gas:true});
  expect(p.boost).toBeLessThan(.44);
  expect(q.cuts).toHaveLength(0);
  expect(g.cars).toHaveLength(6);
  // The fifth crossing removes exactly one AI car. It stops driving.
  const out=g.cars[5];
  for(let i=1;i<5;i++)Object.assign(g.cars[i],{s:959.9,x:-6+3*i});
  step(g);
  expect(g.cars).toHaveLength(5);
  expect(q.cuts[0].name).toBe(out.name);
  expect(lastCar.safety(g).locked).toBe(false);
  expect(lastCar.safety(g).index).toBe(1);
  const end=out.s;
  ticks(g,40);
  expect(out.s).toBe(end);
  expect(q.cuts).toHaveLength(1);
});

test('braking or coasting to a halt cannot delay elimination or create a record',()=>{
  for(const input of [{brake:true},{}]){
    const g=lastCar.start(),p=g.cars[0],q=g.lastCar;
    ticks(g,3300,input);
    expect([g.done,q.phase,p.place,p.finished]).toEqual([true,'out',6,null]);
    expect(q.splits).toHaveLength(0);
    expect(q.cuts).toHaveLength(1);
    expect(q.cuts[0].margin).toBeGreaterThan(500);
    const clock=g.clock;
    ticks(g,360,{gas:true,boost:true});
    expect(g.clock).toBe(clock);
    expect(q.cuts).toHaveLength(1);
  }
});

test('a photo finish uses sub-tick times even if the later car is ahead at the frame boundary',()=>{
  for(const final of [false,true])for(const win of [true,false]){
    const g=lastCar.start(),q=g.lastCar,p=g.cars[0],r=g.cars[1];
    g.clock=30;
    if(final){
      g.cars=[p,r];q.cuts=Array.from({length:4},(_,i)=>({id:i+2}));
      p.passed=r.passed=4;
    }else{
      for(const c of g.cars.slice(2)){
        c.passed=1;c.s=1000+c.id*12;
        q.crossings[0].push({id:c.id,time:29});
      }
    }
    const line=g.r.lines[q.cuts.length];
    const [early,late]=win?[p,r]:[r,p];
    // At 30 m/s the first car crosses after ~4 ms. The faster car
    // crosses after ~5 ms, but travels farther by the end of the tick.
    early.s=line-.12;early.v=30;late.s=line-.32;late.v=60;
    step(g,{gas:true});
    expect(q.cuts.at(-1).id).toBe(late.id);
    expect(q.cuts.at(-1).margin).toBeGreaterThan(.05);
    expect(q.cuts.at(-1).time).toBeCloseTo(30.004,4);
    expect(q.splits.length).toBe(win?1:0);
    expect(g.done).toBe(final || !win);
    if(!win)expect(p.place).toBe(final?2:6);
    if(final && win)expect(p.finished).toBe(q.cuts.at(-1).time);
  }
});

test('1,000 seeded duels agree with the two independent times to the line',()=>{
  const random=Ruin.random(1328);
  for(let i=0;i<1000;i++){
    const g=lastCar.start(i%3),q=g.lastCar,[p,r]=g.cars;
    g.clock=70;g.cars=[p,r];q.cuts=Array.from({length:4},(_,id)=>({id:id+2}));
    for(const c of g.cars){
      c.passed=4;c.v=36+random()*22;
      c.s=g.end-(.02+.95*random())*STEP*c.v;
    }
    const left=g.end-p.s,right=g.end-r.s;
    step(g,{gas:true});
    const a=left/p.v,b=right/r.v;
    expect(q.phase).toBe(a<=b?'won':'out');
    expect(q.time).toBeCloseTo(70+Math.min(a,b),9);
    expect(q.cuts[4].margin).toBeCloseTo(Math.abs(a-b)*(a<=b?r.v:p.v),7);
  }
});

test('an exact tie uses grid ID regardless of insertion order',()=>{
  for(const ids of [[1,0],[0,1]]){
    const g=lastCar.start(),q=g.lastCar;
    g.clock=8;
    q.crossings[0]=[2,3,4,5,...ids].map(id=>({id,time:id<2?8:7}));
    for(const c of g.cars){c.s=960+8*c.id;c.passed=1;}
    step(g);
    expect(q.cuts[0].id).toBe(1);
    expect(g.done).toBe(false);
  }
});

test('drafting charges faster, nitro spends the tank, bumper contact checks speed without armour damage',()=>{
  const g=lastCar.start(),p=g.cars[0],r=g.cars[1];
  g.clock=1;
  for(const c of g.cars.slice(2))c.s+=100;
  r.x=p.x;
  step(g,{gas:true});
  expect(g.draft).toBe(true);
  expect(p.boost).toBeCloseTo(.5+.17*STEP,7);
  step(g,{gas:true,boost:true});
  expect(p.nitro).toBe(true);
  expect(p.boost).toBeLessThan(.5);
  r.s=p.s+4.81;r.v=25;p.v=60;
  const start=p.s;
  step(g,{gas:true,boost:true});
  expect(p.s).toBeGreaterThanOrEqual(start);
  expect(r.s-p.s).toBeCloseTo(4.8,7);
  expect(p.v).toBeLessThan(r.v);
  expect([p.nitro,p.hp,g.lastCar.contacts]).toEqual([false,p.spec.hp,1]);
  step(g,{gas:true,boost:true,brake:true});
  expect(p.nitro).toBe(false);
});

for(let route=0;route<3;route++){
  test('full-width timing paint aligns with all five cuts at both detail levels on route '+route,()=>{
    const r=lastCar.start(route).r;
    expect(r.lines.length).toBe(5);
    expect(r.lines.at(-1)).toBe(r.km*1000);
    for(const low of [true,false])for(const [i,s] of r.lines.entries()){
      const data=Ruin.road(r,route,Math.floor(s/96),low);
      const tint=Ruin.rgb(i===4?0xffb325:0xff3621);
      let edges=0;
      for(let j=0;j<data.length;j+=10){
        if(data[j+9]===3 && Math.abs(data[j+2]-(s-.4))<.001 &&
          Math.abs(data[j+1]-Ruin.height(r,s-.4)-.047)<.001 &&
          tint.every((v,k)=>Math.abs(v-data[j+6+k])<1e-5)){
          edges|=data[j]<Ruin.centre(r,s-.4)?1:2;
        }
      }
      expect(edges).toBe(3);
      expect(data.every(Number.isFinite)).toBe(true);
    }
  });
}

test('five unique cuts leave one winner with repeatable times',()=>{
  for(let i=0;i<3;i++){
    const g=lastCar.start(i,i),q=run(g,i===1?365:245);
    expect(q.phase).toBe('won');
    expect(q.cuts.map(c=>c.place)).toEqual([6,5,4,3,2]);
    expect(q.cuts.map(c=>c.id).sort()).toEqual([1,2,3,4,5]);
    expect(q.splits).toHaveLength(5);
    expect(q.splits.at(-1)).toBe(q.time);
    expect(g.cars).toHaveLength(1);
    expect(g.cars[0].place).toBe(1);
    const repeat=run(lastCar.start(i,i),i===1?365:245);
    expect(repeat.cuts).toEqual(q.cuts);
    expect(repeat.splits).toEqual(q.splits);
  }
});

for(let route=0;route<3;route++)test('all cars and classes can survive route '+route+' on ordinary inputs',()=>{
  const keys=new Set();
  for(let model=0;model<3;model++)for(let level=0;level<3;level++){
    keys.add(lastCar.key(route,model,level));
    const lines=[[245,0],[365,0],[245,-1.5]];
    const win=lines.some(([metres,lane])=>run(lastCar.start(route,model,level),metres,lane).phase==='won');
    expect(win).toBe(true);
  }
  expect(keys.size).toBe(9);
});

// The player leads on the centre line. The following car has no burst
// due. Read its actual rack and speed after one ordinary simulation step.
function tow(leadSpeed,blockers=[],input={}){
  const g=lastCar.start(),[p,r]=g.cars;
  g.clock=1;
  Object.assign(p,{s:120,x:0,v:leadSpeed});
  Object.assign(r,{s:100,x:0,v:55});
  g.cars.length=2+blockers.length;
  blockers.forEach(({x,s=100,v=55},i)=>Object.assign(g.cars[i+2],{x,s,v}));
  step(g,input);
  return r;
}

test('a rival holds an opening wake and pulls out when closing on the same line',()=>{
  expect(tow(60).steer).toBe(0);
  expect(tow(53).steer).toBe(0);
  expect(tow(45).steer).toBeGreaterThan(0);
  // A change of player controls cannot affect a decision already taken.
  expect(tow(53,[],{brake:true,steer:1}).steer).toBe(0);
});

test('a rival checks the alternate line and lifts when both exits are occupied',()=>{
  const right={x:3.9},left={x:-3.9};
  expect(tow(45,[right]).steer).toBeLessThan(0);
  expect(tow(40,[right]).steer).toBe(0); // Too late to cross behind the leader.
  expect(tow(45,[{x:4,s:90,v:65}]).steer).toBeLessThan(0);
  expect(tow(45,[{x:4,s:90,v:50}]).steer).toBeGreaterThan(0);
  const boxed=tow(45,[left,right]);
  expect(boxed.steer).toBe(0);
  expect(boxed.v).toBeLessThan(55);
  expect(boxed.nitro).toBe(false);
});
