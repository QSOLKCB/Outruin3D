// Static elimination gantries are streamed in the same chunks as their
// timing lines. The digits on each board show the surviving field size.
(() => {
  'use strict';
  const red=0xff3621,gold=0xffb325,mint=0x4affcd,white=0xfff6e2,black=0x111322;
  function mark(r,start,{quad,pt,pole,strip}){
    const here=s=>s>=start && s<start+96;
    for(const [i,s] of r.lines.entries()){
      if(s<start || s-120>=start+96)continue;
      const final=i===4,colour=final?gold:red;
      for(let j=1;j<=5;j++){
        const z=s-24*j;
        if(!here(z))continue;
        for(const d of [-1,1]){
          const x=d*9.68;
          pole(x,z,1.32,.24,2.64,.26,black);
          pole(x,z,2.23,1.28,1.42,.2,black);
          // One to five raked countdown slashes on the roadside.
          for(let k=0;k<j;k++){
            const a=(k-.5*(j-1))*.214;
            const v=(u,y)=>pt(x+(u+a)*d,z-.16,2.24+y);
            quad(v(-.17,-.51),v(-.036,-.51),v(.17,.51),v(.036,.51),colour,3);
          }
          strip(z,z+3.5,d*7.42,d*8.31,.038,colour,3);
        }
      }
      if(!here(s))continue;
      const panel=(x,y,w,h,tint,mat=3)=>pole(x,s-.42,y,w,h,.09,tint,mat);
      pole(0,s,6.22,22.2,2.47,.63,black);
      panel(0,7.49,22.2,.135,colour);
      panel(0,5,22.2,.11,colour);
      const digit=(x,n,tint)=>{
        const bars=['','bc','abdeg','abcdg','bcfg','acdfg','acdefg'][n];
        for(const [j,key] of [...'afgbecd'].entries()){
          const y=[.87,.44,0,.44,-.44,-.44,-.87][j],side=[0,-1,0,1,-1,1,0][j];
          panel(x+side*.52,6.23+y,side?.22:1.05,side?.78:.2,bars.includes(key)?tint:0x272639);
        }
      };
      digit(-2.38,6-i,white);digit(2.38,5-i,final?gold:mint);
      for(const d of [-1,1]){
        pole(10.25*d,s,3,.85,6.4,.98,black);
        for(let k=0;k<5;k++)pole(10.25*d,s-.55,1.08+k*.82,.62,.43,.1,colour,3);
        const v=(x,y)=>pt(x,s-.56,6.22+y*d);
        quad(v(-.75,.81),v(-.09,.81),v(.94,0),v(.27,0),colour,3);
        for(let k=0;k<6;k++){
          const x=(4.44+1.08*k)*d;
          quad(v(x,-.85),v(x+.6*d,-.85),v(x+1.24*d,0),v(x+.64*d,0),k%2?colour:white,3);
        }
        strip(s-5,s-1,d*8.18,d*9.5,.045,colour,3);
      }
      // Baked contact shadow, then the full-width timing strip.
      strip(s-3.9,s-.94,-10,10,.028,[.43,0,0],6);
      strip(s-.4,s+.4,-10,10,.047,colour,3);
      for(let j=0;j<24;j++){
        const x=(j-12)*.8,z=s+(j%2?.4:1.2);
        strip(z,z+.8,x,x+.8,.05,final?white:black,8);
      }
    }
  }
  function draw(g,world,project,halo,ctx){
    const p=g.cars[0],{index,risk,rival,locked}=Ruin.lastCar.safety(g);
    const s=g.r.lines[index];
    if(s>p.s && s-p.s<155)for(const side of [-1,1]){
      for(const y of [1.08,4.36,7.48])halo(project(world(side*10.25,s-.63,y)),1.32,index===4?'#ffbd2c':'#ff270a',.8);
    }
    if(!risk || locked || rival.s-p.s>145 || rival.s-p.s<3)return;
    const point=project(world(rival.x,rival.s,2.05));
    if(!point)return;
    // Match the HUD's named pass target. Never draw a combat reticle.
    const [x,y,k]=point;
    const scale=Ruin.clamp(k/22,.62,1);
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.beginPath();ctx.moveTo(-29,-18);ctx.lineTo(0,-5);ctx.lineTo(29,-18);
    ctx.lineWidth=11;ctx.strokeStyle='#151321';ctx.stroke();
    ctx.lineWidth=6;ctx.strokeStyle='#ff5929';ctx.stroke();
    ctx.fillStyle='#17131df2';ctx.fillRect(-34,-46,68,23);
    ctx.fillStyle='#fff';ctx.font='900 italic 14px Arial';ctx.textAlign='center';
    ctx.fillText(rival.name,0,-29);ctx.restore();
  }
  Ruin.lastView={mark,draw};
})();
