// Web Audio owns playback and the live mix. Demolab owns the source material.
Ruin.audio = function(enabled) {
  'use strict';
  const {synth,score,clamp,revs}=Ruin;
  const mix={music:.65,engine:.7,effects:.8,siren:.55,voice:.8,radio:.85};
  const buses={},active=new Map(),buffers=new Map(),pending=new Map(),failed=new Set();
  let ctx,master,call,transmission,song,session=0,previewEnd,warmed;
  let run,controls,engine,channelFree=0;
  function volume(name,value){
    mix[name]=clamp(value);
    if(ctx)buses[name].gain.setTargetAtTime(mix[name],ctx.currentTime,.015);
  }
  function init(){
    if(!enabled||!window.AudioContext)return;
    if(!ctx){
      try{ctx=new AudioContext();}catch{return;}
      master=ctx.createGain();master.gain.value=.64;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-5;limiter.knee.value=5;limiter.ratio.value=14;
      limiter.attack.value=.003;limiter.release.value=.16;
      master.connect(limiter);limiter.connect(ctx.destination);
      for(const [name,value] of Object.entries(mix)){
        const bus=buses[name]=ctx.createGain();
        bus.gain.value=value;bus.connect(master);
      }
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function enable(value){
    if(!value)silence();
    enabled=value;init();
    if(master)master.gain.setTargetAtTime(value?.64:0,ctx.currentTime,.015);
  }
  async function load(key,urgent){
    try{
      const channels=await synth.render(key,urgent);
      const buffer=ctx.createBuffer(2,channels[0].length,synth.rate);
      channels.forEach((data,i)=>buffer.getChannelData(i).set(data));
      return buffer;
    }catch(error){
      if(!failed.size)console.warn('Demolab audio unavailable',key,error);
      failed.add(key);
    }
  }
  function prepare(key,urgent=true){
    if(buffers.has(key))return Promise.resolve(buffers.get(key));
    if(failed.has(key))return Promise.resolve();
    if(!pending.has(key))pending.set(key,load(key,urgent).then(buffer=>{
      pending.delete(key);
      if(buffer)buffers.set(key,buffer);
      return buffer;
    }));
    return pending.get(key);
  }
  // Keep only one pair of long stereo stems. A completed job never starts playback.
  function pair(mode){
    if(song?.mode!==mode){
      const parts=['base','drive'].map(part=>load('music/'+mode+'/'+part));
      const entry=song={mode};
      entry.ready=Promise.all(parts).then(parts=>{
        if(parts.every(Boolean))entry.parts=parts;
        return entry.parts;
      });
    }
    return song;
  }
  function source(buffer,bus,gain,offset=0,loopId=null,when=ctx.currentTime){
    const node=ctx.createBufferSource(),amp=ctx.createGain();
    node.buffer=buffer;node.loop=!!loopId;
    node.connect(amp);amp.connect(buses[bus]);amp.gain.value=gain;
    const id=loopId||node;
    const handle={node,amp,id};
    active.set(id,handle);
    node.onended=()=>{
      if(active.get(id)===handle)active.delete(id);
      node.disconnect();amp.disconnect();
      handle.ended?.();
    };
    node.start(when,offset%buffer.duration);
    return handle;
  }
  function fade(id){
    if(!active.has(id))return;
    const {node,amp}=active.get(id),t=ctx.currentTime;
    if(id===transmission)channelFree=t+.06;
    amp.gain.setTargetAtTime(0,t,.012);
    node.stop(t+.06);active.delete(id);
  }
  function silence(){
    session++;call=null;
    if(engine){engine.stop(ctx.currentTime);engine=null;}
    for(const id of active.keys())fade(id);
    transmission=null;
    const done=previewEnd;previewEnd=null;done?.();
  }
  function loop(key,bus,time,gain,rate=1){
    if(!buffers.has(key)){
      if(!pending.has(key)&&!failed.has(key))prepare(key);
      return;
    }
    const track=active.get(key)||source(buffers.get(key),bus,0,Math.max(0,time),key);
    track.amp.gain.setTargetAtTime(gain,ctx.currentTime,.055);
    track.node.playbackRate.setTargetAtTime(rate,ctx.currentTime,.046);
  }
  // Advance controls on simulation ticks even while muted. A render or
  // worker stall must not remove gear changes or short-lived score cues.
  function selectRun(g){
    if(run!==(g.raid||g)){
      run=g.raid||g;
      controls=revs.create();
    }
  }
  function tick(g,gas){
    selectRun(g);
    revs.tick(controls,g,gas);
  }
  function drive(g,duck){
    const model=g.cars[0].model;
    if(!engine){
      let ready=true;
      for(const key of ['idle'+model,'pull'+model,'wind']){
        if(buffers.has(key)||failed.has(key))continue;
        if(!pending.has(key))prepare(key);
        ready=false;
      }
      if(!ready)return;
      engine=revs.voice(ctx,buses.engine,buffers,model);
    }
    // The first paint may precede the first tick. Do not advance the
    // control history on that paint. Schedule both beds ahead together.
    const state=controls.speed===undefined?revs.motor(revs.create(),g,0):controls;
    engine.set(state,ctx.currentTime+.012,duck);
  }
  const levels={
    tick:.46,go:.55,select:.31,supply:.51,sighted:.49,clear:.5,escape:.53,mine:.53,
    gun:.82,rail:.85,kite:.67,breach:1,bolt:.5,rocket:.82,coil:.8,emp:.8,
    blast:.93,wreck:1,bump:.85,impact:.72,scrape:.56,turbo:.82,
    step0:.33,step1:.33,reload:.64,rack:.64,down0:.85,down1:.85,down2:.85
  };
  function play(key){
    if(!enabled||!ctx||!Object.hasOwn(levels,key))return;
    const bus=key.startsWith('down')?'voice':'effects';
    if(!mix[bus])return;
    const token=session,deadline=ctx.currentTime+.24;
    function fire(buffer){
      if(buffer&&session===token&&enabled&&mix[bus]&&ctx.currentTime<=deadline)
        source(buffer,bus,levels[key]);
    }
    if(buffers.has(key))fire(buffers.get(key));
    else prepare(key).then(fire);
  }
  function radio(g){
    const next=mix.radio&&(g.pursuit?.call||g.rally?.call);
    if(next!==call){
      fade(transmission);transmission=null;call=next;
    }
    if(call&&!transmission){
      const key='radio/'+call.key,buffer=buffers.get(key);
      if(!buffer){
        if(!pending.has(key)&&!failed.has(key))prepare(key);
      }else{
        const elapsed=g.clock-call.start;
        if(elapsed>=0&&elapsed<buffer.duration){
          const when=Math.max(ctx.currentTime,channelFree);
          transmission=source(buffer,'radio',1.4,elapsed,null,when).id;
        }
      }
    }
    return active.has(transmission)?mix.radio:0;
  }
  function music(g,time,level){
    if(!mix.music){fade('base');fade('drive');return;}
    const {parts}=pair(score.style(g));
    if(time<0||!parts)return;
    if(!active.has('base')){
      const when=ctx.currentTime+.012;
      source(parts[0],'music',0,time,'base',when);
      source(parts[1],'music',0,time,'drive',when);
    }
    active.get('base').amp.gain.setTargetAtTime(level,ctx.currentTime,.08);
    active.get('drive').amp.gain.setTargetAtTime(level*1.4*controls.drive,ctx.currentTime,.055);
  }
  function warm(g){
    // Prime the short first cues before the countdown ends. Keep other modes lazy.
    const keys=g.raid?['gun','step0','step1','impact','bolt','down0','down1','down2']:
      ['tick','go','tyres','impact','supply','clear','turbo','scrape','gravel','spray'];
    if(g.pursuit){
      const stage=g.casework?.stage;
      const start=stage===0?'traceStart':stage===1?'tailStart':g.pursuit.index%2?'go':'roll';
      const side=g.pursuit.blocks[0].side<0?'left':'right';
      keys.unshift('radio/'+start,'radio/'+(stage===1?'backOff':'air'),'radio/'+side,
        'radio/'+(side==='left'?'right2':'left2'),'wail','yelp','bump','sighted');
    }
    if(g.rally)for(const note of g.rally.notes||[])keys.push('radio/'+note.key);
    for(const key of keys)prepare(key,false);
  }
  function update(g){
    if(!enabled||!ctx)return;
    selectRun(g);
    const time=g.raid?g.raid.t:g.clock;
    const speech=radio(g),close=synth.proximity(g),alarm=close*mix.siren;
    if(!g.raid&&g.cars)drive(g,1-.52*speech);
    if(g.pursuit){
      loop('rotor','effects',time+3,(.13+.035*Math.sin(time*.73+g.pursuit.index))*(1-.65*speech));
    }
    if(alarm){
      const fast=clamp((close-.62)*3.2),volume=close*(1-.76*speech);
      loop('wail','siren',time,.3*volume*(1-fast));
      loop('yelp','siren',time,.27*volume*fast);
    }else{
      fade('wail');fade('yelp');
    }
    music(g,time,(1-.28*alarm)*(1-.67*speech));
    if(run!==warmed){warmed=run;warm(g);}
  }
  // Listen to the actual buffers through their gameplay buses from Controls.
  function auditionLevel(key){
    if(key.startsWith('radio/'))return ['radio',1.4];
    if(key==='wail'||key==='yelp')return ['siren',.3];
    if(key==='rotor')return ['effects',.21];
    if(/^(pull|idle|tyres|wind|spray|gravel)/.test(key))return ['engine',.41];
    if(key.startsWith('runup'))return ['engine',1];
    return [key.startsWith('down')?'voice':'effects',levels[key]];
  }
  async function preview(key,done){
    silence();init();
    if(!enabled||!ctx){done('Sound off');return;}
    previewEnd=done;
    const token=session,track=Object.hasOwn(score.songs,key);
    let data;
    if(key.startsWith('runup')){
      const model=Number(key.at(-1));
      const beds=await Promise.all(['idle'+model,'pull'+model,'wind','tyres','gravel'].map(k=>prepare(k)));
      if(token!==session)return;
      if(beds.every(Boolean)){
        try{data=await revs.audition(model,buffers);}
        catch(error){console.warn('Drive preview unavailable',error);}
      }
    }else data=track?await pair(key).ready:await prepare(key);
    if(token!==session)return;
    if(!data){previewEnd=null;done('Audio unavailable');return;}
    const when=ctx.currentTime+.02;
    let handle;
    if(track){
      handle=source(data[0],'music',1,0,null,when);
      const drive=source(data[1],'music',0,0,null,when);
      drive.amp.gain.setTargetAtTime(1.4,when+4,.35);
    }else{
      const [bus,level]=auditionLevel(key);
      handle=source(data,bus,level,0,null,when);
    }
    handle.ended=()=>{if(token===session)silence();};
  }
  return {init,enable,play,volume,tick,update,silence,preview,prepare,motor:g=>run===g?controls:null};
};
