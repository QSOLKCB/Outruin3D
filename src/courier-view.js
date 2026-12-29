// All courier furniture is local geometry. The bay floor uses short sections
// of the same analytical road ribbon as the cargo simulation.
(() => {
  'use strict';
  const {mesh,axes,centre,height,clamp}=Ruin;
  const navy=0x101728,metal=0x3b536b,mint=0x39ffcb,amber=0xffa937,white=0xdafcff;
  function rack(model,count,warning){
    const {box,finish}=mesh(),h=Ruin.patrol.roof(model);
    const led=[mint,amber,0xff412c][warning];
    for(const sign of [-1,1]){
      box(0,h+.033,sign*.35-.13,1.86,.084,.133,metal,12);
      for(const d of [-1,1])box(.56*d,h-.054,sign*.35-.13,.105,.158,.121,navy);
      box(.878*sign,h+.107,-.13,.073,.115,1.17,navy,12);
    }
    // Slim shock-mounted flight cases. One leaves the roof at each depot.
    for(let i=0;i<count;i++){
      const x=[0,-.57,.57][i];
      box(x,h+.365,-.13,.527,.56,1.01,0xe79e31,1);
      box(x,h+.37,-.13,.536,.08,1.022,navy);
      box(x,h+.642,-.13,.56,.068,1.06,0xffb245,1);
      box(x,h+.37,-.66,.33,.27,.057,navy,12);
      box(x,h+.37,-.692,.215,.069,.012,led,3);
      for(const d of [-1,1]){
        box(x+.223*d,h+.381,-.13,.066,.607,1.08,metal,12);
        box(x,h+.387,-.13+d*.345,.56,.62,.094,navy);
        box(x+.22*d,h+.38,-.677,.065,.105,.02,white,3);
      }
    }
    return finish();
  }
  function gantry(side,exit){
    const {box,quad,finish}=mesh(),colour=exit?amber:mint;
    box(4.8*side,2.94,0,.38,5.88,.52,metal,12);
    box(4.57*side,3,0,.095,5.95,.27,colour,3);
    box(.67*side,5.77,0,8.61,.34,.43,metal,12);
    box(0,5.53,-.23,7.11,.093,.18,colour,3);
    box(0,6.24,0,4.8,1.44,.41,navy);
    box(0,6.99,0,4.88,.08,.52,colour,3);
    for(const x of [-1.54,0,1.54])for(const d of [-1,1]){
      const v=(u,y)=>[x+d*u,6.26+y,-.214];
      quad(v(0,-.53),v(0,-.12),v(.625,.48),v(.625,.07),colour,3);
    }
    for(const x of [-2.96,2.96])box(x,5.38,0,.67,.2,.36,white,3);
    return finish();
  }
  function terminal(){
    const {box,finish}=mesh();
    box(0,2.95,1.8,11.8,8,5.2,0x16203b,15);
    box(0,6.14,-.99,12.4,.26,1.2,mint,3);
    box(0,5.83,-.74,12.2,.51,1.05,metal);
    for(let i=0;i<3;i++){
      const x=(i-1)*3.8;
      box(x,2,-.88,3.28,4.25,.27,navy);
      for(let j=0;j<9;j++)box(x,.36+j*.428,-1.052,3.03,.36,.09,metal,12);
      box(x,4.49,-1.06,2.89,.16,.12,i===1?amber:mint,3);
      box(x,5.58,-1.23,1.27,.15,.28,white,3);
    }
    return finish();
  }
  function floor(r,b){
    const {quad,finish}=mesh();
    const pt=(x,z,h=.063)=>[centre(r,z)+b.x+x,height(r,z)+h,z];
    const strip=(a,c,x,y,col,mat=3,h)=>quad(pt(x,a,h),pt(y,a,h),pt(y,c,h),pt(x,c,h),col,mat);
    for(let s=b.s-96;s<b.end;s+=6){
      for(const d of [-1,1]){
        const side=d*(Ruin.courier.tolerance+1.15);
        strip(s,s+(s<b.s?3.36:6),side,side+.16*d,s<b.s?amber:mint);
        if(s>=b.s)strip(s,s+6,side,side-.48*d,0x196a69,8,.045);
      }
      if(s>=b.s){
        strip(s,s+6,-2.96,2.96,[.21,0,0],6,.039);
        for(const d of [-1,1]){
          quad(pt(0,s+3),pt(1.38*d,s+1.82),pt(1.38*d,s+2.5),pt(0,s+3.68),mint,3);
        }
      }
    }
    strip(b.s,b.s+.39,-3.5,3.5,mint);
    strip(b.end-.39,b.end,-3.5,3.5,amber);
    return finish();
  }
  function beams(){
    // Thin overlapping volumes soften the cutoff above the dipped lights.
    const {quad,finish}=mesh();
    for(const d of [-1,1])for(let ring=1;ring<=3;ring++){
      const p=(i,t)=>[d*(.81+t*1.5)+Math.cos(i*Math.PI/5)*(.09+t*ring*1.08),
        .68-.73*t+Math.sin(i*Math.PI/5)*(.09+t*ring*.39),2.37+t*28];
      for(let j=0;j<10;j++)quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),[.019,0,0],16);
    }
    return finish();
  }
  function draw(g,renderer,world,memo,glow,reduced=false){
    const {courier:q,r}=g,p=g.cars[0],bay=Ruin.courier.destination(q);
    const side=bay?Math.sign(bay.x):1;
    if(bay && bay.s-p.s<245){
      const id='bay/'+g.route+'/'+q.receipts.length;
      renderer.draw(memo(id,()=>floor(r,bay)));
      for(const s of [bay.s,bay.end]){
        const exit=s===bay.end;
        if(s-p.s< -6)continue;
        renderer.draw(memo('dock/'+side+'/'+exit,()=>gantry(side,exit)),world(bay.x,s));
        if(s-p.s>0)glow(world(bay.x,s,6.24),4.8,exit?'#ff9637':'#24ffd0',.39);
      }
      for(let i=0;i<4;i++){
        const s=bay.s+12+i*24;
        if(s-p.s< -12)continue;
        const angle=Math.atan(Ruin.tangent(r,s))+side*Math.PI/2;
        renderer.draw(memo('terminal',terminal),world(side*15.9,s),axes(angle));
      }
    }
    // Road lamp and tail light glows use bounded camera-space impostors.
    for(let s=Math.ceil((p.s+2)/24)*24;s<p.s+159;s+=24){
      for(const d of [-1,1]){
        const pos=g.route===2?world(9.38*d,s,7.95):world(8.46*d,s,6.67);
        glow(pos,2.86,d<0?'#ffab64':'#7bdfff',.42);
      }
    }
    const pulse=reduced?1:.78+.22*Math.sin(g.clock*9);
    for(const c of q.traffic){
      const gap=c.s-p.s;
      if(gap<4 || gap>148)continue;
      for(const d of [-1,1]){
        const x=c.x+Ruin.patrol.trafficOffset(c,p)+d*.72;
        const turning=c.signal===d && !c.hit;
        glow(world(x,c.s-(c.van?2.59:2.23),.76),turning?1.85:1.07,
          turning?'#ffb51b':'#ff2909',turning?pulse:.72);
      }
    }
    const yaw=Math.atan(Ruin.tangent(r,p.s))+Math.atan2(p.vx,Math.max(p.v,17))*.7;
    const tilt=Math.atan(Ruin.slope(r,p.s)*Math.cos(yaw));
    if(renderer.low){
      const pool=memo('pool',Ruin.airwatch.pool);
      for(const z of [9,22,36]){
        const s=p.s+z,frame=axes(yaw,Math.atan(Ruin.slope(r,s)*Math.cos(yaw)));
        const at=world(clamp(p.x+z*p.vx*.7/Math.max(17,p.v),-8,8),s,.112);
        renderer.draw(pool,at,frame.map((v,i)=>Ruin.mul(v,i===2?10:2+z*.12)));
      }
    }
    renderer.draw(memo('dipped',beams),world(p.x,p.s),axes(yaw,tilt));
  }
  Ruin.courierView={rack,gantry,terminal,floor,beams,draw};
})();
