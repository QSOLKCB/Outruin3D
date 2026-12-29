// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 QSOL-IMC / Trent Slade and contributors.
// Adapted from QSOLKCB/VANILLAJS demos/pursuit-lab/js/{cases,sim}.js at
// b0aac97725e16e6797a2ff85a87ab716f3684cbd. Outruin3D uses 120 Hz, metres,
// its own touring chassis, continuous breakaways and traffic on the same ribbon.
(() => {
  'use strict';
  const {random,clamp,motion}=Ruin;
  const cases=[
    {name:'Phantom Runner',road:'Sunset Causeway',route:1,model:1,paint:0xb242f5,speed:55,gap:460,hits:5,traffic:145},
    {name:'Ghost Freight',road:'Red Mesa',route:0,model:2,paint:0x1681ff,speed:58,gap:520,hits:6,traffic:135},
    {name:'Night Courier',road:'Pine Ridge',route:0,model:0,paint:0x36f793,speed:61,gap:560,hits:6,traffic:125},
    {name:'Redline',road:'Neon Harbour',route:2,model:1,paint:0xfc2821,speed:64,gap:600,hits:7,traffic:115},
    {name:'Last Transmission',road:'Stormfront',route:1,model:2,paint:0xf9af32,speed:67,gap:640,hits:8,traffic:105}
  ];
  const rules=[
    {catch:85,contact:75,pace:-4,crash:10,spacing:1.24},
    {catch:70,contact:60,pace:0,crash:12,spacing:1},
    {catch:62,contact:52,pace:1,crash:16,spacing:.9}
  ];
  const lanes=[-6,-2,2,6],paints=[0x91796d,0x9eacbd,0x9b433c,0x51796b,0x36405c];
  function trafficLine(lane,s,gate){
    if(!gate)return lanes[lane];
    const d=gate.s-s,k=clamp(Math.min((148-d)/94,(100+d)/68));
    return Ruin.mix(lanes[lane],6*gate.side,k*k*(3-2*k));
  }
  function spawn(g,s){
    const q=g.pursuit,roll=q.roll;
    const first=Math.floor(roll()*4);
    for(let i=0;i<4;i++){
      const lane=(first+i)%4;
      if(q.traffic.some(c=>Math.abs(c.s-s)<(c.lane===lane?55:18)))continue;
      // A new car may already be inside a cordon, beyond the camera.
      const x=trafficLine(lane,s,q.blocks.find(b=>b.s-s<148 && b.s-s> -100));
      q.traffic.push({s,x,lane,v:44-lane*4,paint:paints[Math.floor(roll()*paints.length)],
        van:roll()<.24,hit:false,passed:false});
      break;
    }
  }
  // The support channel uses the simulation clock, including expiry and
  // pre-emption. Neither muted audio nor a missed render changes the call order.
  function transmit(g,key,priority=1){
    const q=g.pursuit;
    if(q.call && g.clock<q.call.until && q.call.priority>=priority)return false;
    q.call={key,priority,start:g.clock,until:g.clock+2.5};
    return true;
  }
  function block(s,side){
    return {s,side,warned:false,result:'',hitX:0};
  }
  function nextBlock(q){return q.blocks.find(b=>!b.result);}
  function unit(id,side,s,v=0){
    return {id,side,s,x:8.87*side,v,model:id===2?2:0,patrol:true,hp:100,paint:0xe9f1ff,
      lean:0,pitch:0,steer:0,vx:0};
  }
  function escort(g,dt){
    const q=g.pursuit,[p,t]=g.cars,first=q.blocks[0];
    if(q.units.length===1 && p.s>first.s+230){
      q.units.push(unit(3,-first.side,p.s-65,p.v));
      transmit(g,'cover');
    }
    for(const u of q.units){
      // Run along the open shoulder. The pilot car stops beyond the first
      // gate. The relief car comes up from behind to constrain the getaway.
      const leading=u.id===2;
      const target=leading?Math.min(first.s+55,p.s+19):p.s+23;
      const end=leading?first.s+55:Infinity;
      let desired=clamp(p.v+(target-u.s)*1.3,0,111);
      if(end<Infinity)desired=Math.min(desired,Math.sqrt(56*Math.max(0,end-u.s)));
      if(u.s<p.s && Math.abs(u.x-p.x)<2.6)desired=Math.min(desired,Math.max(0,p.v+(p.s-u.s-9)*2));
      u.v+=clamp(desired-u.v,-31*dt,17*dt);
      u.s=Math.min(end,u.s+u.v*dt);
      if(u.s===end)u.v=0;
      u.braking=desired<u.v-1||u.s===end;
    }
    const cover=q.units[1];
    q.boxed=!!cover && q.phase==='contact' && t.s>p.s && Math.abs(cover.s-t.s)<32;
    if(q.boxed&&!q.announced)q.announced=transmit(g,'press');
  }
  function roadblocks(g,old,oldX){
    const q=g.pursuit,p=g.cars[0],b=nextBlock(q);
    if(!b)return;
    const distance=b.s-p.s;
    if(!b.warned&&distance<=330){
      b.warned=true;
      transmit(g,(b.side<0?'left':'right')+(b===q.blocks[0]?'':'2'),4);
    }
    // Sweep the nose across the line and allow for the patrol car's half width.
    const plane=b.s-2.4;
    if(p.s<plane || old>=plane)return;
    const x=oldX+(p.x-oldX)*clamp((plane-old)/(p.s-old));
    if(x*b.side>=1.2){
      b.result='clear';q.score+=350;
      notice(g,'Roadblock clear  +350');event(g,'clear');
      transmit(g,'clear',2);
    }else{
      b.result='hit';b.hitX=x;
      p.v*=.58;p.hp=Math.max(0,p.hp-8);p.pitchRate=-.46;
      p.hit=.23;p.vx=3*b.side;q.chain=0;g.damage=.31;
      notice(g,'Barricade  −8 armour');event(g,'impact');
      transmit(g,'barrier',3);
    }
  }
  function dispatch(g,oldGap,oldHits,oldCrashes){
    const q=g.pursuit,[p,t]=g.cars,gap=t.s-p.s;
    if(!q.launched){
      q.launched=true;
      transmit(g,q.index%2?'go':'roll');
    }
    if(!q.airborne&&g.clock>=3.3){
      q.airborne=true;
      transmit(g,'air');
    }
    if(q.phase==='stopping'){
      transmit(g,q.index===cases.length-1?'done':'stop',6);
    }else if(q.crashes>oldCrashes){
      transmit(g,p.hp<=32?'low':'traffic',2);
    }else if(q.hits!==oldHits){
      if(q.hits===q.file.hits-1)transmit(g,'last',3);
      else if(q.hits===1)transmit(g,'bump',2);
      else if(q.hits===Math.ceil(q.file.hits/2))transmit(g,'smoke',2);
    }else if(oldGap>=0&&gap<0){
      transmit(g,'behind',3);
    }else if(oldGap>70&&gap<=70){
      transmit(g,'light');
    }else if(oldGap>275&&gap<=275){
      transmit(g,'closing');
    }
  }

  function start(model=0,level=1,index=0,score=0,armour=100,handling){
    const file=cases[index],rule=rules[level],g=Ruin.create(file.route,model,level);
    if(handling===Ruin.DYNAMIC)g.handling=handling;
    const [p,t]=g.cars;
    g.cars.length=2;g.gates=[];g.items=[];
    Object.assign(p,{x:0,paint:0xedeff1,patrol:true,hp:armour});
    Object.assign(t,{x:0,s:file.gap,v:file.speed+rule.pace,name:file.name,paint:file.paint,
      model:file.model,spec:Ruin.garage[file.model],suspect:true,burst:0});
    const side=index%2?1:-1;
    const q=g.pursuit={file,rule,index,entry:{score,armour},phase:'catch',remaining:rule.catch,
      score,chain:0,hits:0,passed:0,crashes:0,immune:0,spent:0,turbos:3,turbo:0,held:false,
      recover:false,latched:false,shoulder:0,traffic:[],spawn:1.4,reason:'',
      blocks:[block(925+index*43,side)],units:[unit(2,side,18)],boxed:false,call:null,
      roll:random(1988^Math.imul(index+1,0x9e3779b9))};
    for(let s=105;s<470;s+=84)spawn(g,s+q.roll()*30);
    return g;
  }
  function retry(g){
    if(g.casework)return Ruin.career.retry(g);
    const {entry,index}=g.pursuit;
    return start(g.model,g.level,index,entry.score,entry.armour,g.handling);
  }
  function next(g){
    const q=g.pursuit;
    if(q.phase!=='cleared')return null;
    return start(g.model,g.level,q.index+1,q.score,Math.min(100,g.cars[0].hp+30),g.handling);
  }
  function event(g,type,c=g.cars[0]){
    g.events.push({type,id:c.id,x:c.x,s:c.s});
  }
  function notice(g,text,time=1.35){g.notice=text;g.noticeTime=time;}
  function escape(g){
    const q=g.pursuit;
    q.phase='lost';g.done=true;
    q.reason=g.cars[0].hp<=0?'Patrol car disabled':'Target escaped';
    event(g,'escape');
  }
  function evade(g,dt){
    const q=g.pursuit,[p,t]=g.cars,gap=t.s-p.s;
    if(gap<0)q.recover=true;
    if(gap>32)q.recover=false;
    const career=g.casework?.stage===2,style=career?g.casework.id:-1;
    const surge=(style===2||style===4) && g.clock%9>6;
    const pace=q.file.speed+q.rule.pace-(q.boxed?4:0)+(surge?7:0);
    t.pitch*=Math.exp(-6*dt);
    t.burst=Math.max(0,t.burst-dt);
    const sprint=q.recover || q.latched || t.burst>0;
    const desired=sprint?Math.max(p.v+16,pace+17):pace;
    t.v+=clamp(desired-t.v,-22*dt,32*dt);
    t.s+=t.v*dt;
    let lane=4.55*Math.sin(g.clock*(.69+q.index*.041)+q.index)+Math.sin(g.clock*.24);
    if(style===0)lane+=1.22*Math.sin(g.clock*1.7);
    if(style>=3)lane=4.95*Math.sin(g.clock*1.14)+.86*Math.sin(g.clock*2);
    // Read the next slower car in travel time, then blend around its lane.
    let earliest=1.68;
    for(const c of q.traffic){
      const eta=(c.s-t.s)/Math.max(1,t.v-c.v);
      if(eta<-.26 || eta>earliest || Math.abs(c.x-lane)>2.8)continue;
      earliest=eta;
      lane=c.x+(c.x>0?-3.4:3.4);
    }
    if(q.recover && gap<8 && Math.abs(lane-p.x)<3)lane=p.x+(p.x>0?-3.8:3.8);
    // The suspect commits to the open lane before reaching the cordon.
    const gate=q.blocks.find(b=>b.s-t.s>=-9&&b.s-t.s<192);
    if(gate)lane=gate.side*3;
    else if(q.boxed)lane=clamp(lane,-4,4);
    t.vx+=clamp((lane-t.x)*13-6.2*t.vx,-20,20)*dt;
    t.x=clamp(t.x+t.vx*dt,-6.4,6.4);
    t.lean=clamp(t.vx*.011,-.05,.05);
    t.braking=t.v>desired+.5;
  }
  function advanceTraffic(q,dt){
    const cars=q.traffic;
    // Nose to tail. On a dead heat give the outside lane priority,
    // independent of spawn order. Speed recovers at 4 m/s².
    cars.sort((a,b)=>{
      if(a.s!==b.s)return b.s-a.s;
      const gate=q.blocks.find(block=>block.s-a.s> -128);
      return (gate?.side??1)*(b.x-a.x);
    });
    for(let i=0;i<cars.length;i++){
      const c=cars[i];
      c.old=c.s;
      const merging=q.blocks.some(b=>b.s-c.s<204 && b.s-c.s> -128);
      if(c.lane!==undefined){
        c.v=Math.min(44-c.lane*4,c.v+4*dt);
        for(let j=i-1;j>=0;j--){
          const front=cars[j],space=front.s-c.s;
          if(space>33)break;
          if(merging || Math.abs(c.x-front.x)<2.55){
            // Side-by-side arrivals must open a van-length gap before
            // their lanes converge. Leave ordinary following unchanged.
            const gain=merging && space<9?1.1:.58;
            const speed=Math.max(0,front.v+(space-9)*gain);
            c.v=Math.min(c.v,speed);
          }
        }
      }
      c.s+=c.v*dt;
    }
    // Check both neighbours at the same instant. The leader may have
    // to cross a faster car's lane too. Keep the inside open for patrol.
    for(let i=0;i<cars.length;i++){
      const c=cars[i];
      if(c.lane===undefined)continue;
      const gate=q.blocks.find(b=>b.s-c.s<148&&b.s-c.s> -100);
      const crowded=i>0 && cars[i-1].s-c.s<6.4 || i+1<cars.length && c.s-cars[i+1].s<6.4;
      if(gate && crowded)continue;
      const target=trafficLine(c.lane,c.s,gate);
      // Catch up gradually after yielding. Reserve the last eight metres
      // for the clear lane if a second cordon appeared close to this car.
      const d=gate?gate.s-c.s:0;
      const limit=d>8?Math.max(9*dt,Math.abs(target-c.x)*Math.min(1,c.v*dt/(d-8))):12*dt;
      c.x+=clamp(target-c.x,-limit,limit);
    }
  }
  function traffic(g,old,dt){
    const q=g.pursuit,p=g.cars[0];
    q.spawn-=dt;
    if(q.spawn<=0){
      if(q.traffic.length<24)spawn(g,p.s+420+q.roll()*130);
      q.spawn=q.file.traffic*q.rule.spacing/60;
    }
    advanceTraffic(q,dt);
    for(const c of q.traffic){
      const before=c.old-old,gap=c.s-p.s;
      if(!c.hit && Math.abs(c.x-p.x)<2.1 &&
        (Math.abs(gap)<(c.van?5.05:4.48) || before*gap<=0)){
        c.hit=true;c.deflect=p.x<c.x?1:-1;
        if(q.immune)continue;
        q.immune=.92;q.crashes++;q.chain=0;
        p.v*=.69;p.hp=Math.max(0,p.hp-q.rule.crash);p.hit=.23;p.pitchRate=-.36;
        p.vx=-4.9*c.deflect;g.damage=.32;
        event(g,'impact');notice(g,'Traffic  −'+q.rule.crash+' armour');
      }
      if(!c.passed && gap< -8){
        c.passed=true;
        if(!c.hit){
          q.passed++;q.chain=Math.min(4,q.chain+1);q.score+=100*q.chain;
        }
      }
    }
    q.traffic=q.traffic.filter(c=>c.s>p.s-50 && c.s<p.s+750);
  }
  function contact(g){
    const q=g.pursuit,[p,t]=g.cars;
    q.hits++;q.latched=true;t.hit=.26;t.burst=.85;p.v*=.81;
    // Transfer the closing speed into the breakaway, keeping the bumpers apart.
    t.s=Math.max(t.s,p.s+4.75);t.v=Math.max(t.v,p.v+3);
    p.pitchRate=-.43;t.pitch=.032;g.damage=.18;q.score+=500;
    event(g,'impact',t);event(g,'bump');
    notice(g,'Contact  '+q.hits+' / '+q.file.hits);
    if(q.hits===q.file.hits){
      q.phase='stopping';q.stop=0;q.boxed=false;
      q.score+=2000+Math.ceil(q.remaining)*100;
      q.turbo=0;p.nitro=false;
      p.v=Math.min(t.v-2,p.v);
      notice(g,'Target stopped',3);event(g,'clear');
    }
  }
  function pullOver(g,dt){
    const q=g.pursuit,[p,t]=g.cars;
    q.stop+=dt;
    for(const c of g.cars){
      c.braking=true;c.v=Math.max(0,c.v-50*dt);
      c.s+=dt*c.v;c.vx*=Math.exp(-7*dt);c.x+=c.vx*dt;c.lean*=Math.exp(-5*dt);
      c.pitch=-.025*clamp(c.v/12);
    }
    advanceTraffic(q,dt);
    for(const u of q.units){u.v=Math.max(0,u.v-50*dt);u.s+=u.v*dt;u.braking=true;}
    if(q.stop>=2.45){
      q.phase=g.casework?'filed':q.index===cases.length-1?'won':'cleared';g.done=true;
    }
  }
  function step(g,input,dt){
    const q=g.pursuit,[p,t]=g.cars;
    if(q.call&&g.clock>=q.call.until)q.call=null;
    for(const c of g.cars)c.hit=Math.max(0,c.hit-dt);
    if(q.phase==='stopping')return pullOver(g,dt);
    q.remaining=Math.max(0,q.remaining-dt);
    if(!q.remaining){
      escape(g);
      if(g.casework?.stage<2)q.reason='Time expired';
      return;
    }
    q.immune=Math.max(0,q.immune-dt);
    if(input.boost && !q.held && !q.turbo && q.spent<q.turbos && !input.brake){
      q.turbo=3;q.spent++;event(g,'turbo');
    }
    q.held=!!input.boost;
    p.braking=!!input.brake;p.nitro=q.turbo>0 && !p.braking;
    q.turbo=Math.max(0,q.turbo-dt);
    const old=p.s,before=t?t.s-old:0,oldX=p.x,oldHits=q.hits,oldCrashes=q.crashes;
    // Taller pursuit gearing keeps the heavier shells competitive in case five.
    motion(g,p,input.steer||0,input.gas?1:0,p.braking,q.top??(81+Math.max(-.5,(p.spec.max-66)*.3)),dt);
    escort(g,dt);
    if(t)evade(g,dt);
    traffic(g,old,dt);
    roadblocks(g,old,oldX);
    if(Math.abs(p.x)>8.1 && p.v>25){
      q.shoulder+=dt;
      if(q.shoulder>=1){p.hp--;q.shoulder--;}
    }
    if(p.hp<=0)return escape(g);
    if(g.casework?.stage<2)return Ruin.career.investigate(g,old,oldX,dt);
    const gap=t.s-p.s;
    if(q.phase==='catch' && gap<=150){
      q.phase='contact';q.remaining=q.rule.contact;
      const next=block(Math.max(q.blocks[0].s+560,t.s+412),-q.blocks[0].side);
      q.blocks.push(next);
      // At first sight this road is still beyond the camera. As with a
      // new spawn, initialise isolated cars already inside the opening.
      for(const c of q.traffic){
        if(c.lane===undefined || Math.abs(next.s-c.s)>32)continue;
        if(!q.traffic.some(o=>o!==c && Math.abs(c.s-o.s)<6.4))c.x=6*next.side;
      }
      transmit(g,'visual',2);
      notice(g,'In sight  ·  Bump the marked car',2.2);event(g,'sighted');
    }
    // A pass beside the suspect is legal. An overtake from behind by the
    // suspect never scores. Require separation before counting a new bump.
    if(gap>9)q.latched=false;
    if(q.phase==='contact' && !q.latched && !q.recover && before>0 &&
      gap<=4.75 && before>gap && p.v>25 && Math.abs(p.x-t.x)<1.9)contact(g);
    dispatch(g,before,oldHits,oldCrashes);
  }
  Ruin.pursuit={cases,start,retry,next,step,nextBlock,transmit};
})();
