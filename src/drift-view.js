// Switchback Drift. Painted timing lines and signs are part of the road
// chunks. Only the short tyre trail and lamp halos need per-frame work.
(() => {
  'use strict';
  const {mesh,sub}=Ruin;
  const pink=0xff2364,mint=0x30ffd1,amber=0xffac26,ink=0x171528;
  function mark(r,start,{quad,pt,pole,strip}){
    const here=s=>s>=start && s<start+96;
    function flags(s,col){
      for(const d of [-1,1]){
        const x=d*9.5;
        pole(x,s,2.1,.18,4.2,.2,ink);
        pole(x,s,3.12,.8,2.6,.16,col,3);
        pole(x,s-.1,4.22,.82,.18,.12,0xffffff,3);
        for(let i=0;i<3;i++){
          const v=(a,y)=>pt(x+a*d,s-.12,2.15+.55*i+y);
          quad(v(-.4,0),v(.4,.4),v(.4,.64),v(-.4,.24),ink,8);
        }
      }
    }
    for(const n of r.corners){
      if(n.exit<start || n.a-24>=start+96)continue;
      if(here(n.a)){
        flags(n.a,pink);
        strip(n.a,n.a+.9,-8.1,8.1,.041,pink,3);
        strip(n.a+1.4,n.a+1.65,-8.1,8.1,.04,0xffffff,3);
      }
      for(let s=n.a-24;s<n.b;s+=6){
        if(!here(s))continue;
        if(s>=n.a){
          for(const d of [-1,1]){
            strip(s,s+6,d*7.66,d*8.27,.04,pink,3);
            strip(s,s+3,d*8.27,d*9.23,.04,pink,3);
          }
        }
        if((s-n.a)%24===0){
          const x=-n.side*9.8;
          pole(x,s,1.85,3.02,1.86,.18,ink);
          const v=(a,b)=>pt(x+n.side*a,s-.12,1.85+b);
          for(const a of [-1.3,-.04])for(const d of [-1,1])
            quad(v(a,d*.77),v(a+.63,d*.77),v(a+1.32,0),v(a+.69,0),a<-.5?pink:0xfff4ea,3);
        }
      }
      // Painted arrows on the approach and at the apex.
      for(const s of [n.a-18,n.apex])if(here(s)){
        const v=(a,b)=>pt(n.side*a,s+b,.05);
        for(const d of [-1,1])for(const a of [-2.5,.1])
          quad(v(a,2.75*d),v(a+1.38,2.75*d),v(a+3,0),v(a+1.62,0),pink,3);
      }
      if(here(n.b))for(let i=0;i<3;i++)
        strip(n.b-3*i-.63,n.b-3*i,-8.1,8.1,.043,amber,3);
      if(here(n.exit)){
        const w=r.exitWidth;
        flags(n.exit,mint);
        strip(n.exit,n.exit+1.12,-w,w,.04,mint,3);
        for(const d of [-1,1]){
          strip(n.exit-6,n.exit,d*w,d*(w+.44),.04,mint,3);
          for(let j=0;j<4;j++)strip(n.exit-2+j*.75,n.exit-1.66+j*.75,d*(w+.44),d*8,.043,ink);
        }
      }
    }
  }
  function kit(model){
    const {box,tube,finish}=mesh();
    const height=[1.492,1.57,1.19][model],outer=[1.146,1.228,1.1][model];
    for(const d of [-1,1]){
      box(d*1.125,.215,0,.14,.14,1.97,ink);
      box(d*1.2,.215,0,.024,.068,1.95,pink,3);
      box(d*outer,height,-2.17,.064,.31,.52,pink,3);
      box(d*outer,height+.16,-2.17,.073,.04,.55,mint,3);
      tube([0,model===1?1.28:height,-2.34],[d*outer,height,-2.34],.036,pink,3,5);
    }
    return finish();
  }
  function tread(){
    const {quad,finish}=mesh();
    quad([-.16,0,0],[-.16,0,1],[.16,0,1],[.16,0,0],[.56,0,0],6);
    return finish();
  }
  function draw(g,renderer,world,memo,project,halo,ctx,reduced){
    const {trail,corner}=g.drift,p=g.cars[0];
    if(corner)for(const s of [corner.a,corner.exit]){
      if(s<p.s-4 || s>p.s+145)continue;
      for(const d of [-1,1])halo(project(world(9.5*d,s,4.22)),1.37,s===corner.a?'#ff2364':'#30ffd1',.72);
    }
    const mark=memo('tread',tread);
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1],b=trail[i];
      // Even the far chase camera is less than 12 m behind the car.
      if(b.s<p.s-15 || b.s-a.s>2.2 || a.t<g.clock-1.2)continue;
      for(let j=0;j<2;j++){
        const pos=a.tyres[j],age=g.clock-a.t;
        renderer.draw(mark,pos,[[1,0,0],[0,1,0],sub(b.tyres[j],pos)]);
        if(reduced || age>.48 || age<.025 || renderer.low && i%2)continue;
        const point=project([pos[0]+(j?1:-1)*age*3,pos[1]+age*2.3,pos[2]]);
        if(!point)continue;
        const [x,y,k]=point,rad=k*(.43+age*4.2);
        const plume=ctx.createRadialGradient(x,y,0,x,y,rad);
        plume.addColorStop(0,'#d0deee');plume.addColorStop(1,'#e7ebff00');
        ctx.fillStyle=plume;ctx.globalAlpha=.37*a.intensity*(1-age/.48);
        ctx.fillRect(x-rad,y-rad,2*rad,2*rad);
      }
    }
    ctx.globalAlpha=1;
  }
  Ruin.driftView={mark,kit,draw};
})();
