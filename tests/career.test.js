import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/pursuit.js';
import '../src/career.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/patrol.js';
import '../src/airwatch.js';
import '../src/career-view.js';
import '../src/radio-lines.js';
import {officer} from './career-driver.js';

const {career,step,STEP}=Ruin;
const key='pursuit.career.v1.1';
function ledger(data=new Map()){
  return career.records(k=>data.get(k),(k,value)=>data.set(k,value));
}
function unlocked(n=15){
  const data=new Map([[key,JSON.stringify({scores:Array(n).fill(100)})]]);
  return ledger(data);
}
function ticks(g,n,controls={}){
  for(let i=0;i<n;i++)step(g,controls);
}
function drive(g){
  const q=g.pursuit,calls=[];
  let last;
  while(!g.done && g.clock<165){
    ticks(g,6,officer(g));
    if(q.call && last!==q.call){
      last=q.call;
      if(!Ruin.radioLines[last.key])throw Error('Missing call '+last.key);
      calls.push(last.key);
    }
    g.events.length=0;
  }
  expect(g.done).toBe(true);
  expect(q.phase).toBe('filed');
  return [q.score,g.clock,q.passed,q.crashes,g.cars[0].hp,calls];
}

test('only contiguous evidence unlocks stages and units, with no access through classic scores',()=>{
  const data=new Map([['patrol.1','99000']]),book=ledger(data);
  for(const raw of ['bad','null','[]','{"unit":4,"scores":true}','{"scores":[-1]}']){
    data.set(key,raw);
    expect(book.load(1).scores).toHaveLength(0);
  }
  data.set(key,JSON.stringify({scores:[100,80,null,500],unit:4}));
  expect(book.load(1)).toMatchObject({scores:[100,80],arrests:0,next:2,unit:0,total:180});
  for(const [slot,unit] of [[3,0],[0,1],[-1,0],[15,0],[2,-1],[1.2,0],[0,NaN]]){
    expect(book.launch(1,slot,unit)).toBeNull();
  }
  expect(book.load(0).scores).toHaveLength(0);
  expect(book.load(2).unit).toBe(0);
  expect(data.get('patrol.1')).toBe('99000');
});

test('abandoned or lost stages never advance the file and retry resets all resources',()=>{
  const book=ledger(),g=book.launch(1,0,0),p=g.cars[0],q=g.pursuit;
  expect(g.cars).toHaveLength(1);
  expect(Ruin.depot.enter(g)).toBeNull();
  const input={gas:true,boost:true,fire:true,rocket:true,ordnance:2};
  ticks(g,300,input);
  expect([q.remaining,q.spent,p.v,g.casework.cursor]).toEqual([45,0,0,0]);
  expect(book.submit(g)).toBeNull();
  ticks(g,400,input);
  expect([p.slot,p.heat,p.rockets,q.spent]).toEqual([0,0,4,1]);
  expect([...g.gates,...g.items,...g.shots]).toHaveLength(0);
  q.remaining=STEP;
  step(g);
  expect(q.reason).toBe('Time expired');
  expect(book.submit(g)).toBeNull();
  expect(book.launch(1,1,0)).toBeNull();
  const retry=Ruin.pursuit.retry(g);
  expect(retry.pursuit).toMatchObject({remaining:45,score:0,spent:0});
  expect(retry.casework).toMatchObject({cursor:0,scans:0});
  expect(retry.cars[0].hp).toBe(100);
});

test('scan the whole car at the line, skip missed signals and stop when the goal is unreachable',()=>{
  const g=ledger().launch(1,0,0),p=g.cars[0],c=g.casework,q=g.pursuit;
  g.clock=0;
  function cross(offset){
    const gate=c.gates[c.cursor];
    Object.assign(p,{s:gate.s-.09,x:gate.x+offset,v:55,vx:0});
    step(g,{gas:true});ticks(g,2);
  }
  cross(c.half-1.12);
  expect([c.cursor,c.scans]).toEqual([1,1]);
  cross(c.half-1.08);cross(2.8);
  expect([c.cursor,c.scans,g.done]).toEqual([3,1,false]);
  cross(2.4);
  expect([g.done,q.phase,q.reason]).toEqual([true,'lost','Signal lost']);
  const score=q.score;
  ticks(g,120,{gas:true});
  expect(q.score).toBe(score);
  expect(Ruin.airwatch.flight(g,true).spot.every(Number.isFinite)).toBe(true);
});

test('shadow records only inside the distance band, recovers after braking and fails on exposure or passing',()=>{
  for(const pass of [false,true]){
    const g=unlocked(1).launch(1,1,0),q=g.pursuit,c=g.casework,[p,t]=g.cars;
    g.clock=0;
    const hold=(gap,n)=>{
      Object.assign(p,{s:0,v:50});Object.assign(t,{s:gap,v:50});
      ticks(g,n,{gas:true});
    };
    hold(130,12);
    expect(c.tracked).toBe(0);
    hold(60,60);
    expect(c.tracked).toBeCloseTo(.5);
    hold(22,60);
    expect(c.exposure).toBeCloseTo(.5);
    expect(c.tracked).toBeCloseTo(.5);
    hold(60,60);
    expect(c.exposure).toBe(0);
    expect(c.tracked).toBeCloseTo(1);
    if(pass)hold(-1,1);
    else for(let j=0;j<5&&!g.done;j++)hold(22,60);
    expect([q.phase,q.hits,q.reason]).toEqual(['lost',0,'Cover blown']);
  }
});

test('a replay cannot duplicate a promotion or erase a best, including with storage unavailable',()=>{
  const book=career.records(()=>null,()=>{});
  for(let i=0;i<3;i++){
    const g=book.launch(1,i,0);
    drive(g);
    expect(book.submit(g).promoted).toBe(i===2);
    const first=book.load(1);
    g.pursuit.score--;
    expect(book.submit(g)).toMatchObject({promoted:false,improved:false});
    expect(book.load(1)).toEqual(first);
  }
  expect(book.load(1).rank).toBe('Senior Constable');
  expect(book.launch(1,3,1).casework.unit).toBe(1);
  expect(book.launch(1,0,2)).toBeNull();
  expect(book.load(2).arrests).toBe(0);
});

test('fleet stats, armour damage, turbo limits and equipment follow the selected unit',()=>{
  const book=unlocked();
  const verify=mesh=>{
    expect(mesh.length).toBeGreaterThan(0);
    expect(mesh.length%30).toBe(0);
    expect(mesh.every(Number.isFinite)).toBe(true);
  };
  for(const [i,car] of career.units.entries()){
    const g=book.launch(1,2,i),p=g.cars[0],q=g.pursuit;
    expect([p.model,p.paint,p.hp,p.spec.grip,p.spec.power,q.top]).toEqual([
      car.model,car.paint,car.armour,car.grip,car.power,car.top]);
    expect(Ruin.patrol.damageStage(p,q)).toBe(0);
    p.hp=car.armour*.5;
    expect(Ruin.patrol.damageStage(p,q)).toBe(2);
    g.clock=0;
    for(let j=0;j<=car.turbos;j++){
      step(g,{boost:true});ticks(g,370);
    }
    expect(q.spent).toBe(car.turbos);
    const retry=Ruin.pursuit.retry(g);
    expect([retry.casework.slot,retry.casework.unit,retry.cars[0].hp]).toEqual([2,i,car.armour]);
    verify(Ruin.careerView.equipment(i));
  }
  verify(Ruin.careerView.scanner(3.05));
  const classic=Ruin.pursuit.start();
  expect([classic.casework,classic.pursuit.turbos,classic.cars[0].hp]).toEqual([undefined,3,100]);
});

for(const level of [0,1,2])test('all 15 stages with starter and latest unlock, '+Ruin.classes[level].name,()=>{
  const data=new Map();
  for(let slot=0;slot<career.count;slot++){
    // Load from the same storage again at each checkpoint.
    const book=ledger(data),unit=book.load(level).arrests;
    expect(unit).toBe(Math.floor(slot/3));
    const g=book.launch(level,slot,unit);
    const result=drive(g);
    expect(drive(book.launch(level,slot,unit))).toEqual(result);
    if(unit)drive(book.launch(level,slot,0));
    expect(book.submit(g).promoted).toBe(slot%3===2);
    expect(ledger(data).load(level).scores).toHaveLength(slot+1);
  }
  const book=ledger(data);
  expect(book.load(level)).toMatchObject({arrests:5,rank:'Superintendent'});
  expect(book.launch(level,0,5).cars[0].paint).toBe(career.units[5].paint);
  expect(book.load((level+1)%3).arrests).toBe(0);
},30000);
