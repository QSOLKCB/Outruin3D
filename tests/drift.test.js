import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/drift.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/road.js';
import '../src/drift-view.js';
import {driftDriver} from './drift-driver.js';

const {step,drift,STEP}=Ruin;
function ticks(g,n,input){
  for(let i=0;i<n;i++)step(g,input);
}
function drive(g,control,until=()=>g.done){
  for(let i=0;i<2400 && !until();i++)ticks(g,6,control(g));
  expect(until()).toBe(true);
  return g.drift;
}

test('the start interlock, weapons and depots are independent of drift inputs',()=>{
  const g=drift.start(),p=g.cars[0],input={gas:true,handbrake:true,steer:1,boost:true,fire:true,rocket:true,ordnance:2};
  expect(g.cars).toHaveLength(1);
  expect(Ruin.depot.enter(g)).toBeNull();
  ticks(g,300,input);
  expect([p.s,p.v,g.drift.yaw]).toEqual([0,0,0]);
  ticks(g,140,input);
  expect(p.v).toBeGreaterThan(0);
  expect([p.heat,p.boost,p.slot,p.rockets]).toEqual([0,0,0,4]);
  expect([...g.items,...g.shots,...g.gates]).toHaveLength(0);
  p.s=g.end*.41;
  expect(Ruin.depot.enter(g)).toBeNull();
});

test('signed slip measures the body against travel even on a sloping centre line',()=>{
  const r=drift.profile(2),p={s:r.corners[1].a,v:45,vx:0};
  expect(Math.abs(Ruin.tangent(r,p.s))).toBeGreaterThan(.3);
  expect(drift.slip(r,p,-Math.PI/6)).toBeCloseTo(-30);
  p.vx=9;
  expect(drift.slip(r,p,0)).toBeLessThan(-7);
  p.v=0;
  expect(drift.slip(r,p,1)).toBe(0);
  expect(Ruin.grip(-12,14,1.2,1.4,.24)).toBeLessThan(Ruin.grip(-12,14,1.2,1.4));
});

test('only correctly signed 10–48 degree slides above the speed floor pay, peaking at 32',()=>{
  const rate=drift.rate;
  for(const angle of [-32,0,9.99,48.01,90])expect(rate(angle,60)).toBe(0);
  expect(rate(32,17.99)).toBe(0);
  expect(rate(32,47)).toBe(13);
  for(const angle of [10,31,33,48]){
    expect(rate(angle,47)).toBeLessThan(rate(32,47));
    expect(rate(angle,47)).toBeGreaterThan(0);
  }
  expect(rate(32,60)).toBeGreaterThan(rate(32,35));
  const g=drift.start(),q=g.drift,p=g.cars[0];
  g.clock=0;p.s=q.corner.a-.2;p.v=48;q.yaw=Math.PI/6;
  step(g,{gas:true});
  expect(q.distance).toBeCloseTo(p.s-q.corner.a,8);
  expect(q.pending).toBeCloseTo(q.distance*rate(q.angle,p.v),8);
  const points=q.pending;
  q.yaw=-Math.PI/6;ticks(g,10,{gas:true});
  expect(q.pending).toBe(points);
  p.s=q.corner.b;q.yaw=Math.PI/6;
  step(g,{gas:true});
  expect(q.pending).toBe(points);
  p.s=q.corner.exit-.1;step(g);
  expect([q.index,q.score,q.streak,q.pending]).toEqual([1,0,0,0]);
});

test('waiting, holding a lever at rest and a throttle-only run cannot farm points',()=>{
  const g=drift.start(),p=g.cars[0],q=g.drift;
  p.s=q.corner.apex;
  ticks(g,2500,{handbrake:true,steer:1});
  expect([p.s,q.pending,q.distance,q.score,q.spins]).toEqual([q.corner.apex,0,0,0,0]);
  for(let r=0;r<3;r++){
    const idle=drive(drift.start(r),()=>({gas:true}));
    expect([idle.score,idle.drifts,idle.best]).toEqual([0,0,0]);
  }
});

test('a qualified drift banks once. Only the centred, settled car receives the scaled exit bonus',()=>{
  for(const change of ['clean','wide','yaw','lateral','lever','slow']){
    const g=drift.start(),q=g.drift,p=g.cars[0];
    const run=driftDriver();
    drive(g,run,()=>q.index===1 && q.qualified);
    const n=q.corner;
    drive(g,run,()=>p.s>=n.b);
    expect(q.score).toBe(q.history[0].points);
    const base=Math.round(q.pending*2),first=q.score;
    // Cross the timing line with identical earned points and vary only the exit.
    p.s=n.exit-.04;p.x=change==='wide'?q.rule.exit+.1:0;
    p.v=change==='slow'?17:45;p.vx=change==='lateral'?5:0;
    q.yaw=change==='yaw'?.25:0;
    step(g,{gas:true,handbrake:change==='lever'});
    const bonus=change==='clean'?1000:0;
    expect(q.history[1].bonus).toBe(bonus);
    expect(q.score).toBe(first+base+bonus);
    expect(q.streak).toBe(2);
    ticks(g,10,{gas:true});
    expect(q.score).toBe(first+base+bonus);
  }
});

test('link countdown expires between bends and locks when the next drift qualifies',()=>{
  const g=drift.start(),q=g.drift,run=driftDriver();
  drive(g,run,()=>q.index===1);
  expect(drift.multiplier(q)).toBe(2);
  q.chainTime=STEP/2;step(g,{gas:true});
  expect([q.streak,q.chainTime,q.best]).toEqual([0,0,1]);
  drive(g,run,()=>q.index===2 && q.qualified);
  const time=q.chainTime;
  ticks(g,12,{gas:true});
  expect(q.chainTime).toBe(time);
  drive(g,run,()=>q.index===3);
  expect(q.history.map(a=>a.factor)).toEqual([1,1,2]);
  drive(g,()=>({gas:true}),()=>q.index===4);
  expect([q.streak,q.history[3].points]).toEqual([0,0]);
});

test('leaving the lane, stopping or over-rotating forfeits this bend without losing banked points',()=>{
  for(const fault of ['line','stop','spin']){
    const g=drift.start(),p=g.cars[0],q=g.drift;
    drive(g,driftDriver(),()=>q.index===1 && q.qualified);
    const score=q.score;
    expect(q.pending).toBeGreaterThan(0);
    if(fault==='line')p.x=8.5;
    if(fault==='stop')p.v=0;
    if(fault==='spin'){
      ticks(g,90,{gas:true,steer:-1,handbrake:true});
      expect(q.spins).toBe(1);
      expect(q.spin).toBeGreaterThan(0);
    }else step(g);
    expect([q.streak,q.pending,q.qualified,q.spoiled]).toEqual([0,0,false,true]);
    drive(g,()=>({gas:true}),()=>q.index===2);
    expect(q.score).toBe(score);
    expect(q.spin).toBe(0);
    expect(q.history[1].points).toBe(0);
  }
});

test('marked zones and exit widths follow the bends on both rendering paths',()=>{
  for(let r=0;r<3;r++){
    const profile=drift.profile(r,r);
    expect(profile.corners.length).toBe(8+2*r);
    let previous;
    for(const n of profile.corners){
      expect(Math.sign(Ruin.bend(profile,n.apex))).toBe(n.side);
      expect(n.side).not.toBe(previous?.side);
      expect(n.a).toBeGreaterThan(previous?.exit||0);
      expect(n.exit).toBeLessThan(profile.end);
      previous=n;
    }
    const n=profile.corners[1];
    for(const low of [false,true]){
      for(const [s,width,colour] of [[n.a,8.1,0xff2364],[n.exit,drift.rules[r].exit,0x30ffd1]]){
        const geo=Ruin.road(profile,r,Math.floor(s/96),low);
        expect(geo.every(Number.isFinite)).toBe(true);
        const edges=new Set();
        for(let i=0;i<geo.length;i+=10){
          if(geo[i+2]!==s || geo[i+9]!==3 || !Ruin.rgb(colour).every((v,j)=>Math.abs(v-geo[i+j+6])<1e-5))continue;
          const x=geo[i]-Ruin.centre(profile,s);
          if(Math.abs(Math.abs(x)-width)<.001)edges.add(Math.sign(x));
        }
        expect(edges.size).toBe(2);
      }
    }
    expect(Ruin.driftView.kit(r).every(Number.isFinite)).toBe(true);
  }
});

test('normal digital inputs can link every bend and reach Gold in all 27 combinations',()=>{
  const keys=new Set();
  for(let route=0;route<3;route++)for(let model=0;model<3;model++)for(let level=0;level<3;level++){
    const g=drift.start(route,model,level),control=driftDriver();
    keys.add(drift.key(route,model,level));
    let maxTrail=0;
    const q=drive(g,g=>{
      maxTrail=Math.max(maxTrail,g.drift.trail.length);
      return control(g);
    });
    expect(maxTrail).toBeGreaterThan(2);
    expect(maxTrail).toBeLessThan(37);
    expect(q.history.map(a=>a.factor)).toEqual(g.r.corners.map((_,i)=>Math.min(5,i+1)));
    expect(q.best).toBe(g.r.corners.length);
    expect(q.score).toBe(q.history.reduce((sum,a)=>sum+a.points,0));
    expect(q.bonus).toBe(q.history.reduce((sum,a)=>sum+a.bonus,0));
    expect(q.clean).toBeGreaterThan(0);
    expect(q.spins).toBe(0);
    expect(drift.grade(q)).toBe('Gold');
    const score=q.score;
    ticks(g,120,{gas:true,steer:1,handbrake:true});
    expect(q.score).toBe(score);
    if(route===model && level===1){
      const retry=drive(drift.start(route,model,level),driftDriver());
      expect(retry.history).toEqual(q.history);
    }
  }
  expect(keys.size).toBe(27);
});
