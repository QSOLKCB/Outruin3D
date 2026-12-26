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
  // Each bay has two flanking paths and a central route to the far shutter.
  const depots=[
    {name:'Kiln 09',light:0xff761c,
      cover:[[-5,7,3,2],[5,6,3,3],[-.6,12,4,2],[5.4,16,3,4],[-5,18,2,4],[0,21,4,1]],
      cases:[[-2,5],[6,11],[-2.9,19]],drivers:[[0,0,8.5],[1,5,12],[2,-2.8,22]]},
    {name:'Tide Lock',light:0x13ddff,
      cover:[[-5.2,6,2.4,4],[4,8,4,2],[-1,12,2,4],[-6,15,3,2],[4,18,3,4],[-2,21,4,1]],
      cases:[[6,14],[1.8,5],[-6,19]],drivers:[[1,-1,9],[0,6,12],[0,-5,18],[2,2,22]]},
    {name:'Grid Zero',light:0xf640a6,
      cover:[[-5,7,3,3],[5,7,3,3],[0,11,5,2],[-6,14,2,3],[5,15,3,3],[-2,19,4,2],[5,21,2,2]],
      cases:[[-7,18],[6,11],[-1,6]],drivers:[[0,1,8],[1,-4,12],[2,2.7,16],[0,-6,21],[1,5,24]]}
  ];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function createRaid(route=0) {
    const map=depots[route];
    return {map,route,t:0,p:{x:0,z:2,yaw:0,pitch:-.035,hp:100},
      boxes:map.cover.map(([x,z,w,d])=>({x,z,w,d})),exit:{x:0,z:25},
      cases:map.cases.map(([x,z],id)=>({id,x,z,taken:false})),
      enemies:map.drivers.map(([role,x,z],i)=>({role,x,z,hp:roles[role].hp,ready:1.9+i*.48,aim:null,hit:0,fall:0})),
      magazine:18,reserve:90,reload:0,wait:0,recoil:0,damage:0,marker:0,ads:0,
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
    return x>=rad-10 && x<=10-rad && z>=rad && z<=26-rad &&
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
  function sight(r) {
    const p=r.p,dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
    let range=wallRange(r,p,dx,dz),target=null;
    for(const e of r.enemies) {
      if(e.hp<=0)continue;
      const x=e.x-p.x,z=e.z-p.z,d=x*dx+z*dz;
      if(d<=0 || d>=range)continue;
      const y=eyeHeight+Math.tan(p.pitch)*d;
      if(y<0 || y>stature(e))continue;
      const radius=(e.role===2?.48:.382)*(y>stature(e)*.85?.67:1);
      if(Math.abs(x*dz-z*dx)>radius)continue;
      target={e,head:y>stature(e)*.81};range=d;
    }
    return target;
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
  function shoot(r) {
    r.magazine--;r.wait=.124;r.recoil=.115;r.events.push('gun');
    const hit=sight(r);
    if(!hit)return;
    const {e,head}=hit;
    e.hp=Math.max(0,e.hp-(head?70:35));e.hit=.115;r.marker=.13;
    if(!e.hp) {
      r.kills++;e.aim=null;e.fall=.32;
      r.events.push('impact');
    }
  }
  function enemyStep(r,e,i,dt) {
    e.hit=Math.max(0,e.hit-dt);
    if(!e.hp){e.fall=Math.max(0,e.fall-dt);return;}
    const p=r.p,role=roles[e.role],d=dist(p,e);
    if(e.aim) {
      // Committed shots cannot track a sidestep or penetrate cover.
      e.aim.left-=dt;
      if(e.aim.left<=0) {
        const a=e.aim,dx=p.x-e.x,dz=p.z-e.z;
        if(Math.abs(dx*a.dz-dz*a.dx)<.54 && dx*a.dx+dz*a.dz>0 && clear(r,e,p)) {
          p.hp=Math.max(0,p.hp-role.damage);r.damage=.34;r.events.push('impact');
          if(!p.hp)r.result='down';
        }
        r.events.push('bolt');e.ready=r.t+role.delay;e.aim=null;
      }
      return;
    }
    const dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
    if(d>16 || !clear(r,e,p)) return;
    if(r.t>=e.ready) {
      e.aim={dx,dz,x:p.x,z:p.z,left:role.wind};
      return;
    }
    const approach=clamp((d-role.range)*.55,-.3,1);
    const strafe=Math.sin(r.t*1.82+i)*.57;
    move(r,e,(dx*approach+dz*strafe)*role.speed*dt,(dz*approach-dx*strafe)*role.speed*dt);
  }
  function look(r,yaw,pitch) {
    r.p.yaw+=yaw;
    r.p.pitch=clamp(r.p.pitch+pitch,-1.09,1.09);
  }
  function raidStep(r,input={},dt=STEP) {
    if(r.result)return;
    const p=r.p;
    r.t+=dt;
    for(const k of ['wait','recoil','marker','damage','note'])r[k]=Math.max(0,r[k]-dt);
    r.ads+=clamp((input.ads?1:0)-r.ads,-dt*7,dt*7);
    const speed=dt*(1-.57*r.ads);
    look(r,(input.turn||0)*speed*2.53,(input.tilt||0)*speed*1.95);
    const f=input.forward||0,a=input.side||0,amount=Math.hypot(f,a);
    const pace=(input.sprint&&!input.ads?7:4.65)*(1-.41*r.ads)*dt/Math.max(1,amount);
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    const ox=p.x,oz=p.z;
    move(r,p,(sn*f+cs*a)*pace,(cs*f-sn*a)*pace);
    const stride=Math.hypot(p.x-ox,p.z-oz);
    r.travel+=stride;
    r.walk+=clamp((stride>.001?1:0)-r.walk,-dt*7,dt*7);
    if(input.use&&!r.lastUse)use(r);
    r.lastUse=!!input.use;
    if(r.result)return;
    if(r.reload>0) {
      r.reload=Math.max(0,r.reload-dt);
      if(!r.reload) {
        const n=Math.min(18-r.magazine,r.reserve);
        r.magazine+=n;r.reserve-=n;r.events.push('select');
      }
    }else if((input.reload&&!r.lastReload || !r.magazine) && r.magazine<18 && r.reserve) {
      r.reload=1.08;r.events.push('select');
    }else if(input.fire && !r.wait && r.magazine)shoot(r);
    r.lastReload=!!input.reload;
    for(let i=0;i<r.enemies.length&&!r.result;i++)enemyStep(r,r.enemies[i],i,dt);
  }
  function available(g) {
    return !g.raidUsed && !g.done && !g.cars[0].down && g.cars[0].s>=g.end*.35 && g.cars[0].s<g.end*.52;
  }
  function enter(g) {
    if(g.raidUsed || (g.clock>=0 && !available(g)))return null;
    g.raidUsed=true;
    return g.raid=createRaid(g.route);
  }
  function settle(g) {
    const r=g.raid,p=g.cars[0];
    if(!r?.result)return;
    if(r.result==='extracted') {
      if(r.cases[0].taken)p.hp+=45;
      if(r.cases[1].taken)p.rockets=Math.min(9,p.rockets+4);
      if(r.cases[2].taken)p.spare=true;
      g.supplies+=r.haul;
    }
    g.raid=null;
  }
  Ruin.depot={createRaid,raidStep,roles,loot,clear,valid,wallRange,sight,nearby,look,eyeHeight,stature,available,enter,settle};
})();
