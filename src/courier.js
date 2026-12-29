// Three continuous deliveries. Distance, deadlines, handoffs and cargo health
// live on the 120 Hz driving clock. The renderer never advances the contract.
(() => {
  'use strict';
  const {clamp,mix,random,motion,create}=Ruin;
  const manifests=[
    {load:'Glass optics',stops:['Ember Yard','West Quarry','Summit Lab'],side:1,at:[840,1800,2856]},
    {load:'Crystal cells',stops:['Pier Seven','Beacon Row','Tide Station'],side:-1,at:[912,1968,3072]},
    {load:'Wafer packs',stops:['Flux Tower','Switchyard','Arcade Labs'],side:1,at:[960,2064,3216]}
  ];
  const rules=[{extra:7,damage:.7},{extra:0,damage:1},{extra:-3,damage:1.2}];
  const limit=60/3.6,dwell=.6,length=96,tolerance=2.36;
  const key=(route,model,level)=>'courier.v1.'+route+'.'+model+'.'+level;
  function contract(route,level){
    const file=manifests[route];
    return file.at.map((s,i)=>{
      const distance=s-(file.at[i-1]||0);
      return {s,end:s+length,name:file.stops[i],x:file.side*(i===1?-5:5),
        seconds:Math.ceil(distance/50)+(i===0?10:8)+rules[level].extra};
    });
  }
  // Signal for 34 m before leaving the through lane. Hold the centre
  // through both stripes, then signal again before returning home.
  function laneTarget(c,stops){
    const home=(c.lane-1)*5;
    c.signal=0;
    if(!home)return 0;
    for(const b of stops){
      const approach=b.s-c.s,exit=c.s-b.end;
      if(approach>264 || exit>135)continue;
      if(approach>80)c.signal=-Math.sign(home);
      if(exit>=0)c.signal=Math.sign(home);
      const k=clamp(Math.min((230-approach)/150,(135-exit)/105));
      return home*(1-k*k*(3-2*k));
    }
    return home;
  }
  function traffic(route,level,stops){
    const roll=random(7816+route*97),fleet=[];
    for(let s=116;s<manifests[route].at[2];s+=188-30*level+roll()*41){
      const lane=Math.floor(roll()*3);
      const c={s,lane,v:22,van:roll()<.23,
        paint:[0x8e94ab,0xe0b48a,0x478fc0,0xad4267,0x2aa89a][Math.floor(roll()*5)]};
      c.x=laneTarget(c,stops);
      fleet.push(c);
    }
    return fleet;
  }
  function start(route=0,model=0,level=1){
    const g=create(route,model,level),p=g.cars[0],stops=contract(route,level);
    g.cars.length=1;g.gates=[];g.items=[];
    p.solo=true;p.x=0;
    g.end=stops[2].end;
    g.courier={load:manifests[route].load,stops,traffic:traffic(route,level,stops),receipts:[],
      health:100,stress:0,score:0,crashes:0,handoff:0,remaining:stops[0].seconds,
      phase:'driving',reason:'',legStart:0,rail:false,checkpoint:null};
    return g;
  }
  function destination(q){return q.stops[q.receipts.length];}
  function retry(g){
    const next=start(g.route,g.model,g.level),q=next.courier,cp=g.courier.checkpoint;
    if(g.handling===Ruin.DYNAMIC)next.handling=g.handling;
    if(!cp)return next;
    // Restore the previous successful handoff, including the exact traffic
    // positions. Copy the arrays so repeated retries cannot mutate the snapshot.
    Object.assign(next.cars[0],cp.car);
    Object.assign(q,{checkpoint:cp,score:cp.score,crashes:cp.crashes,health:cp.health,
      stress:cp.stress,receipts:cp.receipts.slice(),legStart:cp.car.s,
      traffic:cp.traffic.map(c=>({...c}))});
    q.remaining=destination(q).seconds;
    return next;
  }
  function notify(g,text,type,time=1.4){
    const p=g.cars[0];
    g.notice=text;g.noticeTime=time;
    g.events.push({type,id:0,s:p.s,x:p.x});
  }
  function fail(g,reason){
    const q=g.courier;
    q.reason=reason;q.phase='failed';g.done=true;
    notify(g,reason,'escape');
  }
  function damage(g,loss){
    const q=g.courier;
    q.health=Math.max(0,q.health-loss*rules[g.level].damage);
  }
  function shock(g,loss,source){
    const q=g.courier,before=q.health;
    damage(g,loss);q.crashes++;
    g.damage=.27;
    notify(g,source+'  −'+Math.ceil(before-q.health)+'% cargo','impact');
  }
  function flow(g,old,x,dt){
    const q=g.courier,p=g.cars[0];
    // The fleet starts in increasing distance order. Keep it that way
    // when a queue forms behind the driver, then accelerate out in order.
    for(let i=q.traffic.length-1;i>=0;i--){
      const c=q.traffic[i],front=q.traffic[i+1];
      const before=c.s-old,side=c.x-x;
      const yieldGap=c.van?6.4:5.9;
      let advance=Math.min(22,c.v+4*dt)*dt;
      if(front)advance=Math.min(advance,front.s-c.s-6.4);
      if(before<0 && Math.abs(side)<2.55)advance=Math.min(advance,p.s-c.s-yieldGap);
      c.s+=Math.max(0,advance);
      c.v=Math.max(0,advance)/dt;
      const target=laneTarget(c,q.stops),shift=clamp(target-c.x,-1.65*dt,1.65*dt);
      const gap=c.s-p.s,contact=c.van?5.05:4.48;
      // Leave an overtaker two seconds of room, using current speeds only.
      // Don't steer into a car alongside. Delayed lane changes catch up
      // at a bounded rate, including a van held on the delivery stripe.
      const offset=c.x-p.x;
      const free=gap<=-yieldGap || gap>=yieldGap+2*Math.max(0,p.v-c.v);
      if(free || Math.abs(offset+shift)>=5 || offset*shift>=0)c.x+=shift;
      if(Math.abs(target-c.x)>.001)c.signal=Math.sign(target-c.x);
      if(c.hit || before<0 || gap>contact)continue;
      const at=before<=contact?0:clamp((before-contact)/(before-gap));
      const near=mix(side,c.x-p.x,at),far=c.x-p.x;
      if(near*far>0 && Math.min(Math.abs(near),Math.abs(far))>2.17)continue;
      c.hit=true;c.deflect=near>0?1:-1;
      const closing=Math.max(0,p.v-c.v);
      shock(g,6+closing*.46+Math.abs(p.vx)*.55,'Traffic');
      p.v-=closing*.55;p.vx=-c.deflect*4.2;p.pitchRate=-.42;p.hit=.22;
    }
    q.traffic=q.traffic.filter(c=>c.s>=p.s-52);
  }
  function deliver(g,bay){
    const q=g.courier,p=g.cars[0];
    const points=Math.round(q.health*10)+Math.floor(q.remaining*20+1e-8);
    q.receipts.push({name:bay.name,health:q.health,time:bay.seconds-q.remaining,points});
    q.score+=points;q.handoff=0;
    notify(g,'Delivered  +'+points,'clear',2);
    const next=destination(q);
    if(!next){q.phase='delivered';g.done=true;return;}
    q.legStart=p.s;q.remaining=next.seconds;
    q.checkpoint={car:{...p},score:q.score,crashes:q.crashes,health:q.health,stress:q.stress,
      receipts:q.receipts.slice(),traffic:q.traffic.map(c=>({...c}))};
  }
  function step(g,input,dt){
    const p=g.cars[0],q=g.courier,bay=destination(q);
    const old=p.s,x=p.x,vx=p.vx;
    p.hit=Math.max(0,p.hit-dt);
    p.braking=!!input.brake;
    // Once the handoff has begun, touch auto-throttle cannot interrupt it.
    const gas=input.gas && !q.handoff;
    const lateral=motion(g,p,input.steer||0,gas?1:0,p.braking,p.spec.max,dt);
    // A short correction can settle. Holding a high load shifts the cases.
    q.stress+=(Math.abs(lateral)/9.81-q.stress)*(1-Math.exp(-dt/.38));
    damage(g,dt*(8*Math.max(0,q.stress-.82)+(Math.abs(p.x)>8.1&&p.v>18?4:0)));
    if(Math.abs(p.x)>=9.15 && !q.rail && p.v>14){
      q.rail=true;shock(g,5+Math.abs(vx)*1.4,'Guardrail');
    }
    if(Math.abs(p.x)<8.7)q.rail=false;
    flow(g,old,x,dt);
    const available=Math.min(dt,q.remaining);
    q.remaining-=available;
    if(!q.health)return fail(g,'Cargo destroyed');
    if(p.s>bay.end)return fail(g,'Missed delivery');
    const ready=p.s>=bay.s && Math.abs(p.x-bay.x)<=tolerance && p.v<=limit;
    q.handoff=ready?q.handoff+available:0;
    if(q.handoff+1e-9>=dwell)return deliver(g,bay);
    if(q.remaining<1e-9)fail(g,'Time expired');
  }
  function guide(g){
    const p=g.cars[0],q=g.courier,b=destination(q);
    if(!b)return 'Shift complete';
    const d=b.s-p.s,side=b.x<0?'Left':'Right';
    const braking=Math.max(0,(p.v*p.v-limit*limit)/34);
    if(q.handoff)return 'Unloading';
    if(p.v>limit && d<=braking+10)return 'Brake · 60 km/h';
    if(d<=0 && Math.abs(p.x-b.x)>tolerance)return p.x<b.x?'Move right':'Move left';
    if(d>0 && d<55 && p.v<3)return 'Drive into bay';
    if(d<=250)return side+' · 60 km/h';
    return side+' bay';
  }
  Ruin.courier={start,step,retry,key,contract,destination,guide,limit,dwell,length,tolerance};
})();
