import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/raid.js';

const {create,step,STEP,depot}=Ruin;
const {createRaid,raidStep,enter,settle,nearby,valid,sight,available}=depot;
function run(r,n,input={}) {
  for(let i=0;i<n;i++)raidStep(r,input);
}
function straight() {
  const g=create();
  g.clock=1;g.items=[];g.cars.length=1;
  g.r={...g.r,bend:0};
  const p=g.cars[0];
  p.x=0;p.v=55;
  return [g,p];
}

test('the touring rack reacts to taps, releases and reversals without a long slide',()=>{
  for(const dir of [1,-1]){
    let [g,p]=straight();
    for(let i=0;i<24;i++)step(g,{gas:true,steer:dir});
    expect(p.vx*dir).toBeGreaterThan(1.7);
    for(let i=0;i<336;i++)step(g,{gas:true});
    expect(p.x*dir).toBeGreaterThan(.6);
    expect(p.x*dir).toBeLessThan(.9);
    [g,p]=straight();
    let cross=0,counter=0;
    while(p.x*dir<4 && cross<300){step(g,{gas:true,steer:dir});cross++;}
    while(p.vx*dir>0 && counter<300){step(g,{gas:true,steer:-dir});counter++;}
    expect(cross*STEP).toBeCloseTo(1.042,2);
    expect(counter*STEP).toBeCloseTo(.292,2);
    expect(p.x*dir).toBeLessThan(5);
  }
});

test('at higher speed the wheel angle shrinks and analogue input remains proportional',()=>{
  const measure=(v,steer)=>{
    const [g,p]=straight();p.v=v;
    for(let i=0;i<30;i++)step(g,{steer,gas:true});
    return p.wheel;
  };
  expect(measure(55,1)).toBeLessThan(measure(18,1));
  expect(measure(55,.5)/measure(55,1)).toBeCloseTo(.5,1);
});

test('each layout has clear spawn points and walkable routes to every case and the shutter',()=>{
  for(let route=0;route<3;route++){
    const r=createRaid(route);
    const queue=[[r.p.x,r.p.z]],seen=new Set();
    for(let i=0;i<queue.length;i++){
      const [x,z]=queue[i],key=x+','+z;
      if(seen.has(key)||!valid(r,x,z,.34))continue;
      seen.add(key);
      queue.push([x+.5,z],[x-.5,z],[x,z+.5],[x,z-.5]);
    }
    for(const a of [...r.cases,r.exit]){
      const x=Math.round(a.x*2)/2,z=Math.round(a.z*2)/2;
      expect(seen.has(x+','+z)).toBe(true);
      expect(depot.clear(r,{x,z},a)).toBe(true);
    }
    for(const e of r.enemies)expect(valid(r,e.x,e.z,.34)).toBe(true);
  }
});

test('cover blocks movement, line of sight, bullets and taking a case through a pillar',()=>{
  const r=createRaid();
  r.boxes=[{x:0,z:3,w:3,d:.5}];
  r.cases[0]={id:0,x:0,z:3.7,taken:false};
  expect(nearby(r)).toBeUndefined();
  expect(sight(r)).toBeNull();
  run(r,130,{forward:1,fire:true,use:true});
  expect(r.p.z).toBeLessThan(2.42);
  expect(r.enemies[0].hp).toBe(72);
  expect(r.haul).toBe(0);
});

test('committed shots hurt a stationary player and miss a sidestep or cover',()=>{
  for(const action of ['stand','dodge','cover']){
    const r=createRaid(),e=r.enemies[0];
    e.ready=0;
    raidStep(r);
    expect(e.aim).toBeTruthy();
    if(action==='cover')r.boxes.push({x:0,z:5,w:2,d:2});
    run(r,103,{side:action==='dodge'?1:0});
    expect(r.p.hp).toBe(action==='stand'?90:100);
  }
});

test('centred carbine, headshots, ADS and reload conserve ammo',()=>{
  const r=createRaid(),e=r.enemies[0];
  raidStep(r,{fire:true});
  expect(e.hp).toBe(37);
  run(r,18,{ads:true});
  expect(r.ads).toBe(1);
  r.p.pitch=.03;
  expect(sight(r).head).toBe(true);
  raidStep(r,{fire:true});
  expect(r.kills).toBe(1);
  expect(r.ammo.loaded).toBe(16);
  run(r,145,{reload:true});
  expect([r.ammo.loaded,r.ammo.reserve]).toEqual([18,88]);
  r.ammo.reserve=0;r.ammo.loaded=1;
  run(r,400,{fire:true});
  expect([r.ammo.loaded,r.ammo.reserve]).toEqual([0,0]);
});

test('one mid-race opportunity freezes the entire race until extraction',()=>{
  const g=create(),p=g.cars[0];
  g.clock=22;p.s=g.end*.34;
  expect(enter(g)).toBeNull();
  p.s=g.end*.52;
  expect(available(g)).toBe(false);
  p.s=g.end*.35;p.down=1;
  expect(available(g)).toBe(false);
  p.down=0;
  const r=enter(g);
  expect(enter(g)).toBeNull();
  const before=JSON.stringify(g);
  for(let i=0;i<180;i++)step(g,{gas:true,fire:true});
  expect(JSON.stringify(g)).toBe(before);
  const interact=c=>{
    Object.assign(r.p,{x:c.x,z:c.z});
    raidStep(r,{use:true});raidStep(r);
  };
  interact(r.exit);
  expect(r.result).toBe('');
  r.cases.forEach(interact);
  expect(r.haul).toBe(3);
  expect(p.hp).toBe(p.spec.hp);
  interact(r.exit);
  expect(r.result).toBe('extracted');
  settle(g);settle(g);
  expect([g.supplies,p.rockets,p.hp,p.spare]).toEqual([3,8,165,true]);
  expect(enter(g)).toBeNull();
  p.boost=.05;
  g.items=[{type:'repair',x:p.x,s:p.s,used:false}];
  step(g);
  expect(p.hp).toBe(165);
  expect([p.boost,p.spare]).toEqual([1,false]);
  expect(g.clock).toBeGreaterThan(22);
});

test('going down or leaving loses all loot and preserves the grid',()=>{
  for(const loss of ['down','abort']){
    const g=create(),r=enter(g),before=JSON.stringify(g.cars);
    r.p.z=5;raidStep(r,{use:true});
    expect(r.haul).toBe(1);
    if(loss==='down'){r.p.hp=1;run(r,600);}
    else r.result='abort';
    expect(r.result).toBe(loss);
    settle(g);
    expect(g.supplies).toBe(0);
    expect(JSON.stringify(g.cars)).toEqual(before);
    expect(enter(g)).toBeNull();
  }
});

test('all three live depots can be cleared with movement, aiming, fire and use',()=>{
  // Scripted waypoint walk with perfect aim at the closest visible driver.
  const routes=[
    [[-2,5],[0,9],[3,9],[10,11],[10,19],[2.75,19],[2.75,27],[10,27.5],[2,27.5],[-10,28],[-10,35],
      [-8,37.5],[0,37.5],[0,47]],
    [[1.8,5],[.8,5],[.8,12],[11,13],[11,17],[8,21],[1,21],[1,26],[-5,26],[-5,29],
      [-13,29],[-13,38],[-13,44],[-4,44],[-4,50],[0,53]],
    [[-1,6],[0,9],[6,9],[6,11],[12,14],[12,18],[1.6,18],[1.6,27],[14,27],[1,27],[-5,27],[-15,28],
      [-15,39],[-15,43],[-9,43],[-9,49],[3,49],[3,56],[0,59]]
  ];
  for(let i=0;i<routes.length;i++){
    const g=create(i),r=depot.enter(g),p=r.p;
    for(const [x,z] of routes[i]) {
      for(let n=0;n<480&&!r.result;n++){
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(d<.12)break;
        const targets=r.enemies.filter(e=>e.hp && depot.clear(r,p,e)).sort((a,b)=>
          Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
        const e=targets[0];
        if(e)depot.look(r,Math.atan2(e.x-p.x,e.z-p.z)-p.yaw,0);
        const cs=Math.cos(p.yaw),sn=Math.sin(p.yaw);
        depot.raidStep(r,{forward:(dx*sn+dz*cs)/d,side:(dx*cs-dz*sn)/d,fire:!!e});
      }
      depot.raidStep(r,{use:true});
      expect(Math.hypot(x-p.x,z-p.z)).toBeLessThan(.2);
    }
    expect([r.haul,r.kills,r.result]).toEqual([3,r.enemies.length,'extracted']);
    settle(g);
    expect(g.supplies).toBe(3);
  }
});
