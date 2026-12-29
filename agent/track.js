// Adapters around the same constructors, step functions and depot settlement
// used by the game. Never hydrate an engine object from a recording.
import {check,format} from './schema.js';

export function start(s){
  const {mode,model=0,route=0,level=1,initial={},seed=0}=s;
  const handling=s.handling==='dynamic'?Ruin.DYNAMIC:undefined;
  let g;
  switch(mode){
    case 'career':
      g=Ruin.career.retry({casework:{slot:s.stage??0,unit:s.unit??0},level,handling});
      break;
    case 'pursuit':g=Ruin.pursuit.start(model,level,s.case??0,0,100,handling);break;
    case 'flags':
      g=Ruin.flagRun.start(route,model,s.ghost??null,handling);
      // Opt in explicitly to the existing Second Run experiment rules.
      if(s.grip!==undefined)g.trial.probe={lateral:s.grip/100,clearance:Infinity};
      break;
    case 'lastCar':case 'relay':case 'rally':case 'courier':case 'drift':
      g=Ruin[mode].start(route,model,level);break;
    default:g=Ruin.create(route,model,level);
  }
  if(handling)g.handling=handling;
  if(mode==='raid'||mode==='raidRace')Ruin.depot.enter(g);
  // Vary the start within a lane. Preserve the authored route and case seeds.
  const roll=Ruin.random(seed);
  roll();
  const jitter=seed?roll()-.5:0;
  if(mode==='raid')g.raid.p.yaw=initial.yaw??jitter*.3;
  else{
    const p=g.cars[0];
    p.x+=initial.offset??jitter;
    if(initial.speed!==undefined)p.v=initial.speed;
    if(initial.armour!==undefined)p.hp=initial.armour;
    if(initial.countdown===false)g.clock=0;
  }
  return g;
}

const vehicle=c=>({id:c.id,s:c.s,x:c.x,v:c.v,vx:c.vx,hp:c.hp,down:c.down,scars:c.scars??0});
const ahead=(items,s)=>items.filter(a=>a.s>=s && !a.used).slice(0,3);
export function row(g,tick){
  const p=g.cars[0],r=g.raid;
  if(r)return {tick,phase:'raid',time:r.t,...r.p,slot:r.slot,loaded:r.ammo.loaded,
    reserve:r.ammo.reserve,reload:r.reload,haul:r.haul,kills:r.kills};
  return {tick,phase:'road',time:g.clock,...vehicle(p),steer:p.steer,wheel:p.wheel,
    boost:p.boost,slot:p.slot,missed:g.missed};
}
export function observe(g,tick,done){
  const state={format:format('state'),...row(g,tick),done,route:g.route,level:g.level};
  const r=g.raid;
  if(r){
    Object.assign(state,{result:r.result,clips:r.clips,exit:r.exit,cases:r.cases,boxes:r.boxes,
      ads:r.ads,wait:r.wait,enemies:r.enemies.map(e=>({x:e.x,z:e.z,hp:e.hp,role:e.role,aim:e.aim}))});
    return structuredClone(state);
  }
  const p=g.cars[0],q=g.pursuit,c=g.casework,f=g.trial;
  Object.assign(state,{model:p.model,end:g.end,curve:Ruin.bend(g.r,p.s+6),
    rivals:g.cars.slice(1).map(vehicle),gates:ahead(g.gates,p.s),items:ahead(g.items,p.s),
    shots:g.shots.map(b=>({...b,target:b.target??null})),heat:p.heat,
    ammo:[p.rockets,p.mines,p.coils],shield:p.shield,jam:p.jam,supplyWindow:Ruin.depot.available(g),
    kills:g.kills,wrecks:g.wrecks,supplies:g.supplies,cleared:g.cleared});
  if(q||g.courier)state.traffic=(q??g.courier).traffic.map(t=>({x:t.x,s:t.s,v:t.v,hit:!!t.hit}));
  if(q)state.pursuit={phase:q.phase,index:q.index,turbo:q.turbo,remaining:q.remaining,crashes:q.crashes,hits:q.hits,
    spent:q.spent,score:q.score,blocks:q.blocks,units:q.units,call:q.call,reason:q.reason};
  if(c)state.career=c;
  if(f)state.flags={cursor:f.cursor,hits:f.hits,splits:f.splits,ghost:f.ghost,
    next:f.flags.slice(f.cursor,f.cursor+3),obstacles:ahead(f.obstacles,p.s)};
  if(g.courier){
    const a=g.courier;
    state.courier={phase:a.phase,score:a.score,remaining:a.remaining,health:a.health,
      receipts:a.receipts,next:Ruin.courier.destination(a)??null};
  }
  if(g.relay){
    const a=g.relay;
    state.relay={phase:a.phase,score:a.score,target:a.target?.id??null,hits:a.hits,remaining:a.remaining};
  }
  if(g.rally){
    const a=g.rally;
    state.rally={index:a.index,high:a.high,fog:a.fog,penalty:a.penalty,next:a.notes[a.index]??null};
  }
  if(g.drift){
    const a=g.drift;
    state.drift={score:a.score,angle:a.angle,spins:a.spins,pending:a.pending,corner:a.corner??null};
  }
  if(g.lastCar){
    const a=g.lastCar;
    state.lastCar={phase:a.phase,contacts:a.contacts,cuts:a.cuts,lines:g.r.lines};
  }
  return structuredClone(state);
}

export function result(g,s,tick,done,raid){
  const q=g.pursuit??g.courier??g.relay??g.lastCar??g.drift;
  const summary={format:format('result'),mode:s.mode,tick,done,raid,
    outcome:done?g.raid?.result||q?.phase||'finished':tick===s.ticks?'limit':'interrupted',
    time:g.raid?g.raid.t:g.clock,score:q?.score??0};
  if(!g.raid){
    const p=g.cars[0];
    Object.assign(summary,{distance:p.s,armour:p.hp,kills:g.kills,wrecks:g.wrecks,
      missed:g.missed,cleared:g.cleared});
    if(Ruin.combat(g))summary.place=Ruin.position(g);
    if(done)summary.time=p.finished??g.rally?.raw??g.lastCar?.time??g.clock;
    if(g.lastCar)Object.assign(summary,{contacts:q.contacts,place:p.place});
    if(g.courier)Object.assign(summary,{crashes:q.crashes,health:q.health,reason:q.reason??''});
    if(g.relay)Object.assign(summary,{passes:q.passes,hits:q.hits});
    if(g.drift)summary.spins=q.spins;
    if(g.trial)Object.assign(summary,{hits:g.trial.hits,adjusted:done?Ruin.flagRun.total(g.trial.record):null});
    if(g.pursuit)Object.assign(summary,{crashes:q.crashes,hits:q.hits,reason:q.reason});
    if(g.rally)Object.assign(summary,{adjusted:Ruin.rally.total(g.rally),hits:g.rally.hits});
  }
  return structuredClone(summary);
}

// Transition buttons are edges. An FPS tick never advances road time.
export function advance(g,mode,input,tick,events){
  const emit=(type,extra={})=>events.push({tick,type,...extra});
  if(input.enter){
    check(Ruin.depot.available(g),'supply stop outside window');
    Ruin.depot.enter(g);emit('enter');
    return {release:true};
  }
  if(g.raid){
    const r=g.raid;
    if(input.abort)r.result='abort';
    else Ruin.depot.raidStep(r,input);
    for(const name of r.events)emit(name);
    r.events.length=0;
    if(!r.result)return {};
    const raid={outcome:r.result,time:r.t,haul:r.haul,kills:r.kills,hp:r.p.hp};
    emit('settle',raid);
    if(mode!=='raid')Ruin.depot.settle(g);
    return {raid,release:true,done:mode==='raid'};
  }
  if(input.lights)Ruin.rally.lights(g);
  Ruin.step(g,input);
  for(const e of g.events){
    const {type,id=0,s=g.cars[0].s,x=g.cars[0].x}=e;
    emit(type,{id,s,x});
  }
  g.events.length=0;
  if(g.done)emit('finish');
  return {done:g.done};
}
