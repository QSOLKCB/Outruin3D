import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/pursuit.js';
import '../src/flag-run.js';
import '../src/courier.js';
import '../src/relay.js';
import '../src/rally.js';
import '../src/drift.js';
import '../src/last-car.js';
import '../src/render.js';
import '../src/car.js';
import '../src/patrol.js';
import '../src/raid.js';
import '../src/armour.js';
import '../src/drivers.js';
import '../src/synth.js';
import '../vendor/demolab.js';
import '../src/score.js';
import '../src/radio-lines.js';
import '../src/radio.js';
import '../src/bank.js';

const {synth,patrol,depot}=Ruin;
const same=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
  .equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));

test('all nine scores respond to their own driving or combat state',()=>{
  const {style,intensity,songs}=Ruin.score;
  const raid=Ruin.create(0);
  depot.enter(raid);
  const cases=[
    ['road',Ruin.create(0),g=>g.cars[0].heat=1],
    ['raid',raid,g=>g.raid.damage=.34],
    ['pursuit',Ruin.pursuit.start(),g=>{g.pursuit.phase='contact';g.cars[1].s=g.cars[0].s;}],
    ['trial',Ruin.flagRun.start(),g=>g.trial.streak=5],
    ['courier',Ruin.courier.start(),g=>g.courier.remaining=0],
    ['rally',Ruin.rally.start(),g=>g.rally.fog=1],
    ['drift',Ruin.drift.start(),g=>g.cars[0].tyreNoise=1],
    ['relay',Ruin.relay.start(),g=>g.relay.chain=6],
    ['lastCar',Ruin.lastCar.start(),g=>g.cars[0].s=g.r.lines[0]]
  ];
  expect(cases.length).toBe(Object.keys(songs).length);
  for(const [name,g,raise] of cases){
    expect(style(g)).toBe(name);
    expect(intensity(g)).toBeLessThan(1);
    raise(g);
    expect(intensity(g)).toBe(1);
  }
});

const engine=synth.open(Ruin.demolab);
function checkPcm(pcm){
  let peak=0,sum=0;
  for(const sample of pcm){
    peak=Math.max(peak,Math.abs(sample));
    sum+=sample*sample;
  }
  expect(peak).toBeLessThan(1);
  expect(Math.sqrt(sum/pcm.length)).toBeGreaterThan(.018);
}

for(const [name,{bpm}] of Object.entries(Ruin.score.songs)){
  test(name+' has two deterministic, phase-aligned stereo tracker parts',async()=>{
    const render=await engine,hashes=new Set();
    for(const part of ['base','drive']){
      const recipe=Ruin.bank.recipe('music/'+name+'/'+part);
      const take=render(recipe),[left,right]=synth.decode(take);
      expect(same(left,right)).toBe(false);
      expect(left.length).toBe(Math.floor((bpm>=128?16:12)*16*720000/bpm));
      expect(same(take.wav,render(recipe).wav)).toBe(true);
      hashes.add(take.receipt.wav_sha256);
      for(const pcm of [left,right]){
        checkPcm(pcm);
        expect(Math.abs(pcm[0]-pcm.at(-1))).toBeLessThan(.002);
      }
    }
    expect(hashes.size).toBe(2);
  },30000);
}

test('Demolab effects, cries and sirens are bounded, distinct and repeatable',async()=>{
  const render=await engine,hashes=new Set();
  for(const key of Object.keys(Ruin.bank.sounds)){
    const recipe=Ruin.bank.recipe(key),take=render(recipe);
    const siren=key==='wail'||key==='yelp';
    const [pcm]=synth.decode(take,siren);
    checkPcm(pcm);
    expect(same(pcm,synth.decode(render(recipe),siren)[0])).toBe(true);
    expect(hashes.has(take.receipt.wav_sha256)).toBe(false);
    hashes.add(take.receipt.wav_sha256);
    if(key.startsWith('down'))expect(pcm.length/synth.rate).toBeCloseTo(.9);
    if(siren){
      expect(pcm.length).toBe(synth.rate*(key==='yelp'?.5:3));
      expect(Math.abs(pcm[0]-pcm.at(-1))).toBeLessThan(.1);
    }
  }
},30000);

test('footsteps alternate by distance and reloading has two mechanical cues',()=>{
  const r=depot.createRaid();
  r.enemies=[];
  for(let i=0;i<105;i++)depot.raidStep(r,{forward:1});
  expect(r.events).toEqual(['step0','step1']);
  r.ammo.loaded--;
  depot.raidStep(r,{reload:true});
  for(let i=0;i<150;i++)depot.raidStep(r);
  expect(r.events.slice(-2)).toEqual(['reload','rack']);
});

test('police audio follows distance on both sides and cuts out outside contact',()=>{
  expect(synth.proximity(Ruin.create(0))).toBe(0);
  const g=Ruin.pursuit.start(),[p,t]=g.cars;
  t.s=p.s+5;
  expect(synth.proximity(g)).toBe(0);
  g.pursuit.phase='contact';
  for(const direction of [-1,1]){
    for(const [distance,level] of [[6,1],[80,.5],[150,0],[170,0]]){
      t.s=p.s+distance*direction;
      expect(synth.proximity(g)).toBeCloseTo(level);
    }
  }
  t.s=p.s;
  g.pursuit.phase='stopping';
  expect(synth.proximity(g)).toBe(0);
});

test('one down cue per defeat even with multiple pellets and a penetrating round',()=>{
  for(const slot of [1,3]){
    const r=depot.createRaid();
    r.enemies.length=slot===1?1:2;
    r.p.pitch=0;
    r.enemies.forEach((e,i)=>Object.assign(e,{x:0,z:5+3*i}));
    depot.selectWeapon(r,slot);
    r.wait=0;
    depot.raidStep(r,{fire:true});
    expect(r.kills).toBe(r.enemies.length);
    expect(r.events.filter(s=>s.startsWith('down'))).toEqual(r.enemies.map(e=>'down'+e.role));
    for(const e of r.enemies)expect(e.fall).toBeGreaterThan(.88);
    r.events.length=0;
    for(let i=0;i<120;i++)depot.raidStep(r,{fire:true});
    expect(r.events.some(s=>s.startsWith('down'))).toBe(false);
    expect(r.enemies.every(e=>!e.fall)).toBe(true);
  }
});

test('desync is a function of fall time, preserves the live meshes and sheds triangles',()=>{
  const e=depot.createRaid().enemies[0],live=e.hp;
  const parts=[],draw=Ruin.riders({draw:geo=>parts.push(geo)});
  const pose=(hp,fall,time)=>{
    draw({...e,hp,fall},time);
    return parts.splice(0);
  };
  const original=pose(live,0,0),copy=original[0].slice();
  const broken=pose(0,.64,1),samePhase=pose(0,.64,99),last=pose(0,.05,2);
  const size=list=>list.reduce((total,geo)=>total+geo.length,0);
  expect(broken.every((part,i)=>same(part,samePhase[i]))).toBe(true);
  expect(same(original[0],broken[0])).toBe(false);
  expect(same(copy,pose(live,0,3)[0])).toBe(true);
  expect(size(last)).toBeLessThan(size(broken)/3);
});

test('civilian LOD, armour repairs and suspect contacts use intact source geometry',()=>{
  const g=Ruin.pursuit.start(),q=g.pursuit,[p,t]=g.cars;
  const levels=[100,88,64,40,17];
  for(const [i,hp] of levels.entries()){
    p.hp=hp;q.hits=i;
    expect(patrol.damageStage(p,q)).toBe(i);
    expect(patrol.damageStage(t,q)).toBe(i);
  }
  q.phase='cleared';
  const fresh=Ruin.pursuit.next(g);
  expect(fresh.cars.map(c=>patrol.damageStage(c,fresh.pursuit))).toEqual([3,0]);
  const models=new Set();
  for(const type of ['saloon','estate','cab','van']){
    const build=lod=>patrol.trafficBody(0x9eacbd,type==='van',type,lod);
    const detailed=build(false);
    models.add(detailed.length);
    expect(detailed.length).toBeGreaterThan(build(true).length);
    expect(detailed.every(Number.isFinite)).toBe(true);
  }
  expect(models.size).toBe(4);
  for(let model=0;model<3;model++){
    const base=Ruin.body(model,p.paint,false,'patrol'),copy=base.slice();
    let previous=base;
    for(let i=1;i<=4;i++){
      const bent=patrol.crumple(base,i);
      expect(bent.length).toBe(base.length);
      expect(bent.every(Number.isFinite)).toBe(true);
      expect(same(previous,bent)).toBe(false);
      previous=bent;
    }
    expect(same(base,copy)).toBe(true);
  }
});

test('a struck van clears the patrol unit on the impact side and rejoins its lane',()=>{
  const g=Ruin.pursuit.start(),[p]=g.cars,q=g.pursuit;
  for(const d of [-1,1]){
    const van={x:d*.25,s:p.s+4,v:30,van:true,hit:false};
    q.traffic=[van];q.immune=0;p.v=55;p.x=0;
    const before=van.x;
    expect(patrol.trafficOffset(van,p)).toBe(0);
    Ruin.pursuit.step(g,{gas:true},Ruin.STEP);
    expect(van.hit).toBe(true);
    expect(Math.sign(p.vx)).toBe(-d);
    van.s=p.s;
    expect(d*(van.x+patrol.trafficOffset(van,p)-p.x)).toBeGreaterThan(2.5);
    van.s=p.s-17;
    expect(patrol.trafficOffset(van,p)).toBeCloseTo(0);
    expect(van.x).toBe(before);
  }
});
