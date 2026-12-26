// Original sound effects only. The audio graph starts on user input.
Ruin.audio = function(enabled) {
  let ctx,bus,motor,level,noise;
  function init() {
    if(!enabled || !window.AudioContext) return;
    if(!ctx) {
      ctx=new AudioContext();
      bus=ctx.createGain();bus.gain.value=.42;bus.connect(ctx.destination);
      level=ctx.createGain();level.gain.value=0;level.connect(bus);
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=370;filter.connect(level);
      motor=ctx.createOscillator();motor.type='sawtooth';motor.connect(filter);motor.start();
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples=noise.getChannelData(0),rng=Ruin.random(57);
      for(let i=0;i<samples.length;i++) samples[i]=rng()*2-1;
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function enable(value) {
    enabled=value;
    init();
    if(bus) bus.gain.setTargetAtTime(value?.42:0,ctx.currentTime,.015);
  }
  function engine(car) {
    if(!ctx) return;
    const t=ctx.currentTime;
    level.gain.setTargetAtTime(car&&!car.down?.066+car.v*.0014:0,t,.05);
    if(!car) return;
    const rev=42+car.v*1.15+car.v%14*3.1+(car.nitro?39:0);
    motor.frequency.setTargetAtTime(rev,t,.042);
  }
  function play(kind) {
    if(!enabled || !ctx) return;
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
  return {init,enable,engine,play};
};
