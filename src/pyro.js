// Ballistic debris and expanding billows share world coordinates with the race.
// One nearby flash lights geometry. The soft fire and shock fronts use the FX canvas.
Ruin.pyro=function(renderer,ctx,world,project,halo) {
  'use strict';
  const {random,mesh,axes,add,clamp}=Ruin;
  const rand=random(4711),bursts=[];
  const part=mesh();
  part.box(0,0,0,.22,.09,.49,0x26222a,12);
  part.box(.114,0,0,.018,.08,.37,0xff7c18,3);
  const shard=part.finish();
  function ignite(e) {
    const shock=e.type==='emp',beam=e.type==='coil',wreck=e.type==='wreck';
    if(!shock && !beam && !wreck && e.type!=='blast')return;
    // A lethal rocket or mine produces both a wreck and a blast on the same tick.
    if(e.type==='blast' && bursts.some(b=>b.wreck && !b.t && b.id===e.id))return;
    const pos=world(e.x,e.s,shock?.43:1.05);
    const b={...e,pos,t:0,life:shock?.77:beam?.24:wreck?1.73:1.19,shock,beam,wreck,puffs:[],bits:[]};
    if(!shock && !beam){
      for(let i=0;i<(renderer.low?8:15);i++){
        const a=i*2.4,r=rand()*(wreck?2.8:2.05);
        b.puffs.push({x:r*Math.cos(a),z:r*Math.sin(a),y:rand()*3.5,size:.6+rand()*.97,delay:i*.011});
      }
      for(let i=0;i<(renderer.low?4:10);i++){
        const a=rand()*6.28,s=5+rand()*8;
        b.bits.push([s*Math.sin(a),rand()*10+3,s*Math.cos(a)]);
      }
    }
    if(bursts.length>=9)bursts.shift();
    bursts.push(b);
  }
  function light(s){
    let flash=[0,0,0,0];
    for(const b of bursts){
      const k=clamp(1-b.t/(b.shock?.64:b.beam?.21:.54));
      const v=k*k*(b.shock?-3:b.beam?-1:4);
      if(Math.abs(b.s-s)<105 && Math.abs(v)>Math.abs(flash[3])) flash=[...b.pos,v];
    }
    return flash;
  }
  function fire(b){
    for(const [x,y,z] of b.bits){
      const t=b.t,h=(y-10*t)*t;
      if(h>-.8)renderer.draw(shard,add(b.pos,[x*t,h,z*t]),axes(t*x,t*y,z*t));
    }
    for(const a of b.puffs){
      const t=b.t-a.delay;
      if(t<0)continue;
      const spread=1-Math.exp(-7*t);
      const p=project(add(b.pos,[a.x*spread,a.y*.55*spread+t*(1+a.y),a.z*spread]));
      if(!p || p[2]>ctx.canvas.height*.55)continue;
      const [x,y,k]=p,r=k*a.size*(.37+spread+t*.52);
      const burn=clamp(1-t*1.61);
      ctx.globalAlpha=clamp(1-b.t/b.life)*.76;
      const smoke=ctx.createRadialGradient(x,y,0,x,y,r);
      smoke.addColorStop(0,'#1e1820');smoke.addColorStop(.59,'#352b32de');smoke.addColorStop(1,'#64504800');
      ctx.fillStyle=smoke;ctx.fillRect(x-r,y-r,r*2,r*2);
      if(!burn)continue;
      const flame=ctx.createRadialGradient(x,y+r*.15,0,x,y,r*.96);
      flame.addColorStop(0,'#fffac1');flame.addColorStop(.23,'#ffc041');flame.addColorStop(.55,'#ff4307bf');
      flame.addColorStop(.78,'#e5280077');flame.addColorStop(1,'#e2130000');
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=burn;
      ctx.fillStyle=flame;ctx.fillRect(x-r,y-r,r*2,r*2);
      ctx.globalCompositeOperation='source-over';
    }
    ctx.globalAlpha=1;
    halo(project(b.pos),5.8,'#ff5219',clamp(1-b.t*3));
  }
  function arc(b){
    const t=b.t/b.life;
    if(!b.shock && !b.beam && t>.34)return;
    const r=b.shock?38*(1-(1-t)**2):10*(1-Math.exp(-7*b.t));
    ctx.globalAlpha=b.shock||b.beam?1-t:clamp(1-3*t);
    ctx.globalCompositeOperation='lighter';
    ctx.beginPath();
    let drawing=false;
    for(let i=0;i<=64;i++){
      const a=i*Math.PI/32;
      const v=b.beam?world(b.x,b.s+1+155*i/64,1.4):add(b.pos,[r*Math.sin(a),-.19,r*Math.cos(a)]);
      const p=project(v);
      if(!p){drawing=false;continue;}
      if(drawing)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
      drawing=true;
    }
    ctx.strokeStyle=b.beam?'#972cff88':b.shock?'#00bfff88':'#ff682655';
    ctx.lineWidth=b.beam?16:7;ctx.stroke();
    ctx.lineWidth=b.beam?4:2;ctx.strokeStyle=b.beam?'#ffcafa':b.shock?'#a5fffb':'#ffebb7';ctx.stroke();
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  function draw(dt){
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];
      arc(b);
      if(!b.beam && !b.shock)fire(b);
      b.t+=dt;
      if(b.t>b.life)bursts.splice(i,1);
    }
  }
  return {draw,ignite,light,clear:()=>{bursts.length=0;}};
};
