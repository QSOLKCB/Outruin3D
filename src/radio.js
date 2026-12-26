// One 15 ms voice frame = pitch period, log gain, 10 reflection coefficients.
// Excite a time-varying all-pole filter at 8 kHz. No device TTS or network calls.
(() => {
  'use strict';
  const rate=8000,hop=120,stride=12;
  function voice(key){
    const raw=atob(Ruin.radioLines[key][2]),size=raw.length/stride*hop;
    const pcm=new Float32Array(size+1540);
    const noise=Ruin.random(913+raw.length*51+key.charCodeAt(0));
    const history=new Float64Array(10),coeff=new Float64Array(10);
    let phase=0,low=0,high=0,old=0;
    for(let i=0;i<pcm.length;i++){
      const t=i-540,j=Math.floor(t/hop)*stride;
      const hiss=noise()*2-1;
      let signal=0;
      if(t>=0&&t<size){
        if(t%hop===0){
          for(let k=0;k<10;k++){
            const r=(raw.charCodeAt(j+2+k)-128)/127;
            for(let l=0;l<k/2;l++){
              const a=coeff[l],b=coeff[k-1-l];
              coeff[l]=a-r*b;coeff[k-1-l]=b-r*a;
            }
            coeff[k]=r;
          }
        }
        const period=raw.charCodeAt(j),gain=2**(raw.charCodeAt(j+1)/16)-1;
        phase=period?phase+1/period:0;
        let y=period?.33*hiss:1.72*hiss;
        if(phase>=1){phase--;y+=Math.sqrt(period);}
        y*=gain;
        for(let k=9;k>=0;k--){
          y+=history[k]*coeff[k];
          if(k)history[k]=history[k-1];
        }
        history[0]=y;
        // Partial de-emphasis, handset band limit and soft-clipped transmitter.
        old=y+old*.67;
        low+=.87*(old-low);
        high+=.21*(low-high);
        signal=Math.tanh((low-high)*.00028);
      }
      const edge=t<0?Math.max(0,1-i/540):t>=size?1-(t-size)/1000:0;
      const keytone=i<400?.18*Math.sin(2*Math.PI*1220*i/rate):0;
      pcm[i]=Math.min(1,i/48)*(.75*signal+keytone+hiss*(.019+.156*edge*edge));
    }
    return pcm;
  }
  // Blade passage modulates filtered air noise over a two-second loop.
  function rotor(){
    const pcm=new Float32Array(rate*2),noise=Ruin.random(1007);
    let air=0;
    for(let i=0;i<pcm.length;i++){
      const t=i/rate,a=2*Math.PI*t;
      air+=.19*(noise()*2-1-air);
      const pulse=(.5+.5*Math.sin(17*a+.31*Math.sin(a)))**3;
      pcm[i]=(.24+.75*pulse)*(.45*Math.sin(68*a)+.24*Math.sin(102*a)+.29*air);
    }
    return pcm;
  }
  Ruin.radio={voice,rotor,rate};
})();
