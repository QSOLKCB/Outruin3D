// A solo, distance-scored drift event. The signed body angle is independent
// of the wheel angle. Steering and rear grip generate yaw, never score directly.
(() => {
  'use strict';
  const {create,clamp,motion,tangent,ribbon}=Ruin;
  const deg=180/Math.PI;
  const routes=[
    {name:'Mesa Sweep',first:1,turns:[1,1,2,1,2,2,1,2],gap:90},
    {name:'Tideway',first:-1,turns:[2,1,2,3,1,3,2,1,3,2],gap:78},
    {name:'Afterglow',first:1,turns:[2,3,2,2,3,1,3,3,2,1,3,2],gap:66}
  ];
  const rules=[
    {minimum:12,exit:5.8,align:10,window:5.6,goal:2200},
    {minimum:18,exit:4.8,align:8,window:4.4,goal:3800},
    {minimum:24,exit:3.8,align:6,window:3.5,goal:5300}
  ];
  const key=(route,model,level)=>'drift.v1.'+route+'.'+model+'.'+level;
  function profile(route,level=1){
    const course=routes[route];
    let a=216;
    const corners=course.turns.map((grade,i)=>{
      const side=course.first*(i%2?-1:1),b=a+156-12*grade;
      const turn={a,apex:(a+b)/2,b,exit:b+48,side,to:side*(.26+.096*grade)};
      a=turn.exit+course.gap+(i%3)*6;
      return turn;
    });
    const end=corners.at(-1).exit+96;
    return {...Ruin.routes[route],name:course.name,exitWidth:rules[level].exit,path:ribbon(corners),corners,
      elevation:s=>3.8*Math.sin(s/121+route)+1.4*Math.sin(s/52),end,km:end/1000};
  }
  function start(route=0,model=0,level=1){
    const g=create(route,model,level),p=g.cars[0],r=profile(route,level),rule=rules[level];
    g.r=r;g.end=r.end;g.gates=[];g.items=[];g.cars=[p];
    Object.assign(p,{x:0,solo:true,boost:0,tyreNoise:0});
    g.drift={rule,index:0,corner:r.corners[0],yaw:0,rate:0,rear:1,pull:false,angle:0,spin:0,spins:0,
      distance:0,valid:false,spoiled:false,qualified:false,pending:0,score:0,bonus:0,clean:0,
      streak:0,best:0,chainTime:0,drifts:0,metres:0,peak:0,history:[],trail:[],goal:rule.goal*r.corners.length};
    return g;
  }
  function event(g,type){
    const p=g.cars[0];
    g.events.push({type,id:0,x:p.x,s:p.s});
  }
  function notice(g,line,fault=false){
    g.notice=line;g.noticeTime=1.16;g.drift.fault=fault;
  }
  function drop(q){
    q.streak=0;q.chainTime=0;
  }
  function spoil(g,reason){
    const q=g.drift;
    if(!q.spoiled || q.streak)notice(g,reason,true);
    drop(q);q.pending=0;q.distance=0;q.qualified=false;
    if(q.corner && g.cars[0].s>=q.corner.a)q.spoiled=true;
  }
  // World-space velocity follows X = centre(s) + lateral displacement.
  // Positive slip means the nose points to the right of the travel vector.
  function slip(r,p,yaw){
    const slope=tangent(r,p.s);
    return p.v<1?0:(yaw+Math.atan(slope)-Math.atan2(slope*p.v+p.vx,p.v))*deg;
  }
  function handle(g,input,dt){
    const p=g.cars[0],q=g.drift,steer=clamp(input.steer||0,-1,1);
    p.hit=Math.max(0,p.hit-dt);
    q.pull=!!input.handbrake && !q.spin && p.v>10;
    p.braking=!!input.brake||q.pull||!!q.spin;
    const grip=q.pull?.24:1-.36*clamp(Math.abs(q.angle)/35);
    // A deliberate catch restores rear authority faster. Fade it near
    // straight ahead, where a tiny stick correction should have no effect.
    const catchSlide=g.handling===Ruin.DYNAMIC && !q.pull && !q.spin?
      clamp(-steer*q.angle/24):0;
    const target=grip+catchSlide*(1-grip)*.45;
    q.rear+=clamp(target-q.rear,-dt*6,dt*(1.55+catchSlide));
    motion(g,p,q.spin?0:steer,!q.spin&&input.gas?1:0,!!input.brake,p.spec.max,dt);
    if(q.spin){
      q.spin=Math.max(0,q.spin-dt);
      const u=1-q.spin;
      q.yaw=q.spin?Ruin.mix(q.spinStart,Math.sign(q.spinStart)*2*Math.PI,u*(2-u)):0;
      q.angle=0;p.tyreNoise=q.spin;
      return;
    }
    // Loss of rear force allows the front axle to rotate the car. Easing
    // off or countersteering damps yaw and lets the back tyres hook up.
    const speed=clamp((p.v-10)/19),loose=1-q.rear;
    const torque=p.steer*speed*(.07+1.56*loose+.28*p.slip);
    const align=q.pull?.29:input.brake?4.3:input.gas?1.12:2.1;
    const damping=q.rate*q.yaw>0?1+.65*catchSlide:1;
    q.rate+=dt*9*(torque-(align+1.8*catchSlide)*q.yaw-damping*q.rate);
    q.yaw+=dt*q.rate;
    q.angle=slip(g.r,p,q.yaw);
    p.tyreNoise=speed*clamp((Math.abs(q.angle)-7)/24);
    if(Math.abs(q.angle)>54){
      q.spins++;q.spin=1;q.spinStart=q.yaw;q.rate=0;
      p.v*=.59;p.vx*=.24;g.damage=.22;
      event(g,'scrape');spoil(g,'Spin out');
    }
  }
  // Each metre can pay once. Peak value is at 32 degrees and falls off
  // towards a spin. Neither steering at rest nor waiting accrues points.
  function rate(angle,speed){
    if(angle<10 || angle>48 || speed<18)return 0;
    const quality=angle<=32?(angle-10)/22:(48-angle)/16;
    return (3+10*quality)*clamp(speed/47,.4,1.38);
  }
  const multiplier=q=>Math.min(5,q.streak+1);
  function bank(g,x){
    const q=g.drift,p=g.cars[0],n=q.corner,rule=q.rule;
    const clean=q.qualified && Math.abs(x)<=rule.exit && Math.abs(q.angle)<=rule.align &&
      Math.abs(p.vx)<=4 && !q.pull && p.v>=18;
    const factor=multiplier(q),bonus=clean?500*factor:0;
    const points=q.qualified?Math.round(q.pending*factor)+bonus:0;
    if(q.qualified){
      q.score+=points;q.streak++;q.best=Math.max(q.best,q.streak);
      q.chainTime=rule.window;q.drifts++;q.metres+=q.distance;
      if(clean){q.bonus+=bonus;q.clean++;}
      event(g,clean?'clear':'supply');
      notice(g,(clean?'Clean exit':'Drift')+'  +'+points+'  ·  ×'+factor);
    }else{
      drop(q);
      notice(g,q.spoiled?'Corner void':'Missed drift',true);
    }
    q.history.push({points,bonus,metres:q.distance,clean,factor:q.qualified?factor:0});
    q.index++;q.corner=g.r.corners[q.index];
    q.pending=q.distance=0;q.valid=q.qualified=q.spoiled=false;
  }
  // Sample both rear tyre contact patches at fixed physics ticks. Nothing
  // depends on how many frames the renderer drew between these samples.
  function trace(g){
    const {r,drift:q}=g,p=g.cars[0],trail=q.trail,last=trail.at(-1);
    while(trail.length && trail[0].s<p.s-28)trail.shift();
    if(p.tyreNoise<.05 || last && p.s-last.s<.82)return;
    const yaw=Math.atan(tangent(r,p.s))+q.yaw,sin=Math.sin(yaw),cos=Math.cos(yaw);
    const x=Ruin.centre(r,p.s)+p.x-1.46*sin;
    const tyres=[-1,1].map(d=>{
      const z=p.s-1.46*cos-d*sin;
      return [x+d*cos,Ruin.height(r,z)+.064,z];
    });
    trail.push({tyres,s:p.s,t:g.clock,intensity:p.tyreNoise});
  }
  function step(g,input,dt){
    const q=g.drift,p=g.cars[0],old=p.s,oldX=p.x,n=q.corner;
    handle(g,input,dt);
    trace(g);
    if(n && q.chainTime && !q.qualified){
      q.chainTime=Math.max(0,q.chainTime-dt);
      if(!q.chainTime){drop(q);notice(g,'Chain expired',true);}
    }
    q.valid=false;
    if(n){
      const ds=Math.max(0,Math.min(p.s,n.b)-Math.max(old,n.a));
      if(!q.spin && p.v<12 && (q.distance || q.streak))spoil(g,'Too slow');
      if(q.spin || Math.abs(p.x)>8.1){
        if(!q.spin && (q.streak || p.s>=n.a && !q.spoiled))spoil(g,'Outside the line');
        if(q.spin && p.s>=n.a)q.spoiled=true;
      }
      if(ds && !q.spoiled){
        const angle=q.angle*n.side,points=rate(angle,p.v);
        if(points){
          q.distance+=ds;q.pending+=points*ds;q.valid=true;
          q.peak=Math.max(q.peak,angle);
          if(q.distance>=q.rule.minimum)q.qualified=true;
        }
      }
      if(p.s>=n.exit)bank(g,Ruin.mix(oldX,p.x,clamp((n.exit-old)/(p.s-old))));
    }
    if(p.s>=g.end){p.s=g.end;g.done=true;}
  }
  const grade=q=>q.score>=q.goal?'Gold':q.score>=q.goal*.68?'Silver':q.score>=q.goal*.38?'Bronze':'Run complete';
  Ruin.drift={routes,rules,key,profile,start,slip,rate,multiplier,grade,step};
})();
