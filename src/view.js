(() => {
  'use strict';
  const {mesh,body,wheel,contact,axes,add,mul,sub,road,horizon,routes,centre,height,slope,
    tangent,clamp,mix,target,random}=Ruin;
  function supply(type) {
    const {box,quad,finish}=mesh();
    if(type==='barrier') {
      box(0,.5,0,2.52,1,.92,0x251d21);
      for(let i=-2;i<=2;i++){
        const x=i*.45;
        quad([x-.265,.11,-.47],[x-.04,.11,-.47],[x+.24,.89,-.47],[x+.015,.89,-.47],0xff6429,3);
      }
      box(0,1.05,0,1.89,.13,.26,0xff2c14,3);
    } else {
      const col={ammo:0xffae21,boost:0x00eaff,repair:0x95ff38}[type];
      box(0,0,0,1.46,1.34,1.24,0x132030,1);
      for(const d of [-1,1]) {
        box(d*.72,0,0,.086,1.44,1.32,col,3);
        box(0,d*.647,0,1.48,.095,1.33,col,3);
      }
      if(type==='repair') {
        box(0,0,-.654,.214,.909,.09,col,3);
        box(0,0,-.654,.894,.215,.09,col,3);
      } else if(type==='ammo') {
        for(let j=-1;j<=1;j++) box(j*.275,0,-.654,.154,.742,.087,col,3);
      } else {
        for(let j=0;j<2;j++) for(const d of [-1,1]) {
          const pt=(x,y)=>[x*d,y+.43-j*.437,-.68];
          quad(pt(0,0),pt(.46,-.33),pt(.46,-.56),pt(0,-.23),col,3);
        }
      }
    }
    return finish();
  }
  function view(canvas,fx) {
    const renderer=Ruin.renderer(canvas) || Ruin.software(canvas);
    const ctx=fx.getContext('2d'),roll=random(61);
    const depot=Ruin.depotView(renderer,ctx);
    let chase=null;
    const store=new Map(),chunks=new Map(), particles=[];
    const memo=(key,fn)=>{if(!store.has(key)) store.set(key,fn());return store.get(key);};
    let cam,w,h,r,stage,player,menu,focus,inSight;
    const world=(x,s,y=0)=>[centre(r,s)+x,height(r,s)+y,s];
    function project(pos) {
      const [x,y,z]=sub(pos,cam.eye);
      const dot=v=>x*v[0]+y*v[1]+z*v[2];
      const d=dot(cam.basis[2]);
      if(d<.35) return null;
      const k=h*.5*cam.f/d;
      return [w/2+dot(cam.basis[0])*k,h/2-dot(cam.basis[1])*k,k];
    }
    function halo(p,size,color,strength=1) {
      if(!p) return;
      const [x,y,k]=p,rad=Math.max(1,k*size);
      if(x<-rad || x>w+rad || y<-rad || y>h+rad) return;
      const gradient=ctx.createRadialGradient(x,y,0,x,y,rad);
      gradient.addColorStop(0,color+'ef');gradient.addColorStop(.29,color+'77');gradient.addColorStop(1,color+'00');
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=strength;
      ctx.fillStyle=gradient;ctx.fillRect(x-rad,y-rad,2*rad,2*rad);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }
    function spawn(v,col,count,size=1) {
      for(let i=0;i<count;i++){
        const t=.15+roll()*.66;
        particles.push({pos:[...v],vx:(roll()-.5)*11*size,vy:roll()*7*size,
          vz:(roll()-.5)*8*size,t,life:t,size:(.06+roll()*.18)*size,col});
      }
    }
    function effect(e) {
      const v=world(e.x,e.s,.91);
      if(e.type==='wreck' || e.type==='blast'){
        spawn(v,'#ff510c',34,2.55);spawn(v,'#ffda4e',20,1.3);
      } else if(e.type==='impact' || e.type==='scrape') spawn(v,'#ffb736',9);
      else if(e.type==='supply') spawn(v,'#4affed',16);
    }
    function drawParticles(dt) {
      for(let i=particles.length-1;i>=0;i--){
        const a=particles[i];
        if((a.t-=dt)<=0){particles.splice(i,1);continue;}
        a.pos[0]+=a.vx*dt;a.pos[1]+=a.vy*dt;a.pos[2]+=a.vz*dt;a.vy-=9.8*dt;
        const p=project(a.pos);
        if(!p)continue;
        const radius=Math.min(75,p[2]*a.size*a.t/a.life);
        ctx.fillStyle=a.col;ctx.globalAlpha=a.t/a.life;
        ctx.fillRect(p[0]-radius/2,p[1]-radius/2,radius,radius);
        halo(p,a.size*2,a.col,a.t/a.life*.69);
      }
      ctx.globalAlpha=1;
    }
    function car(c,time,near) {
      const {x,s,model,paint}=c;
      const at=world(x,s,.025);
      const yaw=Math.atan(tangent(r,s))+Math.atan2(c.vx,Math.max(17,c.v))*.7;
      const grade=Math.atan(slope(r,s)*Math.cos(yaw));
      const pitch=grade+(c.nitro?.017:c.braking?-.03:0);
      const bank=clamp(c.steer*c.v*.00072,-.041,.041);
      const basis=axes(yaw,pitch,bank);
      const point=(a,b,d)=>add(at,add(mul(basis[0],a),add(mul(basis[1],b),mul(basis[2],d))));
      renderer.draw(memo('contact',contact),world(x,s,.046),axes(yaw,grade));
      const lod=!near || (renderer.low && c.id!==0);
      const key='body/'+[model,paint,lod].join('/');
      renderer.draw(memo(key,()=>body(model,paint,lod)),at,basis,c.hit>0?.54:c.down?.18:0);
      for(const side of [-1,1]) {
        if(near || !renderer.low) for(const end of [-1,1]) {
          const pos=point(side*1.014,.428,end*1.46);
          renderer.draw(memo('wheel'+lod,()=>wheel(lod)),pos,
            axes(yaw+(side<0?Math.PI:0)+(end===1?.26*c.steer:0),-side*s/.424));
        }
        if(near) {
          halo(project(point(.67*side,.714,-2.405)),c.braking?.92:.57,model===1?'#20ddff':'#ff1e08',c.braking?.88:.45);
          if(c.nitro) {
            halo(project(point(.74*side,.33,-2.64)),.75,'#00c8ff');
            halo(project(point(.74*side,.33,-2.92-.2*Math.sin(time*48))),.48,'#009cff');
          }
          if(c.flash>0) halo(project(point(.993*side,1.36,1.49)),.96,'#ff9600');
        }
      }
      if(!menu && c.id && !c.place && !c.down && c===focus) {
        const p=project(point(0,1,0));
        if(!p) return;
        if(c.s-player.s<4) return;
        const rad=clamp(p[2]*1.72,19,w*.25),y=p[1]-rad*.80;
        ctx.save();ctx.translate(p[0],y);
        {
          ctx.strokeStyle=inSight?'#ffb239':'#40e4ff';ctx.lineWidth=2;
          for(const d of [-1,1]) {
            ctx.beginPath();ctx.moveTo(d*(rad-9),2);ctx.lineTo(d*rad,2);
            ctx.lineTo(d*rad,Math.min(rad,16));ctx.stroke();
          }
        }
        const length=clamp(rad*1.5,39,79);
        ctx.fillStyle='#151018ba';ctx.fillRect(-length/2,-7,length,4);
        ctx.fillStyle='#ff9530';ctx.fillRect(-length/2,-7,length*c.hp/c.spec.hp,4);
        ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 12px sans-serif';
        ctx.shadowColor='#000';ctx.shadowBlur=4;
        ctx.fillText(c.name+'  '+Math.round(c.s-player.s)+' m',0,-12);
        if(!inSight && player.rockets>0) {
          ctx.fillStyle='#60edff';ctx.fillText('SEEKER',0,-26);
        }
        ctx.restore();
      }
    }
    function draw(g,mode,time,dt,far=false,quality=1) {
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w || !h) return;
      const ratio=Math.min(1.65,devicePixelRatio,Math.sqrt((renderer.low?(menu?900000:384000):2450000)/(w*h)))*quality;
      const width=Math.max(1,Math.round(w*ratio)),heightPx=Math.max(1,Math.round(h*ratio));
      if(canvas.width!==width || canvas.height!==heightPx){canvas.width=width;canvas.height=heightPx;}
      if(fx.width!==w || fx.height!==h){fx.width=w;fx.height=h;}
      ctx.clearRect(0,0,w,h);
      if(g.raid){depot(g.raid,w,h);return;}
      const aspect=w/h,vertical=aspect<.93;
      stage=g.route;r=routes[stage];player=g.cars[0];menu=mode==='menu';
      focus=target(g,player,true);inSight=focus===target(g);
      const s=menu?160:player.s,x=menu?1.5:player.x;
      const yaw=Math.atan(tangent(r,s));
      if(menu){
        const angle=yaw+.845+.037*Math.sin(time*.31);
        const dist=vertical?8.45:7.65;
        const eye=add(world(x,s,vertical?2.02:2.055),[-dist*Math.sin(angle),0,-dist*Math.cos(angle)]);
        const f=vertical?aspect*2.66:Math.max(1.18,Math.min(2.11,aspect*1.106));
        cam={eye,basis:axes(angle-(vertical?0:Math.atan(.36*aspect/f)),vertical?-.152:-.097),f,aspect};
      } else {
        // Blend chassis travel, road ahead and the changing gap to the pack.
        const reset=!chase || chase.car!==player || !dt || Math.abs(chase.s-s)>20;
        const follow=(from,to,rate)=>reset?to:mix(from,to,-Math.expm1(-rate*dt));
        chase??={};
        const a=chase;
        a.car=player;a.s=s;
        const near=g.cars.slice(1).reduce((n,c)=>c.place?n:Math.max(n,clamp((11-Math.hypot(c.x-x,c.s-s))/7)),0);
        a.pack=follow(a.pack,near,4);
        a.high=follow(a.high,far?1:0,5);
        a.speed=follow(a.speed,player.v,3.6);
        a.boost=follow(a.boost,player.nitro?1:0,6);
        const travel=Math.atan2(player.vx,Math.max(16,player.v));
        const preview=Math.atan(tangent(r,s+6.5+.32*a.speed));
        a.yaw=follow(a.yaw,mix(yaw,preview,.45)+travel*.46,10);
        a.bank=follow(a.bank,player.steer*player.v*.00041,5);
        const distance=7.05+a.high*3.5+a.speed*.009+a.pack*.35;
        const raise=2.88+a.high*1.88+a.pack*.22;
        const eye=add(world(x,s,raise),[-distance*Math.sin(a.yaw),0,-distance*Math.cos(a.yaw)]);
        eye[1]-=distance*Math.cos(a.yaw)*slope(r,s);
        const shake=g.damage*Math.sin(time*96)*.039;
        const pitch=-.137-.102*a.high+slope(r,s)*.83+shake;
        cam={eye,basis:axes(a.yaw+travel*.029,pitch,a.bank+shake),
          f:(1.69-.14*a.high)*Math.min(1,.65+aspect*.51)/(1+a.speed*.0014+a.boost*.12+a.pack*.04),aspect};
      }
      renderer.begin(cam,stage,time);
      renderer.draw(memo('sky'+stage,()=>horizon(stage)),[cam.eye[0],-5,cam.eye[2]]);
      const section=Math.floor(s/96);
      for(const [key,entry] of chunks) if(entry.stage!==stage || Math.abs(entry.i-section)>6) chunks.delete(key);
      for(let i=section+(renderer.low?2:5);i>=section-1;i--) {
        const key=stage+'/'+i;
        if(!chunks.has(key)) chunks.set(key,{stage,i,data:road(r,stage,i)});
        renderer.draw(chunks.get(key).data);
      }
      if(menu) car({...player,x,s},time,true);
      else {
        for(const o of g.items) {
          if(o.used || o.s<s-4 || o.s>s+185)continue;
          const a=o.type==='barrier',v=world(o.x,o.s,a?0:1.15+.18*Math.sin(time*3));
          renderer.draw(memo(o.type,()=>supply(o.type)),v,axes(Math.atan(tangent(r,o.s))));
          if(!a) halo(project(v),2.45,({ammo:'#ff831a',boost:'#00f5ff',repair:'#aaff00'})[o.type],.38);
        }
        for(const c of [...g.cars].sort((a,b)=>b.s-a.s)){
          if(c.s<s-3 || c.s>s+215 || (c.id && c.place))continue;
          car(c,time,c.s-s<35);
        }
        for(const b of g.shots){
          // A rear attack is outside the chase camera until just before impact.
          const closing=b.v-player.v;
          const eta=(s-b.s)/(closing||.001);
          if(b.kind==='bolt' && b.target===0 && b.s<s && eta>0 && eta<1.3 &&
             Math.abs(b.x+b.vx*eta-x)<1.9) {
            const a=w/2+clamp((b.x+b.vx*eta-x)*w*.045,-w*.17,w*.17);
            const y=h*.845;
            ctx.fillStyle='#ff3e14';ctx.beginPath();
            ctx.moveTo(a,y-11);ctx.lineTo(a+14,y+6);ctx.lineTo(a,y+1);ctx.lineTo(a-14,y+6);ctx.fill();
            halo([a,y,1],31,'#ff4800',.76);
          }
          if(b.s<s-1) continue;
          const p=project(world(b.x,b.s,1.16)),q=project(world(b.x,b.s-b.sign*(b.kind==='gun'?3.8:1.41),1.16));
          if(!p || !q) continue;
          ctx.strokeStyle=b.kind==='bolt'?'#ff341b':b.kind==='rocket'?'#00dfff':'#ffd855';
          ctx.lineWidth=clamp(p[2]*(b.kind==='bolt'?.18:.066),1.6,13);
          ctx.beginPath();ctx.moveTo(...p.slice(0,2));ctx.lineTo(...q.slice(0,2));ctx.stroke();
          halo(p,b.kind==='gun'?.27:.86,ctx.strokeStyle);
        }
        if(player.nitro || player.v>69) {
          ctx.strokeStyle='#ccf6ff55';ctx.lineWidth=1.55;
          for(let i=0;i<39;i++){
            const k=(i*.323+time*1.8)%1;
            const a=i*2.4,dx=Math.cos(a)*w*.64,dy=Math.sin(a)*h*.69;
            ctx.beginPath();ctx.moveTo(w/2+dx*(.53+k*.58),h*.4+dy*(.53+k*.58));
            ctx.lineTo(w/2+dx*(.59+k*.6),h*.4+dy*(.59+k*.6));ctx.stroke();
          }
        }
        if(dt && player.v>17 && (Math.abs(x)>7.95 || player.braking || Math.abs(player.vx)>7)) {
          for(const d of [-1,1]) spawn(world(x+d,s-2,.19),player.braking?'#d8d8d7':'#e49d55',2,.67);
        }
        drawParticles(dt);
      }
      renderer.end?.();
    }
    return {draw,effect,clear:()=>{particles.length=0;},low:!!renderer.low};
  }
  Ruin.view=view;
})();
