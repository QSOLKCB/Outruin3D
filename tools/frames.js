// Playwright-only instrumentation installed before the game's classic scripts.
(()=>{
  const now=()=>performance.now(),roads=[],uploads=[],buffers=new Map(),used=new Set();
  let draws=0,triangles=0,bound,scene,game,frame,time=100;
  window.requestAnimationFrame=f=>frame=f;
  window.advance=ms=>frame(time+=ms);
  for(const key of ['bindBuffer','deleteBuffer','bufferData','drawArrays']){
    const proto=WebGLRenderingContext.prototype,fn=proto[key];
    proto[key]=function(...args){
      const start=now(),result=fn.apply(this,args);
      if(key==='bindBuffer')bound=args[1];
      if(key==='deleteBuffer')buffers.delete(args[0]);
      if(key==='bufferData'){
        uploads.push(now()-start);
        buffers.set(bound,args[1].byteLength);
      }
      if(key==='drawArrays'){draws++;triangles+=args[2]/3;used.add(bound);}
      return result;
    };
  }
  Object.defineProperty(window,'Ruin',{configurable:true,set(api){
    Object.defineProperty(window,'Ruin',{value:new Proxy(api,{set(target,key,fn){
      if(key==='view')target[key]=(...args)=>{
        scene=fn(...args);
        window.observeScene?.(scene);
        const draw=scene.draw;
        scene.draw=(g,...rest)=>{game=g;return draw(g,...rest);};
        return scene;
      };
      else if(key==='road')target[key]=(...args)=>{
        const start=now(),data=fn(...args);roads.push(now()-start);
        window.observeRoad?.(data,args);
        return data;
      };
      else if(key==='software' || key==='renderer')target[key]=(...args)=>{
        const out=fn(...args);
        if(!out)return out;
        if(key==='software'){
          const draw=out.draw;
          out.draw=(data,...rest)=>{draws++;triangles+=data.length/30;return draw(data,...rest);};
        }
        window.observePass?.(out);
        return out;
      };
      else target[key]=fn;
      return true;
    }}),configurable:true});
  }});
  window.current=()=>game;
  const pixel=new Uint8Array(4);
  const flush=gl=>gl?.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  window.sampleDraw=draw=>{
    const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl');
    draws=triangles=0;used.clear();
    const start=now();
    draw();
    flush(gl);
    return {ms:now()-start,draws,triangles,active:used.size,buffers:buffers.size,
      bytes:[...buffers.values()].reduce((a,b)=>a+b,0),width:canvas.width,height:canvas.height};
  };
  window.paintTrial=g=>{
    scene.draw(g,'run',g.clock,0,false,1);
    return scene.low;
  };
  window.measure=()=>{
    const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl');
    advance(16);flush(gl);
    const startup=now();
    const timeDraw=window.sampleDraw;
    const render=(g,mode='run')=>timeDraw(()=>scene.draw(g,mode,g.clock,0,false,1));
    const samples={},checks={};
    for(const key of ['combat','courier','pursuit','relay','drift','rally','trial']){
      const g=key==='combat'?Ruin.create(0,0,2):key==='pursuit'?Ruin.pursuit.start(0,2,4):
        key==='trial'?Ruin.flagRun.start(0):Ruin[key].start(0,0,2);
      const p=g.cars[0];g.clock=0;
      if(key==='rally'){p.s=760;p.v=40;}
      if(key==='drift'){p.s=215;p.v=50;}
      if(key==='courier'){p.s=500;p.v=51;}
      if(key==='trial'){p.s=1860;p.v=53;g.trial.cursor=g.trial.flags.findIndex(f=>f.s>p.s);}
      if(key==='pursuit')g.pursuit.traffic.push(...g.pursuit.traffic.map(c=>({...c,s:c.s+38})));
      const input={gas:true,fire:true,steer:key==='drift'?1:.08,handbrake:true,boost:true};
      samples[key]=[];
      for(let i=0;i<16;i++){
        for(let j=0;j<6;j++)Ruin.step(g,input);
        const result=render(g);
        if(i>0)samples[key].push(result);
      }
      checks[key]=[p.s,p.x,p.v,g.missed,g.cleared,g.clock];
    }
    const restarts=[];
    for(let i=0;i<8;i++){
      const g=Ruin.flagRun.start(0);
      for(const s of [0,960,2112]){g.cars[0].s=s;render(g);}
      restarts.push(render(Ruin.create(),'menu'));
    }
    // Keep the smaller turntable viewport out of the 640 × 360 driving data.
    const shop={},launcher=document.querySelector('#customise'),roadUploads=uploads.slice();
    if(launcher){
      launcher.click();advance(16);flush(gl);
      const paint=document.querySelector('#parts-colour').children;
      for(const action of ['rotate','repaint']){
        shop[action]=Array.from({length:24},(_,i)=>timeDraw(()=>{
          if(action==='rotate')window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}));
          else paint[(i+1)%8].click();
          advance(16);
        }));
      }
      if(timeDraw(()=>advance(16)).draws)throw Error('Idle workshop redrew');
      document.querySelector('#cancelPaint').click();
    }
    if(gl&&gl.getError())throw Error('WebGL error');
    return {startup,samples,checks,roads,uploads:roadUploads,restarts,shop,low:scene.low};
  };
  // Isolate the corner signs by removing only its road-book record from
  // chunk generation. The already-built ribbon and camera are unchanged.
  window.fogFrames=(high,fog,distance,save,post=false)=>{
    const g=Ruin.rally.start(),p=g.cars[0],n=g.r.notes[2];
    p.s=n.s-102-distance;p.v=40;g.clock=15;
    Object.assign(g.rally,{fog,high,call:null});
    const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl');
    const {width:w,height:h}=canvas;
    function pixels(){
      // Force a uniform bank for this contrast sweep, including distant
      // samples. The live-loop test separately retains the authored profile.
      const densities=Ruin.rallyView.densities;
      if(densities)Ruin.rallyView.densities=()=>[fog,fog,fog,fog];
      try{scene.draw(g,'run',15,0,false,1);}
      finally{if(densities)Ruin.rallyView.densities=densities;}
      if(!gl)return canvas.getContext('2d').getImageData(0,0,w,h).data;
      const a=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      return a;
    }
    const visible=pixels(),image=save?canvas.toDataURL():null;
    function contrast(hidden){
      let changed=0;
      for(let i=0;i<visible.length;i+=4){
        if(Math.max(Math.abs(hidden[i]-visible[i]),Math.abs(hidden[i+1]-visible[i+1]),Math.abs(hidden[i+2]-visible[i+2]))>=40)changed++;
      }
      return changed;
    }
    // Remove just the two arrow glyphs on the advance board. Match by
    // depth so the same measurement works on the original material too.
    const road=Ruin.rallyView.road;
    let arrows;
    try{
      if(post){
        // Isolate the real right-hand rail delineator 6 m before the sign.
        let removed=0;
        Ruin.rallyView.road=(r,route,s,low,parts)=>road(r,route,s,low,{...parts,pole(x,z,...args){
          if(x===7.32 && z===n.s-108){removed++;return;}
          parts.pole(x,z,...args);
        }});
        g.r={...g.r};
        const hidden=pixels();
        if(removed!==3)throw Error('Unexpected delineator geometry');
        return contrast(hidden);
      }
      Ruin.rallyView.road=(r,route,s,low,parts)=>road(r,route,s,low,{...parts,quad(a,b,c,d,colour,mat){
        if(mat>=19 && Math.abs(a[2]-(n.s-102-.132))<1e-6)return;
        parts.quad(a,b,c,d,colour,mat);
      }});
      g.r={...g.r};
      arrows=contrast(pixels());
    }finally{Ruin.rallyView.road=road;}
    g.r={...g.r,notes:g.r.notes.filter(note=>note!==n)};
    return {changed:contrast(pixels()),arrows,image};
  };
})();
