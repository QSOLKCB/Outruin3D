import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/pursuit.js';
import '../src/career.js';
import '../src/render.js';
import '../src/road.js';
import '../src/airwatch.js';

const {pursuit,career,step}=Ruin;
function scene(slot){
  const book=career.records(()=>JSON.stringify({scores:Array(15).fill(1)}),()=>{});
  const g=slot===undefined?pursuit.start():book.launch(1,slot,0);
  g.clock=0;g.pursuit.spawn=999;g.pursuit.traffic=[];
  return g;
}
function van(lane,s){return {lane,x:4*lane-6,s,v:44-4*lane,van:true};}
function drive(g,n,input){
  for(let i=0;i<n;i++)step(g,input);
}

test('a stationary unit can release a queue without being charged for a rear impact',()=>{
  const g=scene(),q=g.pursuit,p=g.cars[0];
  Object.assign(p,{s:300,x:-2});
  const front=van(1,276),back=van(1,266);
  q.traffic=[back,front];
  let min=Infinity;
  for(let tick=0;tick<1200;tick++){
    step(g,{gas:tick>=600});
    min=Math.min(min,front.s-back.s,p.s-front.s);
  }
  expect([q.crashes,p.hp,q.passed]).toEqual([0,100,0]);
  expect(min).toBeGreaterThan(5.05);
  expect(back.s).toBeGreaterThan(300);
});

test('a broadside is not a rear strike and cannot jump the suspect down the road',()=>{
  const g=scene(),[p,t]=g.cars;
  p.v=74;t.s=1.2;t.x=1.8;
  step(g,{gas:true});
  expect(g.pursuit.hits).toBe(0);
  expect(t.s).toBeLessThan(1.7);
});

test('civilian behind a rolling arrest brakes before the stopped vehicles',()=>{
  const g=scene(),[p,t]=g.cars,q=g.pursuit;
  p.v=82;t.s=4.76;q.hits=q.file.hits-1;
  const c=van(1,-12);
  q.traffic=[c];
  drive(g,300,{gas:true});
  expect(q.phase).toBe('cleared');
  expect(p.s-c.s).toBeGreaterThan(5.05);
  expect(c.v).toBeLessThan(2);
});

test('Shadow ends on tick 240 of exposure and the exact last tick of evidence for all files',()=>{
  for(let id=0;id<5;id++)for(const close of [true,false]){
    const g=scene(id*3+1),[p,t]=g.cars;
    const n=close?240:career.seconds(id)*120;
    for(let tick=0;tick<n;tick++){
      t.s=p.s+(close?20:60);p.v=t.v=g.pursuit.file.speed;
      if(g.done)throw Error('Early end '+tick);
      step(g);
    }
    expect(g.pursuit.phase).toBe(close?'lost':'filed');
    if(close)expect(g.pursuit.reason).toBe('Cover blown');
    else expect(g.casework.tracked).toBe(career.seconds(id));
  }
});

test('a transient read failure after viewing a saved file cannot erase earlier promotions',()=>{
  let raw=JSON.stringify({scores:[4000,5000,6500],unit:1});
  const book=career.records(()=>raw,(_,data)=>{raw=data;});
  expect(book.load(1).rank).toBe('Senior Constable');
  raw=null;
  expect(book.launch(1,3,1)?.casework.slot).toBe(3);
  expect(JSON.parse(raw)).toEqual({scores:[4000,5000,6500],unit:1});
});

test('both tapers signal early, hold for an overtaking unit and resume into a clear opening',()=>{
  for(const index of [0,1]){
    const g=pursuit.start(0,1,index),[p,t]=g.cars,q=g.pursuit,b=q.blocks[0];
    g.clock=0;q.spawn=999;t.s=b.s+190;g.r={...g.r,bend:0};
    const c=van(index?1:2,b.s-172);
    q.traffic=[c];p.x=b.side*3;p.s=c.s-24;p.v=54;
    const start=c.x;
    step(g,{gas:true});
    expect([c.signal,c.x]).toEqual([b.side,start]);
    let held=0;
    for(let i=0;i<650 && c.s<b.s;i++){
      step(g,{gas:p.v<54,brake:p.s>c.s+8 && p.v>c.v});
      if(c.s>b.s-147 && Math.abs(c.s-p.s)<6){
        if(c.x!==start)throw Error('Cut in alongside patrol');
        held++;
      }
    }
    expect(held).toBeGreaterThan(0);
    expect(q.crashes).toBe(0);
    expect(c.s).toBeGreaterThanOrEqual(b.s);
    expect(c.x*b.side).toBe(6);
  }
});

test('a late cordon leaves a full taper for a close group instead of snapping vans sideways',()=>{
  const g=scene(),q=g.pursuit,[p,t]=g.cars;
  p.s=1400;t.s=1549;
  const a=van(0,t.s+412),b=van(2,a.s-3);
  q.traffic=[a,b];step(g);
  expect(q.blocks[1].s-a.s).toBeGreaterThanOrEqual(148);
  expect([a.x,b.x]).toEqual([-6,2]);
});

test('backup, blocked breakaways and rear strikes respect clearance before scoring again',()=>{
  const g=scene(),[p,t]=g.cars,q=g.pursuit;
  q.phase='contact';q.latched=true;q.hits=1;
  p.v=84;t.s=4.76;t.v=40;
  const c=van(1,12);
  q.traffic=[c];
  step(g,{gas:true});
  expect(t.s-p.s).toBeGreaterThanOrEqual(4.74);
  expect([q.latched,q.hits,t.braking]).toEqual([true,1,true]);
  q.traffic=[];q.recover=true;
  t.s=p.s+11;
  step(g);
  expect([q.latched,q.recover,q.hits]).toEqual([false,false,1]);
  t.s=p.s+1100;p.s=1200;p.x=8.87;p.v=0;
  q.blocks[0].result='clear';
  drive(g,600);
  expect(p.s-q.units[1].s).toBeGreaterThan(6);
});

test('Air One picks up each scanner early and holds the outside of every recording band',()=>{
  for(let slot=0;slot<15;slot++)for(let level=0;level<3;level++){
    if(slot%3===2)continue;
    const book=career.records(()=>JSON.stringify({scores:Array(15).fill(1)}),()=>{});
    const g=book.launch(level,slot,0),c=g.casework,[p,t]=g.cars;
    const target=t||c.gates[0];
    p.s=target.s-(t?c.far:120);
    const a=Ruin.airwatch.flight(g,true);
    expect(a.s).toBeCloseTo(target.s,9);
    expect(a.spot[0]-Ruin.centre(g.r,target.s)).toBeCloseTo(target.x,9);
  }
});

test('a roadblock call preempts chatter, a blocked warning retries and stale chatter stays dropped',()=>{
  const g=scene(),q=g.pursuit;
  expect(pursuit.transmit(g,'air')).toBe(true);
  expect(pursuit.transmit(g,'traffic',2)).toBe(false);
  expect(pursuit.transmit(g,'left',4)).toBe(true);
  expect(pursuit.transmit(g,'press')).toBe(false);
  g.clock=3;
  expect(pursuit.transmit(g,'air')).toBe(false);
  expect(pursuit.transmit(g,'backOff',5)).toBe(true);
  q.blocks[0].side=1;q.blocks[0].s=300;
  step(g);
  expect(q.blocks[0].warned).toBe(true);
  expect(q.call.key).toBe('backOff');
  drive(g,302);
  expect(q.call.key).toBe('right');
  expect(pursuit.retry(g).pursuit.heard).toEqual({});
});

test('saved scores are isolated and a denied write still permits the next duty',()=>{
  const book=career.records(()=>JSON.stringify({scores:[3500,1800]}),()=>{throw Error('Denied');});
  const file=book.load(1);
  file.scores.push(9999);
  expect(book.launch(1,3,1)).toBeNull();
  const g=book.launch(1,2,0),[p,t]=g.cars;
  g.clock=0;p.v=70;t.s=4.8;
  g.pursuit.hits=g.pursuit.file.hits-1;
  drive(g,300,{gas:true});
  expect(book.submit(g).promoted).toBe(true);
  expect(book.launch(1,3,1).casework.unit).toBe(1);
  g.pursuit.score=NaN;
  expect(book.submit(g)).toBeNull();
});

test('a second cordon avoids the tight right bend on Sunset Causeway',()=>{
  const g=scene(),q=g.pursuit,[p,t]=g.cars;
  p.s=1215;t.s=1364;
  step(g);
  const b=q.blocks[1],original=t.s+412;
  const peak=s=>Math.max(...Array.from({length:7},(_,i)=>b.side*Ruin.bend(g.r,s-i*24)));
  expect(peak(original)).toBeGreaterThan(.007);
  expect(peak(b.s)).toBeLessThan(.005);
  expect(b.s-original).toBeLessThanOrEqual(192);
  expect(b.side).toBe(-q.blocks[0].side);
});

test('a rolling stop cannot carry a pair through a barricade or the van ahead',()=>{
  for(const obstacle of ['block','van']){
    const g=scene(),[p,t]=g.cars,q=g.pursuit;
    q.hits=q.file.hits-1;p.v=82;t.s=4.76;
    const c=van(1,15);
    if(obstacle==='block')q.blocks[0].s=20;
    else q.traffic=[c];
    step(g,{gas:true});
    expect(q.phase).toBe('stopping');
    let min=Infinity;
    for(let i=0;i<300;i++){
      step(g);
      min=Math.min(min,obstacle==='block'?20-t.s:c.s-t.s);
      if(t.s-p.s<4.749)throw Error('Crossed bumpers');
    }
    expect(min).toBeGreaterThan(obstacle==='block'?2.39:5.05);
    expect([p.v,t.v,p.hp,q.crashes]).toEqual([0,0,100,0]);
  }
});

test('the five files use their own sprint windows, which backup can interrupt',()=>{
  for(let id=0;id<5;id++){
    const g=scene(id*3+2),[p,t]=g.cars,q=g.pursuit;
    q.phase='contact';g.clock=7;t.s=80;
    step(g);
    expect(t.surge).toBe(id===2||id===4);
    q.blocks[0].result='clear';p.s=q.blocks[0].s+250;t.s=p.s+15;
    step(g);
    q.units[1].s=t.s;step(g);
    expect([q.boxed,t.surge]).toEqual([true,false]);
  }
});
