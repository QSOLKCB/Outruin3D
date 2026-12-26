// The room uses the racing renderer. Each driver is an alpha-tested, depth-tested
// billboard. The carbine gets its own camera projection after the world pass.
(() => {
  'use strict';
  const {mesh,axes,mul,add,sub,rgb,clamp,mix,depot}=Ruin;
  const steel=0x414e64,navy=0x182132,trim=0x090f1c,ice=0xa1f4ff;
  const colors=[0xc4ff37,0xffae2e,0x22edff];
  const regions=[[9,18,477,989],[496,17,490,991],[998,5,530,1008]];
  const ink='#d6ff38';
  function room(r) {
    const {box,quad,tube,finish}=mesh(), accent=r.map.light;
    const block=(x,y,z,w,h,l,c)=>box(x,y,z,w,h,l,c,14);
    const lamp=(x,y,z,w,h,l,c)=>box(x,y,z,w,h,l,c,3);
    quad([-10,0,0],[10,0,0],[10,0,26],[-10,0,26],0x454e5b,13);
    block(0,5.56,13,20.2,.12,26,navy);
    for(let z=0;z<=26;z+=2){
      block(0,.004,z,20,.005,.028,trim);
      for(let x=-9;x<10;x+=2) {
        if(z===0)block(x,.004,13,.025,.005,26,trim);
        if(z%4===0)block(x,5.08,z,1.97,.42,.36,steel);
      }
      if(z%4===0) {
        block(0,4.88,z,4,.18,.74,trim);
        lamp(0,4.774,z,3.49,.05,.444,ice);
        for(const side of [-1,1]){
          block(side*8,4.79,z,3.86,.66,.49,trim);
          lamp(side*8,4.45,z,3.76,.035,.18,accent);
        }
      }
    }
    for(const side of [-1,1]){
      block(side*10.15,2.75,13,.3,5.52,26,steel);
      block(0,2.75,13+side*13.15,20,5.55,.3,steel);
      tube([side*3,5.08,0],[side*3,5.08,26],.266,trim,0);
      tube([side*3.5,5.18,0],[side*3.5,5.18,26],.121,accent,1);
      for(let i=0;i<13;i++){
        const z=i*2+1;
        block(side*9.85,2.5,z,.28,4.92,1.93,i%2?navy:0x333846);
        block(side*9.61,2.5,z-.89,.26,4.98,.16,trim);
        lamp(side*9.62,.32,z,.16,.10,1.96,ice);
        lamp(side*9.62,3.75,z,.16,.27,1.96,accent);
        for(let j=0;j<5;j++)block(side*9.65,2+j*.18,z,.17,.06,1.47,trim);
      }
      for(let i=0;i<17;i++){
        const z=1.5*i+1;
        lamp(side*1.4,.016,z,.085,.014,1.18,0xbba978);
        if(i%2===0)lamp(side*8.58,.016,z,.082,.018,1.64,accent);
      }
      for(let i=0;i<10;i++){
        const x=-9+i*2;
        block(x,2.35,13+12.91*side,1.95,4.68,.18,navy);
        lamp(x,3.78,13+12.787*side,1.84,.183,.1,accent);
      }
    }
    // The extraction shutter is identifiable from either side aisle.
    block(0,1.87,25.76,5,3.74,.2,trim);
    for(let i=0;i<19;i++)block(0,.1+i*.176,25.53,4.58,.142,.137,steel);
    for(const side of [-1,1]) {
      lamp(2.36*side,1.78,25.47,.13,3.5,.132,0xaef93f);
      lamp(side*2,.021,24.43,.096,.021,2.09,0xbaff44);
    }
    lamp(0,3.47,25.47,4.76,.13,.143,0xbaff44);
    lamp(0,.021,23.38,4.11,.018,.099,0xbaff44);
    for(const b of r.boxes) {
      const {x,z,w,d}=b;
      block(x,2.7,z,w,5.4,d,navy);
      for(const y of [.19,2.72,4.76])block(x,y,z,w+.12,.28,d+.12,trim);
      for(const y of [.38,2.91])lamp(x,y,z,w+.046,.066,d+.046,y>1?accent:ice);
      for(const side of [-1,1]){
        const f=z+side*(d/2+.021);
        block(x,1.51,f,w-.3,1.93,.056,steel);
        block(x,1.54,f+.046*side,w-.55,1.762,.053,navy);
        for(const other of [-1,1]) {
          block(x+(w/2-.13)*other,2.55,f,.22,4.8,.2,0x353d4a);
          lamp(x+(w/2-.13)*other,1.6,f+side*.11,.054,1.83,.034,accent);
        }
        for(let j=-3;j<=3;j++)block(x,1.04+j*.085,f+side*.1,w-.86,.046,.09,trim);
        for(let j=-1;j<=1;j++){
          const u=x+j*.26;
          const v=(a,h)=>[u+a,h,f+side*.109];
          quad(v(-.19,1.68),v(-.013,1.68),v(.19,2.14),v(.013,2.14),accent,3);
        }
        lamp(x+side*(w/2+.01),1.63,z,.04,.117,d-.33,accent);
      }
    }
    return finish();
  }
  function crate(id) {
    const {box,finish}=mesh();
    box(0,.35,0,1.1,.7,.73,navy,14);
    box(0,.72,0,1.123,.115,.78,steel,14);
    for(const d of [-1,1]) {
      box(d*.36,.407,0,.104,.876,.778,trim);
      box(d*.36,.823,0,.078,.027,.75,colors[id],3);
      box(0,.413,d*.38,1.114,.08,.05,colors[id],3);
      box(0,.428,d*.4,.334,.249,.071,trim);
      box(0,.428,d*.443,.206,.117,.038,colors[id],3);
    }
    return finish();
  }
  function carbine(){
    const {box,tube,finish}=mesh();
    const gun=0x252935,metal=0x515c67,orange=0xf45e16;
    const block=(x,y,z,w,h,d,c,m=1)=>box(x,y,z,w,h,d,c,m);
    block(0,0,.195,.166,.158,.48,gun);
    block(0,-.083,.38,.125,.13,.243,trim);
    block(0,.036,.395,.185,.114,.358,orange);
    block(0,.099,.325,.136,.033,.565,trim);
    for(let i=0;i<17;i++)block(0,.114,.167+i*.026,.142,.016,.013,metal);
    for(let side of [-1,1]){
      block(side*.085,.004,.077,.018,.134,.207,metal);
      block(side*.093,.029,.118,.02,.031,.11,orange);
      block(side*.093,-.018,.118,.021,.018,.11,trim);
      for(let j=0;j<8;j++)block(side*.094,.054,.26+j*.038,.012,.029,.023,trim);
      tube([side*.057,.014,.489],[side*.057,.014,.659],.033,metal,10,8);
      block(side*.067,.169,.134,.017,.118,.043,gun);
      block(side*.066,.171,.108,.007,.044,.006,ice,3);
    }
    block(0,.223,.134,.13,.018,.043,gun);
    block(0,.126,.135,.15,.041,.084,metal);
    block(0,0,-.052,.124,.116,.034,trim);
    block(0,.022,-.071,.092,.054,.006,gun);
    for(let i=0;i<6;i++)block(-.033+i*.013,.022,-.077,.008,.03,.007,0x3ceaff,3);
    block(0,.073,-.048,.108,.018,.043,orange);
    tube([0,.013,.576],[0,.013,.743],.048,trim,1,12);
    tube([0,.013,.651],[0,.013,.684],.055,metal,10,12);
    block(0,.112,.541,.018,.077,.025,trim);
    block(0,.147,.529,.008,.02,.009,ice,3);
    // Glove, gauntlet and the forward hand wrapped around the heat shield.
    tube([-.34,-.42,.13],[-.127,-.113,.414],.092,navy,1,9,.061);
    tube([-.23,-.26,.28],[-.16,-.16,.374],.086,orange,1,9,.076);
    block(-.073,-.077,.425,.168,.113,.175,trim);
    for(let i=0;i<4;i++)block(-.126,-.018,.361+.04*i,.064,.085,.035,gun);
    block(.009,-.137,.069,.137,.165,.126,trim);
    return finish();
  }
  function driverQuad(region) {
    const m=mesh(),[x,y,w,h]=region,a=.5*w/h;
    m.quad([-a,-.5,0],[a,-.5,0],[a,.5,0],[-a,.5,0],0xffffff,12);
    const data=m.finish();
    for(let k=0;k<data.length;k+=10){
      data[k+6]=(x+(data[k]>0?w:0))/1536;
      data[k+7]=(y+(data[k+1]>0?0:h))/1024;
    }
    return data;
  }
  function depotView(renderer,ctx) {
    const gun=carbine(),cases=colors.map((_,i)=>crate(i)),sprites=regions.map(driverQuad);
    const atlas=new Image();
    let ready=false,environment,stage;
    atlas.onload=()=>{renderer.atlas(atlas);ready=true;};
    atlas.src=Ruin.driverAtlas;
    const m=mesh();
    for(let i=0;i<6;i++) {
      const x=.28+i*.055,z=.131+i*.034;
      m.quad([-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],[.14,0,0],6);
    }
    const shadow=m.finish();
    const beamMesh=mesh();
    beamMesh.box(0,0,.5,.019,.019,1,0xff3719,3);
    const laser=beamMesh.finish();
    function text(str,x,y,col='#fff',size=13) {
      ctx.font='900 '+size+'px Arial,sans-serif';ctx.textAlign='center';
      ctx.fillStyle=col;ctx.shadowBlur=4;ctx.shadowColor='#000';ctx.fillText(str,x,y);ctx.shadowBlur=0;
    }
    function glow(x,y,r,color) {
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color+'dc');g.addColorStop(1,color+'00');
      ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
      ctx.globalCompositeOperation='source-over';
    }
    function draw(r,w,h){
      if(stage!==r.route) {environment=room(r);stage=r.route;}
      const p=r.p,t=r.t,ads=r.ads;
      const size=Math.min(h,w),basis=axes(p.yaw,p.pitch),aspect=w/h;
      const eye=[p.x,depot.eyeHeight,p.z];
      const f=(1.24+.81*ads)*Math.min(1,.61+aspect*.42);
      const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      const screen=(x,y,z)=>{
        const v=sub([x,y,z],eye),d=dot(v,basis[2]);
        if(d<=.15)return null;
        const k=h*.5*f/d;
        return [w*.5+dot(v,basis[0])*k,h*.5-dot(v,basis[1])*k,k];
      };
      renderer.begin({eye,basis,f,aspect},3,t);
      renderer.draw(environment);
      for(const c of r.cases)if(!c.taken) {
        renderer.draw(cases[c.id],[c.x,0,c.z]);
        const a=screen(c.x,1.13+.057*Math.sin(t*3),c.z);
        if(a && depot.clear(r,p,c)){
          const col='#'+colors[c.id].toString(16).padStart(6,'0');
          glow(a[0],a[1],clamp(a[2]*.35,8,34),col);
          text(['+','III','»'][c.id],a[0],a[1]+7,col,21);
        }
      }
      const gate=screen(0,3.07,25.42);
      if(gate && depot.clear(r,p,r.exit))text(r.haul?'EXTRACT':'EXIT',gate[0],gate[1],ink,clamp(gate[2]*.31,12,32));
      for(const e of r.enemies) {
        if(!e.hp && !e.fall)continue;
        const height=depot.stature(e),h0=height*(e.hp?1:e.fall/.32);
        const pos=[e.x,h0*.5,e.z],light=e.hit>0?.52:e.aim?.108:0;
        renderer.draw(shadow,[e.x,.042,e.z]);
        if(ready) {
          if(renderer.sprite)renderer.sprite(pos,h0,regions[e.role],light);
          else renderer.draw(sprites[e.role],pos,basis.map(axis=>mul(axis,h0)),light);
        }else renderer.draw(cases[e.role],[e.x,.53,e.z]);
        if(e.aim) {
          const a=[e.x,height*.776,e.z],v=sub([e.aim.x,.07,e.aim.z],a);
          renderer.draw(laser,a,[[1,0,0],[0,1,0],v]);
          const s=screen(...a);
          if(s && depot.clear(r,p,e)) {
            glow(s[0],s[1],clamp(.369*s[2],8,52),'#ff3512');
            const pos=screen(e.x,height+.16,e.z);
            if(pos) text('DODGE',pos[0],pos[1],'#ff8052',12);
          }
        }
      }
      const kick=r.recoil/.115,reloading=Math.sin(r.reload/1.08*Math.PI);
      const sway=r.walk*(1-ads),dx=.016*sway*Math.sin(r.travel*3.5),dy=.014*sway*Math.sin(r.travel*7);
      const handX=mix(.198,0,ads)+dx,handY=mix(-.233,-.185,ads)+dy+kick*.016-reloading*.187;
      const gf=1.55*Math.min(1,.56+aspect*.46);
      renderer.begin({eye:[0,0,0],basis:axes(),aspect,f:gf},3,t,true);
      const gunBasis=axes(-.148*(1-ads)-reloading*.24,.05*(1-ads)+kick*.04,reloading*.65);
      const hand=[handX,handY,.429-kick*.054];
      renderer.draw(gun,hand,gunBasis,kick*.12);
      renderer.end?.();
      if(kick>.45) {
        const a=add(hand,mul(gunBasis[2],.773));
        glow(w/2+a[0]*gf*h/(2*a[2]),h/2-(a[1]+.012)*gf*h/(2*a[2]),size*.148*kick,'#ffac38');
      }
      const hit=depot.sight(r);
      if(hit) {
        const hp=hit.e.hp/depot.roles[hit.e.role].hp;
        const y=h/2-size*.136;
        text(depot.roles[hit.e.role].name.toUpperCase(),w/2,y,'#fff',11);
        ctx.fillStyle='#0a1422';ctx.fillRect(w/2-35,y+6,70,4);
        ctx.fillStyle='#ff714a';ctx.fillRect(w/2-35,y+6,70*hp,4);
      }
      ctx.save();ctx.translate(w/2,h/2);
      ctx.fillStyle=hit?'#ff7645':'#fff';
      ctx.fillRect(-1.5,-1.5,3,3);
      if(r.marker)ctx.rotate(Math.PI/4);
      for(let i=0;i<4;i++) {
        ctx.rotate(Math.PI/2);ctx.fillRect(6+kick*6,-1,ads?4:8,2);
      }
      ctx.restore();
      radar(r,w,h);
    }
    function radar(r,w,h) {
      const s=clamp(Math.min(w,h)*.0064,3.25,5.3);
      ctx.save();ctx.translate(w*.035,Math.max(12,h*.046));
      ctx.fillStyle='#050b16cc';ctx.fillRect(-5,-5,20*s+10,26*s+10);
      ctx.scale(s,-s);ctx.translate(10,-26);
      ctx.fillStyle='#62738a';
      for(const b of r.boxes)ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
      ctx.fillStyle=ink;ctx.fillRect(-2,25,4,.68);
      for(const c of r.cases)if(!c.taken) {
        ctx.fillStyle='#'+colors[c.id].toString(16).padStart(6,'0');
        ctx.fillRect(c.x-.67,c.z-.67,1.34,1.34);
      }
      for(const e of r.enemies)if(e.hp){
        ctx.fillStyle=e.aim?'#ffb246':'#ff5044';
        ctx.beginPath();ctx.arc(e.x,e.z,e.aim?1:.62,0,Math.PI*2);ctx.fill();
      }
      ctx.translate(r.p.x,r.p.z);ctx.rotate(-r.p.yaw);
      ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,1.63);ctx.lineTo(-1,-1);ctx.lineTo(1,-1);ctx.fill();
      ctx.restore();
    }
    return draw;
  }
  Ruin.depotView=depotView;
})();
