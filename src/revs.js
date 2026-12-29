// Between the Revs. All vehicle controls live outside the saved simulation.
// One control tick corresponds to 400 stereo frames on the 48 kHz reference.
Ruin.revs=(()=>{
  'use strict';
  const {clamp,STEP}=Ruin;
  const frames=Ruin.synth.rate*STEP;
  const response=seconds=>1-Math.exp(-STEP/seconds);
  const open=response(.055),close=response(.038),rise=response(.065),fall=response(.37);
  const inertia=[.062,.045,.086].map(response);
  function create(){
    return {gear:1,shift:0,throttle:0,load:0,rate:1,drive:0,hold:0};
  }
  // Gear and firing rate are sound design controls, not drivetrain telemetry.
  function motor(a,g,gas){
    const p=g.cars[0],v=p.v,moving=clamp(v/15);
    const blocked=p.braking||p.down||p.jam||g.courier?.handoff||g.pursuit?.phase==='stopping';
    const pressure=gas===true?1:Number.isFinite(gas)?clamp(gas):0;
    const pedal=blocked?0:p.nitro?1:pressure*(1-.48*p.steer*p.steer);
    a.throttle+=(pedal-a.throttle)*(pedal>a.throttle?open:close);
    const previous=a.gear;
    while(a.gear<6 && v>=15*a.gear)a.gear++;
    while(a.gear>1 && v<15*(a.gear-1)-2.5)a.gear--;
    a.shift=a.gear===previous?Math.max(0,a.shift-1):12;
    const cut=a.shift/12;
    const i=a.gear-1;
    const rev=1+i*.39+(v-15*i)*.086+(p.nitro?.61:0)+.16*a.throttle*(1-moving);
    a.rate+=(clamp(rev,1,5)-a.rate)*inertia[p.model];
    // Lift into overrun without losing the wheel-driven pitch. Let a shift
    // unload the engine briefly even with the accelerator held down.
    const overrun=(1-a.throttle)*moving;
    a.load+=(a.throttle*(1-.62*cut)-a.load)*rise;
    const power=clamp(.18*(a.rate-1)+.63*a.load);
    const gain=p.down?0:(.26+.155*a.load+.048*overrun)*(1-.27*cut);
    a.idle=gain*(1-power);
    a.pull=gain*power;
    a.cutoff=1450+5600*a.load+540*overrun;
    a.speed=v;
    const speed=clamp(v/85);
    // Dynamic reports the fraction of wheel tracks off the road. Classic
    // switches at the centre. A skid and a loose surface can coexist.
    a.rough=p.rough??Number(Math.abs(p.x)>(g.r.shoulder??8.1));
    const scrub=clamp((Math.abs(p.vx)-4)/10+.55*p.slip+(p.braking?.23:0));
    a.slip=moving*clamp(p.tyreNoise??scrub);
    a.tyres=.42*a.slip*(1-.64*a.rough);
    a.gravel=.32*moving*a.rough;
    const wet=g.courier||g.pursuit?.index===4||(!g.rally && g.route===2);
    a.spray=wet?.19*speed*(1-a.rough):0;
    // Use the same raised shoreline ramps as the Breaker Bay mesh.
    const bridge=g.route===1&&!g.rally?Ruin.inlet(p.s):0;
    a.wind=.22*speed*speed*(1+.32*bridge);
    const forest=g.pursuit?.index===2 || (g.rally && g.route!==0);
    a.near=forest?.035:g.route===2?.21:g.route===1?.055+.095*bridge:.085;
    a.far=forest?.018:g.route===0?.15:g.route===2?.085:.032;
    return a;
  }
  function tick(a,g,gas){
    if(!g.raid && g.cars)motor(a,g,gas);
    // Capture short impacts even if several simulation ticks share a paint.
    const target=Ruin.score.intensity(g);
    if(target>=a.drive)a.hold=18;
    if(target>=a.drive || !a.hold)a.drive+=(target-a.drive)*(target>a.drive?rise:fall);
    else a.hold--;
    return a;
  }

  // Both motor loops start at phase zero. The 75% Foundry bed has four
  // times as many firing cycles. Even the first playback quantum must be
  // at the right ratio, before the first smoothed rate target takes effect.
  function voice(ctx,output,buffers,model){
    const mix=ctx.createGain(),motor=ctx.createGain(),tracks=new Map();
    mix.gain.value=0;
    // The aligned exhaust layers reinforce one another. Leave space for
    // the tyre bed and speech without changing the player's mixer values.
    motor.gain.value=.70;
    mix.connect(output);
    let filter;
    const taps=[];
    if(ctx.createBiquadFilter && ctx.createDelay){
      filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.Q.value=-3;
      motor.connect(filter);filter.connect(mix);
      // Two damped early returns, no feedback. Speech, score and siren
      // bypass this path. The final gain silences dry and delayed together.
      for(const ms of [29,83]){
        const delay=ctx.createDelay(.1),returnGain=ctx.createGain();
        delay.delayTime.value=ms*.001;returnGain.gain.value=0;
        filter.connect(delay);delay.connect(returnGain);returnGain.connect(mix);
        taps.push(returnGain.gain);
      }
    }else motor.connect(mix);
    function bed(key,level,rate,t,bus=mix){
      let track=tracks.get(key);
      if(!track){
        if(bus===mix && key!=='wind' && !level)return;
        const buffer=buffers.get(key);
        if(!buffer)return;
        const node=ctx.createBufferSource(),amp=ctx.createGain();
        node.buffer=buffer;node.loop=true;node.playbackRate.value=rate;
        amp.gain.value=0;
        node.connect(amp);amp.connect(bus);
        node.start(t,0);
        tracks.set(key,track={node,amp});
      }
      track.node.playbackRate.setTargetAtTime(rate,t,.018);
      track.amp.gain.setTargetAtTime(level,t,.024);
    }
    function set(a,t,duck=1){
      mix.gain.setTargetAtTime(duck,t,.015);
      if(filter){
        filter.frequency.setTargetAtTime(a.cutoff,t,.033);
        taps[0].setTargetAtTime(a.near,t,.06);
        taps[1].setTargetAtTime(a.far,t,.06);
      }
      bed('idle'+model,a.idle,a.rate,t,motor);
      bed('pull'+model,a.pull,a.rate*.25,t,motor);
      bed('wind',a.wind,.68+a.speed*.008,t);
      bed('tyres',a.tyres,.82+.47*a.slip,t);
      bed('gravel',a.gravel,.61+a.speed*.011,t);
      bed('spray',a.spray,.78+a.speed*.007,t);
    }
    function stop(t){
      mix.gain.cancelScheduledValues?.(t);
      mix.gain.setTargetAtTime(0,t,.009);
      for(const {node} of tracks.values())node.stop(t+.06);
    }
    return {set,stop};
  }

  // A matched eight-second Soundcheck control trace. These are constructed
  // speeds and contacts, independent of the garage, saves and race clock.
  function example(model){
    const g=Ruin.create(1,model),p=g.cars[0],a=create(),trace=[];
    p.x=0;p.s=230;
    for(let i=0;i<960;i++){
      const t=i*STEP;
      p.v=clamp((t-.5)*15,0,54)-clamp((t-4.25)*4,0,4)-clamp((t-5.25)*22,0,50);
      p.braking=t>=5.25;
      p.x=t>=6 && t<6.75?8.6:0;
      p.vx=t>=5.25 && t<6?9:0;
      p.s+=p.v*STEP;
      trace.push({...motor(a,g,t>=.5 && t<4.25)});
    }
    return trace;
  }
  // An editable single-patch approximation for Demolab DML-R001 or
  // newer. Its rate control is named throttle. The game also blends beds.
  function recipe(model){
    const base=Ruin.bank.recipe('idle'+model);
    const points=[];
    example(model).forEach(({rate,load},i)=>{
      if(i%2)return;
      const throttle=Math.round((rate-1)*25),power=Math.round(load*100);
      const prev=points.at(-1);
      if(!prev || throttle!==prev.throttle || power!==prev.load)
        points.push({frame:i*frames,throttle,load:power});
    });
    base.name='runup-'+model;
    base.cues[0].sound={...base.cues[0].sound,duration_ms:8000,drive:{mode:'continuous',ramp_ms:10,points}};
    return base;
  }
  async function audition(model,buffers){
    const trace=example(model),n=trace.length*frames;
    const ctx=new OfflineAudioContext(2,n,Ruin.synth.rate);
    const engine=voice(ctx,ctx.destination,buffers,model);
    trace.forEach((a,i)=>engine.set(a,i*frames/Ruin.synth.rate));
    engine.stop((n-3600)/Ruin.synth.rate);
    return ctx.startRendering();
  }
  return {create,motor,tick,voice,example,recipe,audition,frames};
})();
