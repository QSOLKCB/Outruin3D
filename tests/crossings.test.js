import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/flag-run.js';
import '../src/pursuit.js';
const {step,STEP,flagRun,create}=Ruin;

test('decimal gate edges are inclusive on both sides, a nanometre outside misses',()=>{
  for(let r=0;r<3;r++)for(const gate of flagRun.layout(r).flags){
    for(const d of [-1,1])for(const extra of [0,1e-9]){
      const g=flagRun.start(r),p=g.cars[0];
      g.clock=1;g.trial.flags=[{...gate}];g.trial.obstacles=[];
      // Exactly at the nose plane, stationary, so no curvature acceleration.
      p.s=gate.s-2.4;p.x=gate.x+d*(gate.half-1.15+extra);
      step(g);
      expect(!!g.trial.flags[0].missed).toBe(extra>0);
    }
  }
});

test('wall or tyre contact one tick before, on and after rear clearance scores once',()=>{
  for(const kind of ['wall','tyres'])for(const offset of [-1,0,1]){
    const g=flagRun.start(0),p=g.cars[0],f=g.trial;
    g.clock=8;g.r.bend=0;
    const line=f.flags[0].s+2.4;
    p.s=line-1.3;p.v=66;
    f.obstacles=[{kind,x:0,s:line+offset*66*STEP-.1+3,half:2,depth:.6}];
    let hit,split;
    for(let n=1;n<=40;n++){
      const s=p.s,t=g.clock;
      step(g,{gas:true});
      if(f.hits&&!hit)hit=n;
      if(f.cursor&&!split){
        split=n;
        expect(f.splits[0]).toBeCloseTo(t+(line-s)*STEP/(p.s-s),10);
      }
    }
    expect(hit-split).toBe(offset);
    expect([f.hits,f.cursor,g.missed]).toEqual([1,1,0]);
    expect(flagRun.start(0).trial.hits).toBe(0);
  }
});

function solo(){
  const g=create();
  g.cars.length=1;g.clock=12;g.gates=[];g.items=[];g.r={...g.r,bend:0};
  return g;
}

test('1,000 independent straight crossings use the line, not end-of-tick x or impact speed',()=>{
  const roll=Ruin.random(614);
  let caught=0;
  for(let i=0;i<1000;i++){
    const g=solo(),p=g.cars[0],side=i%2?1:-1;
    const x=p.x=side*(2+roll()*.08-.04);
    p.v=40+roll()*26;p.vx=side*(roll()*18-9);
    const s=p.s=g.end-roll()*.25;
    g.gates=[{s:g.end,x:0,half:3.1}];
    g.items=[{s:g.end,x:2*side,type:'barrier'}];
    step(g,{gas:true,brake:i%3===0,boost:i%3===1});
    const fraction=(g.end-s)/(p.s-s);
    const at=x*(1-fraction)+p.x*fraction;
    expect(g.missed).toBe(Number(Math.abs(at)>2));
    expect(p.finished).toBeCloseTo(12+fraction/120,10);
    const faulty=g.clock-(p.s-g.end)/p.v;
    if(Math.abs(faulty-p.finished)>1e-6)caught++;
  }
  expect(caught).toBeGreaterThan(990);
});

test('projectile enters the side before crossing centre and selects earliest of two cars',()=>{
  for(const miss of [false,true]){
    const g=solo(),p=g.cars[0];
    g.shots=[{kind:'bolt',owner:1,s:-2,x:p.x+(miss?1.361:1.35),v:295,vx:24,life:1}];
    step(g);
    expect(p.hp).toBe(p.spec.hp-(miss?0:g.rules.damage));
  }
  const g=create(),[p,far,near]=g.cars;
  g.clock=1;g.cars.length=3;
  Object.assign(far,{s:10,x:1});Object.assign(near,{s:9,x:-1});
  g.shots=[{kind:'gun',owner:p.id,s:6,x:0,v:295,vx:0,life:1}];
  step(g);
  expect(far.hp).toBe(far.spec.hp);
  expect(near.hp).toBeLessThan(near.spec.hp);
});

test('simultaneous outside merges open a van-length gap on either side',()=>{
  for(const index of [0,1])for(let a=0;a<4;a++)for(let b=0;b<4;b++){
    if(a===b)continue;
    const g=Ruin.pursuit.start(0,1,index),q=g.pursuit;
    g.cars[0].s=600;g.cars[1].s=1090;g.clock=0;q.spawn=999;
    q.traffic=[a,b].map(lane=>({s:q.blocks[0].s-148,x:-6+4*lane,lane,v:44-4*lane,van:true}));
    let gap=Infinity;
    for(let i=0;i<600;i++){
      step(g);
      const [front,back]=q.traffic;
      if(Math.abs(front.x-back.x)<2.1)gap=Math.min(gap,front.s-back.s);
    }
    expect(gap).toBeGreaterThanOrEqual(5.05);
    expect(Number.isFinite(gap)).toBe(true);
    expect(q.crashes).toBe(0);
  }
});

test('steering stays bounded after non-finite and rapidly opposing requests',()=>{
  const g=solo(),p=g.cars[0];
  for(const v of [0,85]){
    p.v=v;
    for(let i=0;i<240;i++){
      step(g,{gas:true,steer:[NaN,Infinity,-Infinity,1,-1,0][i%6],brake:i%4===0,boost:i%2===0});
      expect(Math.abs(p.steer)).toBeLessThanOrEqual(1);
      expect(Number.isFinite(p.v+p.x+p.vx)).toBe(true);
    }
  }
});
