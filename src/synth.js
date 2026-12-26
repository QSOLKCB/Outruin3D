// Signal Shift. Original tracker charts and instruments. All clocks are in samples
// or sixteenth notes, independent of the browser's output rate and frame cadence.
(function registerSynth(Ruin){
  'use strict';
  const rate=22050,tau=2*Math.PI,sin=Math.sin,{random,clamp}=Ruin;

  // A pitched glottal pulse excites three damped open-vowel resonances.
  // Step the DAC at half rate, keeping some crunchy arcade quantisation.
  function scream(role){
    const pcm=new Float32Array(rate*.9),noise=random(880+role);
    let phase=1,age=0;
    for(let i=0;i<pcm.length;i+=2){
      const t=i/rate,u=i/pcm.length;
      const f=[241,284,193][role]*(1+.41*Math.min(1,t*13)-.92*u*u+.042*sin(63*t)+.021*sin(201*t));
      phase+=2*f/rate;
      if(phase>=1){phase%=1;age=0;}
      const x=age*tau*(1.04-.21*u)*(role===2?.88:1);
      const vowel=sin(776*x)*Math.exp(-540*age)+.68*sin(1192*x)*Math.exp(-695*age)
        +.27*sin(2650*x)*Math.exp(-980*age);
      const breath=(noise()-.5)*(.19+.4*u*u);
      const gain=clamp(t*43)*clamp((1-u)*3.3)*(.89+.1*sin(91*t));
      const sample=Math.round(48*gain*Math.tanh(vowel*1.65+breath))/48;
      pcm[i]=pcm[i+1]=sample;
      age+=2/rate;
    }
    return pcm;
  }
  function siren(fast){
    const pcm=new Float32Array(fast?rate/2:rate*3);
    // Integral of a raised cosine. Both endpoints have equal phase and speed.
    for(let i=0;i<pcm.length;i++){
      const t=i/rate,period=pcm.length/rate;
      const a=tau*820*t-267*period*sin(tau*t/period);
      pcm[i]=.68*sin(a)+.19*sin(2*a)+.11*sin(3*a);
    }
    return pcm;
  }
  function proximity(g){
    if(g.pursuit?.phase!=='contact'||g.done)return 0;
    const [p,t]=g.cars;
    return clamp((150-Math.hypot(p.s-t.s,p.x-t.x))/140);
  }

  function instrument(name,note,length){
    const hz=440*2**((note-69)/12),pcm=new Float32Array(length),noise=random(41+note);
    let last=0;
    for(let i=0;i<length;i++){
      const t=i/rate,a=tau*t*hz,n=noise()*2-1,high=(n-last)*.5;
      last=n;
      let v;
      switch(name){
        case 'kick':v=sin(302*t+12*(1-Math.exp(-55*t)))*Math.exp(-10*t)+high*Math.exp(-200*t);break;
        case 'clap':v=(high+.28*n)*Math.exp(-18*(t<.035?t%.012:t-.035));break;
        case 'snare':v=(.57*n+.54*sin(1181*t)*Math.exp(-17*t))*Math.exp(-14*t);break;
        case 'hat':v=high*Math.exp(-45*t);break;
        case 'open':v=high*Math.exp(-13*t);break;
        case 'funk':v=(sin(a+.56*sin(2*a)*Math.exp(-18*t))+.39*sin(2*a)+.15*sin(4*a))*Math.exp(-4*t);break;
        case 'keys':v=sin(a+1.3*sin(a*3)*Math.exp(-14*t))*Math.exp(-3*t);break;
        case 'chop':v=sin(a+2.1*sin(a*2+2*Math.exp(-19*t)))*Math.exp(-22*t);break;
        case 'string':v=clamp(t*3)*(sin(a*1.004)+.83*sin(a*.996)+.46*sin(2*a)+.31*sin(3*a))*.45;break;
        case 'horn':v=clamp(t*39)*Math.tanh(1.7*sin(a-.43*Math.exp(-96*t))+.7*sin(2*a)+.51*sin(3*a))*Math.exp(-2*t);break;
        case 'sub':v=sin(a)+.36*sin(2*a)+.22*sin(3*a);break;
        case 'chip':v=(sin(a)>.15?.88:-.73)*Math.exp(-7*t);break;
        case 'lead':v=.69*Math.tanh(2.8*sin(a+.21*sin(t*31)))+.26*sin(a*2.007);break;
      }
      pcm[i]=v*clamp(i/42)*clamp((length-1-i)/Math.min(length*.32,614));
    }
    return pcm;
  }

  // Chord offsets are relative to each bar's bass root. A, variation, bridge, return.
  const minor=[0,3,7,10],major=[0,4,7,11],seven=[0,4,7,10];
  const disco=[[38,minor],[31,seven],[36,major],[33,seven],
    [38,minor],[31,seven],[34,major],[33,seven],
    [41,major],[40,minor],[38,minor],[31,seven],
    [34,major],[36,seven],[38,minor],[33,seven]];
  const circuit=[[33,minor],[29,major],[36,major],[31,seven],
    [33,minor],[29,major],[38,minor],[40,seven],
    [29,major],[31,seven],[33,minor],[36,major],
    [38,minor],[29,major],[40,seven],[40,seven]];
  const vault=[[38,minor],[38,minor],[34,major],[36,major],
    [38,minor],[41,major],[39,major],[36,major],
    [31,minor],[34,major],[38,minor],[33,seven],
    [38,minor],[36,major],[34,major],[33,seven]];

  // Yield between bars so the game can prepare a loop over several frames.
  // Wrap note tails, delays and swung hats across the seam before playback.
  function* score(style){
    const funk=style==='pursuit',dark=style==='raid';
    const chart=funk?disco:dark?vault:circuit;
    const tick=Math.round(15*rate/(funk?124:dark?108:148)),length=tick*16*chart.length;
    const left=new Float32Array(length),right=new Float32Array(length),bank=new Map();
    let bar=0;
    function put(step,name,pitch,span,gain,pan=0){
      const size=Math.round(tick*span),id=name+'/'+pitch+'/'+size;
      if(!bank.has(id))bank.set(id,instrument(name,pitch,size));
      const wave=bank.get(id),offset=Math.round(tick*(16*bar+step));
      const l=gain*(1-pan),r=gain*(1+pan);
      for(let i=0;i<size;i++){
        const j=(offset+i)%length;
        left[j]+=wave[i]*l;right[j]+=wave[i]*r;
      }
    }
    for(const [root,chord] of chart){
      const bridge=bar>=8&&bar<12,fill=bar%4===3;
      const key=k=>root+chord[k%4]+12*Math.floor(k/4);
      const drum=(s,name,gain,pan=0)=>put(s,name,0,2,gain,pan);
      for(const s of (funk?[0,4,8,12]:dark?[0,7,10]:bridge?[0,6,8]:[0,4,8,11,14]))
        drum(s,'kick',.45);
      for(const s of (dark?[8]:[4,12]))drum(s,funk?'clap':'snare',.32);
      for(let s=0;s<16;s+=2){
        drum(s,s%4===2&&!dark?'open':'hat',s%4===2?.17:.084,.34);
        if(funk&&s%6===0)drum(s+1.12,'hat',.083,-.45);
      }
      if(fill)for(const s of [13,14,15])drum(s,'snare',.05+(s-13)*.054,-.32);
      if(funk){
        // Octave pickups, muted sixteenths and electric piano answers.
        const line=bar%2?[0,4,2,0,3,4,1,2]:[0,4,0,2,0,4,3,4];
        [0,2,3.09,6,8,10,11.09,14].forEach((s,j)=>put(s,'funk',key(line[j]),j%4===0?1.83:.89,.26));
        for(const k of [1,2,3]){
          put(0,'keys',key(k)+12,6,.088,-.18);
          put(9,'keys',key(k)+12,2.5,.067,-.18);
          if(bridge||bar>=12)put(.5,'string',key(k)+24,15.5,.076,.14);
          for(const s of (bar%2?[1,6,7,10,15]:[2,5,10,13,14]))
            put(s+s%2*.09,'chop',key(k)+24,.72,.069,-.57);
        }
        if(!bridge){
          const phrase=fill?[[1,5],[4,6],[6,5],[12,3],[14,4]]:bar%2?[[3,3],[6,4],[10,2]]:[[6,2],[7,3],[10,5],[13,4]];
          for(const [s,k] of phrase){
            put(s,'horn',key(k)+12,1.62,.136,.23);
            put(s+.045,'horn',key(k-2)+12,1.45,.075,.29);
          }
        }
      }else{
        for(const s of (dark?[0,3,7,10,14]:[0,2,4,6,8,10,12,14]))
          put(s,'sub',key(s===14?2:s===6?4:0),dark?1.95:1.54,.235);
        const arp=bridge?[4,3,2,1,3,2,1,0]:[0,2,4,1,3,1,2,4];
        for(let s=0;s<16;s+=dark?2:1){
          const pitch=key(arp[(dark?s/2:s)%8])+(dark?12:24);
          put(s,'chip',pitch,.81,.095,-.37);
          put(s+3,'chip',pitch,.88,.041,.57);
        }
        for(const k of [1,3])put(0,'string',key(k)+12,16,.102,.25);
        const hook=bar%2?[[1,5,2],[5,4,4],[11,2,2],[14,3,2]]:[[0,4,3],[6,6,2],[9,5,4]];
        if(dark?bar%4===2:!bridge)for(const [s,k,d] of hook){
          put(s,'lead',key(k)+12,d,.142,.09);
          put(s+3,'lead',key(k)+12,d,.047,-.48);
        }
      }
      // The final echo wraps to bar zero. Limit that bar last.
      if(bar)for(let i=bar*16*tick;i<(bar+1)*16*tick;i++){
        left[i]=Math.tanh(left[i]);right[i]=Math.tanh(right[i]);
      }
      bar++;
      yield;
    }
    for(let i=0;i<16*tick;i++){
      left[i]=Math.tanh(left[i]);right[i]=Math.tanh(right[i]);
    }
    return [left,right];
  }
  function workerMain({data:style}){
    const bars=Ruin.synth.score(style);
    let result;
    do{result=bars.next();}while(!result.done);
    postMessage(result.value,result.value.map(channel=>channel.buffer));
  }
  function render(style,ready){
    // A blob keeps the same synth usable from an extracted file:// checkout.
    // Only this module and the two pure maths helpers go into the worker.
    function fallback(){
      const bars=score(style);
      function next(){
        const result=bars.next();
        if(result.done)ready(result.value);
        else setTimeout(next,0);
      }
      setTimeout(next,0);
    }
    if(!globalThis.Worker)return fallback();
    const source='const Ruin={random:'+random+',clamp:'+clamp+'};('+
      registerSynth+')(Ruin);self.onmessage='+workerMain+';';
    let worker,url;
    try{
      url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=({data})=>{worker.terminate();ready(data);};
      worker.onerror=event=>{event.preventDefault();worker.terminate();fallback();};
      worker.postMessage(style);
    }catch{
      worker?.terminate();fallback();
    }finally{
      if(url)URL.revokeObjectURL(url);
    }
  }
  Ruin.synth={rate,score,render,scream,siren,proximity};
})(Ruin);
