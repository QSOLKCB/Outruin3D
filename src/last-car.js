// Five timing lines, six unarmed cars. Each line closes when the last
// qualifying slot is taken. The trailing driver never has to reach the line.
(() => {
  'use strict';
  const {create,clamp,bend,motion,random}=Ruin;
  const key=(route,model,level)=>'last.v1.'+route+'.'+model+'.'+level;
  const order=(a,b)=>b.s-a.s || a.id-b.id;
  const rules=[
    {pace:-1.55,charge:.35,burst:1.35},
    {pace:-.15,charge:.28,burst:1.7},
    {pace:.35,charge:.25,burst:2.05}
  ];
  function start(route=0,model=0,level=1){
    const g=create(route,model,level),roll=random(g.r.seed+1283);
    const lines=Array.from({length:5},(_,i)=>g.end*(i+1)/5);
    g.r={...g.r,lines};g.items=[];g.gates=[];
    g.lastCar={rule:rules[level],phase:'racing',cuts:[],splits:[],contacts:0,
      crossings:lines.map(()=>[]),time:0};
    for(const c of g.cars){
      Object.assign(c,{solo:true,s:c.id*8,v:35,boost:.5,burst:0,passed:0,
        rockets:0,mines:0,coils:0,usedBurst:-1,rail:false});
      if(!c.id)continue;
      // Each rival has a repeatable lane preference, pace and attack point
      // per sector. Seeding ahead of time keeps these independent of exits.
      c.plan=lines.map(()=>({lane:(roll()-.5)*9,pace:(roll()-.5)*2.8,
        attack:185+roll()*385,burst:.8+roll()*.4}));
    }
    return g;
  }
  function safety(g){
    const p=g.cars[0],q=g.lastCar,field=g.cars.slice().sort(order);
    const last=field.at(-1),risk=p===last && field.length>1;
    const rival=risk?field.at(-2):last;
    const index=q.cuts.length,locked=p.passed>index;
    return {rank:field.indexOf(p)+1,risk,rival,field,locked,index,
      gap:Math.abs(rival.s-p.s),distance:Math.max(0,(g.r.lines[index]??g.end)-p.s)};
  }
  function signal(g,type,text){
    const p=g.cars[0];
    g.events.push({type,id:0,x:p.x,s:p.s});
    if(text){g.notice=text;g.noticeTime=1.55;}
  }
  // Reject a line if a neighbour is alongside or will cross the
  // passing corridor within a second at its current relative speed.
  function room(cars,c,front,x){
    if(Math.abs(x-front.x)<2.7)return false;
    for(const o of cars){
      if(o===front || o===c || o.x<Math.min(c.x,x)-2.7 || o.x>Math.max(c.x,x)+2.7)continue;
      const gap=o.s-c.s,end=gap+o.v-c.v;
      if(Math.min(gap,end)<6 && Math.max(gap,end)>-6)return false;
    }
    return true;
  }
  function rival(g,c,lead){
    const q=g.lastCar,plan=c.plan[Math.min(c.passed,4)];
    const curve=bend(g.r,c.s),remaining=(g.r.lines[c.passed]??Infinity)-c.s;
    const drift=1.7*Math.sin(c.s/(60+c.id*10)+c.phase);
    let aim=plan.lane+drift-clamp(bend(g.r,c.s+36)*290,-2,2);
    let nearest=36,front;
    for(const other of g.cars){
      const gap=other.s-c.s;
      if(other===c || gap< -5 || gap>nearest || Math.abs(other.x-c.x)>3.3)continue;
      nearest=gap;front=other;
    }
    const attack=c.usedBurst!==c.passed && remaining<=plan.attack && nearest>14;
    let limit=Infinity;
    if(front){
      const side=Math.sign(c.x-front.x)||1;
      const closing=Math.max(0,c.v-front.v);
      if(nearest<=5)aim=front.x+side*3.9;
      else if(Math.abs(front.x-c.x)<2.55 && nearest>12+2*closing && !c.burst && !attack){
        // Hold the wake while there is time to pull out later.
        aim=c.x;
      }else{
        const prefer=Math.abs(front.x)>4 && nearest>6+closing?-Math.sign(front.x):side;
        const left=clamp(front.x-3.9,-6.4,6.4),right=clamp(front.x+3.9,-6.4,6.4);
        const first=prefer<0?left:right,second=prefer<0?right:left;
        if(room(g.cars,c,front,first))aim=first;
        else if(nearest>6+closing && room(g.cars,c,front,second))aim=second;
        else{
          aim=c.x;
          limit=Math.max(1,front.v+(nearest-8)*.7);
        }
      }
    }
    const steer=clamp((clamp(aim,-6.4,6.4)-c.x)*.51-c.vx*.18,-1,1);
    if(attack && limit===Infinity){
      c.burst=plan.burst*q.rule.burst;c.usedBurst=c.passed;
    }
    const nitro=c.burst>0 && limit===Infinity;
    const chase=clamp((lead-c.s-18)*.056,0,4.2);
    const speed=g.cars[0].spec.max+q.rule.pace+plan.pace+(c.id-3)*.53+
      chase-Math.abs(curve)*219;
    return {steer,speed:Math.min(limit,speed),nitro};
  }
  function player(g,input,dt){
    const p=g.cars[0];
    g.draft=g.cars.some(o=>o.id && o.s-p.s>=5 && o.s-p.s<40 && Math.abs(o.x-p.x)<2.55);
    p.braking=!!input.brake;
    const nitro=!!input.boost && !p.braking && (p.nitro?p.boost>0:p.boost>=.1);
    if(nitro && !p.nitro)signal(g,'turbo');
    const tow=g.draft && input.gas && !p.braking;
    p.boost=clamp(p.boost+dt*(nitro?-.42:tow?.17:.013));
    return {steer:input.steer||0,speed:p.spec.max,nitro};
  }
  function bump(g,p){
    if(p.hit)return;
    p.hit=.45;p.nitro=false;g.damage=.19;g.lastCar.contacts++;
    signal(g,'impact');
  }
  // Resolve using the running order before the tick. A rear impact cannot
  // send the car in front past a checkpoint or push a car backwards.
  function contact(g,front,back){
    if(front.s-back.s>=4.8 || Math.abs(front.x-back.x)>=2.32)return;
    const side=front.x>=back.x?1:-1;
    if(front.old-back.old>=4.8-1e-8){
      back.s=Math.max(back.old,front.s-4.8);
      back.v=Math.min(back.v,Math.max(0,front.v-3));
      back.vx-=side*2;
    }else{
      const mid=clamp((front.x+back.x)*.5,-7.98,7.98);
      front.x=mid+side*1.16;back.x=mid-side*1.16;
      front.vx=side*Math.max(1,side*front.vx);
      back.vx=-side*Math.max(1,-side*back.vx);
    }
    if(!front.id || !back.id){
      if(!g.cars[0].hit){
        Ruin.dent(front,back.x-front.x,-1,1);
        Ruin.dent(back,front.x-back.x,1,1);
      }
      bump(g,g.cars[0]);
    }
  }
  function record(g,c,dt){
    const q=g.lastCar,index=c.passed,line=g.r.lines[index];
    if(line===undefined || c.s<line || c.old>=line)return;
    const time=g.clock-dt+dt*(line-c.old)/(c.s-c.old);
    q.crossings[index].push({id:c.id,time});c.passed++;
    return time;
  }
  function settle(g,dt){
    const q=g.lastCar,p=g.cars[0];
    while(!g.done){
      const i=q.cuts.length,slots=g.cars.length-1;
      const entries=q.crossings[i];
      if(entries.length<slots)break;
      // Fractional crossing time determines the last slot even on a single
      // tick. Exact ties favour the lower starting ID, as on the race grid.
      entries.sort((a,b)=>a.time-b.time || a.id-b.id);
      const through=entries.slice(0,slots);
      const out=g.cars.find(c=>!through.some(e=>e.id===c.id));
      const time=through.at(-1).time;
      const atLine=Ruin.mix(out.old,out.s,clamp(1-(g.clock-time)/dt));
      const margin=Math.max(0,g.r.lines[i]-atLine);
      q.cuts.push({id:out.id,name:out.name,time,place:slots+1,margin});
      if(!out.id || slots===1){
        q.phase=out.id?'won':'out';q.time=time;g.done=true;
        p.place=out.id?1:slots+1;p.nitro=false;
        if(out.id){p.finished=time;p.s=g.end;g.cars=[p];}
        signal(g,out.id?'clear':'escape');
        break;
      }
      g.cars=g.cars.filter(c=>c!==out);
      signal(g,'clear',out.name+' out  ·  '+(slots===2?'Final duel':slots+' remain'));
    }
  }
  function step(g,input,dt){
    const p=g.cars[0],cars=g.cars.slice().sort(order),lead=cars[0].s;
    // Read the entire pack before moving it. Eliminated drivers disappear
    // from steering, contact, draft and camera calculations together.
    const commands=cars.map(c=>c.id?rival(g,c,lead):player(g,input,dt));
    for(const [i,c] of cars.entries()){
      const command=commands[i];
      c.old=c.s;c.hit=Math.max(0,c.hit-dt);c.nitro=command.nitro;
      c.burst=Math.max(0,c.burst-dt);
      motion(g,c,command.steer,(c.id || input.gas)?1:0,c.braking,command.speed,dt);
    }
    if(Math.abs(p.x)>=9.15 && !p.rail){
      p.rail=true;p.v*=.86;bump(g,p);
    }
    if(Math.abs(p.x)<8.7)p.rail=false;
    let split;
    for(let i=0;i<cars.length;i++){
      for(let j=0;j<i;j++)contact(g,cars[j],cars[i]);
      const time=record(g,cars[i],dt);
      if(!cars[i].id)split=time;
    }
    settle(g,dt);
    // Don't award a split to a driver who crossed just after the last
    // qualifying slot was taken within this same tick.
    if(split!==undefined && g.lastCar.phase!=='out'){
      const q=g.lastCar;
      q.splits.push(split);
      if(!g.done){
        const before=p.boost;
        p.boost=clamp(before+q.rule.charge);
        if(p.passed>q.cuts.length){
          const gain=Math.round(100*(p.boost-before));
          signal(g,'supply','Through '+p.passed+(gain?'  ·  Nitro +'+gain+'%':''));
        }
      }
    }
  }
  Ruin.lastCar={key,rules,start,safety,step};
})();
