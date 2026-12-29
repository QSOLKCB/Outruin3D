import {test,expect} from 'bun:test';
import '../agent/schema.js';
import '../tools/field.js';

test('qualification covers every patrol unit and stage and all driving variants exactly once',()=>{
  const keys=new Set(),counts={};
  for(const {mode,variant,g} of field()){
    keys.add([mode,variant,g.model,g.casework?.unit,g.level,g.handling].join('/'));
    counts[mode]=(counts[mode]||0)+1;
  }
  expect(counts).toEqual({combat:54,raidRace:54,flags:18,pursuit:90,career:540,
    courier:54,relay:54,drift:54,rally:54,lastCar:54});
  expect(keys.size).toBe(1026);
});

test('extraction wins a same-tick incoming shot and only a successful raid pays out',()=>{
  const {depot}=Ruin;
  for(let route=0;route<3;route++)for(const use of [true,false]){
    const g=Ruin.create(route),r=depot.enter(g);
    Object.assign(r.p,r.exit,{hp:1});
    r.haul=1;r.cases[0].taken=true;
    const e=r.enemies[0];
    Object.assign(e,{x:r.exit.x,z:r.exit.z-1,aim:{dx:0,dz:1,left:Ruin.STEP}});
    depot.raidStep(r,{use,fire:true});
    expect(r.result).toBe(use?'extracted':'down');
    const frozen=JSON.stringify(r);
    depot.raidStep(r,{use:!use,reload:true});
    expect(JSON.stringify(r)).toBe(frozen);
    depot.settle(g);depot.settle(g);
    expect(g.supplies).toBe(Number(use));
  }
});

test('a switch on the final reload tick cannot transfer rounds to a different magazine',()=>{
  const {depot}=Ruin;
  for(let slot=0;slot<4;slot++){
    const r=depot.createRaid();
    r.slot=slot;r.ammo.loaded=0;r.reload=Ruin.STEP;
    const clips=structuredClone(r.clips);
    depot.raidStep(r,{slot:(slot+1)%4,fire:true});
    expect(r.clips).toEqual(clips);
    expect(r.reload).toBe(0);
    expect(r.swap).toBeGreaterThan(0);
  }
});

test('photo finish freezes the recorded order even with a live missile and a pending pickup',()=>{
  for(const handling of [undefined,Ruin.DYNAMIC])for(let route=0;route<3;route++){
    const g=Ruin.create(route,1,2),p=g.cars[0];
    g.handling=handling;g.clock=95;
    Object.assign(p,{s:g.end-.1,v:62,x:0,hp:1});
    g.items.push({type:'ammo',s:g.end,x:0,used:false});
    g.shots.push({owner:1,kind:'rocket',target:0,s:g.end-1,x:0,v:173,life:1,sign:1});
    Ruin.step(g,{gas:true,fire:true});
    expect(g.done).toBe(true);
    expect(p.finished).toBeGreaterThan(95);
    expect(p.finished).toBeLessThan(g.clock);
    expect(g.results).toEqual([0]);
    expect(g.wrecks).toBe(0);
    const frozen=JSON.stringify(g);
    for(let i=0;i<60;i++)Ruin.step(g,{rocket:true,gas:true});
    expect(JSON.stringify(g)).toBe(frozen);
  }
});
