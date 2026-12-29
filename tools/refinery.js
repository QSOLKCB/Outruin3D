// bun tools/refinery.js /absolute/path/to/trusted/archived/main [--rows]
// Driver imports also install this checkout's game. Each classic script uses
// the global Ruin, so switch the whole API before constructing each drive.
import {officer} from '../tests/career-driver.js';
import {pilot} from '../tests/patrol-driver.js';

const candidate=Ruin,root=Bun.argv[2];
if(!root?.startsWith('/'))throw Error('Supply the absolute path to an archived checkout');
for(const name of ['race','pursuit','career'])await import(root+'/src/'+name+'.js');
const base=Ruin;
if(base===candidate)throw Error('Use a separate checkout for the control');

function encounter(api,{level,handling,slot,variant,seed},tape){
  globalThis.Ruin=api;
  const shift=slot<0,unit=variant%3;
  const book=Ruin.career.records(()=>JSON.stringify({scores:Array(15).fill(1)}),()=>{},handling);
  const g=shift?Ruin.pursuit.start(unit,level,~slot,0,100,handling):
    book.launch(level,slot,variant%2?Math.floor(slot/3):0);
  const q=g.pursuit,[p,t]=g.cars,commands=[],initial=JSON.stringify(g);
  q.roll=Ruin.random(seed); // Leave the shipped starting grid intact.
  let ticks=0,u,min=Infinity,pairTicks=0,targetTicks=0,stopTicks=0,blocked=0;
  let rear=0,interrupts=0,repeats=0,last=null,penalty=0,collisions=0;
  const heard=new Map(),struck=new Set();
  while(!g.done && ticks<(tape?.ticks??21600)){
    if(ticks%6===0){
      u=tape?tape.commands[ticks/6]:(shift?pilot:officer)(g);
      if(!tape)commands.push(u);
    }
    const crashes=q.crashes,stopping=q.phase==='stopping',old=p.s;
    Ruin.step(g,u);ticks++;g.events.length=0;
    if(q.crashes>crashes)penalty+=q.rule.crash;
    if(q.call && q.call!==last){
      if(last && last.until>q.call.start)interrupts++;
      if(q.call.start-heard.get(q.call.key)<6)repeats++;
      last=q.call;heard.set(last.key,last.start);
    }
    for(let i=0;i<q.traffic.length;i++){
      const c=q.traffic[i],length=c.van?5.05:4.48;
      if(c.hit && !struck.has(c)){
        collisions++;struck.add(c);
        if(c.old<old && crashes<q.crashes)rear++;
      }
      if(t && Math.abs(t.s-c.s)<length && Math.abs(t.x-c.x)<2.1)targetTicks++;
      if(stopping && Math.abs(p.s-c.s)<length && Math.abs(p.x-c.x)<2.1)stopTicks++;
      for(const b of q.blocks)if(Math.abs(c.s-b.s)<5 && Math.abs(c.x-6*b.side)>.01)blocked++;
      for(let j=0;j<i;j++){
        const o=q.traffic[j];
        if(Math.abs(c.x-o.x)>=2.1)continue;
        const space=Math.abs(c.s-o.s);
        min=Math.min(min,space);
        if(space<(c.van||o.van?5.05:4.48))pairTicks++;
      }
    }
  }
  const success=['filed','cleared','won'].includes(q.phase);
  const result={success,failed:g.done&&!success,cut:!!tape&&!g.done,timeout:!tape&&!g.done,
    retryMismatch:q.phase==='lost' && initial!==JSON.stringify(Ruin.pursuit.retry(g)),
    stopped:success&&q.hits>0,ticks,phase:q.phase,barriers:q.blocks.filter(b=>b.result==='hit').length,
    reason:q.reason,time:g.clock,score:q.score,hits:q.hits,crashes:q.crashes,collisions,penalty,rear,
    pairTicks,targetTicks,stopTicks,blocked,min:Number.isFinite(min)?min:null,interrupts,repeats};
  return {result,tape:{commands,ticks}};
}

function total(rows){
  const sum=key=>rows.reduce((n,r)=>n+Number(r[key]),0);
  const times=rows.filter(r=>r.success).map(r=>r.time);
  return {runs:rows.length,...Object.fromEntries(['success','stopped','failed','cut','timeout',
    'retryMismatch','hits','crashes','collisions','penalty','rear','barriers','pairTicks','targetTicks','stopTicks','blocked',
    'interrupts','repeats'].map(k=>[k,sum(k)])),
    min:Math.min(...rows.map(r=>r.min??Infinity)),mean:times.reduce((a,b)=>a+b,0)/times.length};
}

const rows=[];
for(const handling of [undefined,candidate.DYNAMIC])for(let level=0;level<3;level++){
  for(let slot=-5;slot<15;slot++)for(let variant=0;variant<9;variant++){
    const spec={level,handling,slot,variant,seed:80001+rows.length};
    const run=encounter(base,spec),tape=JSON.parse(JSON.stringify(run.tape));
    const check=encounter(base,spec,tape);
    if(JSON.stringify(run.result)!==JSON.stringify(check.result))throw Error('Replay drift '+spec.seed);
    const fixed=encounter(candidate,spec,tape),adaptive=encounter(candidate,spec);
    rows.push({...spec,base:run.result,fixed:fixed.result,adaptive:adaptive.result});
  }
}
const groups={all:rows,shift:rows.filter(r=>r.slot<0)};
for(const [i,name] of candidate.career.stages.entries())groups[name]=rows.filter(r=>r.slot%3===i && r.slot>=0);
for(const [i,c] of candidate.classes.entries())groups[c.name]=rows.filter(r=>r.level===i);
for(const h of [undefined,candidate.DYNAMIC])groups[h||'classic']=rows.filter(r=>r.handling===h);
const report={};
for(const [key,group] of Object.entries(groups)){
  report[key]={};
  for(const method of ['base','fixed','adaptive'])report[key][method]=total(group.map(r=>r[method]));
}
console.log(JSON.stringify({report,rows:Bun.argv.includes('--rows')?rows:undefined}));
