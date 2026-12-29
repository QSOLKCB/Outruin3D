import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/pursuit.js';
import '../src/render.js';
import '../src/road.js';
import '../src/airwatch.js';
import '../src/radio-lines.js';
import '../src/radio.js';
import '../src/synth.js';
import '../vendor/demolab.js';
import '../src/score.js';
import '../src/bank.js';
import '../src/revs.js';
import '../src/audio.js';
import {pilot} from './patrol-driver.js';

const {pursuit,airwatch,radio,step,STEP}=Ruin;

function approach(index=0,x=0){
  const g=pursuit.start(0,1,index),[p,t]=g.cars,q=g.pursuit;
  g.clock=12;q.spawn=999;q.traffic=[];
  Object.assign(p,{s:q.blocks[0].s-2.6,v:82,x});
  t.s=p.s+315;
  return g;
}

test('each opening uses the swept nose and full car width, with one result per crossing',()=>{
  for(const side of [-1,1])for(const x of [-7,0,1.1,1.3,4]){
    const g=approach(side===1?1:0,side*x),p=g.cars[0],q=g.pursuit,b=q.blocks[0];
    q.chain=3;
    step(g,{gas:true});
    const clear=x>1.2;
    expect(b.side).toBe(side);
    expect(b.result).toBe(clear?'clear':'hit');
    expect(q.call.key).toBe(side>0?'right':'left');
    expect(p.v>65).toBe(clear);
    for(let i=0;i<42;i++)step(g,{gas:true});
    expect([p.hp,q.chain,q.score]).toEqual(clear?[100,3,350]:[92,0,0]);
    expect(g.events.filter(e=>e.type===(clear?'clear':'impact'))).toHaveLength(1);
  }
});

test('a barrier can end the shift and retry restores the exact case entry',()=>{
  const g=approach(),q=g.pursuit;
  g.cars[0].hp=8;
  step(g,{gas:true});
  expect([q.phase,g.done]).toEqual(['lost',true]);
  const reset=pursuit.retry(g);
  expect(reset.pursuit.blocks).toEqual(pursuit.start().pursuit.blocks);
  expect([reset.pursuit.call,reset.pursuit.units.length,reset.cars[0].hp]).toEqual([null,1,100]);
});

test('relief car enters from behind and reduces the getaway pace within range',()=>{
  const g=approach(0,-3),[p,t]=g.cars,q=g.pursuit;
  step(g);p.s=q.blocks[0].s+245;t.s=p.s+245;
  step(g,{gas:true});
  const relief=q.units[1];
  expect(relief.s).toBeLessThan(p.s);
  expect(relief.side).toBe(-q.units[0].side);
  q.phase='contact';t.s=p.s+25;t.v=q.file.speed;
  relief.s=t.s;
  step(g,{gas:true});
  expect(q.boxed).toBe(true);
  expect(t.v).toBeLessThan(q.file.speed);
  relief.s=p.s-90;
  step(g,{gas:true});
  expect(q.boxed).toBe(false);
  expect(g.cars.length).toBe(2);
  expect(q.hits).toBe(0);
});

test('scripted calls, moving units and openings repeat on retry without audio or drawing',()=>{
  function tape(g){
    const q=g.pursuit,tape=[];
    let last;
    while(!g.done && g.clock<150){
      const input=pilot(g);
      for(let i=0;i<6;i++)step(g,input);
      if(q.call&&q.call!==last){
        last=q.call;
        expect(Ruin.radioLines[last.key]).toBeDefined();
        tape.push([last.key,last.start,q.units.at(-1).s]);
      }
      g.events.length=0;
    }
    expect(q.phase).toBe('cleared');
    expect(q.blocks.map(b=>b.result)).toEqual(['clear','clear']);
    expect(q.blocks[0].side).toBe(-q.blocks[1].side);
    expect(tape.map(t=>t[0])).toEqual(expect.arrayContaining(['roll','air','left','visual','right2','stop']));
    return tape;
  }
  const g=pursuit.start();
  const a=tape(g);
  expect(tape(pursuit.retry(g))).toEqual(a);
  expect(Ruin.create(0).pursuit).toBeUndefined();
});

test('searchlight meets the road or marked target and both rotor frames stay finite',()=>{
  for(let i=0;i<5;i++){
    const g=pursuit.start(0,1,i),[p,t]=g.cars;
    for(let j=0;j<200;j++){
      g.clock=j*.4;p.s=j*33;t.s=p.s+18;t.x=4*Math.sin(j);
      g.pursuit.blocks[0].result='clear';
      const a=airwatch.flight(g,false);
      const hit=Ruin.add(a.origin,a.shaft[2]);
      if(Math.hypot(...Ruin.sub(hit,a.spot))>1e-8 ||
        Math.abs(hit[0]-Ruin.centre(g.r,t.s)-t.x)>1e-8 ||
        Math.abs(hit[1]-Ruin.height(g.r,t.s))>1e-8 ||
        ![...hit,...a.rotor,...a.tail,...a.lens.flat()].every(Number.isFinite))throw Error('Searchlight drift');
    }
  }
  for(const geo of [airwatch.helicopter(),airwatch.lamp(),airwatch.pool(),airwatch.cone(),
    ...[false,true].flatMap(v=>[airwatch.shaft(v),airwatch.rotor(v)]),
    ...[-1,1].flatMap(d=>[airwatch.arrow(d),airwatch.barricade(d)])]){
    expect(geo.length%30).toBe(0);
    expect(geo.length).toBeGreaterThan(0);
    expect(geo.every(Number.isFinite)).toBe(true);
  }
});

test('each caption selects its intended Demolab voice and fits its simulation slot',async()=>{
  const render=await Ruin.synth.open(Ruin.demolab),cast=new Set();
  expect(Object.keys(Ruin.radioLines)).toHaveLength(41);
  for(const [key,[name,caption]] of Object.entries(Ruin.radioLines)){
    const sound=radio.voice(key);
    expect(sound.text).toBe(caption);
    cast.add(sound.pitch);
    const recipe=Ruin.bank.recipe('radio/'+key);
    const {receipt,wav}=render(recipe);
    expect(receipt.frames/receipt.rate).toBeLessThan(name==='Co-driver'?2:2.5);
    expect(receipt.peak).toBeGreaterThan(12000);
    const frozen=render(recipe,'freeze');
    expect(frozen.cues[0].sound.phones.length).toBeGreaterThan(0);
    expect(Buffer.from(wav).equals(Buffer.from(render(frozen).wav))).toBe(true);
  }
  expect(cast.size).toBe(4);
},30000);

test('radio and siren playback coexist, seek on resume and stop on mute',async()=>{
  const savedWindow=globalThis.window,savedContext=globalThis.AudioContext;
  const starts=[],stops=[];
  const param={setTargetAtTime(value){if(!Number.isFinite(value))throw Error('Non-finite mix');}};
  const node=()=>({gain:param,playbackRate:param,connect(){},disconnect(){},start(){},stop(){}});
  class Context{
    currentTime=0;
    sampleRate=22050;
    createGain=node;
    createDynamicsCompressor=()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}});
    createBuffer(channels,n,rate){
      return {duration:n/rate,getChannelData:()=>new Float32Array(n)};
    }
    createBufferSource(){
      return {...node(),start(when,offset){starts.push({loop:this.loop,offset,when});},stop(){stops.push(this.loop);}};
    }
  }
  try{
    globalThis.window={AudioContext:Context};globalThis.AudioContext=Context;
    const audio=Ruin.audio(true),g=pursuit.start();
    audio.volume('music',0);audio.init();
    await Promise.all(['radio/air','radio/turnEasyRight','rotor','wail','yelp',
      'idle0','pull0','wind'].map(key=>audio.prepare(key)));
    g.clock=1;g.pursuit.phase='contact';g.cars[1].s=8;
    g.pursuit.call={key:'air',start:1};
    audio.update(g);audio.update(g);
    expect(starts.filter(x=>!x.loop)).toHaveLength(1);
    expect(starts.filter(x=>x.loop)).toHaveLength(6);
    audio.silence();g.clock=1.35;audio.update(g);
    expect(starts.filter(x=>!x.loop)[1].offset).toBeCloseTo(.35);
    audio.enable(false);audio.update(g);
    expect(stops.length).toBe(starts.length);
    audio.volume('radio',0);audio.enable(true);audio.update(g);
    expect(starts.filter(x=>!x.loop)).toHaveLength(2);
    audio.silence();
    const stage={clock:4.1,rally:{call:{key:'turnEasyRight',start:4}}};
    audio.volume('radio',1);
    audio.update(stage);audio.update(stage);
    expect(starts.filter(x=>!x.loop)).toHaveLength(3);
    expect(starts.at(-1).offset).toBeCloseTo(.1);
    audio.volume('radio',0);audio.update(stage);
    expect(stops.length).toBe(starts.length);
    audio.silence();
    // The fake clock stays at zero. A replacement must wait for the
    // previous 60 ms fade even when both calls have ready buffers.
    await audio.prepare('radio/left');
    audio.volume('radio',1);audio.update(g);
    g.pursuit.call={key:'left',start:g.clock};
    audio.update(g);
    expect(starts.filter(s=>!s.loop).at(-1).when).toBeCloseTo(.06);
    audio.silence();
  }finally{
    if(savedWindow===undefined)delete globalThis.window;else globalThis.window=savedWindow;
    if(savedContext===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=savedContext;
  }
});
