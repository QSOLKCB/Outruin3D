import {format,limits,check,controls,integer,fields,data,serialize,validateScenario,checkPhase} from './schema.js';
import {start,row,observe,result,advance} from './track.js';
export {format,limits,modes,createScenario,serialize,parse,validateScenario} from './schema.js';

const interval=300;
// Detect accidental edits even to commands consumed during the countdown.
// This short tag is diagnostic only. Always reconstruct the simulation.
function inputTag(s){
  const text=serialize(s);
  let n=0;
  for(let i=0;i<text.length;i++)n=(Math.imul(n,31)+text.charCodeAt(i))>>>0;
  return n;
}

export function open(scenario){
  const source=structuredClone(validateScenario(scenario));
  let g,tick,done,index,commands,input,points,events,samples,raid;
  const snapshot=()=>observe(g,tick,done);
  const summary=()=>result(g,source,tick,done,raid);
  function restart(schedule){
    g=start(source);tick=index=0;done=false;raid=null;input={};commands=schedule;
    points=[snapshot()];samples=[row(g,0)];events=[];
  }
  function reset(){
    restart(source.commands.slice());
    return snapshot();
  }
  function to(end){
    while(tick<end && !done){
      const change=commands[index]?.tick===tick+1;
      if(change){
        const next=commands[index].input;
        if(source.mode==='raidRace'||source.mode==='combat')checkPhase(next,!!g.raid);
        input=next;
      }
      const step=advance(g,source.mode,input,tick+1,events);
      if(change)index++;
      tick++;
      if(step.raid)raid=step.raid;
      if(step.release)input={};
      else if(input.lights)input={...input,lights:false};
      done=!!step.done;
      if(tick%interval===0)points.push(snapshot());
      if(tick%6===0)samples.push(row(g,tick));
    }
    return snapshot();
  }
  function step(command,count=1){
    integer(count,1,limits.ticks,'step count');
    if(done||tick===source.ticks)return snapshot();
    if(command!==undefined){
      controls(source.mode,data(command));
      if(source.mode==='raidRace'||source.mode==='combat')checkPhase(command,!!g.raid);
      if(command.enter)check(Ruin.depot.available(g),'supply stop outside window');
      // Supplying input after a seek forks the tape at this boundary.
      commands.length=index;
      commands.push({tick:tick+1,input:structuredClone(command)});
    }
    return to(Math.min(source.ticks,tick+count));
  }
  function seek(target){
    integer(target,0,source.ticks,'seek tick');
    if(target<tick)restart(commands);
    return to(target);
  }
  function record(){
    const played={...source,commands:commands.slice(0,index)};
    const checkpoints=tick%interval?[...points,snapshot()]:points;
    return structuredClone({format:format('tape'),hz:120,through:tick,scenario:played,
      inputTag:inputTag(played),checkpoints,events,result:summary()});
  }
  function exportTelemetry(){
    const rows=tick%6?[...samples,row(g,tick)]:samples;
    return structuredClone({format:format('telemetry'),hz:120,rows,events,result:summary()});
  }
  function ghost(){
    return structuredClone(g.trial?.record??null);
  }
  reset();
  return {reset,step,seek,observe:snapshot,record,exportTelemetry,result:summary,ghost};
}

export function run(s){
  const session=open(s);
  session.seek(s.ticks);
  return session.record();
}

// Integer indices, event ordering, booleans, scores and inputs stay exact.
// Only named continuous outputs get an absolute cross-engine allowance.
const continuous=new Set(['time','s','x','z','v','vx','speed','steer','wheel','heat','boost','down',
  'yaw','pitch','angle','ads','wait','reload','shield','jam','curve','remaining','until','start',
  'dx','dz','left','tracked','exposure','distance','adjusted','fog','penalty','stress','handoff',
  'rate','splits','hitX','contact','at','delay','life','pending','rough','offset','health']);
export function difference(a,b,path='$',field=''){
  if(a===b)return null;
  if(Number.isFinite(a)&&Number.isFinite(b)&&continuous.has(field)&&Math.abs(a-b)<=1e-7)return null;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return path;
  const keys=Object.keys(a).sort();
  if(keys.length!==Object.keys(b).length)return path;
  for(const k of keys){
    const next=path+'.'+k;
    if(!Object.hasOwn(b,k))return next;
    const diff=difference(a[k],b[k],next,Array.isArray(a)?field:k);
    if(diff)return diff;
  }
  return null;
}
function reconstruct(tape){
  fields(data(tape),['format','hz','through','scenario','inputTag','checkpoints','events','result']);
  check(tape.format===format('tape') && tape.hz===120,'tape version or clock');
  const session=open(tape.scenario);
  const t=integer(tape.through,0,tape.scenario.ticks,'through');
  check((tape.scenario.commands.at(-1)?.tick??0)<=t,'command after recording');
  check(Array.isArray(tape.checkpoints) && tape.checkpoints.length===Math.ceil(t/interval)+1,
    'checkpoint count');
  check(Array.isArray(tape.events) && tape.result?.format===format('result'),'tape payload');
  session.seek(t);
  const expected=session.record();
  const mismatch=difference(expected,tape);
  return {session,report:{format:format('verification'),ok:mismatch===null,mismatch,
    through:expected.through,checkpoints:expected.checkpoints.length,events:expected.events.length,
    result:expected.result}};
}
export function verify(tape){return reconstruct(tape).report;}
export function replay(tape){
  const {session,report}=reconstruct(tape);
  check(report.ok,'recording at '+report.mismatch);
  return session;
}
export function compare(a,b){
  const left=replay(a).record(),right=replay(b).record();
  const delta={};
  for(const k of Object.keys(left.result)){
    if(Number.isFinite(left.result[k])&&Number.isFinite(right.result[k]))
      delta[k]=right.result[k]-left.result[k];
  }
  const i=left.checkpoints.findIndex((c,j)=>difference(c,right.checkpoints[j])!==null);
  const changed=i>=0?i:left.checkpoints.length!==right.checkpoints.length?left.checkpoints.length:null;
  return {format:format('comparison'),equal:serialize(left.scenario)===serialize(right.scenario)
    && difference(left,right)===null,delta,
    firstCheckpoint:changed===null?null:Math.min(left.checkpoints[changed]?.tick??Infinity,
      right.checkpoints[changed]?.tick??Infinity),eventDifference:difference(left.events,right.events)};
}
export function runBatch(scenarios){
  check(Array.isArray(scenarios),'batch');
  integer(scenarios.length,1,limits.batch,'batch count');
  let budget=0;
  for(const s of scenarios){
    budget+=validateScenario(s).ticks;
    check(budget<=limits.totalTicks,'batch ticks');
  }
  return {format:format('batch'),results:scenarios.map(s=>run(s).result)};
}
