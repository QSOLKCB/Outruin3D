// Rolling start. A single seeded formation moves along the race ribbon.
// Only the player's chassis uses the tyre simulation. All speeds are in m/s.
(() => {
  'use strict';
  const {create,garage,clamp,motion,random}=Ruin;
  const range=54,contact=4.95,minimum=.2,drain=.54;
  const paint=[0x1d9fff,0xffc328,0xc668ff,0xee3449,0x19dfb1,0xf1efe5];
  const size=route=>10+2*route;
  const key=(route,model,level)=>'relay.v1.'+route+'.'+model+'.'+level;
  const width=gap=>2.18+.014*gap;
  function lane(c,s){
    // A gentle weave about each station keeps the lane changes predictable.
    return c.lane+.64*Math.sin(s/97+c.phase);
  }
  function start(route=0,model=0,level=1){
    const g=create(route,model,level),p=g.cars[0],roll=random(g.r.seed+7103);
    const count=size(route),pace=p.spec.max-[4.3,3.4,2.65][level];
    g.cars=[p];g.items=[];g.gates=[];
    Object.assign(p,{solo:true,x:0,v:pace,boost:0});
    let s=34;
    const side=route===1?-1:1;
    for(let id=1;id<=count;id++){
      const model=(id+route)%3;
      const c={...p,id,model,s,spec:garage[model],paint:paint[(id+route)%paint.length],
        lane:side*[0,4.65,0,-4.65][(id-1)%4],phase:roll()*Math.PI*2,passed:false,dirty:false};
      c.x=lane(c,s);
      g.cars.push(c);
      s+=42+2*level+roll()*4;
    }
    const leader=g.cars[count];
    g.relay={count,pace,leader,target:g.cars[1],remaining:(g.end-leader.s)/pace,
      window:[10,8,6][level],left:0,chain:0,longest:0,clean:0,passes:0,hits:0,
      earned:0,spent:0,score:0,rate:0,rail:false,phase:'racing'};
    return g;
  }
  // The same wake envelope drives charging, the lane guide and the 3D ribbons.
  function strength(gap,offset){
    if(gap<contact || gap>range || Math.abs(offset)>width(gap))return 0;
    const centre=1-Math.abs(offset)/width(gap);
    return (.62+.38*centre)*(1-.48*clamp((gap-14)/(range-14)));
  }
  function chargeRate(p,q,gas,flow){
    if(!gas || p.nitro || p.braking || p.boost>=1 || p.v<q.pace*.7)return 0;
    return flow*.52;
  }
  function notify(g,text,type,seconds=1.25){
    const p=g.cars[0];
    g.notice=text;g.noticeTime=seconds;
    g.events.push({type,id:0,x:p.x,s:p.s});
  }
  function bump(g){
    const q=g.relay,p=g.cars[0];
    q.chain=0;q.left=0;q.hits++;p.hit=.24;g.damage=.26;
    p.nitro=false;
    notify(g,'Contact · chain lost','impact');
  }
  function overtake(g,c){
    if(c.passed)return;
    c.passed=true;
    const q=g.relay;
    q.passes++;
    if(c.dirty){
      notify(g,'Pass · no bonus','tick',.95);
      return;
    }
    q.clean++;q.chain++;q.left=q.window;
    q.longest=Math.max(q.longest,q.chain);
    const bonus=100*Math.min(q.chain,5);
    q.score+=bonus;
    notify(g,'Clean pass  +'+bonus,'clear');
  }
  function step(g,input,dt){
    const p=g.cars[0],q=g.relay,t=q.target;
    // Stop at the exact instant the leader reaches the flag. A tie loses.
    dt=Math.min(dt,q.remaining);
    const held=!!input.boost && !input.brake;
    const wasBoosting=p.nitro;
    p.nitro=held && (p.nitro?p.boost>0:p.boost>=minimum);
    if(p.nitro && !wasBoosting)g.events.push({type:'turbo',id:0,x:p.x,s:p.s});
    p.braking=!!input.brake;p.hit=Math.max(0,p.hit-dt);
    const flow=strength(t.s-p.s,t.x-p.x);
    const before=p.boost;
    p.boost=clamp(before+dt*(p.nitro?-drain:chargeRate(p,q,input.gas,flow)));
    q.earned+=Math.max(0,p.boost-before);q.spent+=Math.max(0,before-p.boost);
    const old=p.s;
    motion(g,p,input.steer||0,input.gas?1:0,p.braking,p.spec.max,dt);
    q.remaining-=dt;
    q.left=Math.max(0,q.left-dt);
    if(q.left<1e-9)q.chain=0;
    if(Math.abs(p.x)>=9.15 && !q.rail){
      bump(g);q.rail=true;p.v*=.88;
    }
    if(Math.abs(p.x)<8.7)q.rail=false;
    q.target=null;
    for(const c of g.cars){
      if(!c.id)continue;
      const gap=c.s-old,x=c.x;
      c.s+=q.pace*dt;c.x=lane(c,c.s);
      // If the player slows after a pass, let the convoy retake the lane
      // alongside them. A following car must never tow the player forward.
      const d=c.s-p.s;
      if(c.passed && gap<=-contact && d>-19 && p.v<q.pace && !c.avoid){
        c.avoid=c.x>p.x?1:-1;
      }
      if(c.avoid){
        const offset=clamp(2.95-(c.x-p.x)*c.avoid,0,3.4);
        c.x=clamp(c.x+c.avoid*offset*clamp((19+d)/11)*clamp((14-d)/8),-8,8);
        if(d>=14 || d<=-19)c.avoid=0;
      }
      c.vx=clamp((c.x-x)/dt,-6,6);
      c.hit=Math.max(0,c.hit-dt);
      // On rear contact bounce back below convoy speed. At the flanks
      // separate sideways instead, without teleporting either car forward.
      if(Math.abs(c.s-p.s)<contact && Math.abs(c.x-p.x)<2.28){
        if(!c.hit){bump(g);c.hit=.6;c.dirty=true;}
        const away=p.x>c.x?1:-1;
        if(gap>=contact){
          p.s=c.s-contact;p.v=Math.min(p.v,q.pace-5);
          p.vx+=away*3;
        }else{
          p.x=c.x+away*2.29;p.vx=away*2.5;
        }
      }
      // If both events fall in this tick, a positive clearance at the
      // deadline means the pass happened first. An exact tie is too late.
      const clearance=p.s-c.s-contact;
      if(clearance>=0 && (q.remaining>1e-9 || clearance>1e-9))overtake(g,c);
      else if(!q.target)q.target=c;
    }
    const next=q.target;
    const wake=next?strength(next.s-p.s,next.x-p.x):0;
    g.draft=wake>0;
    q.rate=chargeRate(p,q,input.gas,wake);
    if(!next || q.remaining<1e-9){
      g.done=true;
      q.phase=next?'lost':'won';
      if(q.phase==='won')q.score+=Math.floor(q.remaining*10);
      p.nitro=false;q.rate=0;
      notify(g,q.phase==='lost'?'Convoy escaped':'Convoy clear',q.phase==='lost'?'escape':'clear');
    }
  }
  function signal(g){
    const q=g.relay,p=g.cars[0],c=q.target;
    if(!c)return 0;
    if(c.s-p.s<12+Math.max(0,p.v-c.v)*.85)return 2;
    return g.draft?1:0;
  }
  function advice(g){
    const p=g.cars[0],q=g.relay,c=q.target;
    if(!c)return 'In the lead';
    if(g.clock<0)return 'Accelerate';
    const gap=c.s-p.s,side=c.x>p.x?'right':'left';
    if(gap<contact)return 'Stay clear';
    if(Math.abs(c.x-p.x)<2.38 && signal(g)===2)return 'Pull out';
    if(p.nitro)return 'Boosting';
    if(gap>range)return p.boost>=minimum?'Boost now':'Close the gap';
    if(Math.abs(c.x-p.x)>2.38 && (gap<18 || p.boost>=.65))return p.boost>=minimum?'Boost now':'Hold line';
    if(!g.draft)return 'Move '+side;
    if(p.boost>=.65 || (p.boost>=minimum && gap<23)){
      const next=g.cars[c.id+1];
      return (next?next.x>c.x:c.x<=0)?'Pass right':'Pass left';
    }
    if(q.rate)return 'Drafting';
    return 'Accelerate';
  }
  Ruin.relay={start,step,key,size,range,minimum,contact,strength,width,signal,advice};
})();
