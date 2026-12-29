// bun tools/traffic.js /absolute/path/to/archived/main
// Load each checkout in turn. Only the test drivers are shared.
import {courierDriver} from '../tests/courier-driver.js';
import {lastCarDriver} from '../tests/last-car-driver.js';
import {pilot} from '../tests/patrol-driver.js';
import {arrival,stressMerges} from '../tests/merge-driver.js';

async function load(root){
  for(const name of ['race','courier','pursuit','last-car'])await import(root+'/src/'+name+'.js');
}

// First tick is the first call to step, including the countdown if present.
// Fixed playback stops exactly at the end of the recorded controls.
function drive(g,driver,stop,observe,tape){
  const commands=[];
  let ticks=0,u;
  while(!g.done && !stop() && ticks<(tape?.ticks??21600)){
    if(ticks%6===0){
      u=tape?tape.commands[ticks/6]:driver(g);
      commands.push(u);
    }
    Ruin.step(g,u);
    g.events.length=0;
    ticks++;
    observe?.(ticks);
  }
  if(!tape && !g.done && !stop())throw Error('Driver timed out');
  return {ticks,commands};
}

function handoff(name){
  let g=Ruin.courier.start();
  if(name==='retry'){
    drive(g,courierDriver,()=>g.courier.receipts.length>0);
    g=Ruin.courier.retry(g);
  }
  const q=g.courier,p=g.cars[0],bay=Ruin.courier.destination(q);
  if(name==='van')q.traffic=[{s:320,x:5,lane:2,v:22,van:true}];
  if(name==='stopped'){
    g.clock=0;
    Object.assign(p,{s:720,x:5,v:42});
    q.traffic=[{s:852,x:5,lane:2,v:0,van:true}];
  }
  let brake=null,min=Infinity,blocked=0,signal=null,move=null;
  const {ticks}=drive(g,g=>{
    const u=courierDriver(g);
    if(name==='late' && p.s<bay.s-36)u.brake=false;
    if(u.brake)brake??=bay.s-p.s;
    return u;
  },()=>Ruin.courier.destination(q)!==bay,tick=>{
    if(name==='van'){
      const c=q.traffic[0];
      if(c?.signal)signal??=tick;
      if(c && c.x!==5)move??=tick;
    }
    if(bay.s-p.s>250)return;
    let occupied=false;
    for(const c of q.traffic){
      min=Math.min(min,Math.hypot(p.x-c.x,p.s-c.s));
      const length=c.van?5.05:4.48;
      if(c.s>=bay.s-length && c.s<=bay.end+length && Math.abs(c.x-bay.x)<=2.17)occupied=true;
    }
    if(occupied)blocked++;
  });
  return {name,ticks,brake,min,blocked,signal,move,crashes:q.crashes,health:q.health,
    delivered:Ruin.courier.destination(q)!==bay,reason:q.reason};
}

function queue(){
  const g=Ruin.courier.start(),p=g.cars[0],q=g.courier;
  g.clock=0;p.s=862;
  const [tail,van]=q.traffic=[846,854].map(s=>({s,x:0,lane:1,v:22,van:true}));
  let min=Infinity,overlapTicks=0,clear=null;
  for(let tick=1;tick<=600;tick++){
    if(g.done)throw Error('Queue observation outlasted the shift');
    Ruin.step(g,{gas:tick>240});
    min=Math.min(min,van.s-tail.s);
    if(van.s-tail.s<5.05)overlapTicks++;
    if(tail.s>862)clear??=tick;
  }
  return {min,overlapTicks,clear,crashes:q.crashes};
}

function pair(){
  const g=arrival(0,[0,1],[148,148]),q=g.pursuit,[outer,inner]=q.traffic;
  let firstMove=null,space=null,clear=null,overlaps=0,min=Infinity,slow=40;
  for(let tick=1;tick<=600;tick++){
    Ruin.step(g);
    const gap=outer.s-inner.s;
    slow=Math.min(slow,inner.v);
    if(inner.x!==-2)firstMove??=tick;
    if(gap>=5.05)space??=tick;
    if(Math.abs(outer.x-inner.x)<2.1){
      min=Math.min(min,gap);
      if(gap<5.05)overlaps++;
    }
    if(inner.x===-6)clear??=tick;
  }
  return {firstMove,space,clear,overlaps,min,slow,crashes:q.crashes};
}

function shifts(){
  let complete=0,crashes=0,contacts=0,blocked=0,overlaps=0;
  for(let model=0;model<3;model++)for(let level=0;level<3;level++){
    for(let g=Ruin.pursuit.start(model,level);g;g=Ruin.pursuit.next(g)){
      const q=g.pursuit;
      drive(g,pilot,()=>false,()=>{
        for(let i=0;i<q.traffic.length;i++){
          const c=q.traffic[i];
          if(q.blocks.some(b=>Math.abs(c.s-b.s)<5 && Math.abs(c.x-6*b.side)>.01))blocked++;
          for(let j=0;j<i;j++){
            const o=q.traffic[j];
            if(Math.abs(c.s-o.s)<5.05 && Math.abs(c.x-o.x)<2.1)overlaps++;
          }
        }
      });
      if(q.hits===q.file.hits)complete++;
      contacts+=q.hits;crashes+=q.crashes;
    }
  }
  return {complete,contacts,crashes,blocked,overlaps};
}

// Count observable pull-outs independently of either AI implementation.
// A rival must exit a wake sideways before drawing level. Credit the pass
// if it gets ahead of that car before falling back or re-entering the wake.
function duel(metres,tape){
  const g=Ruin.lastCar.start(),q=g.lastCar;
  const pairs=new Uint8Array(36);
  let attempts=0,passes=0,first=null;
  const record=drive(g,g=>lastCarDriver(g,metres),()=>false,tick=>{
    if(!first && g.clock>=0)first={tick,rack:g.cars[1].steer};
    if(g.clock<0)return;
    for(const c of g.cars)if(c.id)for(const o of g.cars){
      if(c===o)continue;
      const gap=o.s-c.s,key=c.id*6+o.id;
      if(gap<=0 || gap>36){
        if(gap<=0 && pairs[key]===2)passes++;
        pairs[key]=0;
      }else if(Math.abs(c.x-o.x)<2.55){
        pairs[key]=gap>=5?1:0;
      }else if(pairs[key]===1){
        attempts++;pairs[key]=2;
      }
    }
  },tape);
  return {record,report:{metres,ticks:record.ticks,first,attempts,passes,contacts:q.contacts,
    phase:q.phase,cuts:q.cuts.map(({id,time,margin})=>({id,time,margin}))}};
}

function photo(){
  const g=Ruin.lastCar.start(),q=g.lastCar,[p,r]=g.cars;
  g.clock=30;g.cars=[p,r];p.passed=r.passed=4;
  q.cuts=[2,3,4,5].map(id=>({id}));
  p.s=g.end-.12;p.v=30;r.s=g.end-.32;r.v=60;
  Ruin.step(g,{gas:true});
  return {phase:q.phase,cut:q.cuts.at(-1),times:q.crossings[4]};
}

function grid(){
  let starts=0,won=0,winnable=0,contacts=0;
  for(let r=0;r<3;r++)for(let m=0;m<3;m++)for(let l=0;l<3;l++){
    let wins=0;
    for(const [d,x] of [[245,0],[365,0],[245,-1.5]]){
      const g=Ruin.lastCar.start(r,m,l);
      drive(g,g=>lastCarDriver(g,d,x),()=>false);
      contacts+=g.lastCar.contacts;
      if(g.lastCar.phase==='won')wins++;
      starts++;
    }
    if(wins)winnable++;
    won+=wins;
  }
  return {starts,won,winnable,contacts};
}

const plans=[245,365];
function measure(){
  const runs=plans.map(d=>duel(d));
  return {tapes:runs.map(run=>run.record),data:{
    courier:['clean','late','retry','van','stopped'].map(handoff),queue:queue(),
    pair:pair(),stress:stressMerges(),shifts:shifts(),grid:grid(),photo:photo(),
    adaptive:runs.map(run=>run.report)
  }};
}

if(!process.argv[2]?.startsWith('/'))throw Error('Supply an absolute path to an archived baseline');
await load(process.argv[2]);
const before=measure();
for(const [i,d] of plans.entries()){
  const {report}=duel(d,JSON.parse(JSON.stringify(before.tapes[i])));
  if(JSON.stringify(report)!==JSON.stringify(before.data.adaptive[i]))throw Error('Baseline replay diverged');
}
await load(import.meta.dir+'/..');
const after=measure();
const fixed=plans.map((d,i)=>duel(d,before.tapes[i]).report);
console.log(JSON.stringify({before:before.data,after:after.data,fixed},null,2));
