(() => {
  'use strict';
  const {mesh,body,wheel,contact,axes,add,mul,sub,road,horizon,centre,height,slope,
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
  function ordnanceMesh(kind) {
    const {tube,box,finish}=mesh();
    if(kind==='mine'){
      tube([0,0,0],[0,.32,0],.592,0x1e1d28,12,10,.407);
      tube([0,.3,0],[0,.374,0],.4,0xff5811,3,10);
      for(const d of [-1,1])box(d*.45,.244,0,.19,.097,.58,0xffae21,3);
    }else if(kind==='rocket'){
      tube([0,0,-2.6],[0,0,-.62],.023,0x14dfff,3,6,.153);
      tube([0,0,-.61],[0,0,.47],.134,0xc3c9cc,10);
      tube([0,0,.47],[0,0,.8],.135,0xef5423,1,8,.026);
      box(0,0,-.41,.68,.032,.316,0x363443,12);
      box(0,0,-.41,.032,.64,.316,0x363443,12);
    }else{
      const bolt=kind==='bolt';
      tube([0,0,bolt?-1.65:-3.8],[0,0,0],.028,bolt?0xff3115:0xffb811,3,5,bolt?.16:.083);
      box(0,0,.022,.126,.126,.19,0xfff9bd,3);
    }
    return finish();
  }
  function view(canvas,fx,cpu=false) {
    const renderer=(!cpu && Ruin.renderer(canvas)) || Ruin.software(canvas);
    const options={flash:100,shake:100,mirrorMode:1,hudScale:100};
    const battle=document.getElementById('battleMirror'),hud=document.getElementById('hud');
    const rear=document.getElementById('rear'),packMirror=document.getElementById('packMirror');
    // Share the WebGL mesh buffers. The CPU path keeps a small second z-buffer.
    const mirror=renderer.low?Ruin.software(canvas):renderer;
    const ctx=fx.getContext('2d'),damage=Ruin.damageMeshes(renderer);
    const depot=Ruin.depotView(renderer,ctx);
    let chase=null;
    const store=new Map(),chunks=new Map();
    const memo=(key,fn)=>{if(!store.has(key)) store.set(key,fn());return store.get(key);};
    const coach=Ruin.coachwork(renderer,memo);
    let cam,w,h,r,stage,player,menu,focus,inSight,red,patrol,courier,rally,drift,night;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const reduced={get matches(){return media.matches||options.still;}};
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
    const pyro=Ruin.pyro(renderer,ctx,world,project,halo);
    const sparks=Ruin.effectPool(280),tracks=Ruin.effectPool(24);
    function spawn(v,col,count,size,at) {
      const roll=random(61+Math.round((at+v[0]+v[2])*100));
      for(let i=0;i<count;i++){
        const a=sparks.take();
        a.at=at;a.pos=v;a.life=.15+roll()*.66;
        a.vx=(roll()-.5)*11*size;a.vy=roll()*7*size;a.vz=(roll()-.5)*8*size;
        a.size=(.06+roll()*.18)*size;a.col=col;
      }
    }
    function effect(e,g) {
      player=g.cars[0];r=g.r;
      if(Math.abs(e.s-player.s)>230)return;
      if(e.at===undefined)e={...e,at:g.clock};
      if(pyro.ignite(e)===false)return;
      if(!['wreck','blast','impact','scrape','supply'].includes(e.type))return;
      const v=world(e.x,e.s,.91);
      if(e.type==='wreck' || e.type==='blast'){
        spawn(v,'#ff7121',28,2.65,e.at);spawn(v,'#ffea85',23,1.81,e.at);
      } else if(e.type==='impact' || e.type==='scrape')spawn(v,'#ffb736',9,1,e.at);
      else if(e.type==='supply')spawn(v,'#4affed',16,1,e.at);
    }
    // Sample every eight simulation ticks, independent of display refresh.
    function trail(g){
      const c=g.cars[0],at=g.clock;
      if(at<0 || g.drift || c.v<17 || Math.floor(at*15)===Math.floor((at-Ruin.STEP)*15))return;
      const dirt=Math.abs(c.x)>(g.r.shoulder??7.95);
      if(!dirt && !c.down && !c.braking && Math.abs(c.vx)<7)return;
      r=g.r;
      const s=c.s-1.46;
      for(const d of [-1,1])spawn(world(c.x+d,s,.19),dirt?'#e49d55':'#d8d8d7',4,.67,at);
      if(!dirt && Ruin.combat(g)){
        const v=world(c.x,s,.052),prev=tracks.active.at(-1);
        const u=prev && at-prev.at<.09?prev.v:world(c.x-c.vx/15,s-c.v/15,.052);
        const a=tracks.take();
        a.at=at;a.v=v;a.u=u;a.frame=[[1,0,0],[0,1,0],sub(v,u)];
      }
    }
    function skid(){
      const m=mesh();
      for(const d of [-1,1]){
        const x=d-.127,y=d+.127;
        m.quad([x,0,0],[y,0,0],[y,0,1],[x,0,1],[.61,0,0],6);
      }
      return m.finish();
    }
    function drawParticles(now) {
      for(let i=sparks.active.length-1;i>=0;i--){
        const a=sparks.active[i],t=now-a.at;
        if(t>=a.life){sparks.remove(i);continue;}
        const [x,y,z]=a.pos;
        const pos=[x+a.vx*t,y+(a.vy-4.9*t)*t,z+a.vz*t];
        const p=project(pos),fade=1-t/a.life;
        if(!p || p[0]<-80 || p[0]>w+80 || p[1]<-80 || p[1]>h+80)continue;
        const q=project(add(pos,[-a.vx*.041,(9.8*t-a.vy)*.041,-a.vz*.041]));
        if(!q)continue;
        ctx.strokeStyle=a.col;ctx.globalAlpha=fade*options.flash/100;
        ctx.lineWidth=clamp(p[2]*a.size*fade*.31,.9,5);
        ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
        halo(p,a.size*2,a.col,fade*.0069*options.flash);
      }
      ctx.globalAlpha=1;
    }
    function shell(c,lod,trim,wear){
      const {model,paint}=c;
      const key='body/'+[model,paint,lod,trim].join('/');
      const base=memo(key,()=>body(model,paint,lod,trim));
      return wear?memo(key+'/'+wear,()=>Ruin.patrol.crumple(base,wear)):base;
    }
    function footprint(pass,c,x,basis){
      const at=world(x,c.s,.046);
      // A sideways skid still casts onto the road plane. Project both
      // chassis axes onto the same chord the rasteriser draws.
      if(night){
        const step=rally?4:6,a=Math.floor(c.s/step)*step;
        const y=height(r,a),grade=(height(r,a+step)-y)/step;
        at[1]=y+(c.s-a)*grade+.046;
        basis=basis.map(([u,v,w],i)=>[u,i===1?v:w*grade,w]);
      }
      pass.draw(memo('contact/'+night,()=>contact(night)),at,basis);
      if(!night || (!menu && Math.abs(c.s-player.s)>64))return;
      const cool=c.model===1 || !!c.nitro,brake=!!(c.braking || c.nitro);
      const signal=c.hit?0:c.signal||0;
      const broken=c.down?10:c.scars&10;
      if(broken===10)return;
      const key=['pool',cool,brake,!!c.van,signal,broken].join('/');
      pass.draw(memo(key,()=>Ruin.rearPool(cool,brake,c.van,signal,pass.low,broken)),at,basis);
    }
    function car(c,time,near) {
      const {x,s,model}=c;
      const at=world(x,s,.025);
      const yaw=drift?Math.atan(tangent(r,s))+drift.yaw:Ruin.carYaw(r,c);
      const grade=Math.atan(slope(r,s)*Math.cos(yaw));
      const basis=axes(yaw,grade+c.pitch,c.lean),axles=axes(yaw,grade);
      const point=(a,b,d)=>add(at,add(mul(basis[0],a),add(mul(basis[1],b),mul(basis[2],d))));
      footprint(renderer,c,x,axles);
      const lod=!near || (renderer.low && c.id!==0);
      const trim=c.patrol?'patrol':c.suspect?'suspect':c.solo?'solo':'race';
      const wear=patrol?Ruin.patrol.damageStage(c,patrol):0;
      const personal=c.id===0 && !lod && !patrol && !c.patrol && !c.suspect;
      let geo=personal?coach.shell(model,trim):shell(c,lod,trim,wear);
      if(c.disabledByPlayer&&c.down>1&&!reduced.matches){
        // A rival reboots. Break up and re-form its distant shell under the blast.
        const frame=[1,3,5,8,5,3,1][Math.floor((1.9-c.down)*7/.9)];
        geo=memo(['down',model,c.paint,frame].join('/'),()=>Ruin.desync(shell(c,true,trim,0),frame));
      }else if(c.scars || c.down || trim==='race')geo=damage.get(c,geo,!lod);
      renderer.draw(geo,at,basis,c.hit>0?.0054*options.flash:c.down?.18:0);
      if(near && c.scars && (c.down || c.hp<c.spec.hp*.42)){
        const front=Ruin.wear(c,-1,1)+Ruin.wear(c,1,1)>=Ruin.wear(c,-1,-1)+Ruin.wear(c,1,-1);
        const end=front?1:-1,side=Ruin.wear(c,-1,end)>Ruin.wear(c,1,end)?-1:1;
        smoke(c,c.down?.91:.52,front?1.36:-1.87,front?1.06:.58,side*.58,time);
      }
      if(drift)renderer.draw(memo('drift/'+model,()=>Ruin.driftView.kit(model)),at,basis);
      if(rally && !c.id){
        const kit=memo('pod/'+model+'/'+rally.high,()=>Ruin.rallyView.pod(model,rally.high));
        renderer.draw(kit,at,basis);
      }
      if(courier && !c.id){
        const count=courier.stops.length-courier.receipts.length;
        const warning=courier.health<30?2:courier.health<60?1:0;
        const kit=memo('load/'+[model,count,warning].join('/'),()=>Ruin.courierView.rack(model,count,warning));
        renderer.draw(kit,at,basis);
      }
      if(c.patrol){
        const kit=memo('kit'+model,()=>Ruin.patrol.patrolKit(model));
        renderer.draw(memo('kit'+model+'/'+wear,()=>Ruin.patrol.crumple(kit,wear)),at,basis);
        if(c.unit!==undefined){
          const gear=memo('unit/'+c.unit,()=>Ruin.careerView.equipment(c.unit));
          const damaged=memo('unit/'+c.unit+'/'+wear,()=>Ruin.patrol.crumple(gear,wear));
          renderer.draw(damaged,at,basis);
        }
        if(wear>=3)smoke(c,wear*.16,1.32,1.03);
        for(const d of [-1,1]){
          const pos=point(d*.524,Ruin.patrol.roof(model)+.167,-.11);
          const strength=d>0?red:1-red;
          renderer.draw(memo('beacon'+d,()=>Ruin.patrol.beacon(d)),pos,basis);
          halo(project(pos),.52+.83*strength,d>0?'#fc0c22':'#007cff',.39+.6*strength);
          halo(project(point(1.31*d,.12,-1.44)),1.01,d>0?'#e81c2d':'#008cff',.27*strength);
        }
      }
      if(trim==='race' && !lod)renderer.draw(memo('mount'+c.slot+model,()=>Ruin.mount(c.slot,model===2)),at,basis);
      if(near && c.jam)halo(project(point(0,1.48,0)),2.16,'#39cbff',.35+.27*Math.sin(time*37));
      for(const side of [-1,1]) {
        if(near || !renderer.low) for(const end of [-1,1]) {
          const pos=add(at,add(mul(axles[0],side*1.014),add(mul(axles[1],.428),mul(axles[2],end*1.46))));
          renderer.draw(lod?memo('wheeltrue',()=>wheel(true)):coach.rim(personal?coach.wheel(model):model),pos,
            axes(yaw+(side<0?Math.PI:0)+(end===1?.26*c.steer-(drift?clamp(drift.angle*.008,-.36,.36):0):0),-side*s/.424));
        }
        if(near) {
          const rear=Ruin.wear(c,side,-1);
          if(!c.down && rear<2 && (wear<2 || side>0 && wear<4))halo(project(point(.67*side,.714,-2.405)),c.braking?.93:.49,model===1?'#20ddff':'#ff1e08',c.braking?.88:.45);
          if(c.nitro && rear<3) {
            for(const dx of [-.113,.113]){
              const jet=project(point(.72*side+dx,.33,-2.51));
              const tail=project(point(.72*side+dx,.3,-3.51-.22*Math.sin(time*47+side+dx*9)));
              if(!jet || !tail)continue;
              const gradient=ctx.createLinearGradient(jet[0],jet[1],tail[0],tail[1]);
              gradient.addColorStop(0,'#fff');gradient.addColorStop(.26,'#6ffaff');
              gradient.addColorStop(.64,'#287dff88');gradient.addColorStop(1,'#009aff00');
              ctx.fillStyle=gradient;ctx.beginPath();
              for(const d of [-1,1]){
                const width=.071*d*jet[2];
                ctx.moveTo(jet[0],jet[1]);ctx.lineTo(jet[0]+width,jet[1]);
                ctx.quadraticCurveTo(jet[0]+width,(jet[1]+tail[1])*.5,tail[0],tail[1]);
                ctx.closePath();
              }
              ctx.fill();
              halo(jet,.26,'#00c8ff');
            }
            halo(project(point(.74*side,.33,-2.92-.2*Math.sin(time*48))),.48,'#009cff');
          }
          if(c.flash>0) halo(project(point(.993*side,1.36,1.49)),.96,'#ff9600',options.flash/100);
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
        if(!inSight && Ruin.ammo(player)>0) {
          const weapon=Ruin.weapons[player.slot];
          ctx.fillStyle=weapon.colour;ctx.fillText(weapon.name.toUpperCase(),0,-26);
        }
        ctx.restore();
      }
    }
    function traffic(q,s,behind=false){
      const pass=behind?mirror:renderer;
      for(const c of q.traffic){
        const gap=c.s-s;
        if(behind?gap>0:gap< -12||gap>230)continue;
        const offset=Ruin.patrol.trafficOffset(c,player);
        const x=c.x+offset,yaw=Math.atan(tangent(r,c.s))+offset*.048;
        const basis=axes(yaw,Math.atan(slope(r,c.s)*Math.cos(yaw)));
        const type=Ruin.patrol.variant(c),lod=Math.abs(gap)>(behind||renderer.low?19:48);
        const wear=Ruin.patrol.damageStage(c,q);
        const key=['traffic',type,c.paint,lod,wear].join('/');
        const geo=memo(key,()=>Ruin.patrol.crumple(Ruin.patrol.trafficBody(c.paint,c.van,type,lod),wear));
        footprint(pass,c,x,basis);
        const at=world(x,c.s,.025);
        pass.draw(geo,at,basis);
        if(!behind && !courier && !wear && gap<110 && (c.signal || c.braking)){
          const key=['warning',c.van,c.signal,c.braking].join('/');
          pass.draw(memo(key,()=>Ruin.patrol.warning(c.van,c.signal,c.braking)),at,basis);
        }
      }
    }
    function scenery(pass,environment,eye,first,last,economy=false){
      pass.draw(memo('sky'+stage+'/'+environment,()=>horizon(stage,environment)),[eye[0],eye[1]-9,eye[2]]);
      for(let i=last;i>=first;i--){
        let chunk=chunks.get(i);
        if(!chunk){
          const trim=mesh(),data=road(r,stage,i,renderer.low,environment,{detail:trim,stops:courier?.stops});
          chunk={stage,environment,profile:r,data,trim:trim.finish()};
          chunks.set(i,chunk);
        }
        pass.draw(chunk.data);
        // Measure to the nearest end of this section in either camera.
        // Only small props and trim disappear. Keep all gameplay cues.
        const gap=Math.abs(eye[2]-(i*96+48))-48;
        if(!economy && gap<(renderer.low?112:174) && chunk.trim.length)pass.draw(chunk.trim);
      }
    }
    function support(g,behind=false){
      const q=g.pursuit,pass=behind?mirror:renderer,{airwatch}=Ruin;
      const onRoad=s=>{
        const yaw=Math.atan(tangent(r,s));
        return axes(yaw,Math.atan(slope(r,s)*Math.cos(yaw)));
      };
      for(const u of q.units){
        const distance=u.s-player.s;
        if(behind?distance>0||distance< -75:distance< -6||distance>180)continue;
        if(!behind){car(u,g.clock,distance<36);continue;}
        const at=world(u.x,u.s,.025),basis=onRoad(u.s);
        footprint(pass,u,u.x,basis);
        pass.draw(shell(u,true,'patrol',0),at,basis);
        pass.draw(memo('kit'+u.model,()=>Ruin.patrol.patrolKit(u.model)),at,basis);
        for(const d of [-1,1]){
          const lamp=Ruin.point(at,basis,d*.524,Ruin.patrol.roof(u.model)+.167,-.11);
          pass.draw(memo('beacon'+d,()=>Ruin.patrol.beacon(d)),lamp,basis);
          for(const z of [-1,1]){
            const tyre=Ruin.point(at,basis,d*1.014,.428,z*1.46);
            pass.draw(memo('wheeltrue',()=>wheel(true)),tyre,basis);
          }
        }
      }
      for(const b of q.blocks){
        const distance=b.s-player.s;
        if(behind?distance>32||distance< -110:distance< -5||distance>240)continue;
        const basis=onRoad(b.s),d=b.side;
        for(let i=0;i<4;i++){
          const x=-d*(1.27+i*2.54);
          // Leave a gap where the driver broke through the fence.
          if(b.result==='hit'&&Math.abs(x-b.hitX)<2.55)continue;
          const at=world(x,b.s,.037);
          pass.draw(memo('barrier'+d,()=>airwatch.barricade(d)),at,basis);
          if(i%2===0)pass.draw(memo('board'+d,()=>airwatch.arrow(d)),at,basis);
          if(!behind&&distance>1)for(const side of [-1,1]){
            const lamp=Ruin.point(at,basis,side*.81,1.31,0);
            halo(project(lamp),.82,'#ff9c21',.43+.37*(reduced.matches?0:Math.sin(g.clock*9+i)));
          }
        }
        for(let i=1;i<=6;i++){
          const s=b.s-i*5;
          pass.draw(memo('cone',airwatch.cone),world(-d*(.31+i*.18),s,.02),onRoad(s));
        }
      }
    }
    function aircraft(a,clock){
      const {airwatch,compose}=Ruin;
      const speed=reduced.matches?0:Math.max(0,clock);
      renderer.draw(memo('heli',airwatch.helicopter),a.pos,a.frame);
      renderer.draw(memo('mainRotor',()=>airwatch.rotor(false)),a.rotor,compose(a.frame,axes(speed*16.3)));
      const spin=axes(0,speed*39.1,Math.PI/2);
      renderer.draw(memo('tailRotor',()=>airwatch.rotor(true)),a.tail,compose(a.frame,spin));
      renderer.draw(memo('gimbal',airwatch.lamp),a.origin,a.lens);
      if(renderer.low){
        const yaw=Math.atan(tangent(r,a.s));
        const floor=axes(yaw,Math.atan(slope(r,a.s)*Math.cos(yaw)));
        renderer.draw(memo('pool',airwatch.pool),add(a.spot,[0,.14,0]),floor.map(v=>mul(v,a.radius)));
      }
      renderer.draw(memo('shaft',()=>airwatch.shaft(renderer.low)),a.origin,a.shaft);
      halo(project(a.origin),1.9,'#bcf5ff',.83);
      for(const d of [-1,1]){
        const pos=Ruin.point(a.pos,a.frame,d*.86,-.78,-1.28);
        halo(project(pos),2.05,d>0?'#ff1629':'#009dff',d>0?red:1-red);
      }
    }

    function course(g,pass,time,s,behind=false){
      if(g.trial)Ruin.flagView.drawCourse(g,pass,world,memo,reduced.matches,behind);
      for(const gate of g.gates) {
        if(behind?gate.s>=s||gate.s<s-150:gate.s<s-4||gate.s>s+240)continue;
        pass.draw(memo('gate/'+gate.x+'/'+gate.half,()=>Ruin.gateMesh(gate)),world(0,gate.s));
      }
      for(const o of g.items) {
        if(o.used || (behind?o.s>=s||o.s<s-150:o.s<s-4||o.s>s+185))continue;
        const a=o.type==='barrier',v=world(o.x,o.s,a?0:1.15+.18*Math.sin(time*3));
        pass.draw(memo(o.type,()=>supply(o.type)),v,axes(Math.atan(tangent(r,o.s))));
        if(!behind && !a)halo(project(v),2.45,({ammo:'#ff831a',boost:'#00f5ff',repair:'#aaff00'})[o.type],.38);
      }
    }
    function rearView(g,time,section,lighting,environment,full=false){
      const p=g.cars[0],q=g.pursuit;
      if(q)rear.classList.toggle('behind',p.s>g.cars[1]?.s);
      const box=full?{x:0,y:0,width:w,height:h}:(q?rear:g.lastCar?packMirror:battle).getBoundingClientRect();
      if(!box.width||!box.height)return;
      const px=canvas.width/w,py=canvas.height/h;
      const rect={x:Math.round(box.x*px),y:Math.round(box.y*py),
        w:Math.max(1,Math.round(box.width*px)),h:Math.max(1,Math.round(box.height*py))};
      const s=p.s-(full?2.4:1.6),eye=world(p.x,s,1.95);
      const yaw=Math.atan(tangent(r,s)),basis=axes(yaw+Math.PI,-Math.atan(slope(r,s)*Math.cos(yaw))-.117);
      // A reflection preserves the driver's left and right, even looking back.
      basis[0]=mul(basis[0],-1);
      const lens={eye,basis,f:full?1.45*Math.min(1,.5+w/h):3.18,aspect:box.width/box.height};
      mirror.begin(lens,stage,time,false,undefined,[...world(p.x,p.s),0],lighting,rect);
      scenery(mirror,environment,eye,section-2,section,!full && options.mirrorMode===2);
      if(full)course(g,mirror,time,p.s,true);
      if(courier)traffic(courier,p.s,true);
      for(const b of g.shots)if(b.s<s && b.s>s-150){
        const yaw=Math.atan(tangent(r,b.s))+(b.sign<0?Math.PI:0);
        mirror.draw(memo(b.kind,()=>ordnanceMesh(b.kind)),world(b.x,b.s,b.kind==='mine'?.05:1.16),axes(yaw));
      }
      if(q){
        traffic(q,p.s,true);
        support(g,true);
      }
      ctx.clearRect(box.x,box.y,box.width,box.height);
      for(const t of g.cars){
        const gap=p.s-t.s;
        if(gap<=0 || gap>=150 || t.place)continue;
        const yaw=Math.atan(tangent(r,t.s)),frame=axes(yaw,Math.atan(slope(r,t.s)*Math.cos(yaw)));
        const at=world(t.x,t.s,.025);
        footprint(mirror,t,t.x,frame);
        mirror.draw(q?shell(t,true,'suspect',Ruin.patrol.damageStage(t,q)):shell(t,true,'solo',0),at,frame);
        for(const d of [-1,1])for(const z of [-1,1]){
          const pos=add(at,add(mul(frame[0],d*1.014),add(mul(frame[1],.428),mul(frame[2],1.46*z))));
          mirror.draw(memo('wheeltrue',()=>wheel(true)),pos,axes(yaw+(d<0?Math.PI:0)));
        }
        if(!q)continue;
        const delta=sub(at,eye),dot=v=>v.reduce((sum,n,i)=>sum+n*delta[i],0);
        const x=box.x+clamp(.5+dot(basis[0])*lens.f/(2*lens.aspect*Math.max(.1,dot(basis[2]))),.05,.95)*box.width;
        ctx.fillStyle='#ffbe23';ctx.strokeStyle='#27140c';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x-7,box.y+4);ctx.lineTo(x+7,box.y+4);ctx.lineTo(x,box.y+12);
        ctx.closePath();ctx.fill();ctx.stroke();
      }
      mirror.end?.();
    }
    function marker(q,t){
      const gap=t.s-player.s;
      if(gap<3 || gap>213)return;
      const p=project(world(t.x,t.s,2.15));
      if(!p)return;
      const x=clamp(p[0],24,w-24),y=clamp(p[1]-12,h*.24,h*.74);
      ctx.save();ctx.translate(x,y);
      if(p[0]!==x)ctx.rotate(p[0]<0?Math.PI/2:-Math.PI/2);
      const size=clamp(16-gap*.045,8,16);
      ctx.beginPath();ctx.moveTo(-size,-size*.86);ctx.lineTo(0,-size*.48);ctx.lineTo(size,-size*.86);
      ctx.lineTo(0,size*.19);ctx.closePath();
      ctx.lineWidth=3;ctx.strokeStyle='#160e0b';ctx.stroke();
      ctx.fillStyle=t.hit?'#ffffff':'#ffb62a';ctx.fill();
      ctx.restore();
      if(q.hits && gap<48)smoke(t,q.hits/q.file.hits,-2.4,.44);
    }
    function smoke(t,fraction,offset,height,side=0,time=0){
      for(let i=0;i<7;i++){
        const k=(i*.143+t.s*.008+time*.63)%1;
        const v=project(world(t.x+side+Math.sin(i*8)*k,t.s+offset-k*4,height+k*2));
        if(!v)continue;
        const a=v[2]*(.25+k*.72);
        const smoke=ctx.createRadialGradient(v[0],v[1],0,v[0],v[1],a);
        smoke.addColorStop(0,'#161922');smoke.addColorStop(1,'#35374000');
        ctx.fillStyle=smoke;ctx.globalAlpha=fraction*.48*(1-k);
        ctx.fillRect(v[0]-a,v[1]-a,2*a,2*a);
      }
      ctx.globalAlpha=1;
    }
    function rain(time){
      ctx.save();
      ctx.strokeStyle='#b0e0ff66';ctx.lineWidth=1.1;
      ctx.beginPath();
      for(let i=0;i<(renderer.low?88:206);i++){
        const d=(i*.137)%1,speed=(.46+d*.87)*time;
        const x=((i*.3183+speed*.09)%1)*w,y=((i*.2274+speed)%1)*h;
        const k=(.009+.022*d)*h;
        ctx.moveTo(x,y);ctx.lineTo(x+k*(.12+(x/w-.5)*player.v*.026),y+k);
      }
      ctx.stroke();ctx.restore();
    }
    function resize(quality,menu) {
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w || !h)return false;
      const ratio=Math.min(1.65,devicePixelRatio,Math.sqrt((renderer.low?(menu?900000:384000):2450000)/(w*h)))*quality;
      const width=Math.max(1,Math.round(w*ratio)),heightPx=Math.max(1,Math.round(h*ratio));
      if(canvas.width!==width || canvas.height!==heightPx){canvas.width=width;canvas.height=heightPx;}
      if(fx.width!==w || fx.height!==h){fx.width=w;fx.height=h;}
      ctx.clearRect(0,0,w,h);
      return true;
    }
    function preview(state){
      if(resize(1,true))coach.preview(w/h,state);
    }
    function draw(g,mode,time,dt,camera='chase',quality=1) {
      menu=mode==='menu';
      if(!resize(quality,menu))return;
      if(g.raid){depot(g.raid,w,h,options.flash/100,reduced.matches);return;}
      const aspect=w/h,vertical=aspect<.93;
      stage=g.route;r=g.r;player=g.cars[0];
      courier=g.courier;rally=g.rally;drift=g.drift;
      const q=g.pursuit,environment=rally?8+stage:courier?5+stage:q?.index??-1;
      night=Ruin.palettes[environment<0?stage:6+environment][4]>=.65;
      patrol=q;
      red=reduced.matches?.5:.5+.0048*options.flash*Math.sin(time*11);
      const reverse=!menu && options.reverse;
      const inside=camera==='cockpit',onboard=!menu && (inside||camera==='bonnet');
      const battleCam=onboard && Ruin.combat(g);
      if(battle)battle.hidden=!battleCam;
      hud?.classList.toggle('lookBack',!!reverse);
      hud?.classList.toggle('mirrorsOff',!options.mirrorMode);
      hud?.classList.toggle('inside',inside);
      hud?.classList.toggle('battleCam',battleCam);
      const shake=reduced.matches?0:g.damage*Math.sin(time*96)*.00039*options.shake;
      const gun=Ruin.combat(g)?target(g):null;
      focus=!Ruin.combat(g)?null:player.slot===0?target(g,player,true):gun;
      if(Ruin.combat(g) && player.slot===3 && player.coils)focus=Ruin.coilTarget(g,player) || gun;
      inSight=focus===gun && !(player.slot===3 && player.coils && Ruin.inBeam(player,focus));
      const s=menu?160:player.s,x=menu?1.5:player.x;
      const yaw=Math.atan(tangent(r,s));
      if(menu){
        const angle=yaw+.845+.037*Math.sin(time*.31);
        const dist=vertical?8.45:7.65;
        const eye=add(world(x,s,vertical?2.02:2.055),[-dist*Math.sin(angle),0,-dist*Math.cos(angle)]);
        let f=Math.max(1.18,Math.min(2.11,aspect*1.106)),pitch=-.097;
        if(vertical){
          // Fit the silhouette in the clear strip between logo and selector.
          // On short phones the selector's pixel minimum dominates its vh rule.
          const top=document.querySelector('#launch h1').getBoundingClientRect().bottom/h;
          const bottom=document.getElementById('ride').getBoundingClientRect().top/h;
          f=Math.min(aspect*2.66,Math.max(.9,5.75*(bottom-top)));
          pitch=-.152-Math.atan((1-top-bottom)/f);
        }
        cam={eye,basis:axes(angle-(vertical?0:Math.atan(.36*aspect/f)),pitch),f,aspect};
      } else if(onboard || reverse){
        chase=null;
        cam=Ruin.seat.position(g,aspect,camera,reduced.matches,shake);
      } else {
        // Blend chassis travel, road ahead and the changing gap to the pack.
        const reset=!chase || chase.car!==player || !dt || Math.abs(chase.s-s)>20;
        const follow=(from,to,rate)=>reset?to:mix(from,to,-Math.expm1(-rate*dt));
        chase??={};
        const a=chase;
        a.car=player;a.s=s;
        const near=g.cars.slice(1).reduce((n,c)=>c.place?n:Math.max(n,clamp((11-Math.hypot(c.x-x,c.s-s))/7)),0);
        a.pack=follow(a.pack,near,4);
        // Lift the sight line as the bumpers close, keeping the target above the light bar.
        const ahead=g.relay?.target || (q && g.cars[1]);
        a.lift=follow(a.lift,ahead?clamp((24-Math.abs(ahead.s-s))/17):0,4);
        a.high=follow(a.high,camera===true||camera==='far'?1:0,5);
        a.close=follow(a.close,camera==='close'?1:0,6);
        a.speed=follow(a.speed,player.v,3.6);
        a.boost=follow(a.boost,player.nitro?1:0,6);
        const travel=reduced.matches?0:clamp(Math.atan2(player.vx,Math.max(16,player.v)),-.38,.38);
        const preview=Math.atan(tangent(r,s+6.5+.32*a.speed));
        a.yaw=follow(a.yaw,mix(yaw,preview,.45)+travel*.46,10);
        a.bank=follow(a.bank,player.steer*player.v*.00041,5);
        const distance=7.05-1.23*a.close+a.high*3.5+a.speed*.009+a.pack*.35;
        // Leave sight of the nearest obstacle above the spoiler in solo runs.
        const raise=(g.casework?.stage===0?3.46:drift?3.38:rally?3.48:courier?3.94:g.lastCar?3.29:g.relay?3.67:g.trial?3.54:2.88)+a.high*1.88+a.pack*.22+a.lift*1.16;
        const eye=add(world(x,s,raise),[-distance*Math.sin(a.yaw),0,-distance*Math.cos(a.yaw)]);
        eye[1]-=distance*Math.cos(a.yaw)*slope(r,s);
        const lane=centre(r,eye[2]);
        eye[0]=clamp(eye[0],lane-9.1,lane+9.1);
        eye[1]=Math.max(eye[1],height(r,eye[2])+2.2);
        const pitch=(g.casework?.stage===0?-.15:q?-.089:drift?-.159:rally?-.16:courier?-.205:g.lastCar?-.151:g.relay?-.18:g.trial?-.18:-.137)-.102*a.high-.035*a.close-.112*a.lift+slope(r,s)*.83+shake;
        cam={eye,basis:axes(a.yaw+travel*.029,pitch,reduced.matches?0:a.bank+shake),
          f:((q?1.59:1.69)-.14*a.high)*Math.min(1,.65+aspect*.51)/(reduced.matches?1.05:1+a.speed*.0014+a.boost*.12+a.pack*.04),aspect};
      }
      const flight=q?Ruin.airwatch.flight(g,reduced.matches):null;
      const escort=q?.units.at(-1);
      const lamps=courier||rally?Ruin.lampPose(g):null;
      const lighting=q?{index:environment,red,origin:flight.origin,spot:[...flight.spot,flight.radius],escort:[...world(escort.x,escort.s),1]}:
        lamps?{index:environment,headlights:lamps.headlights,bank:rally?Ruin.rallyView.densities(g):null,
          dock:courier?Ruin.courier.destination(courier):null}:null;
      pyro.age(g.clock);
      const section=Math.floor(s/96);
      const last=section+(renderer.low?2:rally?3:5);
      for(const [key,entry] of chunks){
        if(entry.profile===r && entry.stage===stage && entry.environment===environment && key>=section-2 && key<=last)continue;
        // Road chunks have unique ownership. A static garage may never
        // draw enough frames for the generic mesh cache to expire them.
        renderer.release?.(entry.data);
        renderer.release?.(entry.trim);
        chunks.delete(key);
      }
      if(reverse)return rearView(g,time,section,lighting,environment,true);
      const flare=pyro.light(s);flare[3]*=options.flash/100;
      renderer.begin(cam,stage,time,false,flare,[...world(x,s),player.nitro?1:player.braking?-1:0],lighting);
      scenery(renderer,environment,cam.eye,section-1,last);
      if(menu) car({...player,x,s},time,true);
      else {
        for(let i=tracks.active.length-1;i>=0;i--){
          const a=tracks.active[i];
          if(g.clock-a.at>=1.5){tracks.remove(i);continue;}
          if(a.v[2]>cam.eye[2])renderer.draw(memo('skid',skid),a.u,a.frame);
        }
        course(g,renderer,time,s);
        if(q){traffic(q,s);support(g);}
        if(g.casework?.stage===0)Ruin.careerView.gates(g,renderer,world,memo,(v,...args)=>halo(project(v),...args));
        if(courier)traffic(courier,s);
        for(const c of [...g.cars].sort((a,b)=>b.s-a.s)){
          if(c.s<s-3 || c.s>s+215 || (c.id && c.place))continue;
          if(!onboard || c!==player)car(c,time,c.s-s<35);
        }
        if(g.lastCar)Ruin.lastView.draw(g,world,project,halo,ctx);
        if(drift)Ruin.driftView.draw(g,renderer,world,memo,project,halo,ctx,reduced.matches);
        if(rally)Ruin.rallyView.beams(g,renderer,world,memo,lamps);
        if(g.relay)Ruin.relayView.draw(g,renderer,world,memo,(v,...args)=>halo(project(v),...args),reduced.matches);
        if(courier)Ruin.courierView.draw(g,renderer,world,memo,(v,...args)=>halo(project(v),...args),reduced.matches,lamps);
        if(g.trial)Ruin.flagView.drawGhost(g,renderer,world,memo);
        for(const b of g.shots){
          // A rear attack is outside the chase camera until just before impact.
          const closing=b.v-player.v;
          const eta=(s-b.s)/(closing||.001);
          if(b.kind==='bolt' && b.target===0 && b.s<s && eta>0 && eta<1.3 &&
             Math.abs(b.x+b.vx*eta-x)<1.9) {
            const a=w/2+clamp((b.x+b.vx*eta-x)*w*.045,-w*.17,w*.17);
            const y=h*(onboard?.56:.845);
            ctx.fillStyle='#ff3e14';ctx.beginPath();
            ctx.moveTo(a,y-11);ctx.lineTo(a+14,y+6);ctx.lineTo(a,y+1);ctx.lineTo(a-14,y+6);ctx.fill();
            halo([a,y,1],31,'#ff4800',.76);
          }
          if(b.s<s-5 || b.s>s+215)continue;
          const mine=b.kind==='mine',pos=world(b.x,b.s,mine?.05:1.16);
          const yaw=Math.atan(tangent(r,b.s))+(b.sign<0?Math.PI:0);
          renderer.draw(memo(b.kind,()=>ordnanceMesh(b.kind)),pos,axes(yaw,Math.atan(slope(r,b.s)*Math.cos(yaw))));
        }
        if(!rally && !drift && (player.nitro || player.v>69) && !reduced.matches) {
          ctx.strokeStyle='#ccf6ff55';ctx.lineWidth=1.55;
          for(let i=0;i<39;i++){
            const k=(i*.323+time*1.8)%1;
            const a=i*2.4,dx=Math.cos(a)*w*.64,dy=Math.sin(a)*h*.69;
            ctx.beginPath();ctx.moveTo(w/2+dx*(.53+k*.58),h*.4+dy*(.53+k*.58));
            ctx.lineTo(w/2+dx*(.59+k*.6),h*.4+dy*(.59+k*.6));ctx.stroke();
          }
        }
        pyro.draw(options.flash/100);drawParticles(g.clock);
        if(q){
          aircraft(flight,g.clock);
          if(q.index===4 && !reduced.matches)rain(time);
          if(g.cars[1])marker(q,g.cars[1]);
        }
      }
      if(onboard)Ruin.seat.interior(renderer,ctx,g,coach,memo,inside,options);
      renderer.end?.();
      if(!menu && options.mirrorMode && (q && rear || g.lastCar && packMirror || battleCam))rearView(g,time,section,lighting,environment);
    }
    const clear=()=>{sparks.clear();tracks.clear();pyro.clear();damage.clear();chase=null;};
    const effects=()=>({sparks:sparks.active.length,tracks:tracks.active.length,bursts:pyro.count()});
    return {options,draw,effect,trail,preview,coach,clear,effects,low:!!renderer.low};
  }
  Ruin.view=view;
})();
