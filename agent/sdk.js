// A stateless command surface shared by Bun, the browser harness and Rust.
import {createScenario,open,run,replay,verify,compare,runBatch,modes,limits,format,serialize} from './api.js';
import {check,integer,fields,data,validateScenario} from './schema.js';
export * from './api.js';

export function drive(scenario,policy,stride=6){
  integer(stride,1,limits.ticks,'decision interval');
  const session=open(scenario),limit=scenario.ticks;
  let state=session.observe();
  while(!state.done && state.tick<limit)state=session.step(policy(state),stride);
  return session.record();
}

// Existing one-based 20 Hz controls. Check the authored initial data before
// translating commands. A ghost is an observation aid, never a driving tape.
export function fromFlagRun(tape){
  fields(data(tape),['format','rules','hz','sampleTicks','percent','initial','ticks','commands']);
  check(tape.format==='outruin3d.controls.v1' && tape.hz===120 && tape.sampleTicks===6,'Flag Run format');
  const {route,model,handling}=tape.initial??{};
  integer(route,0,2,'route');integer(model,0,2,'model');
  integer(tape.ticks,1,limits.ticks,'ticks');
  check(tape.rules===(handling?'flags.'+Ruin.DYNAMIC:'flags.v1.0.0') &&
    serialize(tape.initial)===serialize(Ruin.flagRun.start(route,model,null,handling)),'Flag Run initial state');
  check(Array.isArray(tape.commands)&&tape.commands.length===Math.ceil(tape.ticks/6),'Flag Run coverage');
  const commands=tape.commands.map((c,i)=>{
    fields(c,['tick','steer','gas','brake','boost','handbrake']);
    check(c.tick===1+i*6 && Object.keys(c).length===6,'Flag Run command');
    const {tick,...input}=c;
    return {tick,input};
  });
  // In Second Run, ticks denotes recorded coverage. Hold the last command
  // through a later finish, with the same three-minute safety cap.
  return createScenario({mode:'flags',route,model,ticks:limits.ticks,grip:tape.percent,
    handling:handling?'dynamic':'classic',commands});
}

function document(value){
  data(value);
  if(value?.format==='outruin3d.controls.v1')return fromFlagRun(value);
  if(value?.format===format('tape'))return value;
  return validateScenario(value);
}
const isTape=d=>d.format===format('tape');
export function request(op,values=[]){
  check(Array.isArray(values),'inputs');
  if(op==='list'){
    check(!values.length,'list arguments');
    return {format:format('catalogue'),hz:120,limits,modes,handling:['classic','dynamic'],
      routes:Ruin.routes.map(r=>r.name),models:Ruin.garage.map(c=>c.name),
      levels:Ruin.classes.map(c=>c.name),cases:Ruin.pursuit.cases.map(c=>c.name),
      stages:Ruin.career.count,units:Ruin.career.units.map(c=>c.name)};
  }
  if(op==='batch')return runBatch(values.map(document));
  check(values.length===(op==='compare'?2:1),'argument count');
  const docs=values.map(document),d=docs[0],tape=isTape(d);
  const materialize=a=>isTape(a)?a:run(a);
  switch(op){
    case 'inspect':case 'validate':{
      const s=tape?d.scenario:d;
      if(tape)replay(d);
      else run(s); // Includes phase-specific checks at the actual input ticks.
      return {format:format('inspection'),valid:true,kind:d.format,mode:s.mode,ticks:s.ticks,
        commands:s.commands.length,...(op==='inspect'?{initial:open(s).observe()}:{})};
    }
    case 'run':check(!tape,'run requires scenario');return run(d);
    case 'replay':return replay(materialize(d)).result();
    case 'telemetry':return replay(materialize(d)).exportTelemetry();
    case 'verify':
      check(tape||values[0].format==='outruin3d.controls.v1','verify requires recording');
      if(tape)return verify(d);
      return {...verify(run(d)),scope:'regenerated from legacy controls'};
    case 'compare':return compare(...docs.map(materialize));
    default:throw RangeError('Unknown operation');
  }
}
