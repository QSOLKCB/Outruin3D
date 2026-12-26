// Stage distances are measured along the same +Z axis as the driving model.
// One road book drives the centre line, chevrons, pace notes and fog banks.
(() => {
  'use strict';
  const {create,clamp,motion}=Ruin;
  const stages=[
    {name:'Ember Gorge',seed:134,spacing:300,drop:.014,grades:[1,-2,1,2,-3,2,-1,3,-2],banks:[2,6]},
    {name:'Pinefall',seed:417,spacing:282,drop:.049,grades:[-2,1,-2,3,-1,-2,3,-1,2,3,-2],banks:[0,3,6,9]},
    {name:'Frostline',seed:923,spacing:264,drop:.026,grades:[2,-3,1,2,-3,2,-3,1,-2,-3,2,-3,1],banks:[1,4,6,9,11]}
  ];
  const lead=222;
  const key=(route,model,level)=>'rally.v1.'+route+'.'+model+'.'+level;
  function profile(route){
    const stage=stages[route],notes=[];
    let x=0,z=0,from=0;
    for(const [i,grade] of stage.grades.entries()){
      const side=Math.sign(grade),severity=Math.abs(grade);
      const s=276+i*stage.spacing;
      // In a double bend the first turn straightens the heading.
      const to=Math.sign(stage.grades[i+1])===side?0:side*[0,.19,.37,.56][severity];
      // Integrate a raised-cosine change of heading between straight sections.
      const half=clamp(Math.abs(to-from)*Math.PI/(4*[0,.006,.012,.022][severity]),22,78);
      const a=s-half,b=s+half,fog=stage.banks.includes(i);
      const word=['','Easy','Medium','Hard'][severity],dir=side>0?'Right':'Left';
      x+=(a-z)*from;
      notes.push({s,a,b,x,from,to,side,severity,fog,speed:[0,200,155,115][severity],
        key:(fog?'fog':'turn')+word+dir});
      x+=half*(from+to);z=b;from=to;
    }
    const end=notes.at(-1).s+312;
    const path=s=>{
      const n=notes.find(n=>s<n.b);
      if(!n)return x+(s-z)*from;
      const d=s-n.a,u=Math.PI*d/(n.b-n.a);
      return n.x+n.from*d+(d<=0?0:.5*(n.to-n.from)*(d-Math.sin(u)*(n.b-n.a)/Math.PI));
    };
    const elevation=s=>-s*stage.drop+3.3*Math.sin(s/107)+1.25*Math.sin(s/46+route);
    return {name:stage.name,seed:stage.seed,km:end/1000,end,notes,path,elevation,
      rail:6.35,shoulder:4.45,returnAt:5.1};
  }
  function start(route=0,model=0,level=1){
    const g=create(route,model,level),p=g.cars[0],r=profile(route);
    g.r=r;g.end=r.end;g.cars=[p];g.items=[];g.gates=[];
    Object.assign(p,{solo:true,x:0,boost:0});
    g.rally={notes:[...r.notes,{s:r.end,key:'homeStraight',side:0}],index:0,call:null,note:null,
      high:false,fog:0,rough:0,penalty:0,hits:0,rail:false,raw:0,splits:[],
      target:[61,71,81][route]+[15,6,0][level]};
    return g;
  }
  function lights(g){
    if(g.done)return;
    g.rally.high=!g.rally.high;
    const p=g.cars[0];
    g.events.push({type:'select',id:0,x:p.x,s:p.s});
  }
  function mist(r,s,level){
    let density=0;
    for(const n of r.notes)if(n.fog){
      const t=clamp(Math.min((s-n.s+182)/96,(n.s+118-s)/94));
      density=Math.max(density,t*t*(3-2*t));
    }
    return density*[.72,.87,1][level];
  }
  function step(g,input,dt){
    const q=g.rally,p=g.cars[0],old=p.s;
    p.braking=!!input.brake;
    p.hit=Math.max(0,p.hit-dt);
    motion(g,p,input.steer||0,input.gas?1:0,p.braking,p.spec.max,dt);
    const split=(q.splits.length+1)*g.end/3;
    const crossing=p.s>=split;
    const elapsed=crossing?dt*clamp((split-old)/(p.s-old)):dt;
    const rough=Math.abs(p.x)>g.r.shoulder && p.v>12;
    if(rough){
      const duration=split>=g.end?elapsed:dt;
      q.rough+=duration;q.penalty+=duration*.85;
    }
    if(Math.abs(p.x)>=g.r.rail && p.v>8 && !q.rail){
      q.rail=true;q.hits++;q.penalty+=2;p.v*=.68;
      g.damage=.26;g.notice='Rail strike  +2 s';g.noticeTime=1.35;
      g.events.push({type:'impact',id:0,x:p.x,s:p.s});
    }
    if(Math.abs(p.x)<g.r.rail-.6)q.rail=false;
    q.fog=mist(g.r,p.s,g.level);
    const next=q.notes[q.index];
    if(next && p.s>=next.s-lead){
      q.note=next;q.index++;
      q.call={key:next.key,start:g.clock};
    }
    if(q.call && g.clock-q.call.start>=2)q.call=null;
    // Keep the corner card through the apex, even at walking pace.
    if(q.note?.side && p.s>q.note.b)q.note=null;
    if(crossing){
      const time=q.raw+elapsed;
      const excess=rough && split<g.end?(dt-elapsed)*.85:0;
      q.splits.push(time+q.penalty-excess);
      g.events.push({type:'clear',id:0,x:p.x,s:split});
      if(q.splits.length===3){
        q.raw=time;p.s=g.end;g.done=true;q.call=null;
        return;
      }
    }
    q.raw+=dt;
  }
  const total=q=>q.raw+q.penalty;
  function medal(q){
    const cs=Math.round(total(q)*100);
    return cs<=q.target*100?'Gold':cs<=q.target*112?'Silver':cs<=q.target*127?'Bronze':'Finished';
  }
  Ruin.rally={stages,lead,key,profile,start,lights,mist,step,total,medal};
})();
