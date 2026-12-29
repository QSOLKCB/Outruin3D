// FPS supply stops. All distances in metres, +Z forward. No DOM dependencies.
(() => {
  'use strict';
  const {clamp,STEP}=Ruin;
  const roles=[
    {name:'Skirmisher',hp:72,speed:1.7,range:5,wind:.82,damage:10,delay:1.75},
    {name:'Marksman',hp:90,speed:1.1,range:10,wind:1.05,damage:16,delay:2.25},
    {name:'Enforcer',hp:142,speed:.95,range:4,wind:1.37,damage:23,delay:2.45}
  ];
  const loot=['Armour +45','Seekers +4','Nitro refill'];
  const weapons=[
    {name:'Vektor AR',type:'Carbine',colour:0xff752b,rounds:18,spare:90,damage:35,delay:.124,reload:1.08,zoom:.81,kick:1,sound:'gun'},
    {name:'Breach 6',type:'Scattergun',colour:0xffbd24,rounds:6,spare:30,damage:21,delay:.72,reload:1.6,zoom:.42,kick:1.9,sound:'breach'},
    {name:'Kite 36',type:'SMG',colour:0x31ecdc,rounds:36,spare:144,damage:19,delay:.064,reload:1.24,zoom:.62,kick:.56,sound:'kite'},
    {name:'Ion Pike',type:'Rail rifle',colour:0xb599ff,rounds:4,spare:20,damage:114,delay:1.04,reload:1.94,zoom:1.88,kick:1.45,sound:'rail'}
  ];
  // Metres. Width, length and these footprints drive the renderer, map and collision.
  const depots=[
    {name:'Kiln 09',light:0xff731e,width:32,length:48,
      cover:[[-5,7,3,2],[5,6,3,3],[-.6,12,4,2],[6,16,4,4],[-6,18,3,5],[0,21,4,1],
        [-12,12,4,3],[12,10,3,4],[-10,25,12,2],[10,25,12,2],
        [6,32,4,5],[-5,33,3,6],[-13,39,6,2],[10,40,6,3],[-3.5,41,3,2]],
      cases:[[-2,5],[10,19],[-10,35]],
      drivers:[[0,0,8.5],[1,5,12],[2,-3,22],[0,9,31],[1,-10,37],[2,-2.5,44]]},
    {name:'Tide Lock',light:0x13ddff,width:36,length:54,
      cover:[[-5.2,6,2.4,4],[4,8,4,2],[-1,12,2,4],[-6,15,3,2],[4,18,3,4],[-5,21,8,2],
        [13,8,4,6],[-12,10,3,5],[12,24,12,3],[-14,26,8,2],[1,29,7,3],
        [10,34,4,5],[-8,36,4,6],[-1,41,3,5],[11,44,7,3],[-11,47,6,3]],
      cases:[[11,17],[1.8,5],[-13,38]],
      drivers:[[1,-1,9],[0,7,12],[0,-5,18],[2,2,22],[1,-5,31],[0,13,38],[2,-10,43],[1,3,50]]},
    {name:'Grid Zero',light:0xff3996,width:40,length:60,
      cover:[[-5,7,3,3],[5,7,3,3],[0,11,5,2],[-6,14,2,3],[5,15,3,3],[-2,19,4,2],[5,21,2,2],
        [-13,9,5,4],[13,10,5,4],[-12,24,16,2],[12,24,16,2],[0,30,6,3],
        [-12,33,3,6],[10,34,4,7],[-5,40,4,5],[4,43,4,3],[-14,46,9,3],
        [14,47,12,2],[-3,52,5,3],[10,54,3,3]],
      cases:[[-15,39],[12,18],[-1,6]],
      drivers:[[0,1,8],[1,-4,12],[2,2.7,16],[0,-6,21],[1,5,27],[2,-8,34],
        [0,14,33],[1,-12,42],[0,4,49],[2,1,56]]}
  ];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function createRaid(route=0,level=1) {
    const map=depots[route];
    return {map,route,rules:Ruin.classes[level],t:0,p:{x:0,z:2,yaw:0,pitch:-.035,hp:100},
      boxes:map.cover.map(([x,z,w,d])=>({x,z,w,d})),exit:{x:0,z:map.length-1},
      cases:map.cases.map(([x,z],id)=>({id,x,z,taken:false})),
      enemies:map.drivers.map(([role,x,z],i)=>({role,x,z,hp:roles[role].hp,ready:1.9+i*.48,
        aim:null,hit:0,fall:0,flash:0,yaw:Math.atan2(-x,2-z),stride:i,pace:0,dx:0,dz:0})),
      slot:0,clips:weapons.map(w=>({loaded:w.rounds,reserve:w.spare})),
      get ammo(){return this.clips[this.slot];},
      get weapon(){return weapons[this.slot];},
      reload:0,wait:0,swap:0,lastCycle:false,recoil:0,damage:0,marker:0,ads:0,traces:[],
      travel:0,walk:0,kills:0,haul:0,result:'',message:'',note:0,events:[],lastUse:false,lastReload:false};
  }
  // Closest distance along a unit ground-plane ray to a full-height column.
  function wallRange(r,o,dx,dz) {
    let closest=Infinity;
    for(const b of r.boxes) {
      let lo=0,hi=closest;
      for(const axis of [0,1]) {
        const a=axis?b.z-o.z:b.x-o.x,half=(axis?b.d:b.w)/2,v=axis?dz:dx;
        if(Math.abs(v)<1e-9){
          if(Math.abs(a)>half){hi=-1;break;}
        }else{
          const u=(a-half)/v,w=(a+half)/v;
          lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
        }
      }
      if(hi>=lo) closest=lo;
    }
    return closest;
  }
  function clear(r,a,b) {
    const d=dist(a,b);
    return d<.001 || wallRange(r,a,(b.x-a.x)/d,(b.z-a.z)/d)>d;
  }
  function valid(r,x,z,rad) {
    return x>=rad-r.map.width/2 && x<=r.map.width/2-rad && z>=rad && z<=r.map.length-rad &&
      !r.boxes.some(b=>Math.abs(b.x-x)<b.w/2+rad && Math.abs(b.z-z)<b.d/2+rad);
  }
  function move(r,a,x,z) {
    const blocked=(x,z)=>!valid(r,x,z,.34) ||
      r.enemies.some(e=>e!==a && e.hp>0 && Math.hypot(e.x-x,e.z-z)<.78) ||
      (a!==r.p && Math.hypot(r.p.x-x,r.p.z-z)<1);
    if(!blocked(a.x+x,a.z))a.x+=x;
    if(!blocked(a.x,a.z+z))a.z+=z;
  }
  const eyeHeight=1.56;
  const stature=e=>e.role===2?2.08:1.9;
  // Collect intersections once per ray. Even a penetrating shot stops at steel.
  function trace(r,yaw,pitch) {
    const p=r.p,dx=Math.sin(yaw),dz=Math.cos(yaw),lift=Math.tan(pitch);
    const range=Math.min(wallRange(r,p,dx,dz),
      dx?(Math.sign(dx)*r.map.width/2-p.x)/dx:Infinity,
      dz?((dz>0?r.map.length:0)-p.z)/dz:Infinity,
      lift?((lift>0?8:0)-eyeHeight)/lift:Infinity);
    const hits=[];
    for(const e of r.enemies) {
      if(e.hp<=0)continue;
      const x=e.x-p.x,z=e.z-p.z,d=x*dx+z*dz;
      if(d<=0 || d>=range)continue;
      const y=eyeHeight+lift*d;
      if(y<0 || y>stature(e))continue;
      const radius=(e.role===2?.48:.382)*(y>stature(e)*.85?.67:1);
      if(Math.abs(x*dz-z*dx)>radius)continue;
      hits.push({e,head:y>stature(e)*.81,d});
    }
    hits.sort((a,b)=>a.d-b.d);
    return {hits,range,dx,dz,lift};
  }
  function sight(r) {
    return trace(r,r.p.yaw,r.p.pitch).hits[0]||null;
  }
  function nearby(r) {
    if(dist(r.p,r.exit)<2.1)return r.exit;
    return r.cases.find(c=>!c.taken && dist(c,r.p)<2.15 && clear(r,r.p,c));
  }
  function tell(r,msg){r.message=msg;r.note=1.6;}
  function use(r){
    const c=nearby(r);
    if(c===r.exit){
      if(r.haul)r.result='extracted';
      else tell(r,'Take at least one case');
    }else if(c) {
      c.taken=true;r.haul++;
      r.events.push('supply');tell(r,loot[c.id]+' secured');
    }
  }
  function selectWeapon(r,slot){
    if(!weapons[slot] || slot===r.slot || r.result)return;
    r.slot=slot;r.swap=.24;r.reload=0;r.recoil=0;
    r.wait=Math.max(.24,r.wait);r.ads=0;r.events.push('select');
  }
  function shoot(r) {
    const w=r.weapon,p=r.p;
    r.ammo.loaded--;r.wait=w.delay;r.recoil=.115;r.events.push(w.sound);
    const pellets=r.slot===1?9:1,rail=r.slot===3;
    r.marker=0;r.confirm=0;
    for(let i=0;i<pellets;i++){
      // One central pellet plus a repeatable cone. Sights tighten the spread.
      const a=i*Math.PI/4,b=i?(.058-.021*r.ads)*(i%2?.75:1):0;
      const ray=trace(r,p.yaw+Math.cos(a)*b,p.pitch+Math.sin(a)*b);
      let d=ray.range;
      for(const {e,head,d:distance} of ray.hits){
        e.hp=Math.max(0,e.hp-w.damage*(head?2:1));e.hit=.115;r.marker=.13;
        e.turn=Math.sign((e.x-p.x)*ray.dz-(e.z-p.z)*ray.dx);
        r.confirm=Math.max(r.confirm,!e.hp?3:head?2:1);
        if(!e.hp){
          r.kills++;e.aim=null;e.fall=.9;e.flash=0;
          r.events.push('impact','down'+e.role);
        }
        if(!rail){d=distance;break;}
      }
      r.traces.push({end:[p.x+ray.dx*d,eyeHeight+ray.lift*d,p.z+ray.dz*d],
        impact:!!ray.hits.length,slot:r.slot,age:0});
    }
  }
  function enemyStep(r,e,i,dt) {
    e.hit=Math.max(0,e.hit-dt);
    e.flash=Math.max(0,e.flash-dt);
    e.pace=Math.max(0,e.pace-6*dt);
    if(!e.hp){e.fall=Math.max(0,e.fall-dt);return;}
    const p=r.p,role=roles[e.role],d=dist(p,e);
    const yaw=Math.atan2(p.x-e.x,p.z-e.z),delta=yaw-e.yaw;
    if(!e.aim && d<22 && clear(r,e,p))
      e.yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*5,dt*5);
    if(e.aim) {
      // Committed shots cannot track a sidestep or penetrate cover.
      e.aim.left-=dt;
      if(e.aim.left<=0) {
        const a=e.aim,dx=p.x-e.x,dz=p.z-e.z;
        if(Math.abs(dx*a.dz-dz*a.dx)<.54 && dx*a.dx+dz*a.dz>0 && clear(r,e,p)) {
          p.hp=Math.max(0,p.hp-Math.round(role.damage*r.rules.raidDamage));r.damage=.34;r.events.push('impact');
          r.incoming=Math.atan2(-dx,-dz);
          if(!p.hp)r.result='down';
        }
        e.flash=.14;r.events.push('bolt');e.ready=r.t+role.delay*r.rules.raidDelay;e.aim=null;
      }
      return;
    }
    const dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
    if(d>(e.role===1?21:16) || !clear(r,e,p)) return;
    if(r.t>=e.ready) {
      e.yaw=yaw;e.aim={dx,dz,x:p.x,z:p.z,left:role.wind};
      return;
    }
    const approach=clamp((d-role.range)*.55,-.3,1);
    const strafe=Math.sin(r.t*1.82+i)*.57;
    const x=e.x,z=e.z;
    move(r,e,(dx*approach+dz*strafe)*role.speed*dt,(dz*approach-dx*strafe)*role.speed*dt);
    const step=Math.hypot(e.x-x,e.z-z);
    if(step>1e-6){
      e.dx=(e.x-x)/step;e.dz=(e.z-z)/step;
      e.stride+=step*5.4;e.pace=clamp(e.pace+dt*12);
    }
  }
  function look(r,yaw,pitch) {
    r.p.yaw+=yaw;
    r.p.pitch=clamp(r.p.pitch+pitch,-1.09,1.09);
  }
  function raidStep(r,input={},dt=STEP) {
    if(r.result)return;
    const p=r.p;
    r.t+=dt;
    for(const v of r.traces)v.age+=dt;
    if(r.traces.length && r.traces[0].age>.19)r.traces=r.traces.filter(v=>v.age<=.19);
    if(input.slot!=null)selectWeapon(r,input.slot);
    else if(input.cycle && !r.lastCycle)selectWeapon(r,(r.slot+input.cycle+weapons.length)%weapons.length);
    r.lastCycle=!!input.cycle;
    for(const k of ['swap','wait','recoil','marker','damage','note'])r[k]=Math.max(0,r[k]-dt);
    r.ads+=clamp((input.ads && !r.swap && !r.reload?1:0)-r.ads,-dt*7,dt*7);
    const speed=dt*(1-.57*r.ads);
    look(r,(input.turn||0)*speed*2.53,(input.tilt||0)*speed*1.95);
    const f=input.forward||0,a=input.side||0,amount=Math.hypot(f,a);
    const pace=(input.sprint&&!input.ads?7:4.65)*(1-.41*r.ads)*dt/Math.max(1,amount);
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    const ox=p.x,oz=p.z;
    move(r,p,(sn*f+cs*a)*pace,(cs*f-sn*a)*pace);
    const stride=Math.hypot(p.x-ox,p.z-oz);
    const step=Math.floor(r.travel/1.85);
    r.travel+=stride;
    if(Math.floor(r.travel/1.85)!==step)r.events.push('step'+(step%2));
    r.walk+=clamp((stride>.001?1:0)-r.walk,-dt*7,dt*7);
    if(input.use&&!r.lastUse)use(r);
    r.lastUse=!!input.use;
    if(r.result)return;
    const ammo=r.ammo,w=r.weapon;
    if(r.reload>0) {
      r.reload=Math.max(0,r.reload-dt);
      if(!r.reload) {
        const n=Math.min(w.rounds-ammo.loaded,ammo.reserve);
        ammo.loaded+=n;ammo.reserve-=n;r.events.push('rack');
      }
    }else if(!r.swap && (input.reload&&!r.lastReload || !ammo.loaded) && ammo.loaded<w.rounds && ammo.reserve) {
      r.reload=w.reload;r.events.push('reload');
    }else if(input.fire && !r.wait && ammo.loaded)shoot(r);
    r.lastReload=!!input.reload;
    for(let i=0;i<r.enemies.length&&!r.result;i++)enemyStep(r,r.enemies[i],i,dt);
  }
  function available(g) {
    return Ruin.combat(g) && !g.raidUsed && !g.done && !g.cars[0].down && g.cars[0].s>=g.end*.35 && g.cars[0].s<g.end*.52;
  }
  function enter(g) {
    if(!Ruin.combat(g) || g.raidUsed || (g.clock>=0 && !available(g)))return null;
    g.raidUsed=true;
    return g.raid=createRaid(g.route,g.level);
  }
  function settle(g) {
    const r=g.raid,p=g.cars[0];
    if(!r?.result)return;
    if(r.result==='extracted') {
      if(r.cases[0].taken){p.hp+=45;Ruin.patch(p);}
      if(r.cases[1].taken)p.rockets=Math.min(9,p.rockets+4);
      if(r.cases[2].taken)p.spare=true;
      g.supplies+=r.haul;
    }
    g.raid=null;
  }
  Ruin.depot={createRaid,raidStep,roles,weapons,selectWeapon,loot,clear,valid,wallRange,sight,nearby,look,eyeHeight,stature,available,enter,settle};
})();
