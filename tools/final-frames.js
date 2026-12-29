// Use the actual passes and read pixels, including on WebGL. No game hook ships.
window.observeScene=s=>window.scene=s;
let camera;
window.observePass=pass=>{
  const begin=pass.begin;
  pass.begin=(pose,...args)=>{
    camera??=pose;
    return begin(pose,...args);
  };
};
window.checkField=()=>{
  const rows=[],canvas=document.createElement('canvas');
  canvas.width=64;canvas.height=36;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const gl=world.getContext('webgl');
  function frame(draw,name){
    camera=null;
    draw();
    ctx.drawImage(world,0,0,64,36);
    const pixels=ctx.getImageData(0,0,64,36).data;
    let lo=765,hi=0;
    for(let i=0;i<pixels.length;i+=4){
      const v=pixels[i]+pixels[i+1]+pixels[i+2];
      lo=Math.min(lo,v);hi=Math.max(hi,v);
    }
    if(hi-lo<40 || !camera || gl?.getError())throw Error('Missing frame '+name);
    const pose=[...camera.eye,...camera.basis.flat(),camera.f];
    if(!pose.every(Number.isFinite))throw Error('Invalid pose '+name);
    return pose;
  }
  const gen=field();
  window.nextField=()=>{
    const {done,value}=gen.next();
    if(done)return null;
    const {mode,g,variant}=value;
    const key=[mode,variant,g.level,g.model,g.handling||'classic',g.casework?.unit??-1];
    scene.clear();
    if(g.raid){
      for(let i=0;i<60;i++)Ruin.depot.raidStep(g.raid,{fire:true});
      g.raid.result='abort';Ruin.depot.settle(g);
    }
    g.clock=0;
    for(let i=0;i<360;i++)Ruin.step(g,{gas:true,steer:i<60?.25:0});
    const before=JSON.stringify(g),poses=[];
    for(const view of [...Ruin.cameras,'reverse']){
      scene.options.reverse=view==='reverse';
      poses.push(frame(()=>scene.draw(g,'run',g.clock,0,scene.options.reverse?'cockpit':view,1),key+view));
    }
    scene.options.reverse=false;
    if(JSON.stringify(g)!==before)throw Error('Rendering changed state '+key);
    return [key,g.clock,g.cars[0].s,g.cars[0].x,poses];
  };
  window.extraField=()=>{
    const extras=[];
    for(let route=0;route<3;route++)for(let level=0;level<3;level++)for(let slot=0;slot<4;slot++){
      const g=Ruin.create(route,0,level),r=Ruin.depot.enter(g);
      for(let i=0;i<58;i++)Ruin.depot.raidStep(r,{slot,fire:true});
      extras.push(frame(()=>scene.draw(g,'run',0,0),[route,level,slot]));
    }
    for(let model=0;model<3;model++)for(let colour=0;colour<8;colour++)
      for(let f=0;f<27;f++){
        const look=Ruin.livery(model,colour+f.toString(3).padStart(3,'0'));
        const state={model,look,angle:.85,open:false,armed:false};
        extras.push(frame(()=>scene.preview(state),[model,colour,f]));
      }
    return extras;
  };
};
