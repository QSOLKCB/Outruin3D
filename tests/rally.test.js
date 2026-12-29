import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/rally.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/road.js';
import '../src/patrol.js';
import '../src/courier-view.js';
import '../src/rally-view.js';
import '../src/radio-lines.js';
import '../src/radio.js';
import {rallyDriver} from './rally-driver.js';

const {rally,rallyView,step,STEP,radio}=Ruin;
function ticks(g,count,input={}){
  for(let i=0;i<count;i++)step(g,input);
}

test('solo stages keep their lights through countdown and have no combat or depots',()=>{
  const g=rally.start(),p=g.cars[0],q=g.rally;
  const input={gas:true,boost:true,fire:true,rocket:true,ordnance:2};
  expect(g.cars).toHaveLength(1);
  expect(Ruin.depot.enter(g)).toBeNull();
  expect(q.high).toBe(false);
  rally.lights(g);
  ticks(g,300,input);
  expect([p.s,q.raw,q.high,q.call]).toEqual([0,0,true,null]);
  ticks(g,120,input);
  expect(p.v).toBeGreaterThan(0);
  expect([p.heat,p.boost,p.slot,p.rockets]).toEqual([0,0,0,4]);
  expect([...g.shots,...g.gates,...g.items]).toHaveLength(0);
  p.s=g.end*.42;
  expect(Ruin.depot.enter(g)).toBeNull();
});

test('signed bends, grades, call vocabulary and fog follow one continuous road',()=>{
  for(let route=0;route<3;route++){
    const r=rally.profile(route);
    expect(r.end).toBe([2988,3408,3756][route]);
    expect(r.notes).toHaveLength(9+2*route);
    for(const n of r.notes){
      expect(Math.sign(Ruin.bend(r,n.s))).toBe(n.side);
      expect(Ruin.tangent(r,n.a)).toBeCloseTo(n.from,2);
      expect(Ruin.tangent(r,n.b)).toBeCloseTo(n.to,2);
      expect(Ruin.centre(r,n.b)).toBeCloseTo(n.x+(n.b-n.a)*(n.from+n.to)/2,6);
      const [speaker,caption]=Ruin.radioLines[n.key];
      expect(speaker).toBe('Co-driver');
      expect(caption.toLowerCase()).toContain(n.side>0?'right':'left');
      expect(caption.toLowerCase()).toContain(['','easy','medium','hard'][n.severity]);
      expect(caption.startsWith('Fog')).toBe(n.fog);
      expect(radio.voice(n.key).text).toBe(caption);
      expect(rally.mist(r,n.s,2)).toBe(n.fog?1:0);
      if(n.fog){
        expect(rally.mist(r,n.s-182,2)).toBe(0);
        expect(rally.mist(r,n.s-134,2)).toBeCloseTo(.5);
        expect(rally.mist(r,n.s,0)).toBeLessThan(rally.mist(r,n.s,1));
        expect(rally.mist(r,n.s+118,2)).toBe(0);
      }
    }
  }
});

test('voice triggers once by distance, expires at rest and the diagram stays through the apex',()=>{
  const g=rally.start(),p=g.cars[0],q=g.rally,n=q.notes[0];
  g.clock=0;p.s=n.s-rally.lead-.01;
  step(g);
  expect(q.call).toBeNull();
  p.s+=.01;
  step(g);
  expect(q.call.key).toBe(n.key);
  ticks(g,260);
  expect([q.index,q.call,q.note]).toEqual([1,null,n]);
  p.s=n.s;step(g);
  expect(q.note).toBe(n);
  p.s=n.b+.1;step(g);
  expect(q.note).toBeNull();
});

test('rough ground costs time and rail impacts rearm only after moving clear',()=>{
  const g=rally.start(),p=g.cars[0],q=g.rally;
  g.clock=0;p.x=5;p.v=40;
  step(g);
  expect(q.penalty).toBeCloseTo(.85*STEP,8);
  p.x=g.r.rail-.001;p.vx=1;
  step(g);
  expect(q.hits).toBe(1);
  expect(p.v).toBeLessThan(28);
  p.x=g.r.rail-.2;step(g);
  p.x=g.r.rail-.001;p.vx=1;step(g);
  expect(q.hits).toBe(1);
  p.x=0;step(g);
  p.x=g.r.rail-.001;p.vx=1;step(g);
  expect(q.hits).toBe(2);
  expect(q.penalty).toBeCloseTo(4+.85*q.rough,8);
});

test('each split includes only rough time to the crossing and the finish locks the clock',()=>{
  const g=rally.start(),p=g.cars[0],q=g.rally;
  g.clock=0;
  for(let i=1;i<=3;i++){
    const before=rally.total(q);
    p.s=i*g.end/3-.1;p.x=4.8;p.v=40;
    step(g);
    expect(q.splits.at(-1)).toBeCloseTo(before+.1/p.v*1.85,8);
  }
  const finish=q.splits[2];
  ticks(g,150,{gas:true});rally.lights(g);
  expect([g.done,p.s,q.high,rally.total(q)]).toEqual([true,g.end,false,finish]);
  for(const [raw,name] of [[61.004,'Gold'],[61.006,'Silver'],[68.33,'Bronze'],[77.48,'Finished']]){
    expect(rally.medal({raw,target:61,penalty:0})).toBe(name);
  }
});

test('reflective warning boards stand outside the bend and high beam reaches farther',()=>{
  for(let route=0;route<3;route++){
    const g=rally.start(route),r=g.r,n=r.notes[0],s=n.s-102;
    for(const low of [false,true]){
      const geo=Ruin.road(r,route,Math.floor(s/96),low,route+8);
      expect(geo.every(Number.isFinite)).toBe(true);
      let board=false,arrow=0;
      for(let i=0;i<geo.length;i+=10){
        if(geo[i+9]===20 && Math.abs(geo[i+2]-s)<.2)arrow++;
        if(geo[i+9]===19 && Math.abs(geo[i+2]-s)<.2 && geo[i+1]>Ruin.height(r,s)+2){
          expect(Math.sign(geo[i]-Ruin.centre(r,s))).toBe(-n.side);
          board=true;
        }
      }
      expect(board).toBe(true);
      expect(arrow).toBe(24); // Two chevrons, four quads
      expect(rallyView.pod(route,low).every(Number.isFinite)).toBe(true);
    }
    const lengths=[];
    const renderer={draw:(geo,origin,axes)=>lengths.push(Math.hypot(...axes[2]))};
    const beams=()=>rallyView.beams(g,renderer,()=>[0,0,0],(_,make)=>make());
    beams();rally.lights(g);beams();
    expect(lengths[1]).toBeGreaterThan(lengths[0]);
  }
});

function drive(route,model,level,driver){
  const g=rally.start(route,model,level),q=g.rally;
  let calls=0,last=-Infinity;
  while(!g.done && g.clock<150){
    const input=driver?rallyDriver(g):{gas:true};
    if(!!input.high!==q.high)rally.lights(g);
    ticks(g,6,input);
    if(q.index!==calls){
      expect(q.index).toBe(++calls);
      expect(q.call.key).toBe(q.notes[calls-1].key);
      expect(q.call.start-last).toBeGreaterThan(2);
      last=q.call.start;
      const range=q.note.s-g.cars[0].s;
      expect(range).toBeLessThanOrEqual(rally.lead);
      expect(range).toBeGreaterThan(rally.lead-4);
    }
    g.events.length=0;
  }
  expect(calls).toBe(q.notes.length);
  expect(q.notes.at(-1).key).toBe('homeStraight');
  expect(g.done).toBe(true);
  expect(q.splits).toHaveLength(3);
  return q;
}

test('all 27 combinations reward steering and braking, with repeatable splits and separate records',()=>{
  const keys=new Set();
  for(let r=0;r<3;r++)for(let m=0;m<3;m++)for(let l=0;l<3;l++){
    keys.add(rally.key(r,m,l));
    const q=drive(r,m,l,true);
    expect(q.hits).toBe(0);
    expect(rally.medal(q)).toBe('Gold');
    expect(drive(r,m,l,true).splits).toEqual(q.splits);
    expect(rally.medal(drive(r,m,l,false))).not.toBe('Gold');
  }
  expect(keys.size).toBe(27);
});
