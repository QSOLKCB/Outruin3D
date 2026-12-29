// Ballistic debris and expanding billows share world coordinates with the race.
// One nearby flash lights geometry. The soft fire and shock fronts use the FX canvas.
Ruin.effectPool=function(limit){
  const active=[],free=[];
  function take(){
    const a=free.pop() || (active.length<limit?{}:active.shift());
    active.push(a);
    return a;
  }
  function remove(i){
    free.push(active[i]);
    for(let j=i+1;j<active.length;j++)active[j-1]=active[j];
    active.pop();
  }
  function clear(){while(active.length)free.push(active.pop());}
  return {active,take,remove,clear};
};
Ruin.pyro=function(renderer,ctx,world,project,halo) {
  'use strict';
  const {random,mesh,axes,add,clamp}=Ruin;
  const pool=Ruin.effectPool(9),bursts=pool.active;
  const part=mesh();
  part.box(0,0,0,.22,.09,.49,0x26222a,12);
  part.box(.114,0,0,.018,.08,.37,0xff7c18,3);
  const shard=part.finish();
  const board=mesh(),coil=mesh();
  board.box(0,0,0,.44,.47,.19,0x332731);
  board.box(0,0,0,.17,.47,.21,0xff7c18,3);
  const chunk=board.finish();
  coil.box(0,0,.5,.097,.097,1,0xffd7ff,3);
  for(const d of [-1,1])coil.box(d*.14,0,.5,.042,.042,1,0xb128ff,3);
  const ray=coil.finish();
  function ignite(e) {
    const shock=e.type==='emp',beam=e.type==='coil',wreck=e.type==='wreck',panel=!!e.barrier;
    if(!shock && !beam && !wreck && !panel && e.type!=='blast')return;
    // A lethal rocket or mine produces both a wreck and a blast on the same tick.
    if(e.type==='blast' && bursts.some(b=>b.wreck && b.at===e.at && b.id===e.id))return false;
    const {x,s}=e.barrier||e,b=pool.take();
    const rand=random(4711+Math.round(s*100)+e.id);
    Object.assign(b,{x,s,id:e.id,at:e.at,pos:world(x,s,shock?.43:panel?.62:1.05),t:0,
      life:shock?.77:beam?.24:panel?.85:wreck?1.73:1.19,shock,beam,wreck,panel});
    b.puffs??=[];b.bits??=[];
    if(!shock && !beam){
      for(let i=0;i<(renderer.low?8:15);i++){
        const a=i*2.4,r=rand()*(wreck?2.8:2.05);
        const puff=b.puffs[i]??={};
        puff.x=r*Math.cos(a);puff.z=r*Math.sin(a);puff.y=rand()*3.5;
        puff.size=.6+rand()*.97;puff.delay=i*.011;
      }
      for(let i=0;i<(renderer.low?4:10);i++){
        const a=rand()*6.28,s=5+rand()*8;
        const v=b.bits[i]??=[];
        v[0]=s*Math.sin(a);v[1]=rand()*(panel?4:10)+3;v[2]=panel?12+rand()*13:s*Math.cos(a);
      }
    }
  }
  function age(now){
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];
      b.t=now-b.at;
      if(b.t>=b.life)pool.remove(i);
    }
  }
  function light(s){
    let flash=[0,0,0,0];
    for(const b of bursts){
      const k=clamp(1-b.t/(b.shock?.64:b.beam?.21:.54));
      const v=k*k*(b.shock?-3:b.beam?-1:b.panel?.85:4);
      if(Math.abs(b.s-s)<105 && Math.abs(v)>Math.abs(flash[3])) flash=[...b.pos,v];
    }
    return flash;
  }
  function visible(p,r){
    return p && p[0]>=-r && p[0]<=ctx.canvas.width+r && p[1]>=-r && p[1]<=ctx.canvas.height+r;
  }
  function fire(b,flash){
    for(const [x,y,z] of b.bits){
      const t=b.t,h=(y-10*t)*t;
      if(h<(b.panel?-.48:-.8))continue;
      const v=add(b.pos,[x*t,h,z*t]),p=project(v);
      if(p && visible(p,p[2]*.5))renderer.draw(b.panel?chunk:shard,v,axes(t*x,t*y,z*t));
    }
    if(b.panel)return;
    for(const a of b.puffs){
      const t=b.t-a.delay;
      if(t<0)continue;
      const spread=1-Math.exp(-7*t);
      const p=project(add(b.pos,[a.x*spread,a.y*.55*spread+t*(1+a.y),a.z*spread]));
      if(!p || p[2]>ctx.canvas.height*.55)continue;
      const [x,y,k]=p,r=k*a.size*(.37+spread+t*.52);
      if(!visible(p,r))continue;
      const burn=flash*clamp(1-t*1.61);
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
    halo(project(b.pos),5.8,'#ff5219',flash*clamp(1-b.t*3));
  }
  function arc(b,flash){
    const t=b.t/b.life;
    if(b.beam){
      // Follow the lane with depth-tested chords. A foreground bumper
      // can hide the beam even though the coil still pierces armour.
      const width=1-t;
      let a=world(b.x,b.s+1,1.4);
      for(let i=1;i<=16;i++){
        const v=world(b.x,b.s+1+155*i/16,1.4);
        const p=project(a),q=project(v);
        if((p || q) && (!p || !q || visible(p,10) || visible(q,10) ||
           (p[0]-ctx.canvas.width/2)*(q[0]-ctx.canvas.width/2)<0))
          renderer.draw(ray,a,[[width,0,0],[0,width,0],Ruin.sub(v,a)]);
        a=v;
      }
      return;
    }
    if(!b.shock && t>.34)return;
    const r=b.shock?38*(1-(1-t)**2):10*(1-Math.exp(-7*b.t));
    ctx.globalAlpha=flash*(b.shock?1-t:clamp(1-3*t));
    ctx.globalCompositeOperation='lighter';
    ctx.beginPath();
    let drawing=false;
    for(let i=0;i<=64;i++){
      const a=i*Math.PI/32;
      const v=add(b.pos,[r*Math.sin(a),-.19,r*Math.cos(a)]);
      const p=project(v);
      if(!p){drawing=false;continue;}
      if(drawing)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
      drawing=true;
    }
    ctx.strokeStyle=b.shock?'#00bfff88':'#ff682655';
    ctx.lineWidth=7;ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle=b.shock?'#a5fffb':'#ffebb7';ctx.stroke();
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  function draw(flash=1){
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];
      if(!b.panel)arc(b,flash);
      if(!b.beam && !b.shock)fire(b,flash);
    }
  }
  return {draw,ignite,age,light,clear:pool.clear,count:()=>bursts.length};
};
