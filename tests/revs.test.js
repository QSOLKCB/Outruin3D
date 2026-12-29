import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/flag-run.js';
import '../src/drift.js';
import '../src/rally.js';
import '../src/courier.js';
import '../src/pursuit.js';
import '../src/render.js';
import '../src/road.js';
import '../src/synth.js';
import '../src/score.js';
import '../src/radio-lines.js';
import '../src/radio.js';
import '../src/bank.js';
import '../src/revs.js';
import {slalom} from './flag-driver.js';

const {revs}=Ruin;
function hold(a,g,gas,ticks=120){
  while(ticks--)revs.motor(a,g,gas);
  return a;
}

test('steady speed separates throttle from pitch and blocking cuts power',()=>{
  for(let model=0;model<3;model++){
    const g=Ruin.create(0,model),p=g.cars[0],a=revs.create();
    p.v=42;
    hold(a,g,0,240);
    const rate=a.rate;
    for(const pedal of [.4,1,0,1]){
      const before=a.throttle;
      revs.motor(a,g,pedal);
      expect(a.throttle).toBeCloseTo(pedal+(before-pedal)*Math.exp(-Ruin.STEP/(pedal>before?.055:.038)),12);
      hold(a,g,pedal,240);
      expect(a.rate).toBeCloseTo(rate,8);
      expect(a.load).toBeCloseTo(pedal,7);
    }
    for(const key of ['braking','jam','down']){
      p[key]=true;
      hold(a,g,true,240);
      expect(a.throttle).toBeLessThan(.001);
      if(key==='down')expect(a.pull+a.idle).toBe(0);
      p[key]=false;
    }
    p.nitro=true;
    expect(hold(a,g,false).rate).toBeGreaterThan(rate+.5);
    const courier=Ruin.courier.start();
    courier.courier.handoff=.3;
    expect(hold(a,courier,true).load).toBeLessThan(.001);
  }
});

test('upshifts unload the engine once and hold the new gear across a noisy threshold',()=>{
  for(let model=0;model<3;model++){
    const g=Ruin.create(0,model),p=g.cars[0],a=revs.create();
    for(let gear=1;gear<=5;gear++){
      p.v=gear*15-.05;
      hold(a,g,true);
      expect(a.gear).toBe(gear);
      const before=a.load;
      for(let i=0;i<120;i++){
        p.v=gear*15+(i%2?-.05:.05);
        const rate=a.rate;
        revs.motor(a,g,true);
        if(i===0)expect(a.load).toBeLessThan(before);
        if(a.gear!==gear+1 || a.shift!==Math.max(0,12-i) || Math.abs(a.rate-rate)>.16)
          throw Error('Repeated shift or rate jump at '+i);
      }
      p.v=gear*15-2.5;
      expect(revs.motor(a,g,false).gear).toBe(gear+1);
      p.v-=.001;
      expect(revs.motor(a,g,false).gear).toBe(gear);
    }
  }
});

test('rolling spray, loose wheels, drifting, wind and room sends use separate signals',()=>{
  const g=Ruin.create(2),p=g.cars[0],a=revs.create();
  Object.assign(p,{slip:1,braking:true,vx:12});
  revs.motor(a,g,0);
  expect(a.tyres+a.gravel+a.spray+a.wind).toBe(0);
  p.v=55;
  revs.motor(a,g,0);
  const {tyres,spray,wind,near}=a;
  expect(Math.min(tyres,spray,wind)).toBeGreaterThan(0);
  p.rough=.5;
  revs.motor(a,g,0);
  expect(a.gravel).toBeGreaterThan(0);
  expect(a.spray).toBeCloseTo(spray/2);
  expect(a.tyres).toBeLessThan(tyres);
  expect(a.wind).toBe(wind);
  const d=Ruin.drift.start();
  Object.assign(d.cars[0],{v:55,tyreNoise:.67});
  expect(revs.motor(a,d,false).slip).toBe(.67);
  const r=Ruin.rally.start(1);
  Object.assign(r.cars[0],{v:55,x:4.45,s:480});
  revs.motor(a,r,true);
  expect(a.near).toBeLessThan(near);
  expect(a.spray+a.gravel).toBe(0);
  r.cars[0].x+=.01;
  expect(revs.motor(a,r,true).gravel).toBeGreaterThan(0);
  const bay=Ruin.create(1);
  bay.cars[0].v=55;
  for(const [s,f] of [[0,0],[336,.5],[384,1],[864,1],[960,0],[1728,1]]){
    bay.cars[0].s=s;
    revs.motor(a,bay,false);
    expect(a.wind).toBeCloseTo(wind*(1+.32*f),10);
    expect(a.near).toBeCloseTo(.055+.095*f,10);
  }
});

test('the adaptive layer holds a short event across paints and settles without retriggering',()=>{
  const g=Ruin.create(),a=revs.create();
  g.cars[0].heat=1;
  const peak=revs.tick(a,g,false).drive;
  g.cars[0].heat=0;
  for(let i=0;i<18;i++)expect(revs.tick(a,g,false).drive).toBe(peak);
  expect(revs.tick(a,g,false).drive).toBeLessThan(peak);
  for(let i=0;i<480;i++)revs.tick(a,g,false);
  expect(a.drive).toBeLessThan(.00001);
  g.raid={damage:0,recoil:.3,p:{hp:100}};
  expect(revs.tick(a,g,false).drive).toBeGreaterThan(.10);
});

test('Mesa Slalom control replay survives JSON, frame grouping and changes no race state',()=>{
  const tape=[];
  function run(batch,commands){
    const g=Ruin.flagRun.start(0),a=revs.create(),points=[];
    let tick=0,input;
    while(!g.done){
      for(let i=0;i<batch&&!g.done;i++){
        if(tick%6===0){
          input=commands?commands[tick/6]:slalom(g);
          if(!commands)tape.push(input);
        }
        Ruin.step(g,input);
        revs.tick(a,g,input.gas);
        points.push([a.rate,a.pull,a.slip,a.drive,a.gear]);
        tick++;
      }
      if(tick>9000)throw Error('Run did not finish');
    }
    return {g,points};
  }
  const {g,points}=run(1);
  const replay=JSON.parse(JSON.stringify(tape));
  for(const batch of [2,4,30])expect(run(batch,replay).points).toEqual(points);
  const silent=Ruin.flagRun.start(0);
  for(let i=0;i<points.length;i++)Ruin.step(silent,replay[Math.floor(i/6)]);
  expect(JSON.stringify(g)).toBe(JSON.stringify(silent));
  expect([g.cleared,g.missed,g.trial.hits]).toEqual([18,0,0]);
});

test('continuous export uses absolute stereo frames and leaves each original recipe untouched',()=>{
  expect(revs.frames).toBe(400);
  for(let i=0;i<3;i++){
    const idle=JSON.stringify(Ruin.bank.recipe('idle'+i));
    const recipe=revs.recipe(i),trace=revs.example(i),sound=recipe.cues[0].sound;
    expect(sound.drive.mode).toBe('continuous');
    expect(trace.length*400).toBe(384000);
    expect(sound.drive.points.length).toBeLessThanOrEqual(512);
    let last=-1;
    for(const {frame,throttle,load} of sound.drive.points){
      if(frame%800 || frame<=last || frame>=384000 || throttle<0 || throttle>100 || load<0 || load>100)
        throw Error('Invalid motor point at '+frame);
      const control=trace[frame/400];
      if(throttle!==Math.round(25*(control.rate-1)) || load!==Math.round(100*control.load))
        throw Error('Mismatched control at '+frame);
      last=frame;
    }
    expect(revs.recipe(i)).toEqual(recipe);
    expect(JSON.stringify(Ruin.bank.recipe('idle'+i))).toBe(idle);
  }
});
