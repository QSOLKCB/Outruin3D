import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/relay.js';
import '../src/raid.js';
import '../src/render.js';
import '../src/relay-view.js';
import {relayDriver} from './relay-driver.js';

const {step,STEP,relay,depot,relayView}=Ruin;
function ticks(g,n,input={}){
  for(let i=0;i<n;i++)step(g,input);
}
function run(level=1){
  const g=relay.start(0,0,level);
  g.clock=0;
  return g;
}
function finish(g,driver=relayDriver){
  while(!g.done && g.clock<130){
    ticks(g,6,driver(g));
    g.events.length=0;
  }
  const q=g.relay;
  expect(g.done).toBe(true);
  return [q.phase,q.score,q.passes,q.clean,q.longest,q.hits,q.remaining,q.earned,q.spent];
}
function clear(g,c=g.relay.target){
  const p=g.cars[0];
  p.s=c.s+relay.contact-.005;p.x=c.x>0?-4:4;p.v=p.spec.max;
  step(g,{gas:true});
}

test('a seeded rolling convoy freezes at countdown with no weapons, cargo, refills or raid',()=>{
  const g=relay.start(),q=g.relay,p=g.cars[0],time=q.remaining;
  const input={gas:true,boost:true,fire:true,rocket:true,ordnance:2};
  expect(g.cars).toHaveLength(11);
  expect(g.cars.every(c=>c.solo && c.v===q.pace)).toBe(true);
  expect(depot.enter(g)).toBeNull();
  ticks(g,300,input);
  expect([p.s,p.boost,q.target.s,q.remaining]).toEqual([0,0,34,time]);
  ticks(g,120,input);
  expect([p.slot,p.heat,p.rockets]).toEqual([0,0,4]);
  expect([...g.shots,...g.items,...g.gates]).toHaveLength(0);
  p.s=g.end*.4;
  expect(depot.available(g)).toBe(false);
  expect(depot.enter(g)).toBeNull();
});

test('the tow envelope rejects the flanks, bumper overlap and distant cars',()=>{
  const {strength,width,contact,range}=relay;
  expect(strength(contact,0)).toBe(1);
  expect(strength(contact-.01,0)).toBe(0);
  expect(strength(range+.01,0)).toBe(0);
  expect(strength(range,0)).toBeLessThan(strength(20,0));
  expect(strength(20,width(20))).toBeGreaterThan(0);
  expect(strength(20,-width(20)-.01)).toBe(0);
  expect(strength(20,1.5)).toBe(strength(20,-1.5));
  expect(strength(20,1.5)).toBeLessThan(strength(20,0));
});

test('drafting needs throttle and speed, and fuel cannot be earned during boost or braking',()=>{
  for(const setting of ['coasting','braking','flank','distant','slow']){
    const g=run(),p=g.cars[0];
    if(setting==='slow')p.v=8;
    if(setting==='flank')p.x=6;
    if(setting==='distant')g.cars[1].s=70;
    ticks(g,45,{gas:setting!=='coasting',brake:setting==='braking'});
    expect(p.boost).toBe(0);
    expect(g.relay.earned).toBe(0);
  }
  const g=run(),p=g.cars[0],q=g.relay;
  ticks(g,120,{gas:true});
  expect(g.draft).toBe(true);
  expect(relay.signal(g)).toBe(1);
  expect(q.rate).toBeGreaterThan(.25);
  expect(p.boost).toBeGreaterThan(relay.minimum);
  const charge=p.boost;
  ticks(g,40,{gas:true,boost:true});
  expect(p.nitro).toBe(true);
  expect(q.rate).toBe(0);
  expect(q.earned).toBe(charge);
  expect(p.boost).toBeCloseTo(charge-q.spent,10);
  expect(p.v).toBeGreaterThan(p.spec.max);
  const left=p.boost;
  step(g,{boost:true,gas:true,brake:true});
  expect(p.nitro).toBe(false);
  expect(p.boost).toBe(left);
});

test('a pass counts only after full clearance, cannot be farmed and chains to a capped multiplier',()=>{
  const g=run(),q=g.relay,p=g.cars[0],c=q.target;
  p.x=4;p.s=c.s+1;
  step(g,{gas:true});
  expect(q.passes).toBe(0);
  expect(relay.advice(g)).toBe('Stay clear');
  clear(g);
  expect([q.passes,q.clean,q.chain,q.score,q.target.id]).toEqual([1,1,1,100,2]);
  p.s=c.s-6;
  step(g);
  expect(q.target).toBe(c);
  clear(g);
  expect([q.passes,q.chain,q.score]).toEqual([1,1,100]);
  for(let i=0;i<5;i++)clear(g);
  expect([q.chain,q.score,q.longest]).toEqual([6,2000,6]);
  expect(p.boost).toBe(0);
});

test('expiring a link resets the chain and keeps the previous points',()=>{
  const g=run(),q=g.relay;
  clear(g);
  q.left=STEP;
  step(g);
  expect(q.chain).toBe(0);
  clear(g);
  expect([q.clean,q.chain,q.score]).toEqual([2,1,200]);
  expect(run(0).relay.window).toBeGreaterThan(run(2).relay.window);
});

test('a rear impact costs speed and forfeits that car’s bonus, a rail strike breaks the next chain',()=>{
  const g=run(),q=g.relay,p=g.cars[0];
  clear(g);
  const t=q.target;
  Object.assign(p,{x:t.x,s:t.s-relay.contact-.01,v:p.spec.max+10});
  step(g,{gas:true});
  expect(q.hits).toBe(1);
  expect(p.v).toBeLessThan(q.pace);
  expect(q.chain).toBe(0);
  expect(q.score).toBe(100);
  clear(g);clear(g);
  expect([q.passes,q.clean,q.chain,q.score]).toEqual([3,2,1,200]);
  Object.assign(p,{x:9.14,vx:6});
  step(g,{steer:1});
  expect([q.hits,q.chain]).toEqual([2,0]);
});

test('a slower player can lose position without the convoy pushing them forward',()=>{
  const g=run(),p=g.cars[0],c=g.relay.target;
  clear(g);
  p.x=c.x;p.s=c.s+16;p.v=0;
  const here=p.s;
  ticks(g,60,{brake:true});
  expect(p.s).toBe(here);
  expect(c.s).toBeGreaterThan(here);
  expect(g.relay.target).toBe(c);
  expect(g.relay.passes).toBe(1);
  expect(g.relay.hits).toBe(0);
});

test('the last clearance must beat the flag, including inside a partial final tick',()=>{
  for(const excess of [-.001,0,.001]){
    const g=run(),p=g.cars[0],q=g.relay,dt=STEP/2;
    while(q.target!==q.leader)clear(g);
    q.remaining=dt;
    const c=q.leader;
    // Full throttle holds maximum speed. Set the gap for a tie or 1 mm either side.
    c.s=g.end-q.pace*dt;p.v=p.spec.max;p.x=c.x>0?-4:4;
    p.s=g.end+relay.contact-p.v*dt+excess;
    step(g,{gas:true});
    expect(q.phase).toBe(excess>0?'won':'lost');
    expect(c.passed).toBe(excess>0);
  }
});

test('the leader sets the deadline, and ordinary throttle without boost loses',()=>{
  for(let level=0;level<3;level++){
    const g=relay.start(0,2,level),q=g.relay;
    const result=finish(g,g=>({...relayDriver(g),boost:false}));
    expect(result[0]).toBe('lost');
    expect(q.spent).toBe(0);
    expect(q.leader.s).toBeCloseTo(g.end,6);
    expect(q.remaining).toBeCloseTo(0,8);
    const clock=g.clock;
    ticks(g,120,{gas:true,boost:true});
    expect(g.clock).toBe(clock);
  }
});

test('all 27 combinations win repeatably using only 20 Hz steering, throttle and earned boost',()=>{
  const keys=new Set();
  for(let r=0;r<3;r++)for(let m=0;m<3;m++)for(let level=0;level<3;level++){
    const g=relay.start(r,m,level),q=g.relay;
    keys.add(relay.key(r,m,level));
    const result=finish(g);
    expect(q.phase).toBe('won');
    expect(q.passes).toBe(q.count);
    expect(q.longest).toBeGreaterThan(1);
    expect(q.spent).toBeGreaterThan(0);
    expect(q.earned-q.spent).toBeCloseTo(g.cars[0].boost,8);
    expect(finish(relay.start(r,m,level))).toEqual(result);
  }
  expect(keys.size).toBe(27);
});

test('ribbons follow the charging envelope and use finite geometry on both paths',()=>{
  for(const low of [false,true]){
    for(let state=0;state<4;state++){
      expect(relayView.marker(state).every(Number.isFinite)).toBe(true);
      for(const pulse of [false,true]){
        const strip=relayView.ribbon(state,pulse,low);
        expect(strip.every(Number.isFinite)).toBe(true);
        expect(strip[9]).toBe(low?6:18);
      }
    }
    for(let route=0;route<3;route++){
      const g=relay.start(route),q=g.relay,segments=[];
      const renderer={low,draw(data,at,basis){
        if(!basis)return;
        expect([...at,...basis.flat()].every(Number.isFinite)).toBe(true);
        expect(basis[0][0]).toBeCloseTo(relay.width(q.target.s-at[2]),7);
        segments.push(at[2]+basis[2][2]);
      }};
      relayView.draw(g,renderer,(x,s,y)=>[x,y,s],(_,make)=>make(),()=>{},low);
      expect(segments.at(-1)).toBeCloseTo(q.target.s-relay.contact,7);
    }
  }
});
