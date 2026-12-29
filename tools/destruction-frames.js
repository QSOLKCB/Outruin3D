// Installed by Playwright on a trusted archived checkout or the candidate.
window.observeScene=s=>window.scene=s;
window.depthProbes=()=>{
  const canvas=document.createElement('canvas'),copy=document.createElement('canvas');
  const w=canvas.width=copy.width=128,h=canvas.height=copy.height=100;
  const ctx=copy.getContext('2d',{willReadFrequently:true});
  const pass=scene.low?Ruin.software(canvas):Ruin.renderer(canvas);
  const pixels=()=>{
    pass.end?.();
    ctx.drawImage(canvas,0,0);
    return ctx.getImageData(0,0,w,h).data;
  };
  const digits=['1111110','0110000','1101101','1111001','0110011',
                '1011011','1011111','1110000','1111111','1111011'];
  function read(p,x){
    const lit=(u,v)=>p[4*((50+v)*w+x+u)]>200?'1':'0';
    return digits.indexOf(lit(0,-34)+lit(16,-17)+lit(16,17)+lit(0,34)+
                          lit(-16,17)+lit(-16,-17)+lit(0,0));
  }
  const cam=(eye,yaw=0)=>({eye,basis:Ruin.axes(yaw),f:2,aspect:w/h});
  const m=Ruin.mesh();
  m.box(0,0,0,.42,.42,.32,0x00ff00,3);
  const probe=m.finish();
  const failures=[],controls={};
  let faces=0;
  function cover(name,data,height,depth,route){
    const eye=cam([0,height,-depth/2-2]);
    const capture=mode=>{
      pass.begin(eye,route,0);
      pass.draw(data);
      if(mode){
        const at=[0,height,mode>0?-depth/2-1:depth/2+1];
        pass.draw(probe,at);
      }
      return pixels();
    };
    const ref=capture(0);
    const delta=p=>{
      let changed=0;
      for(let i=0;i<p.length;i+=4)if(Math.abs(p[i+1]-ref[i+1])>12)changed++;
      return changed;
    };
    controls[name]=[delta(capture(-1)),delta(capture(1))];
  }
  for(let route=0;route<3;route++){
    const r=Ruin.depot.createRaid(route);
    const hall=Ruin.buildDepot(r,!!scene.low);
    hall({draw(data,pos){
      if(pos?.[1]!==0)return;
      const i=r.boxes.findIndex(b=>b.x===pos[0] && b.z===pos[2]);
      const depth=r.boxes[i].d;
      for(const side of [-1,1]){
        pass.begin(cam([0,2.68,side*(depth/2+1.1275)],side<0?0:Math.PI),route+3,0);
        pass.draw(data);
        const p=pixels(),a=read(p,40),b=read(p,88);
        if(a!==Math.floor((i+1)/10)||b!==(i+1)%10)failures.push([route,i+1,side,a,b]);
        faces++;
      }
      if(!i)cover(r.map.name,data,1.5,depth,route+3);
    }},0,()=>true,{p:r.p,boxes:[]});
  }
  for(const kind of ['wall','tyres'])cover(kind,Ruin.flagView.obstacle(kind,!!scene.low),.58,1.2,2);
  for(let i=0;i<3;i++){
    const body=Ruin.body(i,Ruin.garage[i].paint);
    cover('body'+i,body,.64,5.3,2);
    // Isolate the reflective windows. A roof or tailgate cannot mask a hole.
    const glass=body.filter((_,k)=>body[k-k%10+9]===2);
    cover('glass'+i,glass,[1.24,1.19,1.36][i],5.3,2);
  }
  // A bright strip just below a join reveals a hole. Move it above the same
  // road as a positive control. Draw the chunks in both orders at this pose.
  for(let route=0;route<3;route++)for(const index of [1,6]){
    const r=Ruin.routes[route],z=index*96,x=Ruin.centre(r,z),y=Ruin.height(r,z);
    const parts=[index-1,index].map(i=>Ruin.road(r,route,i,!!scene.low));
    const band=Ruin.mesh();
    band.box(0,0,0,8,.02,2,0x00ff00,3);
    const data=band.finish();
    function join(lift){
      // Look down from below Neon Divide's overhead lighting at 576 m.
      pass.begin({eye:[x,y+5,z],basis:Ruin.axes(0,-Math.PI/2),f:1.1,aspect:w/h},route,0);
      for(const part of parts)pass.draw(part);
      if(lift)pass.draw(data,[x,y+lift,z]);
      return pixels();
    }
    const a=join(0);
    const diff=p=>p.reduce((sum,v,i)=>sum+Number(i%4===1 && Math.abs(v-a[i])>12),0);
    controls['join'+route+'-'+index]=[diff(join(-.6)),diff(join(.6))];
    parts.reverse();
    if(diff(join(0)))failures.push(['submission order',route,index]);
  }
  const spill=Ruin.rearPool(true,true,false,0,pass.low);
  const panel=Ruin.mesh();
  panel.box(0,1,-3,8,4,1,0x201311);
  const wall=panel.finish();
  function reflected(block,lamps){
    pass.begin({eye:[0,1.5,-6],basis:Ruin.axes(0,-.24),f:2,aspect:w/h},2,0);
    if(block)pass.draw(wall);
    if(lamps)pass.draw(spill,[0,.05,2.5]);
    return pixels();
  }
  controls.reflection=[true,false].map(block=>{
    const before=reflected(block,false),after=reflected(block,true);
    return after.reduce((sum,v,i)=>sum+Number(i%4===2 && v>before[i]+10),0);
  });
  for(const mat of scene.low?[6,16,21]:[6,16,18,21]){
    const veil=Ruin.mesh();
    veil.box(0,0,1,2,2,.01,[.3,0,0],mat);
    pass.begin(cam([0,0,0]),2,0);
    pass.draw(veil.finish());
    pass.draw(probe,[0,0,2]);
    if(pixels()[(50*w+64)*4+1]<200)failures.push(['depth write',mat]);
  }
  const gl=canvas.getContext('webgl');
  if(gl?.getError())throw Error('WebGL depth probe failed');
  return {faces,failures,controls};
};

window.crashFrames=()=>{
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=360;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const images={},poses={},samples=[],restarts=[],checks={};
  function capture(g,key){
    const state=JSON.stringify(g);
    paintTrial(g);
    if(JSON.stringify(g)!==state)throw Error('Draw changed simulation');
    for(const id of ['world','effects'])ctx.drawImage(document.getElementById(id),0,0);
    if(key){
      images[key]=canvas.toDataURL('image/webp',.95);
      poses[key]=g.raid?[g.raid.p.x,g.raid.p.z,g.raid.t]:[g.cars[0].s,g.cars[0].x,g.clock];
    }
    return ctx.getImageData(0,0,640,360).data;
  }
  const delta=(a,b)=>{
    let count=0;
    for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>16)count++;
    return count;
  };
  const send=g=>{
    for(const e of g.events)scene.effect(e,g);
    g.events.length=0;
  };
  for(let model=0;model<3;model++){
    scene.clear();
    const g=Ruin.create(model,model),p=g.cars[0];
    g.clock=10;g.cars.length=1;g.gates=[];g.items=[];
    p.x=0;p.s=338;p.v=42;
    capture(g);
    g.shots.push({kind:'rocket',owner:1,target:0,s:p.s-2,x:.96,v:173,life:1});
    Ruin.step(g);send(g);
    g.clock+=2;p.hit=g.damage=0;
    const injured=capture(g,'damage'+model);
    const scars=p.scars;p.scars=0;
    checks['body'+model]=delta(injured,capture(g));p.scars=scars;
    g.items=[{s:p.s+2,x:-.75,type:'barrier'}];
    Ruin.step(g);send(g);g.clock+=.136;
    capture(g,'break'+model);
  }
  for(let slot=0;slot<4;slot++){
    const route=slot%3,g=Ruin.create(route);
    const r=g.raid=Ruin.depot.createRaid(route);
    r.slot=slot;
    const e=r.enemies[0];
    r.p.yaw=Math.atan2(e.x,e.z-r.p.z);
    Ruin.depot.raidStep(r,{fire:true});
    for(let i=0;i<4;i++)Ruin.depot.raidStep(r);
    capture(g,'shot'+slot);
    for(let i=0;i<55;i++)Ruin.depot.raidStep(r,{reload:true});
    capture(g,'reload'+slot);
    // Deliberately keep a laser active so the hidden driver reaches the
    // depth test rather than being rejected by the conservative rig culler.
    r.traces=[];r.marker=r.reload=r.recoil=0;r.p.yaw=0;
    const b=r.boxes[0];
    Object.assign(r.p,{x:b.x,z:b.z-b.d/2-2,pitch:0});
    r.enemies=[];
    const wall=capture(g);
    Object.assign(e,{x:b.x,z:b.z+b.d/2+1,hp:72,aim:{x:b.x,z:b.z+b.d/2+.5,left:.1}});
    r.enemies=[e];
    r.traces=[{end:[e.x,1.1,e.z],age:.03,slot}];
    // The radar is intentionally independent of cover. Compare the
    // centre of the column only, retaining the weapon pass.
    const band=p=>p.subarray(4*640*120,4*640*315);
    const hidden=capture(g);
    e.z=r.p.z+1.5;e.aim=null;
    checks['cover'+slot]=[delta(band(wall),band(hidden)),delta(band(wall),band(capture(g)))];
  }
  function crash(){
    scene.clear();
    const g=Ruin.create(2,0,2),p=g.cars[0];
    g.clock=1;p.s=400;p.x=0;p.v=44;g.gates=[];g.items=[];
    g.cars.length=4;
    for(const c of g.cars.slice(1)){
      Object.assign(c,{s:405+c.id*5,x:3*(c.id-2),v:40,hp:1});
      g.shots.push({kind:'rocket',owner:0,target:c.id,s:c.s-2,x:c.x,v:173,life:1});
    }
    paintTrial(g);
    Ruin.step(g);send(g);
    return g;
  }
  const g=crash();
  const a=capture(g),b=capture(g);
  checks.pause=delta(a,b);
  const peak=scene.effects?.();
  for(let i=0;i<22;i++){
    g.clock+=Ruin.STEP;
    const sample=sampleDraw(()=>scene.draw(g,'run',g.clock,Ruin.STEP,false,1));
    if(i===19)capture(g,'blast');
    if(i>1)samples.push(sample);
  }
  g.clock+=2;
  paintTrial(g);
  const expired=scene.effects?.();
  for(let i=0;i<10;i++){
    const test=crash();
    restarts.push(sampleDraw(()=>paintTrial(test)));
  }
  scene.clear();
  if(scene.trail){
    const test=Ruin.create(),p=test.cars[0];
    test.cars.length=1;test.clock=1;p.v=70;
    for(let i=0;i<240;i++){Ruin.step(test,{brake:true});scene.trail(test);}
    for(let i=0;i<20;i++)scene.effect({type:'blast',id:i,s:p.s,x:p.x},test);
    checks.capacity=scene.effects();
    scene.clear();
    scene.effect({type:'blast',id:1,s:p.s+300,x:p.x},test);
    checks.far=scene.effects();
  }
  return {low:scene.low,images,poses,samples,restarts,checks,peak,expired,cleared:scene.effects?.()};
};
