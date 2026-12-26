// All playback stays behind the master gain and starts on user input.
Ruin.audio = function(enabled) {
  let ctx,bus,motor,level,noise,skid,band,call,transmission;
  const {synth,clamp}=Ruin;
  const buffers=new Map(),pending=new Set(),active=new Map();
  const mix={music:.65,siren:.55,voice:.8,radio:.85};
  function volume(name,value){mix[name]=clamp(value);}
  function store(key,channels,rate=synth.rate){
    const buffer=ctx.createBuffer(channels.length,channels[0].length,rate);
    channels.forEach((data,i)=>buffer.getChannelData(i).set(data));
    buffers.set(key,buffer);
  }
  function prepare(key){
    if(buffers.has(key)||pending.has(key))return;
    pending.add(key);
    // A late worker reply only fills the cache. It cannot start stale music.
    synth.render(key,channels=>{store(key,channels);pending.delete(key);});
  }
  function source(key,loop,offset,gain){
    const node=ctx.createBufferSource(),amp=ctx.createGain();
    node.buffer=buffers.get(key);node.loop=loop;
    node.connect(amp);amp.connect(bus);amp.gain.value=gain;
    const id=loop?key:node;
    node.onended=()=>{
      if(active.get(id)?.node===node)active.delete(id);
      node.disconnect();amp.disconnect();
    };
    node.start(0,offset%node.buffer.duration);
    const handle={node,amp};
    active.set(id,handle);
    return handle;
  }
  function fade(id){
    const {node,amp}=active.get(id),t=ctx.currentTime;
    amp.gain.setTargetAtTime(0,t,.012);
    node.stop(t+.06);active.delete(id);
  }
  function silence(){
    engine(null);
    call=transmission=null;
    for(const id of active.keys())fade(id);
  }
  function loop(key,time,gain){
    const handle=active.get(key)||source(key,true,time,0);
    handle.amp.gain.setTargetAtTime(gain,ctx.currentTime,.075);
  }
  function radio(g){
    const next=mix.radio&&(g.pursuit?.call || g.rally?.call);
    if(next!==call){
      if(transmission&&active.has(transmission))fade(transmission);
      call=next;transmission=null;
      if(call){
        const key='radio/'+call.key;
        if(!buffers.has(key))store(key,[Ruin.radio.voice(call.key)],Ruin.radio.rate);
        const elapsed=g.clock-call.start;
        if(elapsed<buffers.get(key).duration)
          transmission=source(key,false,elapsed,.82*mix.radio).node;
      }
    }
    return active.has(transmission)?mix.radio:0;
  }
  function update(g){
    if(!enabled||!ctx)return;
    const key=g.raid?'raid':g.pursuit?'pursuit':'road',time=g.raid?g.raid.t:g.clock;
    const speech=radio(g),close=synth.proximity(g),alarm=close*mix.siren*(1-.76*speech);
    if(g.pursuit){
      if(!buffers.has('rotor'))store('rotor',[Ruin.radio.rotor()],Ruin.radio.rate);
      const thrum=.088+.032*Math.sin(time*.73+g.pursuit.index);
      loop('rotor',time+3,thrum*(1-.65*speech));
    }
    if(mix.music)prepare(key);
    if(time>=0&&mix.music&&buffers.has(key))loop(key,time,mix.music*(1-.28*alarm)*(1-.65*speech));
    if(alarm){
      const fast=clamp((close-.62)*3.2);
      loop('wail',time,.29*alarm*(1-fast));
      loop('yelp',time,.26*alarm*fast);
    }else{
      for(const name of ['wail','yelp'])if(active.has(name))fade(name);
    }
  }
  function init() {
    if(!enabled || !window.AudioContext) return;
    if(!ctx) {
      try{ctx=new AudioContext();}catch{return;}
      bus=ctx.createGain();bus.gain.value=.42;bus.connect(ctx.destination);
      level=ctx.createGain();level.gain.value=0;level.connect(bus);
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=370;filter.connect(level);
      motor=ctx.createOscillator();motor.type='sawtooth';motor.connect(filter);motor.start();
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples=noise.getChannelData(0),rng=Ruin.random(57);
      for(let i=0;i<samples.length;i++) samples[i]=rng()*2-1;
      for(let role=0;role<3;role++)store('down'+role,[synth.scream(role)]);
      store('wail',[synth.siren(false)]);store('yelp',[synth.siren(true)]);
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function enable(value) {
    if(!value)silence();
    enabled=value;
    init();
    if(bus) bus.gain.setTargetAtTime(value?.42:0,ctx.currentTime,.015);
  }
  function engine(car) {
    if(!ctx) return;
    const t=ctx.currentTime;
    const slide=car?.tyreNoise||0;
    if(slide && !skid){
      const loop=ctx.createBufferSource();
      skid=ctx.createGain();skid.gain.value=0;skid.connect(bus);
      band=ctx.createBiquadFilter();band.type='bandpass';band.Q.value=5;band.connect(skid);
      loop.buffer=noise;loop.loop=true;loop.connect(band);loop.start();
    }
    if(skid){
      band.frequency.setTargetAtTime(680+slide*850,t,.044);
      skid.gain.setTargetAtTime(.63*slide,t,.036);
    }
    level.gain.setTargetAtTime(car&&!car.down?.066+car.v*.0014:0,t,.05);
    if(!car) return;
    const rev=42+car.v*1.15+car.v%14*3.1+(car.nitro?39:0);
    motor.frequency.setTargetAtTime(rev,t,.042);
  }
  function play(kind) {
    if(!enabled || !ctx) return;
    if(kind.startsWith('down')&&buffers.has(kind)){
      if(mix.voice)source(kind,false,0,.61*mix.voice);
      return;
    }
    const spec={
      tick:[420,420,.1,.27],go:[870,870,.29,.27],select:[580,245,.09,.16],
      breach:[0,0,.34,.54],kite:[182,52,.063,.24],rail:[1640,85,.42,.23],
      gun:[133,40,.08,.3],rocket:[640,44,.38,.29],bolt:[254,68,.19,.29],
      scrape:[0,0,.18,.19],impact:[0,0,.11,.35],wreck:[0,0,.96,.76],
      turbo:[173,920,.48,.17],sighted:[542,1240,.39,.18],bump:[93,27,.33,.36],
      clear:[607,1550,.58,.21],escape:[276,73,.76,.19],
      mine:[112,410,.14,.22],coil:[2150,71,.41,.31],emp:[945,37,.74,.4],thump:[112,25,.48,.28],
      blast:[0,0,.6,.58],supply:[530,1220,.17,.26]
    }[kind];
    if(!spec) return;
    if(kind==='blast' || kind==='wreck')play('thump');
    const [hz,end,length,volume]=spec,t=ctx.currentTime;
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    gain.connect(bus);
    let node;
    if(hz) {
      node=ctx.createOscillator();
      node.type=hz>400?'sine':'sawtooth';
      node.frequency.setValueAtTime(hz,t);node.frequency.exponentialRampToValueAtTime(end,t+length);
      node.connect(gain);
    } else {
      const filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=length>.4?550:2100;
      node=ctx.createBufferSource();node.buffer=noise;node.connect(filter);filter.connect(gain);
    }
    node.start();node.stop(t+length);
  }
  return {init,enable,engine,play,volume,update,silence};
};
