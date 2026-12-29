// Pursuit scene geometry. +Z is the nose of the aircraft.
(() => {
  'use strict';
  const {mesh,axes,add,sub,mul,unit,cross,height,centre,tangent,clamp,mix}=Ruin;
  const white=0xeaf4ff,navy=0x083783,black=0x121924,metal=0x647085,glass=0x103657;
  const loc=(at,b,x,y,z)=>add(at,add(mul(b[0],x),add(mul(b[1],y),mul(b[2],z))));

  function helicopter(){
    const {quad,tube,box,finish}=mesh();
    // Section rings define the tapered keel, cabin, windscreen and nose.
    const rings=[[-2.9,.15,.28,.38],[-2,.92,.93,.12],[-1.27,1.19,1.11,0],
      [.28,1.23,1.16,0],[1.72,1.09,1.08,0],[2.62,.79,.78,-.17],[3.1,.43,.39,-.46]];
    const pt=([z,w,h,lift],i)=>[w*Math.cos(i*Math.PI/6),lift+h*Math.sin(i*Math.PI/6),z];
    for(let i=0;i<12;i++)for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      const window=j>=3 && (i===0||i===1||i===4||i===5||j>=5&&i<6);
      const col=window?glass:i>=7&&i<=10?navy:white;
      quad(pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i),col,window?2:1);
      if(window)tube(pt(b,i),pt(b,i+1),.042,black,12,5);
      if(j>=2&&j<=5&&(i===0||i===6))tube(pt(a,i),pt(b,i),.095,navy,1,6);
    }
    tube([0,-.46,3.08],[0,-.46,3.23],.43,navy,1,10,.26);
    tube([0,.27,-2.2],[0,.98,-8.16],.57,white,1,10,.135);
    tube([0,.31,-2.42],[0,.83,-6.31],.52,navy,1,10,.28);
    box(0,1,-6.38,3.47,.115,.64,navy,1);
    for(const d of [-1,1]){
      const fin=(y,z)=>[d*.082,y,z];
      quad(fin(.54,-7.22),fin(3.02,-8.21),fin(3.04,-8.89),fin(.3,-8.04),navy,1);
      quad(fin(2.61,-8.06),fin(3.04,-8.21),fin(3.05,-8.89),fin(2.61,-8.74),white,1);
      tube([d*.48,.94,-1.84],[d*.48,1,.48],.361,white,1,9,.335);
      tube([d*.48,.94,-1.8],[d*.48,.94,-2.23],.297,black,12,8,.254);
      box(d*.83,.67,-.36,.15,.26,1.14,navy,1);
      for(const z of [-1.01,1.28])
        tube([d*.68,-.71,z],[d*1.29,-1.61,z-.18],.084,black,12,6);
      tube([d*1.29,-1.61,-2.2],[d*1.29,-1.61,1.95],.102,metal,10,6);
      tube([d*1.29,-1.61,1.95],[d*1.29,-1.37,2.39],.098,metal,10,6);
      box(d*1.18,-.324,-.19,.076,.127,1.87,navy,1);
      box(d*1.19,-.317,.82,.082,.105,.29,black,12);
      box(d*1.69,1.04,-6.38,.15,.16,.58,d<0?0xff1422:0x22ffae,3);
      box(d*.86,-.776,-1.28,.34,.193,.44,d<0?0x0099ff:0xff2244,3);
    }
    tube([0,1,0],[0,1.96,0],.17,black,12,9);
    tube([0,1.67,0],[0,1.91,0],.39,metal,10,9);
    box(0,3.11,-8.45,.19,.13,.24,0xff1832,3);
    tube([0,-.79,1.74],[0,-1.25,1.74],.31,black,12,9);
    return finish();
  }
  function rotor(tail){
    const {box,finish}=mesh();
    const r=tail?1.15:6.35,w=tail?.14:.285;
    for(const d of [-1,1]){
      box(d*r*.49,0,0,r*.98,.055,w,black,12);
      box(d*r*.957,0,0,r*.076,.064,w,0xffdc64,3);
      if(!tail){
        box(0,0,d*r*.49,w,.055,r*.98,black,12);
        box(0,0,d*r*.957,w,.064,r*.076,0xffdc64,3);
      }
    }
    return finish();
  }
  function lamp(){
    const {tube,finish}=mesh();
    tube([0,0,-.26],[0,0,.25],.38,black,12,12);
    tube([0,0,.24],[0,0,.35],.345,white,3,12);
    return finish();
  }

  // A few concentric shells accumulate light in haze. Depth-test against the
  // opaque world without letting one transparent shell hide the next one.
  function shaft(low){
    const {quad,finish}=mesh(),n=low?10:18,layers=low?3:6;
    for(let i=1;i<=layers;i++){
      const radius=i/layers;
      const v=(j,t)=>[Math.cos(j*2*Math.PI/n)*radius*t,Math.sin(j*2*Math.PI/n)*radius*t,t];
      for(let j=0;j<n;j++)quad(v(j,.012),v(j+1,.012),v(j+1,1.04),v(j,1.04),[.26/layers,0,0],16);
    }
    return finish();
  }
  function pool(){
    const {tri,finish}=mesh();
    for(const radius of [1,.78,.55,.31]){
      const v=j=>[radius*Math.sin(j*Math.PI/8),0,radius*Math.cos(j*Math.PI/8)];
      for(let j=0;j<16;j++)tri([0,0,0],v(j),v(j+1),[.145,0,0],16);
    }
    return finish();
  }
  function flight(g,reduced){
    const [p,t]=g.cars,r=g.r,q=g.pursuit;
    const time=Math.max(0,g.clock),wave=reduced?0:Math.sin(time*.73+q.index);
    // Fly offshore beside the suspension towers and above the harbour skyways.
    const bay=q.index===0||q.index===4,city=q.index===3,side=bay||q.index===1?1:-1;
    const at=p.s+(city?61:37)+5*wave;
    const altitude=city?18+wave*.5:bay?10.6+wave:11.6+wave;
    const lateral=bay?21+wave*2:city?7+wave:10+wave*2;
    const pos=[centre(r,at)+side*lateral,height(r,at)+altitude,at];
    const frame=axes(Math.atan(tangent(r,at))-side*(.94+.22*wave),-.092,.088*wave);
    const origin=loc(pos,frame,0,-1.28,1.74);
    // Search the lane ahead, pick out the escape route, then lock on.
    const c=g.casework,target=t||c.gates[Math.min(c.cursor,c.gates.length-1)];
    // Hold the beam through the entire Shadow evidence band. In Trace
    // find the next scanner before a fast car has to choose a lane.
    const gap=target.s-p.s;
    const reach=!t?135:c?.stage===1?c.far:58;
    const lock=clamp((reach+44-gap)/44)*clamp((gap+3)/7);
    const block=Ruin.pursuit.nextBlock(q);
    const guide=block?clamp((104-(block.s-p.s))/49)*clamp((block.s-p.s)/15):0;
    const s=mix(mix(p.s+24+wave*8,target.s,lock),block?.s??p.s,guide);
    const x=mix(mix(wave*4.2,target.x,lock),(block?.side??1)*3.15,guide);
    const spot=[centre(r,s)+x,height(r,s),s],delta=sub(spot,origin);
    const z=unit(delta),a=unit(cross([0,1,0],z)),b=cross(z,a);
    const radius=3.35+Math.min(1.2,Math.abs(delta[2])*.03);
    return {pos,frame,origin,spot,radius,lens:[a,b,z],shaft:[mul(a,radius),mul(b,radius),delta],
      rotor:loc(pos,frame,0,1.94,0),tail:loc(pos,frame,.21,1.13,-7.93),s};
  }
  function barricade(side){
    const {box,quad,finish}=mesh();
    for(const d of [-1,1]){
      box(.81*d,.12,0,.45,.23,.96,black,12);
      box(.81*d,.7,0,.135,1.16,.14,metal,10);
      box(.81*d,1.31,0,.26,.167,.217,0xff9415,3);
    }
    for(const h of [.445,.99]){
      box(0,h,0,2.49,.372,.196,white,1);
      for(let i=-2;i<=2;i++){
        const v=(x,y)=>[x+i*.46+side*y,h+y,-.103];
        quad(v(-.118,-.18),v(.118,-.18),v(.118,.18),v(-.118,.18),0xf82d19,3);
      }
    }
    return finish();
  }
  function arrow(side){
    const {box,quad,finish}=mesh();
    box(0,1,0,.147,2,.19,black);
    box(0,2.06,0,2.46,1.463,.185,black,12);
    for(const d of [-1,1])for(const i of [-1,0,1]){
      const v=(x,y)=>[side*(i*.68+x),2.06+d*y,-.098];
      quad(v(-.39,.569),v(-.02,.569),v(.39,0),v(.02,0),0x48faff,3);
    }
    return finish();
  }
  function cone(){
    const {box,tube,finish}=mesh();
    box(0,.061,0,.47,.12,.47,black);
    tube([0,.1,0],[0,.77,0],.192,0xff5110,3,7,.04);
    tube([0,.41,0],[0,.55,0],.138,white,3,7,.105);
    return finish();
  }

  Ruin.airwatch={flight,helicopter,rotor,lamp,shaft,pool,barricade,arrow,cone};
})();
