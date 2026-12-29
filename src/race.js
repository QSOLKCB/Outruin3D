// Fixed-step simulation. Distance is longitudinal chainage, x is across the road.
globalThis.Ruin = (() => {
  'use strict';
  const routes = [
    {name:'Cinder Pass', km:4.8, region:'Redrock', seed:37, bend:1, rise:1},
    {name:'Breaker Bay', km:5.6, region:'Coast', seed:98, bend:1.21, rise:.66},
    {name:'Neon Divide', km:6.4, region:'Industrial', seed:222, bend:1.36, rise:1.15}
  ];
  const garage = [
    {name:'Jackal GT', paint:0xff5416, max:66, power:11, hp:120, grip:1.14, type:'All-rounder'},
    {name:'Mako XR', paint:0x00dce8, max:72, power:10, hp:94, grip:1.22, type:'Interceptor'},
    {name:'Rampart V8', paint:0xeae6cf, max:61, power:12, hp:162, grip:1.06, type:'Heavyweight'}
  ];
  // Speed offsets in m/s. Difficulty never changes during a run.
  const classes=[
    {name:'Tour',pace:-2.5,volley:1.32,damage:7,spacing:0,raidDelay:1.24,raidDamage:.76},
    {name:'Rival',pace:4.2,volley:.91,damage:11,spacing:570,raidDelay:1,raidDamage:1},
    {name:'Redline',pace:8.5,volley:.72,damage:14,spacing:420,raidDelay:.81,raidDamage:1.28}
  ];
  const weapons=[
    {name:'Seeker',code:'RKT',colour:'#6eeaff',delay:1.35},
    {name:'EMP',code:'EMP',colour:'#75faff',delay:4},
    {name:'Mine',code:'MIN',colour:'#ffb541',delay:1.5},
    {name:'Coil',code:'COIL',colour:'#db8aff',delay:1.65}
  ];
  const names=['YOU','VOLT','ROOK','FUSE','DUSK','RAZOR'];
  const paints=[0,0x04c1ff,0xfadb29,0xc755ff,0xff244c,0x80e659];
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  function random(seed) {
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  // An analytic ribbon keeps geometry, curvature, racing lines and hazards aligned.
  function centre(r,s) {
    if(r.path)return r.path(s);
    return r.bend*(51*Math.sin(s/151)+22*Math.sin(s/87+r.seed)+8*Math.sin(s/55));
  }
  function height(r,s) {
    if(r.elevation)return r.elevation(s);
    return r.rise*(5*Math.sin(s/110)+1.4*Math.sin(s/53+r.seed));
  }
  const slope=(r,s)=>(height(r,s+1)-height(r,s-1))*.5;
  const tangent=(r,s)=>(centre(r,s+1)-centre(r,s-1))*.5;
  const bend=(r,s)=>(tangent(r,s+2)-tangent(r,s-2))*.25;
  const STEP=1/120;
  // Integrate a raised-cosine change of slope over each bend. Rally and
  // drift share the same smooth joins to the straight between a pair of turns.
  function ribbon(turns){
    let x=0,z=0,heading=0;
    for(const n of turns){
      x+=(n.a-z)*heading;
      n.x=x;n.from=heading;
      x+=(n.b-n.a)*.5*(heading+n.to);z=n.b;heading=n.to;
    }
    return s=>{
      const n=turns.find(n=>s<n.b);
      if(!n)return x+(s-z)*heading;
      const d=s-n.a,u=Math.PI*d/(n.b-n.a);
      return n.x+n.from*d+(d<=0?0:.5*(n.to-n.from)*(d-Math.sin(u)*(n.b-n.a)/Math.PI));
    };
  }
  function create(route=0,model=0,level=1) {
    const rules=classes[level],r=routes[route], roll=random(r.seed), end=r.km*1000;
    const cars=names.map((name,id)=>{
      const spec=garage[id?id%3:model];
      return {id,name,spec,paint:id?paints[id]:spec.paint,model:id?id%3:model,
        x:id%2?3:-3,s:Math.floor((id+1)/2)*12,v:0,vx:0,steer:0,wheel:0,
        hp:spec.hp,shield:0,down:0,boost:1,nitro:false,heat:0,hot:false,
        jam:0,mines:3,coils:3,slot:0,burst:id && level?2.35+id*.22:0,burstDelay:6+id,lean:0,leanRate:0,pitch:0,pitchRate:0,
        reload:id?4+roll()*3:0,held:false,rockets:4,specialDelay:0,hit:0,flash:0,
        phase:roll()*6,finished:null,place:0,braking:false,slip:0};
    });
    const items=[];
    for(let s=140,i=0;s<end-90;s+=115+Math.floor(roll()*65),i++) {
      const x=[-6,-3,0,3,6][Math.floor(roll()*5)];
      const type=['boost','ammo','repair','boost','repair','ammo'][i%6];
      items.push({s,x,type,used:false});
      if(i%3!==0) items.push({s:s+42,x:x>=0?-4.8:4.8,type:'barrier',used:false});
    }
    // Persistent gates are visible to all six cars. A passed gate cannot hit twice.
    const gates=[];
    if(rules.spacing)for(let s=460,i=0;s<end-240;s+=rules.spacing,i++){
      const x=[-4.7,4.7,0,4.7,-4.7,0][(i+route)%6];
      gates.push({s,x,half:level===2?3.42:3.88});
    }
    // Give a driver following the guide at least a second to get clear of a gate.
    // A crate almost on a gate belongs in the gap, never behind a red panel.
    for(const o of items){
      const gate=gates.find(a=>Math.abs(a.s-o.s)<90);
      if(!gate)continue;
      if(o.type==='barrier')o.x=gate.x<0?6.5:-6.5;
      else if(Math.abs(gate.s-o.s)<22)o.x=gate.x;
    }
    return {route,r,model,end,cars,items,gates,level,rules,cleared:0,missed:0,
      shots:[],events:[],clock:-3,results:[],kills:0,
      supplies:0,wrecks:0,notice:'',noticeTime:0,damage:0,draft:false,done:false};
  }
  function position(g,p=g.cars[0]) {
    return p.place || 1+g.cars.filter(c=>c!==p && (c.place || c.s>p.s || (c.s===p.s && c.id<p.id))).length;
  }
  function target(g,p=g.cars[0],rocket=false) {
    let best=null,score=Infinity;
    for(const c of g.cars) {
      if(c===p || c.down || c.place || c.shield) continue;
      const d=c.s-p.s, x=Math.abs(c.x-p.x);
      if(d<=0 || d>(rocket?220:145) || (!rocket && x>(g.level?1.65+d*.017:2.45+d*.052))) continue;
      const value=d+x*6;
      if(value<score) {best=c;score=value;}
    }
    return best;
  }
  function inBeam(c,o) {
    return o && !o.down && !o.place && !o.shield && o.s>c.s && o.s-c.s<=155 && Math.abs(o.x-c.x)<=1.82;
  }
  function coilTarget(g,c) {
    return g.cars.reduce((near,o)=>inBeam(c,o) && (!near || o.s<near.s)?o:near,null);
  }
  function nextGate(g,c=g.cars[0]){
    return g.gates.find(gate=>gate.s>c.s);
  }
  function ammo(p,slot=p.slot) {
    return [p.rockets,Math.floor(p.boost*100)+'%',p.mines,p.coils][slot];
  }
  function say(g,msg) { g.notice=msg; g.noticeTime=1.6; }
  function event(g,type,c,extra) { g.events.push({type,x:c.x,s:c.s,id:c.id,at:g.clock,...extra}); }
  // Two bits per corner, rear left first. Cosmetic wear never feeds tyre forces or HP.
  function wear(c,side,end){
    return (c.scars>>((end>0?4:0)+(side>0?2:0)))&3;
  }
  function dent(c,x,z,severity){
    if(c.shield || c.down || c.place)return;
    // Historical Flag Run tapes pin the complete pristine object.
    c.scars??=0;
    for(let i=0;i<4;i++){
      if((i&1?x:-x)<-.18 || (i&2?z:-z)<-.18)continue;
      const level=(c.scars>>(2*i))&3;
      c.scars+=Math.min(3-level,severity)<<(2*i);
    }
  }
  function patch(c){
    if(c.hp>=c.spec.hp)c.scars=0;
    else for(let i=0;i<8;i+=2)if((c.scars>>i)&3)c.scars-=1<<i;
  }
  function hit(g,c,amount,owner,shock=0,x=0,z=-1,barrier=null) {
    if(c.shield>0 || c.down>0 || c.place) return;
    c.hp=Math.max(0,c.hp-amount);
    c.hit=.14;c.pitchRate-=.45*shock;
    c.v*=1-shock;
    dent(c,x,z,amount>=60?3:amount>=12||c.hp<c.spec.hp*.33?2:1);
    event(g,'impact',c,{x:c.x+clamp(x,-1,1),s:c.s+2*z,barrier});
    if(!c.id) g.damage=.38;
    if(c.hp) return;
    c.down=1.9;c.burst=0;c.jam=0;
    if(!c.id)c.wheel=c.steer=0;
    c.v*=.43;
    c.nitro=false;
    c.disabledByPlayer=owner===0&&c.id!==0;
    event(g,'wreck',c,{voice:c.disabledByPlayer?'down'+c.model:null});
    if(!c.id) {g.wrecks++; say(g,'Rebooting armour');}
    if(owner===0) {
      g.kills++;
      g.cars[0].boost=clamp(g.cars[0].boost+.35);
      say(g,c.name+' disabled  +35% nitro');
    }
  }
  function fire(g,c,t,kind) {
    const missile=kind==='rocket', enemy=kind==='bolt';
    const sign=t && t.s<c.s?-1:1;
    const v=enemy?c.v+sign*68:missile?173:295;
    const lane=t?t.x:c.x, life=enemy?2.4:missile?2.2:.69;
    g.shots.push({owner:c.id,kind,target:t?.id,x:c.x,s:c.s+sign*1.4,
      vx:t && !missile?(lane-c.x)/Math.max(.08,Math.abs(t.s-c.s)/Math.max(5,Math.abs(v-t.v))):0,
      v,life,sign});
    c.flash=.065;
    if(!enemy || !t.id) event(g,kind,c);
  }
  function secondary(g,c){
    const slot=c.slot;
    const fail=msg=>{if(g.noticeTime<=0)say(g,msg);};
    if(slot===0){
      if(!c.rockets)return fail('No seekers');
      const t=target(g,c,true);
      if(!t)return fail('No forward lock');
      fire(g,c,t,'rocket');c.rockets--;
    }else if(slot===1){
      if(c.boost<.30)return fail('EMP needs 30% nitro');
      const inside=o=>Math.hypot(o.s-c.s,o.x-c.x)<=38;
      g.shots=g.shots.filter(b=>b.owner===c.id || !inside(b));
      let count=0;
      for(const other of g.cars){
        if(other===c || other.place || other.shield || other.down || !inside(other))continue;
        other.jam=1.85;other.burst=0;other.v*=.81;count++;
      }
      c.boost-=.30;event(g,'emp',c);say(g,'EMP · '+count+' jammed');
    }else if(slot===2){
      if(!c.mines)return fail('No mines');
      c.mines--;
      g.shots.push({kind:'mine',owner:c.id,x:c.x,s:c.s-3,v:0,vx:0,life:8,sign:-1});
      event(g,'mine',c);say(g,'Mine deployed');
    }else{
      if(!c.coils)return fail('No coil charges');
      c.coils--;c.flash=.1;event(g,'coil',c);
      // Parallel to the current race lane. Pierce every unshielded car in line.
      for(const other of g.cars) {
        if(!inBeam(c,other))continue;
        hit(g,other,104,c.id,.19,c.x-other.x);
      }
    }
    // One common launcher lockout, including after changing slots.
    c.specialDelay=weapons[slot].delay;
  }
  // Clip relative projectile motion against the target rectangle. The first
  // shared instant matters even if the shot misses the longitudinal centre.
  function entry(s,x,ds,dx,reach,length=2.3){
    let lo=0,hi=1;
    if(ds){
      const a=(-length-s)/ds,b=(length-s)/ds;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }else if(Math.abs(s)>length)return Infinity;
    if(dx){
      const a=(-reach-x)/dx,b=(reach-x)/dx;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }else if(Math.abs(x)>reach)return Infinity;
    return lo<=hi?lo:Infinity;
  }
  function ordnance(g,dt) {
    for(const b of g.shots) {
      b.life-=dt;
      if(b.kind==='mine'){
        if(b.life>7.90 || b.life<=0)continue;
        let first=Infinity,victim,offset,end;
        const armed=dt?clamp(1-(7.9-b.life)/dt):1;
        for(const c of g.cars){
          if(c.id===b.owner || c.place || c.down || c.shield)continue;
          const ds=c.s-c.oldS,dx=c.x-c.oldX;
          const u=entry(c.oldS-b.s+ds*armed,c.oldX-b.x+dx*armed,ds*(1-armed),dx*(1-armed),2.32,2.6);
          if(u<first){
            first=u;victim=c;
            const t=mix(armed,1,u);
            offset=b.x-mix(c.oldX,c.x,t);end=b.s<mix(c.oldS,c.s,t)?-1:1;
          }
        }
        if(victim){
          hit(g,victim,92,b.owner,.42,offset,end);
          event(g,'blast',victim,{x:b.x,s:b.s});b.life=0;
        }
        continue;
      }
      const old=b.s,prev=b.x;
      b.s+=b.v*dt;
      if(b.kind==='rocket') b.x+=clamp(g.cars[b.target].x-b.x,-34*dt,34*dt);
      else b.x+=b.vx*dt;
      // Sweep each segment, including the target's motion, to avoid tunnelling.
      let first=Infinity,victim=null;
      for(const c of g.cars) {
        if(c.id===b.owner || c.place || c.down || c.shield) continue;
        const before=old-c.oldS,after=b.s-c.s;
        if(Math.min(before,after)>2.3 || Math.max(before,after)<-2.3) continue;
        const x=prev-c.oldX;
        const u=entry(before,x,after-before,b.x-c.x-x,b.kind==='rocket'?2:1.36);
        if(u<first || (u===first && victim && c.id<victim.id)){first=u;victim=c;}
      }
      if(victim){
        const rocket=b.kind==='rocket';
        const offset=mix(prev-victim.oldX,b.x-victim.x,first);
        const end=Math.sign(mix(old-victim.oldS,b.s-victim.s,first)) || (b.sign<0?1:-1);
        hit(g,victim,rocket?86:b.kind==='bolt'?(victim.id?5:g.rules.damage):(g.level?6:8),b.owner,rocket?.24:.014,offset,end);
        if(rocket) event(g,'blast',victim);
        b.life=0;
      }
    }
    g.shots=g.shots.filter(b=>b.life>0 && Math.abs(b.x)<20);
  }
  // Adapted from GameTricks Labs 16 & 20. Distribute acceleration requests
  // equally. Load transfer changes each tyre's combined force budget.
  function grip(ax,ay,mu,support=1,rear=1,probe=null) {
    const front=clamp(.5-ax*.54/(2.65*9.81*support),.2,.8);
    const shift=ay*.54/(2*1.58*9.81*support);
    // The optional Flag Run experiment stretches only the lateral axis
    // of the friction circle. Keep load transfer in actual acceleration units.
    const demand=Math.hypot(ax,probe?ay/probe.lateral:ay)/4;
    let delivered=0;
    for(let i=0;i<4;i++) {
      const axle=i<2?front:1-front;
      const load=clamp(axle*.5+(i%2?-shift:shift),0,axle);
      delivered+=Math.min(demand,mu*support*9.81*load*(i>=2?rear:1));
    }
    if(probe){
      probe.capacity=mu*support*9.81*probe.lateral;
      probe.utilisation=delivered/(mu*support*9.81);
    }
    return demand?delivered/(4*demand):1;
  }
  const DYNAMIC='dynamic.v1';
  const resultKey=(key,handling)=>handling===DYNAMIC?DYNAMIC+'.'+key:key;
  // Blend immediate transfer with the previous tick's sprung response.
  // Positive roll loads the left tyres. Work per unit mass throughout.
  const pitchGain=.0018,rollGain=.0023,springs=[1,1.1,.9];
  function dynamicGrip(c,ax,ay,support,shoulder,rear=1,probe=null){
    const normal=9.81*support;
    const front=clamp(.5-mix(c.pitch/pitchGain,ax,.55)*.54/(2.65*normal),.2,.8);
    const shift=mix(c.lean/rollGain,ay,.55)*.54/(2*1.58*normal);
    const left=Number(Math.abs(c.x-.79)>shoulder),right=Number(Math.abs(c.x+.79)>shoulder);
    c.rough=(left+right)*.5;
    // Meter drive and braking before clipping the combined request.
    // Keep some longitudinal authority even at full lateral demand.
    const lateral=ay/(probe?.lateral??1);
    const peak=c.spec.grip*normal;
    const ceiling=peak*(1-.43*c.rough)*(front+(1-front)*rear);
    const turn=clamp(Math.abs(lateral)/ceiling);
    const available=ceiling*Math.sqrt(1-(ax<0?.45:.65)*turn*turn);
    const drive=clamp(ax,-available,available);
    const demand=Math.hypot(drive,lateral);
    // Retain equal drive shares on a normal launch. Redistribute some
    // of the larger brake and boost demands towards the loaded tyres.
    const bias=ax<0?.28:c.nitro?.35:0;
    let delivered=0,budget=0;
    if(probe)probe.wheels=[];
    for(let i=0;i<4;i++){
      const axle=i<2?front:1-front;
      const load=clamp(axle*.5+(i%2?-shift:shift),0,axle);
      const loose=i%2?right:left;
      const capacity=peak*load*(loose?.57:1)*(i>=2?rear:1);
      const request=demand*mix(.25,load,bias);
      const force=Math.min(request,capacity);
      delivered+=force;budget+=capacity;
      if(probe)probe.wheels[i]={load,capacity,request,force,loose:!!loose};
    }
    const scale=demand?Math.min(1,delivered/demand):1;
    c.drive=drive*scale;
    c.lateral=ay*scale;
    const requested=Math.hypot(ax,lateral);
    c.slip=requested?1-Math.min(1,delivered/requested):0;
    if(probe){
      probe.capacity=budget*probe.lateral;
      probe.utilisation=delivered/budget;
      probe.cut=ax?1-drive/ax:0;
    }
  }
  // A touring-car steering rack adapted to the ribbon road. Keep the first
  // few degrees of stick travel usable even when speed limits the wheel angle.
  function turn(c,command,throttle,dt) {
    command=Number.isFinite(command)?clamp(command,-1,1):0;
    const v2=c.v*c.v;
    const aero=clamp((v2-36*36)/(45*45-36*36));
    const acceleration=13.5+(2+2.5*throttle)*aero;
    const lock=Math.min(.47/(1+.048*c.v),Math.atan2(2.65*acceleration,v2));
    const reversing=command*c.steer<0;
    const rate=reversing?24:command?14:18;
    c.steer+=clamp(command-c.steer,-rate*dt,rate*dt);
    const travel=1.55*dt;
    c.wheel+=clamp(c.steer*lock-c.wheel,-travel,travel);
    return v2*Math.tan(c.wheel)/2.65;
  }
  function drive(g,c,input,dt) {
    const p=g.cars[0], ai=c.id!==0;
    for(const k of ['shield','hit','flash','reload','specialDelay','jam','burst','burstDelay']) c[k]=Math.max(0,c[k]-dt);
    const trigger=!ai && input.rocket && !c.held;
    if(!ai)c.held=!!input.rocket;
    if(c.down) {
      c.down=Math.max(0,c.down-dt);
      c.s=Math.min(g.end-.1,c.s+c.v*dt);
      c.v*=1-dt;
      if(!c.down) {
        c.hp=c.spec.hp;c.scars=0;c.shield=3;c.boost=1;c.v=27;c.vx=0;c.x=clamp(c.x,-6,6);
        if(!ai) say(g,'Armour restored');
      }
      return;
    }
    const curve=bend(g.r,c.s);
    let steer=input.steer||0, throttle=input.gas?1:0, brake=input.brake;
    let speed=c.spec.max;
    if(ai) {
      const gap=c.s-p.s;
      const lane=5.45*Math.sin(c.phase+c.s/(80+c.id*11));
      let aim=lane-clamp(bend(g.r,c.s+42)*335,-1.6,1.6);
      for(const o of g.cars) {
        if(o===c || o.place || o.s<c.s || o.s-c.s>23 || Math.abs(o.x-c.x)>2.9) continue;
        aim=o.x+(o.x>0?-3.7:3.7);
      }
      for(const h of g.items) if(h.type==='barrier' && !h.used && h.s>c.s && h.s-c.s<44 && Math.abs(h.x-aim)<3)
        aim=0;
      const gate=nextGate(g,c);
      if(gate && gate.s-c.s<258){
        const offset=(c.id%3-1)*.89;
        aim=mix(aim,gate.x+offset+curve*60,clamp((258-gate.s+c.s)/60));
      }
      steer=clamp((aim-c.x)*.46-c.vx*.14,-1,1);
      // The pack can tow a rival into a short, visible passing burst.
      const tow=g.cars.some(o=>o!==c && !o.place && !o.down && o.s>c.s+4 && o.s<c.s+43 && Math.abs(o.x-c.x)<3.6);
      if(!c.jam && g.level && !c.burstDelay && c.v>38 && (tow || g.end-c.s<540)){
        c.burst=1.24+.19*g.level;c.burstDelay=9+c.id*.52;
      }
      speed=57+c.id*2.72+g.rules.pace-clamp(gap*.025,-4,2)-Math.abs(curve)*470;
      throttle=1; brake=false;
      if(!c.reload && !c.jam) {
        let t=null, distance=102;
        for(const o of g.cars) {
          const d=Math.abs(c.s-o.s);
          if(o===c || o.down || o.place || o.shield || d<8) continue;
          if(d<distance) { t=o;distance=d*(o.id?1:.45); }
        }
        if(t) fire(g,c,t,'bolt');
        c.reload=t?(1.85+c.id*.27)*g.rules.volley:.35;
      }
    } else {
      c.heat=Math.max(0,c.heat-dt*(c.hot?.54:input.fire?.08:.5));
      if(c.heat<.24) c.hot=false;
      if(input.fire && !c.jam && !c.reload && !c.hot) {
        fire(g,c,target(g),'gun'); c.reload=.093;c.heat+=.067;
        if(c.heat>=1) {c.heat=1;c.hot=true;}
      }
      if(trigger && !c.jam && !c.specialDelay)secondary(g,c);
      g.draft=g.cars.some(o=>o!==p && !o.down && !o.place && o.s>p.s && o.s-p.s<35 && Math.abs(o.x-p.x)<2.3);
    }
    c.braking=!!brake;
    c.nitro=!c.jam && (ai?c.burst>0:!!input.boost && !brake && (c.nitro?c.boost>0:c.boost>.08));
    if(c.spare && c.boost<=.08) {c.boost=1;c.spare=false;say(g,'Reserve nitro online');}
    c.boost=clamp(c.boost+dt*(c.nitro?-.28:!ai && g.draft?.16:input.boost && g.level?0:.042));
    motion(g,c,steer,throttle,brake,speed,dt,curve);
  }
  // Shared by all driving modes. Only this function advances
  // the driven chassis. Each mode owns its own throttle limits and boost rules.
  function motion(g,c,steer,throttle,brake,speed,dt,curve=bend(g.r,c.s)) {
    const rail=g.r.rail??9.15,shoulder=g.r.shoulder??8.1;
    const ai=c.id!==0,off=Math.abs(c.x)>shoulder;
    const drift=g.drift,dynamic=g.handling===DYNAMIC;
    const corner=(g.rally?.97:drift?.47:.37)*curve*c.v*c.v;
    let steering,downforce=1;
    if(ai) {
      c.steer+=((brake?steer*.82:steer)-c.steer)*dt*8;
      steering=c.steer*Math.min(19,c.v*1.4);
      downforce+=.6*clamp(c.v*c.v/(42*42));
    } else {
      steering=turn(c,steer,throttle,dt);
      // Ease drive torque at full lock and increase available grip with speed.
      throttle*=1-.48*c.steer*c.steer;
      downforce+=.68*clamp(c.v*c.v/(42*42));
    }
    const ax=drift?.spin?-13:brake?-17:drift?.pull?-12:c.jam?-2:c.nitro?16:throttle?throttle*(ai?11.6:c.spec.power)*(1-.43*clamp(c.v/speed)):-3;
    // A sliding rear axle loses lateral authority. The body's heading
    // also turns part of the remaining drive force into lateral demand.
    const sideDrive=drift && !drift.spin?Math.sin(drift.yaw)*Math.max(0,ax):0;
    const ay=steering+sideDrive+corner*(ai?.86:g.rally?0:.53);
    const limit=speed+(c.nitro?(ai?10:19):0);
    const longitudinal=drift && ax>0?ax*Math.cos(drift.yaw):ax;
    let propulsion,lateral,rough;
    if(dynamic){
      dynamicGrip(c,Math.max(-c.v/dt,longitudinal),ay,downforce,shoulder,drift?.rear,g.trial?.probe);
      propulsion=c.drive;lateral=c.lateral;rough=c.rough;
    }else{
      const scale=grip(ax,ay,c.spec.grip*(off?.57:1),downforce,drift?.rear,g.trial?.probe);
      c.slip=1-scale;
      propulsion=longitudinal*scale;lateral=ay*scale;rough=off?1:0;
    }
    propulsion+=c.nitro?6:0;
    const oldV=c.v;
    c.v=clamp(c.v+dt*(propulsion-rough*.24*c.v),0,Math.max(limit,c.v-dt*10));
    // Faster tyre recovery when the wheel is released or countersteered.
    const damping=drift?mix(1.65,3.45,drift.rear):ai?2.32:c.vx*c.steer<0?5.5:mix(3.8,1.28,Math.abs(c.steer));
    c.vx+=(lateral-corner-c.vx*damping-clamp(Math.abs(c.x)-(g.r.returnAt??7),0,2)*Math.sign(c.x)*3.4)*dt;
    const oldX=c.x,oldS=c.s;
    c.x+=c.vx*dt;
    if(Math.abs(c.x)>rail) {
      c.x=clamp(c.x,-rail,rail);
      c.vx*=-.29;
      c.v=c.v*(1-.36*dt);
      if(c.v>14 && !c.hit && (!ai || combat(g))) {
        if(combat(g))dent(c,c.x,0,Math.abs(c.vx)>3?2:1);
        if(!ai){c.hit=.14;event(g,'scrape',c,{x:c.x+Math.sign(c.x)});}
      }
    }
    // Lab 04 spring and damper on body attitude. The contact patches stay planted.
    const lean=clamp((dynamic?lateral:ay)*rollGain,-.052,.052);
    const pitch=clamp((dynamic?(c.v-oldV)/dt:propulsion)*pitchGain,-.035,.036);
    const rate=dynamic?springs[c.model]:1;
    c.leanRate+=((lean-c.lean)*158*rate-17*c.leanRate)*dt;
    c.pitchRate+=((pitch-c.pitch)*185*rate-18*c.pitchRate)*dt;
    c.lean+=dt*c.leanRate;c.pitch+=dt*c.pitchRate;
    const gate=nextGate(g,c);
    c.s+=dt*c.v;
    if(gate && c.s>=gate.s){
      const crossingX=mix(oldX,c.x,(gate.s-oldS)/(c.s-oldS));
      if(Math.abs(crossingX-gate.x)<=gate.half-1.1+1e-12){
        if(!ai){
          g.cleared++;c.boost=clamp(c.boost+.17);
          say(g,'Clean gate  +17% nitro');event(g,'supply',c);
        }
      }else{
        hit(g,c,22,-1,.45,crossingX-gate.x,1);event(g,'scrape',c);
        if(!c.shield && !c.down){c.jam=1.15;c.nitro=false;c.burst=0;}
        if(!ai){g.missed++;if(!c.down)say(g,'Gate hit');}
      }
    }
    return lateral; // Delivered lateral acceleration, used by fragile cargo.
  }
  const combat=g=>!(g.pursuit || g.trial || g.courier || g.relay || g.rally || g.drift || g.lastCar);
  function step(g,input={},dt=STEP) {
    if(g.done || g.raid) return;
    if(combat(g) && Number.isInteger(input.ordnance) && weapons[input.ordnance])g.cars[0].slot=input.ordnance;
    const old=g.clock;
    g.clock+=dt;
    if(Math.ceil(old)!==Math.ceil(g.clock) && old<=0) event(g,'tick',g.cars[0]);
    if(g.clock<0) return;
    g.damage=Math.max(0,g.damage-dt);
    g.noticeTime=Math.max(0,g.noticeTime-dt);
    if(g.lastCar)return Ruin.lastCar.step(g,input,dt);
    if(g.drift)return Ruin.drift.step(g,input,dt);
    if(g.rally)return Ruin.rally.step(g,input,dt);
    if(g.relay)return Ruin.relay.step(g,input,dt);
    if(g.courier)return Ruin.courier.step(g,input,dt);
    if(g.trial)return Ruin.flagRun.step(g,input,dt);
    if(g.pursuit)return Ruin.pursuit.step(g,input,dt);
    for(const c of g.cars) if(!c.place){
      c.oldS=c.s;c.oldX=c.x;
      drive(g,c,input,dt);
      // A bumper hit or roadside barrier later this tick can change speed.
      // Time the swept segment before resolving those impulses.
      if(c.s>=g.end)c.finished=g.clock-dt*clamp((c.s-g.end)/(c.s-c.oldS||1));
    }
    for(const c of g.cars) {
      if(c.place || c.down) continue;
      for(const o of g.cars) {
        if(c.down)break;
        if(o.id<=c.id || o.down || o.place)continue;
        const s=c.oldS-o.oldS,x=c.oldX-o.oldX;
        if(Math.min(s,c.s-o.s)>4.55 || Math.max(s,c.s-o.s)<-4.55)continue;
        const u=entry(s,x,c.s-o.s-s,c.x-o.x-x,2.17,4.55);
        // Use the established end poses for sustained contact. A complete
        // pass-through uses entry order. Never push again on separation.
        const apart=Math.abs(c.s-o.s)>4.55 || Math.abs(c.x-o.x)>2.17;
        if(u===Infinity || (!u && apart))continue;
        const order=apart?u:1;
        const side=mix(x,c.x-o.x,order)>0?1:-1;
        const back=mix(s,c.s-o.s,order)<0?c:o,front=back===c?o:c;
        if(back.v>front.v) {
          const dv=back.v-front.v;
          back.v-=dv*.65;front.v+=dv*.35;
          if(dv>7) {
            const offset=front.x-back.x;
            dent(back,offset,1,dv>24?2:1);
            event(g,'impact',back,{s:back.s+2});
            hit(g,front,7,back.id,0,-offset);
          }
        }
        if(u>0 && Math.abs(x)>2.17 && (o.vx-c.vx)*side>3){
          dent(c,-side,o.s-c.s,1);dent(o,side,c.s-o.s,1);
          event(g,'scrape',c,{x:c.x-side});
        }
        c.vx+=side*dt*28; o.vx-=side*dt*28;
      }
      for(const h of g.items) {
        if(c.down)break;
        if(h.used || h.s<c.oldS-2 || h.s>c.s+2)continue;
        const u=entry(c.oldS-h.s,c.oldX-h.x,c.s-c.oldS,c.x-c.oldX,2.1,2);
        if(u===Infinity)continue;
        if(h.type==='barrier') {
          hit(g,c,12,-1,.27,h.x-mix(c.oldX,c.x,u),1,h);
          if(c.shield)event(g,'scrape',c,{barrier:h});
          h.used=true;continue;
        }
        if(c.id!==0) continue;
        h.used=true;g.supplies++;event(g,'supply',c);
        if(h.type==='repair'){c.hp=Math.max(c.hp,Math.min(c.spec.hp,c.hp+55));patch(c);say(g,'Armour repair');}
        if(h.type==='boost'){c.boost=1;say(g,'Nitro full');}
        if(h.type==='ammo'){c.rockets=Math.min(c.rockets+3,9);c.mines=Math.min(5,c.mines+1);c.coils=Math.min(5,c.coils+1);c.heat=0;c.hot=false;say(g,'Weapons reloaded');}
      }
    }
    const crossing=g.cars.filter(c=>!c.place && c.s>=g.end);
    for(const c of crossing.sort((a,b)=>a.finished-b.finished || a.id-b.id)) {
      c.finished=Math.max(0,c.finished); c.place=g.results.push(c.id);
      if(!c.id) g.done=true;
    }
    ordnance(g,dt);
  }
  return {routes,garage,classes,weapons,ammo,inBeam,coilTarget,nextGate,clamp,mix,random,centre,height,slope,tangent,bend,create,position,target,grip,step,STEP,motion,combat,ribbon,DYNAMIC,resultKey,wear,dent,patch};
})();
