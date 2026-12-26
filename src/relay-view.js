// Reuse a small set of unit strips. Only their placement changes as the
// convoy moves. +Z follows the road and +/-1 in X spans the charging lane.
(() => {
  'use strict';
  const {mesh,sub,relay}=Ruin;
  const colours=[0x7dbdff,0x19ffdb,0xffb034,0xeb7bff];
  function ribbon(state,pulse,low){
    const {quad,finish}=mesh();
    const colour=colours[state],light=pulse?0xffffff:colour;
    // Tinted transparent floor on WebGL, darker backing on the CPU.
    const v=(x,z,y=0)=>[x,y,z];
    quad(v(-1,0),v(1,0),v(1,1),v(-1,1),low?[.18,0,0]:colour,low?6:18);
    for(const d of [-1,1]){
      const strip=(inner,outer,a,b,tint,h)=>quad(v(d*inner,a,h),v(d*outer,a,h),
        v(d*outer,b,h),v(d*inner,b,h),tint,3);
      strip(.96,1,.025,.995,colour,.013);
      strip(.86,.92,.09,pulse?.85:.44,light,.02);
      quad(v(0,.58,.024),v(d*.51,.28,.024),v(d*.51,.41,.024),v(0,.71,.024),light,3);
      if(!low)strip(1,1.014,.05,.88,colour,.15);
    }
    return finish();
  }
  function marker(state){
    const {quad,finish}=mesh();
    for(const d of [-1,1]){
      const pt=(x,y)=>[d*x,y,0];
      quad(pt(0,-.12),pt(0,.14),pt(1.2,.66),pt(1.2,.4),0x0b1631,3);
      quad([0,-.02,-.02],[0,.11,-.02],[d*1.12,.6,-.02],[d*1.12,.47,-.02],colours[state],3);
    }
    return finish();
  }
  function draw(g,renderer,world,memo,glow,reduced){
    const q=g.relay,p=g.cars[0],target=q.target;
    if(!target || target.s-p.s>160)return;
    const state=relay.signal(g);
    // Only the current car can give a tow. A purple marker previews the
    // following lane, without painting a second active wake.
    for(const c of [target,g.cars[target.id+1]]){
      if(!c || c.s-p.s>125 || c.s-p.s<4)continue;
      const n=c===target?state:3;
      const at=world(c.x,c.s,2.43);
      renderer.draw(memo('relay/marker/'+n,()=>marker(n)),at);
      glow(at,1.17,'#'+colours[n].toString(16).padStart(6,'0'),.45);
    }
    const length=relay.range-relay.contact,steps=9;
    const active=reduced?-1:Math.floor(Math.max(0,g.clock)*6)%steps;
    for(let i=0;i<steps;i++){
      const far=relay.range-i*length/steps,near=far-length/steps;
      const start=target.s-far,end=target.s-near;
      if(end<p.s-4)continue;
      const a=world(target.x,start,.075),b=world(target.x,end,.075);
      const pulse=i===active;
      const key='relay/wake/'+state+'/'+pulse;
      renderer.draw(memo(key,()=>ribbon(state,pulse,renderer.low)),a,
        [[relay.width(far),0,0],[0,1,0],sub(b,a)]);
      if(pulse || i===steps-1){
        for(const d of [-1,1]){
          const pos=world(target.x+d*relay.width(near),end,.19);
          glow(pos,.7,'#'+colours[state].toString(16).padStart(6,'0'),.42);
        }
      }
    }
  }
  Ruin.relayView={draw,ribbon,marker};
})();
