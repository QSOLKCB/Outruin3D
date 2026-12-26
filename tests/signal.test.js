import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/pursuit.js';
import '../src/render.js';
import '../src/car.js';
import '../src/patrol.js';
import '../src/raid.js';
import '../src/armour.js';
import '../src/drivers.js';
import '../src/synth.js';

const {synth,patrol,depot}=Ruin;
const same=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
  .equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));

function checkPcm(pcm){
  let peak=0,sum=0;
  for(const sample of pcm){
    peak=Math.max(peak,Math.abs(sample));
    sum+=sample*sample;
  }
  expect(peak).toBeLessThanOrEqual(1);
  expect(Math.sqrt(sum/pcm.length)).toBeGreaterThan(.05);
}

for(const [name,bpm] of [['road',148],['raid',108],['pursuit',124]]){
  test(name+' score repeats exactly with a stereo 16-bar grid',()=>{
    function render(){
      const bars=synth.score(name);
      for(let i=0;i<16;i++)expect(bars.next().done).toBe(false);
      return bars.next().value;
    }
    const a=render(),b=render();
    expect(same(...a)).toBe(false);
    for(const [i,pcm] of a.entries()){
      expect(pcm.length).toBe(256*Math.round(15*synth.rate/bpm));
      expect(same(pcm,b[i])).toBe(true);
      checkPcm(pcm);
    }
  },30000);
}

test('open-vowel voices and both siren loops are bounded, distinct and repeatable',()=>{
  const voices=depot.roles.map((_,i)=>synth.scream(i));
  voices.forEach((pcm,i)=>{
    expect(pcm.length).toBe(.9*synth.rate);
    expect(same(pcm,synth.scream(i))).toBe(true);
    expect(same(pcm,voices[(i+1)%3])).toBe(false);
    checkPcm(pcm);
  });
  for(const fast of [false,true]){
    const pcm=synth.siren(fast);
    expect(same(pcm,synth.siren(fast))).toBe(true);
    expect(pcm.length).toBe(synth.rate*(fast?.5:3));
    checkPcm(pcm);
  }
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
