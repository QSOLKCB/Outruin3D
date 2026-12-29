// Run from each trusted checkout. Keep before/after observations in separate files.
import './field.js';
import {officer} from '../tests/career-driver.js';
import {pilot} from '../tests/patrol-driver.js';
import {courierDriver} from '../tests/courier-driver.js';
import {relayDriver} from '../tests/relay-driver.js';
import {rallyDriver} from '../tests/rally-driver.js';
import {lastCarDriver} from '../tests/last-car-driver.js';
import {driftDriver} from '../tests/drift-driver.js';
import {slalom} from '../tests/flag-driver.js';
import {routes} from '../tests/depot-driver.js';

for(const name of ['race','pursuit','career','courier','rally','relay','drift','last-car','flag-run','raid'])
  await import(process.cwd()+'/src/'+name+'.js');
const {step,depot,bend,clamp,nextGate}=Ruin;
const drivers={career:officer,pursuit:pilot,courier:courierDriver,relay:relayDriver,
  rally:rallyDriver,lastCar:lastCarDriver,flags:slalom};

function raid(g){
  const r=g.raid,p=r.p;
  for(const [x,z] of routes[g.route]){
    for(let n=0;n<480 && !r.result;n++){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      if(d<.12)break;
      const range=e=>Math.hypot(e.x-p.x,e.z-p.z);
      const e=r.enemies.filter(e=>e.hp && depot.clear(r,p,e)).sort((a,b)=>range(a)-range(b))[0];
      if(e)depot.look(r,Math.atan2(e.x-p.x,e.z-p.z)-p.yaw,0);
      const cs=Math.cos(p.yaw),sn=Math.sin(p.yaw);
      depot.raidStep(r,{forward:(dx*sn+dz*cs)/d,side:(dx*cs-dz*sn)/d,fire:!!e});
    }
    depot.raidStep(r,{use:true});
  }
  if(!r.result)throw Error('No terminal depot outcome');
  depot.settle(g);
  return r.result;
}

// Four policies at 20 Hz. Include deliberate poor control and late steering.
// Rotate the special weapon across identical routes, levels and profiles.
function race(g,name,tick){
  const p=g.cars[0],gate=nextGate(g);
  if(name==='blind')return {gas:true,steer:(tick%960<480?1:-1)};
  const late=name==='late';
  const aim=gate && gate.s-p.s<(late?60:170)?gate.x:0;
  const steer=clamp(.37*(aim-p.x)-.132*p.vx+bend(g.r,p.s+10)*47,-1,1);
  if(name==='cautious')return {gas:p.v<51,brake:p.v>56,steer};
  return {gas:true,fire:true,boost:!late,ordnance:(g.route+g.model+g.level)%4,
    rocket:tick%24===0,steer:late?Math.round(steer*3)/3:steer};
}
function run({g,mode,variant},policy){
  const p=g.cars[0],depotResult=g.raid?raid(g):null;
  const drive=mode==='drift'?driftDriver():drivers[mode];
  let u,tick=0,loss=0,contacts=0,recovery=0,launches=0,wasDown=0;
  const stock=g.items.filter(h=>h.type!=='barrier');
  while(!g.done && tick<21600){
    if(tick%6===0){
      u=drive?drive(g):race(g,policy,tick);
      if(g.rally && g.rally.high!==u.high)Ruin.rally.lights(g);
    }
    const hp=p.hp;
    step(g,u);
    if(p.hp<hp)loss+=hp-p.hp;
    if(p.down)wasDown++;
    else if(wasDown){recovery+=wasDown;wasDown=0;}
    for(const e of g.events){
      if(!e.id && (e.type==='impact'||e.type==='scrape'))contacts++;
      if(!e.id && ['mine','rocket','emp','coil'].includes(e.type))launches++;
    }
    g.events.length=0;
    tick++;
  }
  if(!g.done && policy!=='blind')throw Error('Timeout '+[mode,variant,g.level,g.model,policy]);
  if(g.done){
    const state=JSON.stringify(g);
    step(g,{gas:true,fire:true});
    if(JSON.stringify(g)!==state)throw Error('Terminal mutation');
  }
  const phase=(g.pursuit||g.courier||g.relay||g.lastCar)?.phase;
  return {mode,variant,unit:g.casework?.unit,level:g.level,model:g.model,handling:g.handling||'classic',
    policy,depotResult,tick,done:g.done,outcome:phase??(g.done?'finished':'limit'),
    time:p.finished??g.lastCar?.time??g.rally?.raw??g.clock,place:p.place,loss,contacts,
    wrecks:g.wrecks,recovery,misses:g.missed,kills:g.kills,launches,weapon:u.ordnance,
    available:stock.length,collected:stock.filter(h=>h.used).length};
}
const results=[];
for(const item of field()){
  if(item.mode==='combat')for(const policy of ['cautious','aggressive','late','blind']){
    const {route,model,level,handling}=item.g,g=Ruin.create(route,model,level);
    if(handling)g.handling=handling;
    results.push(run({...item,g},policy));
  }
  else results.push(run(item,item.mode==='raidRace'?'aggressive':'adaptive'));
}
console.log(JSON.stringify(results));
