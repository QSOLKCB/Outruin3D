import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/raid.js';
import '../src/armour.js';
import '../src/drivers.js';
import '../src/arsenal.js';
import '../src/depot.js';

const {createRaid,raidStep,selectWeapon,weapons}=Ruin.depot;
const run=(r,ticks,input={})=>{for(let i=0;i<ticks;i++)raidStep(r,input);};
function range(slot=0){
  const r=createRaid();
  r.boxes=[];r.enemies.length=0;
  selectWeapon(r,slot);run(r,31);
  return r;
}

test('each gun has a separate magazine, reload, cooldown and firing effect',()=>{
  for(let slot=0;slot<weapons.length;slot++){
    const r=range(slot),w=r.weapon;
    raidStep(r,{fire:true});
    expect(r.ammo.loaded).toBe(w.rounds-1);
    expect(r.events.at(-1)).toBe(w.sound);
    expect(r.traces.length).toBe(slot===1?9:1);
    expect(r.wait).toBe(w.delay);
    raidStep(r,{reload:true});
    expect(r.reload).toBe(w.reload);
    run(r,Math.ceil(120*w.reload)+1);
    expect(r.ammo).toEqual({loaded:w.rounds,reserve:w.spare-1});
    expect(r.traces.length).toBe(0);
  }
});

test('cycling is edge-triggered and a swap cannot duplicate ammo or skip cooldown',()=>{
  const r=range(3);
  raidStep(r,{fire:true});
  raidStep(r,{reload:true});
  run(r,44,{cycle:1,fire:true});
  expect(r.slot).toBe(0);
  expect(r.ammo.loaded).toBe(18);
  expect(r.reload).toBe(0);
  raidStep(r);
  run(r,130,{cycle:-1});
  expect(r.slot).toBe(3);
  expect(r.ammo).toEqual({loaded:3,reserve:20});
  raidStep(r,{slot:2});
  expect(r.slot).toBe(2);
  run(r,20,{slot:2,fire:true});
  expect(r.ammo.loaded).toBe(36);
  run(r,18,{slot:2,fire:true});
  expect(r.ammo.loaded).toBeLessThan(36);
});

test('only the rail rifle penetrates a driver and even it stops at cover',()=>{
  for(const slot of [0,2,3]){
    const r=range(slot);
    r.enemies=createRaid().enemies.slice(0,3);
    r.enemies.forEach((e,i)=>{e.x=0;e.z=6+4*i;});
    r.boxes=[{x:0,z:12,w:6,d:1}];
    raidStep(r,{fire:true});
    expect(r.enemies[0].hp).toBeLessThan(72);
    expect(r.enemies[1].hp).toBe(slot===3?0:90);
    expect(r.enemies[2].hp).toBe(142);
    expect(r.traces[0].end[2]).toBeCloseTo(slot===3?11.5:6);
  }
});

test('the scattergun spreads with distance and tightens under aim',()=>{
  function fire(d,ads){
    const r=range(1),e=createRaid().enemies[2];
    r.p.pitch=0;e.x=0;e.z=2+d;
    r.enemies.push(e);
    if(ads)run(r,22,{ads:true});
    e.x=0;e.z=2+d;
    raidStep(r,{fire:true,ads});
    return e.hp;
  }
  expect(fire(3,false)).toBe(0);
  expect(fire(12,false)).toBeGreaterThan(fire(12,true));
});

// Record component transforms without needing a canvas or a WebGL context.
function recorder() {
  const meshes=new Set(),poses=[];
  return {
    meshes,poses,
    draw(mesh,pos=[0,0,0],basis=Ruin.axes()){
      meshes.add(mesh);
      poses.push([...pos,...basis.flat()]);
    },
    begin(){},end(){},
    read(){
      const frame=poses.splice(0);
      expect(frame.flat().every(Number.isFinite)).toBe(true);
      return frame;
    }
  };
}
function checkMeshes(renderer){
  for(const mesh of renderer.meshes) {
    if(!mesh.length || mesh.length%30 || !mesh.every(Number.isFinite))throw Error('Invalid triangle data');
  }
}

test('jointed driver rigs animate travel, aim, recoil, hit reaction and collapse',()=>{
  const renderer=recorder(),draw=Ruin.riders(renderer);
  for(const e of createRaid().enemies.slice(0,3)){
    const pose=()=>{expect(draw(e,1).every(Number.isFinite)).toBe(true);return renderer.read();};
    const rest=pose();
    expect(rest.length).toBe(3+2*7); // torso, helmet, weapon and seven parts per side
    for(const values of [{pace:1,dx:1,stride:1.2},{aim:{left:.2}},{flash:.14},{hit:.115},{hp:0,fall:.35}]){
      const backup={...e};
      Object.assign(e,values);
      const animated=pose();
      expect(animated.filter((a,i)=>a.some((v,k)=>Math.abs(v-rest[i][k])>1e-5)).length).toBeGreaterThan(1);
      Object.assign(e,backup);
    }
  }
  checkMeshes(renderer);
});

test('all four weapon assemblies and both detail levels of all halls have finite triangles',()=>{
  const renderer=recorder(),draw=Ruin.arsenal(renderer);
  const models=new Set();
  for(let slot=0;slot<weapons.length;slot++){
    const r=range(slot);
    expect(draw(r,1.78).every(Number.isFinite)).toBe(true);
    const rest=renderer.read();
    r.reload=r.weapon.reload/2;draw(r,.55);
    expect(renderer.read()).not.toEqual(rest);
    models.add(renderer.meshes.size);
  }
  expect(models.size).toBe(4);
  for(let route=0;route<3;route++){
    const r=createRaid(route);
    expect(r.map.width*r.map.length).toBeGreaterThanOrEqual(32*48);
    for(const low of [false,true]){
      const hall=Ruin.buildDepot(r,low);
      hall(renderer,.15,()=>true,r);
      expect(renderer.read().length).toBeGreaterThanOrEqual(1+r.map.length/6);
    }
  }
  checkMeshes(renderer);
});

test('a complete obstruction culls the rig while a visible shoulder or a gap keeps it',()=>{
  const r=createRaid();
  r.boxes=[{x:0,z:6,w:2,d:1}];
  expect(Ruin.obscured(r,0,14,1.5)).toBe(true);
  expect(Ruin.obscured(r,2,14,1.5)).toBe(false);
  r.boxes=[{x:-1,z:6,w:1.9,d:1},{x:1,z:6,w:1.9,d:1}];
  expect(Ruin.obscured(r,0,14,1.5)).toBe(false);
});
