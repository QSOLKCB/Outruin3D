import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/courier.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/patrol.js';
import '../src/airwatch.js';
import '../src/courier-view.js';
import {courierDriver} from './courier-driver.js';

const {step,STEP,courier,courierView:view,depot}=Ruin;

function ticks(g,n,input={}){
  for(let i=0;i<n;i++)step(g,input);
}
function drive(g){
  while(!g.done && g.clock<155){
    ticks(g,6,courierDriver(g));
    g.events.length=0;
  }
  return g.courier;
}
function emptyRoad(level=1){
  const g=courier.start(0,0,level);
  g.clock=0;g.courier.traffic=[];
  return g;
}
function atBay(){
  const g=emptyRoad(),b=courier.destination(g.courier);
  Object.assign(g.cars[0],{s:b.s+5,x:b.x});
  return g;
}

test('only the driver and civilian traffic start a shift, with combat and raids disabled',()=>{
  const g=courier.start(),p=g.cars[0],q=g.courier;
  const input={gas:true,boost:true,fire:true,rocket:true,ordnance:2};
  expect(g.cars).toHaveLength(1);
  const first=q.traffic[0].s;
  ticks(g,300,input);
  expect([p.s,q.traffic[0].s,q.remaining,q.health]).toEqual([0,first,27,100]);
  ticks(g,300,input);
  expect(p.s).toBeGreaterThan(0);
  expect([p.slot,p.boost,p.nitro,p.heat,p.hp]).toEqual([0,1,false,0,p.spec.hp]);
  expect([...g.shots,...g.items,...g.gates]).toHaveLength(0);
  p.s=g.end*.4;
  expect(depot.available(g)).toBe(false);
  expect(depot.enter(g)).toBeNull();
});

test('every route, car and difficulty can complete three timed drops with ordinary driving inputs',()=>{
  const keys=new Set();
  for(let route=0;route<3;route++)for(let model=0;model<3;model++)for(let level=0;level<3;level++){
    keys.add(courier.key(route,model,level));
    const g=courier.start(route,model,level),q=drive(g);
    expect(q.phase).toBe('delivered');
    expect(q.receipts.map(a=>a.name)).toEqual(q.stops.map(b=>b.name));
    expect(q.receipts.every((a,i)=>a.time<=q.stops[i].seconds && a.health>0)).toBe(true);
    expect(q.score).toBe(q.receipts.reduce((sum,a)=>sum+a.points,0));
    const again=drive(courier.start(route,model,level));
    expect(again.receipts).toEqual(q.receipts);
    const end=g.clock;
    ticks(g,120,{gas:true});
    expect(g.clock).toBe(end);
  }
  expect(keys.size).toBe(27);
});

test('a drop needs uninterrupted low speed inside the correct bay, even on auto-throttle',()=>{
  const g=atBay(),p=g.cars[0],q=g.courier;
  p.v=courier.limit+1;
  step(g);
  expect(courier.guide(g)).toContain('Brake');
  expect(q.handoff).toBe(0);
  p.v=0;
  ticks(g,71);
  expect(q.handoff).toBeCloseTo(71*STEP,8);
  expect(q.receipts).toHaveLength(0);
  p.x=8;
  step(g);
  expect(courier.guide(g)).toBe('Move left');
  expect(q.handoff).toBe(0);
  p.x=0;
  expect(courier.guide(g)).toBe('Move right');
  p.x=q.stops[0].x;p.v=courier.limit;
  ticks(g,72,{gas:true,brake:true});
  expect(q.receipts).toHaveLength(1);
  expect(q.remaining).toBe(q.stops[1].seconds);
  const auto=atBay();
  auto.cars[0].v=courier.limit-.1;
  ticks(auto,72,{gas:true});
  expect(auto.courier.receipts).toHaveLength(1);
});

test('the exact deadline counts, but a partial final tick cannot finish a late handoff',()=>{
  for(const spare of [0,-.005]){
    const g=atBay(),q=g.courier;
    q.remaining=courier.dwell+spare;
    ticks(g,72);
    expect(q.reason).toBe(spare?'Time expired':'');
    expect(q.score).toBe(spare?0:1000);
  }
});

test('passing the far stripe and destroying the load end the shift without credit',()=>{
  for(const reason of ['Missed delivery','Cargo destroyed']){
    const g=atBay(),q=g.courier,p=g.cars[0];
    if(reason==='Missed delivery')p.s=q.stops[0].end+.01;
    else {p.v=45;p.x=9.14;p.vx=7;q.health=1;}
    step(g);
    expect([g.done,q.phase,q.reason,q.score]).toEqual([true,'failed',reason,0]);
    expect(courier.retry(g).courier).toEqual(courier.start().courier);
  }
});

test('impact damage scales with closing speed and class, traffic yields from behind',()=>{
  function impact(speed,level=1){
    const g=emptyRoad(level),p=g.cars[0],q=g.courier;
    p.v=speed;
    q.traffic=[{s:4.5,x:0,lane:1,v:22}];
    ticks(g,10);
    expect(q.crashes).toBe(1);
    expect(p.v).toBeLessThan(speed);
    return 100-q.health;
  }
  expect(impact(60)).toBeGreaterThan(impact(30));
  expect(impact(45,2)).toBeGreaterThan(impact(45,0));
  const g=emptyRoad(),c={s:-10,x:0,lane:1,v:22};
  g.courier.traffic=[c];
  ticks(g,140);
  expect(c.s).toBeLessThan(-5);
  expect(g.courier.health).toBe(100);
});

test('brief corrections are safe, sustained loads, rough shoulders and rail strikes cost condition',()=>{
  const g=emptyRoad(),p=g.cars[0],q=g.courier;
  p.v=60;
  ticks(g,15,{steer:1,gas:true});
  expect(q.health).toBe(100);
  ticks(g,65,{steer:1,gas:true});
  expect(q.stress).toBeGreaterThan(.82);
  expect(Math.abs(p.x)).toBeLessThan(8);
  expect(q.health).toBeLessThan(100);
  expect(q.crashes).toBe(0);
  const road=emptyRoad(),car=road.cars[0],load=road.courier;
  car.x=8.6;car.v=45;
  step(road);
  expect(load.health).toBeLessThan(100);
  expect(load.crashes).toBe(0);
  car.x=9.14;car.vx=6;
  ticks(road,40,{steer:1});
  expect(load.crashes).toBe(1);
});

test('retries restore the last handoff and traffic exactly without repairing or duplicating points',()=>{
  const g=atBay(),q=g.courier;
  q.health=75;q.crashes=1;
  q.traffic=[{s:1000,lane:0,x:-5,v:22}];
  ticks(g,72);
  expect(q.score).toBe(750+528);
  const snapshot=structuredClone(q.checkpoint);
  q.traffic[0].x=1;q.remaining=STEP;
  step(g);
  expect(q.reason).toBe('Time expired');
  const retry=courier.retry(g),r=retry.courier;
  expect(retry.cars[0]).toEqual(snapshot.car);
  expect(r.traffic).toEqual(snapshot.traffic);
  expect([r.health,r.crashes,r.score,r.receipts.length,r.remaining]).toEqual([75,1,1278,1,r.stops[1].seconds]);
  ticks(retry,720,{gas:true});
  expect(r.checkpoint).toEqual(snapshot);
  expect(courier.retry(retry).courier).toEqual(courier.retry(g).courier);
});

test('night equipment uses finite meshes and both renderers place entry and exit at the scoring lines',()=>{
  for(let i=0;i<3;i++){
    const full=view.rack(i,3,0),empty=view.rack(i,0,2);
    expect(full.length).toBeGreaterThan(empty.length);
    for(const mesh of [full,empty,view.beams(),view.terminal()]){
      expect(mesh.length%30).toBe(0);
      expect(mesh.every(Number.isFinite)).toBe(true);
    }
    for(const low of [false,true]){
      const g=courier.start(i),q=g.courier;
      for(const b of q.stops){
        g.cars[0].s=b.s-65;
        const seen=[],renderer={low,draw(mesh,at=[],frame=[]){
          expect(mesh.every(Number.isFinite)).toBe(true);
          expect([...at,...frame.flat()].every(Number.isFinite)).toBe(true);
          seen.push(at);
        }};
        view.draw(g,renderer,(x,s,y=0)=>[x,y,s],(_,make)=>make(),()=>{});
        expect(seen).toContainEqual([b.x,0,b.s]);
        expect(seen).toContainEqual([b.x,0,b.end]);
        q.receipts.push({});
      }
    }
  }
});

test('both outside lanes signal before moving, then signal back after the exit',()=>{
  for(const side of [-1,1]){
    const g=emptyRoad(),p=g.cars[0],q=g.courier,b=q.stops[0];
    const c={s:b.s-265,lane:1+side,x:5*side,v:22};
    q.traffic=[c];p.s=c.s-35;
    step(g);
    expect(c.signal).toBe(0);
    ticks(g,10);
    expect([c.signal,c.x]).toEqual([-side,5*side]);
    for(const low of [true,false]){
      const lamps=[];
      view.draw(g,{low,draw(){}},(x,s)=>[x,s],(_,make)=>make(),
        ([x],size,colour,alpha)=>{if(colour==='#ffb51b')lamps.push([x,alpha]);},true);
      expect(lamps).toEqual([[c.x-side*.72,1]]);
    }
    ticks(g,210);
    expect(Math.abs(c.x)).toBeLessThan(5);
    ticks(g,800);
    expect(Math.abs(c.x)).toBeLessThan(1e-8);
    expect(c.signal).toBe(0);
    c.s=b.end;
    step(g);
    expect(c.signal).toBe(side);
    ticks(g,750);
    expect([c.signal,c.x]).toEqual([0,5*side]);
  }
});

test('an overtaker keeps a clear centre lane until the van is behind',()=>{
  const g=emptyRoad(),q=g.courier,p=g.cars[0],c={s:320,x:5,lane:2,v:22,van:true};
  q.traffic=[c];
  let min=Infinity;
  for(let i=0;i<600 && !q.receipts.length && !g.done;i++){
    const u=courierDriver(g);
    for(let j=0;j<6;j++){
      step(g,u);
      min=Math.min(min,Math.hypot(c.x-p.x,c.s-p.s));
    }
  }
  expect(min).toBeGreaterThan(4.8);
  expect(q.crashes).toBe(0);
  expect(q.receipts).toHaveLength(1);
});

test('a held van clears a bay gradually and queued traffic restarts without stacking',()=>{
  const g=emptyRoad(),q=g.courier,p=g.cars[0],b=q.stops[0];
  const van={s:b.s+12,x:b.x,v:0,lane:2,van:true};
  q.traffic=[van];p.s=b.s-90;p.x=b.x;
  step(g);
  expect(van.signal).toBe(-1);
  expect(van.x).toBeGreaterThan(4.98);
  ticks(g,390);
  expect(Math.abs(van.x)).toBeLessThan(.001);
  p.s=van.s+10;p.x=0;
  const tail={s:van.s-10,x:0,v:22,lane:1};
  q.traffic.unshift(tail);
  let min=Infinity;
  for(let i=0;i<240;i++){
    step(g);
    min=Math.min(min,van.s-tail.s);
  }
  expect(min).toBeGreaterThanOrEqual(6.4-1e-9);
  expect([van.v,tail.v]).toEqual([0,0]);
  p.x=-6;
  ticks(g,180);
  expect(van.v).toBeGreaterThan(5);
  expect(tail.v).toBeGreaterThan(5);
  expect(q.crashes).toBe(0);
});
