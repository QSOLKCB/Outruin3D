// A solo run has one physical car. Timing, obstacles and the best-run trace use
// the same road coordinates as the shared 120 Hz chassis.
(() => {
  'use strict';
  const {clamp,mix,random,create,motion}=Ruin;
  const halfWidth=1.15,halfLength=2.4,missCost=2;
  const courses=[
    {name:'Mesa Slalom',end:2400,count:18,width:3.48,seed:408},
    {name:'Seabird Sprint',end:2160,count:15,width:3.94,seed:157},
    {name:'Night Circuit',end:2640,count:22,width:3.27,seed:713}
  ];
  function layout(route){
    const course=courses[route],roll=random(course.seed),flags=[],obstacles=[];
    const {end,count,width}=course;
    const line=[0,-1,1,1,-1,0,1,-1,1,0,-1,-1,1,-1,1,1,-1,0,1,-1,1,-1];
    const side=route===2?-1:1;
    for(let i=0;i<count;i++){
      const u=i/(count-1);
      const s=Math.round(112+u*(end-212)+(i?16*roll()-8:0));
      // The bridge crests on a sharp bend. Set up the chicane from the centre.
      const lane=route===1&&i===11?0:side*line[i];
      const x=lane*Math.round((2.4+1.75*u+roll()*.7)*10)/10;
      const half=Math.round((width+.75*(1-u)+(i===0?.5:0))*10)/10;
      flags.push({s,x,half});
      if(i===0)continue;
      const dir=x?Math.sign(x):i%2?1:-1;
      const at=s-26-Math.floor(roll()*12);
      const tyres=i%3===1;
      obstacles.push({gate:i,kind:tyres?'tyres':'wall',s:at,x:-dir*(x?2.37:5.7),
        half:tyres?1.8:2.4,depth:.6});
      if(i%4===0)obstacles.push({gate:i,kind:'tyres',s:at,x:dir*8.15,half:1.8,depth:.6});
    }
    return {course,flags,obstacles};
  }

  // Keys include the course revision. Time, splits and trace share one write.
  const key=(route,model,handling)=>Ruin.resultKey('flags.v1.'+route+'.'+model,handling);
  const total=run=>run.raw+run.misses*missCost;
  function decode(data,route,model,handling){
    if(!data || data.length>250000)return null;
    let record;
    try{record=JSON.parse(data);}catch{return null;}
    if(!record || record.key!==key(route,model,handling))return null;
    const {raw,misses,splits,trace}=record,{end,count}=courses[route];
    if(!Number.isFinite(raw)||raw<end/Ruin.garage[model].max||raw>1e9||
      !Number.isInteger(misses)||misses<0||misses>count||
      !Array.isArray(splits)||splits.length!==count||
      !splits.every((s,i)=>Number.isFinite(s)&&s>(splits[i-1]??0)&&s<total(record)))return null;
    if(!Array.isArray(trace)||trace.length<6||trace.length>4097*3||trace.length%3||
      trace[0]!==0||trace[1]!==0||trace[2]!==0||trace.at(-3)!==raw||trace.at(-2)!==end*100)return null;
    for(let i=0;i<trace.length;i+=3){
      const t=trace[i],s=trace[i+1],x=trace[i+2];
      if(!Number.isFinite(t)||!Number.isInteger(s)||!Number.isInteger(x)||Math.abs(x)>916||
        (i>0 && (t<=trace[i-3]||s<trace[i-2])))return null;
    }
    return record;
  }
  function records(read,save,handling){
    const session=new Map();
    function best(route,model){
      const k=key(route,model,handling),local=session.get(k);
      const disk=decode(read(k),route,model,handling);
      if(!local || (disk && total(disk)<=total(local)))return disk;
      return local;
    }
    function submit(g){
      const f=g.trial;
      if(!g.done||!f?.record||f.probe||g.handling!==handling||
        f.record.key!==key(g.route,g.model,handling))return false;
      const previous=best(g.route,g.model);
      if(previous && total(f.record)>=total(previous))return false;
      session.set(f.record.key,f.record);
      save(f.record.key,JSON.stringify(f.record));
      return true;
    }
    return {best,submit};
  }

  function start(route=1,model=0,best=null,handling){
    const g=create(route,model,0),p=g.cars[0],track=layout(route);
    if(handling===Ruin.DYNAMIC)g.handling=handling;
    if(best && best.key!==key(route,model,g.handling))best=null;
    g.cars.length=1;g.items=[];g.gates=[];
    g.end=track.course.end;
    g.r={...g.r,km:g.end/1000};
    p.x=0;p.solo=true;
    g.trial={...track,best,cursor:0,hits:0,streak:0,splits:[],delta:null,
      trace:[0,0,0],interval:.05,sample:1,ghost:null};
    return g;
  }
  // Store an elapsed time and two centimetre coordinates. Thin long traces in
  // place of an unbounded recording if the player sits still for minutes.
  function sample(f,time,s,x,finish=false){
    const a=f.trace;
    if(!finish && time+1e-8<f.interval*f.sample)return;
    if(a.length>=4096*3){
      let n=0;
      for(let i=0;i<a.length;i+=6){
        a[n++]=a[i];a[n++]=a[i+1];a[n++]=a[i+2];
      }
      a.length=n;f.interval*=2;
    }
    a.push(time,Math.round(s*100),Math.round(x*100)||0);
    f.sample=Math.floor((time+1e-8)/f.interval)+1;
  }
  // Advance the ghost by raw elapsed time. Penalty seconds affect the split
  // comparison only, so a miss never teleports the best car down the road.
  function playback(record,time){
    if(!record||time<0||time>record.raw)return null;
    const a=record.trace;
    let lo=0,hi=a.length/3-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(a[mid*3]<=time)lo=mid;else hi=mid;
    }
    const i=lo*3,j=i+3,t=clamp((time-a[i])/(a[j]-a[i]));
    const s=mix(a[i+1],a[j+1],t)/100,x=mix(a[i+2],a[j+2],t)/100;
    const yaw=Math.atan2(a[j+2]-a[i+2],Math.max((a[j]-a[i])*1700,a[j+1]-a[i+1]))*.7;
    return {s,x,yaw};
  }
  // Intersect the segment swept by the centre with a longitudinal interval,
  // then measure its full lateral extent over just that portion of the step.
  function sweep(from,x,p,s,depth=0){
    const front=s-halfLength-depth,back=s+halfLength+depth;
    if(p.s<front||from>back)return null;
    const ds=p.s-from;
    const a=ds?mix(x,p.x,clamp((front-from)/ds)):x;
    const b=ds?mix(x,p.x,clamp((back-from)/ds)):p.x;
    return [Math.min(a,b)-halfWidth,Math.max(a,b)+halfWidth];
  }
  function notify(g,text,type){
    const p=g.cars[0];
    g.notice=text;g.noticeTime=1.06;
    g.trial.fault=type==='impact'||type==='escape';
    g.events.push({type,id:0,x:p.x,s:p.s});
  }
  function strike(g,o,extent){
    const p=g.cars[0],f=g.trial;
    const overlap=Math.min(extent[1]-o.x+o.half,o.x+o.half-extent[0]);
    // Keep the exact v1.0.0 comparison in historical input replays.
    if(overlap<=(f.probe && !g.handling?0:1e-12))return;
    const side=p.x<o.x?-1:1;
    const severity=clamp(overlap/(halfWidth*1.65));
    const loss=Math.round(12+severity*(o.kind==='wall'?38:27));
    o.hit=g.clock;o.side=side;f.hits++;
    Ruin.dent(p,-side,1,severity>.5?2:1);
    p.v*=1-loss/100;p.vx=side*(1.7+severity*3.7);p.hit=.19;p.pitchRate=-.38;
    g.damage=.14+.15*severity;
    notify(g,(o.kind==='wall'?'Wall':'Tyres')+'  −'+loss+'% speed','impact');
  }
  function step(g,input,dt){
    const f=g.trial,p=g.cars[0],old=p.s,x=p.x;
    p.hit=Math.max(0,p.hit-dt);
    p.braking=!!input.brake;
    motion(g,p,input.steer||0,input.gas?1:0,p.braking,p.spec.max,dt);
    const timeAt=s=>g.clock-dt*(p.s-s)/(p.s-old);
    for(const o of f.obstacles){
      if(o.hit!==undefined)continue;
      const extent=sweep(old,x,p,o.s,o.depth);
      if(extent)strike(g,o,extent);
    }
    const flag=f.flags[f.cursor];
    if(flag){
      const extent=sweep(old,x,p,flag.s);
      if(extent){
        const clearance=Math.min(extent[0]-(flag.x-flag.half),flag.x+flag.half-extent[1]);
        if(f.probe)f.probe.clearance=Math.min(f.probe.clearance,clearance);
        // Decimal course edges can round a legal touch a few ulps outside.
        if(clearance<(f.probe && !g.handling?0:-1e-12))flag.missed=true;
      }
      if(p.s>=flag.s+halfLength){
        if(flag.missed){
          g.missed++;f.streak=0;
          notify(g,'Missed flag  +'+missCost+'.00 s','escape');
        }else{
          g.cleared++;f.streak++;
          notify(g,f.streak>1?'Clean  ×'+f.streak:'Clean gate','supply');
        }
        const split=timeAt(flag.s+halfLength)+g.missed*missCost;
        if(f.best)f.delta=split-f.best.splits[f.cursor];
        f.splits.push(split);f.cursor++;
      }
    }
    if(p.s>=g.end){
      const finish=timeAt(g.end);
      p.x=mix(x,p.x,(g.end-old)/(p.s-old));
      p.s=g.end;p.finished=finish;g.clock=finish;g.done=true;
      sample(f,finish,p.s,p.x,true);
      f.record={key:key(g.route,g.model,g.handling),raw:finish,misses:g.missed,splits:f.splits,trace:f.trace};
      notify(g,'Finish','clear');
    }else sample(f,g.clock,p.s,p.x);
    f.ghost=playback(f.best,g.clock);
  }
  Ruin.flagRun={start,step,layout,records,playback,decode,total,key,missCost,halfWidth,halfLength};
})();
