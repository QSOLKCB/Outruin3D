// Depth-tested world, independent weapon pass and camera-space HUD.
(() => {
  'use strict';
  const {mesh,axes,sub,clamp,depot}=Ruin;
  const steel=0x414e64,navy=0x182132,trim=0x090f1c;
  const colors=[0xc4ff37,0xffae2e,0x22edff],ink='#d6ff38';
  const css=n=>'#'+n.toString(16).padStart(6,'0');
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
  function depotView(renderer,ctx){
    const driver=Ruin.riders(renderer),weapon=Ruin.arsenal(renderer);
    const cases=colors.map((_,i)=>crate(i));
    let environment,stage;
    const m=mesh();
    for(let i=0;i<6;i++) {
      const x=.28+i*.055,z=.131+i*.034;
      m.quad([-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],[.14,0,0],6);
    }
    const shadow=m.finish();
    const beamMesh=mesh();
    beamMesh.box(0,0,.5,.019,.019,1,0xff3719,3);
    const laser=beamMesh.finish();
    const tracers=depot.weapons.map(w=>{
      const m=mesh();
      m.tube([0,0,0],[0,0,1],.006,w.colour,3,5,.026);
      return m.finish();
    });
    const chips=mesh();
    for(let i=0;i<7;i++){
      const a=8.7*i,x=Math.cos(a),y=Math.sin(a);
      chips.tri([.2*x,.2*y,0],[.4*x-.12*y,.4*y+.12*x,0],[x,y,-.3],i%2?0xff9e35:0xffebb6,3);
    }
    const spall=chips.finish();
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
    function draw(r,w,h,flash=1,still=false){
      if(stage!==r.route) {environment=Ruin.buildDepot(r,renderer.low);stage=r.route;}
      const p=r.p,t=r.t,ads=r.ads;
      const size=Math.min(h,w),basis=axes(p.yaw,p.pitch),aspect=w/h;
      const eye=[p.x,depot.eyeHeight,p.z];
      const f=(1.31+r.weapon.zoom*ads)*Math.min(1,.61+aspect*.42);
      const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      const screen=(x,y,z)=>{
        const v=sub([x,y,z],eye),d=dot(v,basis[2]);
        if(d<=.15)return null;
        const k=h*.5*f/d;
        return [w*.5+dot(v,basis[0])*k,h*.5-dot(v,basis[1])*k,k];
      };
      const visible=(x,z,radius)=>{
        const dx=x-p.x,dz=z-p.z;
        const d=dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw);
        return Math.abs(p.pitch)>.43 || (d+radius>0 &&
          Math.abs(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))<Math.max(0,d)*aspect*1.2/f+radius*2.6+2);
      };
      renderer.begin({eye,basis,f,aspect},3+r.route,t);
      const lamps=environment(renderer,t,visible,r);
      for(const [x,y,z] of lamps) {
        const a=screen(x,y,z);
        if(a && a[0]>-80 && a[0]<w+80 && a[1]>-80 && a[1]<h && depot.clear(r,p,{x,z})){
          ctx.globalAlpha=.14;
          glow(a[0],a[1],clamp(a[2]*2,12,135),'#83dfff');
          ctx.globalAlpha=1;
        }
      }
      for(const c of r.cases)if(!c.taken) {
        renderer.draw(cases[c.id],[c.x,0,c.z]);
        const a=screen(c.x,1.13+.057*Math.sin(t*3),c.z);
        if(a && depot.clear(r,p,c)){
          const col=css(colors[c.id]);
          glow(a[0],a[1],clamp(a[2]*.35,8,34),col);
          text(['+','III','»'][c.id],a[0],a[1]+7,col,21);
        }
      }
      const gate=screen(0,3.07,r.exit.z+.48);
      if(gate && depot.clear(r,p,r.exit))text(r.haul?'EXTRACT':'EXIT',gate[0],gate[1],ink,clamp(gate[2]*.31,12,32));
      for(const e of r.enemies) {
        if(!e.hp && !e.fall)continue;
        if(!visible(e.x,e.z,1.8) || (!e.aim && Ruin.obscured(r,e.x,e.z,1.5)))continue;
        const height=depot.stature(e);
        renderer.draw(shadow,[e.x,.042,e.z]);
        const muzzle=driver(e,t);
        if(e.aim) {
          const v=sub([e.aim.x,.07,e.aim.z],muzzle);
          renderer.draw(laser,muzzle,[[1,0,0],[0,1,0],v]);
        }
        if((e.aim||e.flash) && depot.clear(r,p,e)) {
          const s=screen(...muzzle);
          if(s && (!e.flash||flash))glow(s[0],s[1],clamp((e.flash?.78*flash:.295)*s[2],7,67),e.flash?'#ffbf3c':'#ff3512');
          const pos=screen(e.x,height+.22,e.z);
          if(e.aim && pos)text('DODGE',pos[0],pos[1],'#ff8052',12);
        }
      }
      // Test both the streak and chips against current world depth. A quick
      // sidestep during the tail of a rail shot can put steel in the way.
      for(const shot of r.traces){
        const [x,y,z]=shot.end,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(!visible(x,z,.5) || (d>.005 && depot.wallRange(r,p,dx/d,dz/d)<d-.005))continue;
        const rail=shot.slot===3,age=shot.age;
        const width=clamp(1-age/(rail?.18:.068))*(rail?3:1);
        if(width){
          const start=Ruin.point(eye,basis,.22*(1-ads),-.19,.52);
          renderer.draw(tracers[shot.slot],start,[Ruin.mul(basis[0],width),Ruin.mul(basis[1],width),sub(shot.end,start)]);
        }
        const size=(.08+age)*(shot.impact?1.6:1)*clamp(2-age*11);
        if(size)renderer.draw(spall,[x-.12*Math.sin(p.yaw),y-3*age*age,z-.12*Math.cos(p.yaw)],
          basis.map(v=>Ruin.mul(v,size)));
      }
      const muzzle=weapon(r,aspect,flash,still),kick=flash*r.recoil/.115;
      const mx=muzzle[0]*w,my=muzzle[1]*h;
      if(kick>.4)glow(mx,my,size*.132*kick,css(r.weapon.colour));
      const hit=depot.sight(r);
      if(hit && !hit.e.aim) {
        const hp=hit.e.hp/depot.roles[hit.e.role].hp;
        const top=screen(hit.e.x,depot.stature(hit.e)+.16,hit.e.z);
        const y=clamp(Math.min(h/2-size*.15,top?.[1]??h*.35),h*.20,h*.42);
        text(depot.roles[hit.e.role].name.toUpperCase(),w/2,y,'#fff',11);
        ctx.fillStyle='#0a1422';ctx.fillRect(w/2-35,y+6,70,4);
        ctx.fillStyle='#ff714a';ctx.fillRect(w/2-35,y+6,70*hp,4);
      }
      ctx.save();ctx.translate(w/2,h/2);
      ctx.fillStyle=hit?'#ff7645':'#fff';
      ctx.fillRect(-1.5,-1.5,3,3);
      if(r.damage && Number.isFinite(r.incoming)){
        ctx.save();ctx.rotate(r.incoming-p.yaw);
        ctx.globalAlpha=clamp(r.damage*6);
        ctx.beginPath();ctx.arc(0,0,size*.19,-1.91,-1.23);
        ctx.lineWidth=8;ctx.strokeStyle='#150c16';ctx.stroke();
        ctx.lineWidth=4;ctx.strokeStyle='#ff6036';ctx.stroke();
        ctx.restore();
      }
      if(r.marker){
        ctx.rotate(Math.PI/4);
        ctx.fillStyle=r.confirm===3?'#cafc32':r.confirm===2?'#ffc252':'#fff';
      }
      for(let i=0;i<4;i++) {
        ctx.rotate(Math.PI/2);
        const x=6+kick*6,length=r.marker?10:ads?4:8;
        ctx.strokeStyle='#090e18';ctx.lineWidth=2;
        ctx.strokeRect(x,-1,length,2);ctx.fillRect(x,-1,length,2);
        if(r.marker && r.confirm>=2)ctx.fillRect(x+length+3,-2,r.confirm===3?6:2,4);
      }
      if(r.slot===1 && !r.reload){
        ctx.strokeStyle='#ffffff9a';ctx.lineWidth=1.25;
        ctx.beginPath();ctx.arc(0,0,h*f*(.058-.021*ads)*.5,0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();
      radar(r,w,h);
    }
    function radar(r,w,h) {
      const {width,length}=r.map;
      const s=Math.min(clamp(Math.min(w,h)*.232,88,196)/length,w*.19/width);
      ctx.save();ctx.translate(w*.035,Math.max(12,h*.046));
      ctx.fillStyle='#050b16cc';ctx.fillRect(-5,-5,width*s+10,length*s+10);
      ctx.scale(s,-s);ctx.translate(width/2,-length);
      ctx.fillStyle='#62738a';
      for(const b of r.boxes)ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
      ctx.fillStyle=ink;ctx.fillRect(-2.5,r.exit.z,5,1.25);
      for(const c of r.cases)if(!c.taken) {
        ctx.fillStyle='#'+colors[c.id].toString(16).padStart(6,'0');
        ctx.fillRect(c.x-1,c.z-1,2,2);
      }
      for(const e of r.enemies)if(e.hp){
        ctx.fillStyle=e.aim?'#ffb246':'#ff5044';
        ctx.beginPath();ctx.arc(e.x,e.z,e.aim?1.27:.92,0,Math.PI*2);ctx.fill();
      }
      ctx.translate(r.p.x,r.p.z);ctx.rotate(-r.p.yaw);
      ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,1.63);ctx.lineTo(-1,-1);ctx.lineTo(1,-1);ctx.fill();
      ctx.restore();
    }
    return draw;
  }
  Ruin.depotView=depotView;
})();
