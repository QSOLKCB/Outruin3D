// The casebook is a contiguous list of completed stages. Rank and vehicle
// access follow the number of arrests, so a replay cannot mint a promotion.
(() => {
  'use strict';
  const {pursuit,garage,clamp}=Ruin;
  const ranks=['Constable','Senior Constable','Sergeant','Senior Sergeant','Inspector','Superintendent'];
  const stages=['Trace','Shadow','Arrest'];
  const units=[
    {name:'Jackal 01',model:0,paint:0xdeeaf5,trim:0x17cfff,top:82,power:11.5,grip:1.16,armour:100,turbos:3},
    {name:'Mako Sprint',model:1,paint:0x1054ca,trim:0x86f9ff,top:88,power:11,grip:1.28,armour:90,turbos:3},
    {name:'Rampart Guard',model:2,paint:0x26334a,trim:0xffb519,top:81,power:13.5,grip:1.1,armour:145,turbos:3},
    {name:'Jackal Vector',model:0,paint:0x13b6ac,trim:0xe1ff62,top:85,power:12,grip:1.23,armour:110,turbos:4},
    {name:'Mako Spectre',model:1,paint:0x27243e,trim:0xd08cff,top:92,power:12,grip:1.26,armour:95,turbos:4},
    {name:'Rampart Gold',model:2,paint:0xffab23,trim:0xffed86,top:87,power:14,grip:1.18,armour:150,turbos:4}
  ];
  // Roads index the existing pursuit environments, independently of the
  // suspect's vehicle, pursuit speed, manoeuvres and required contacts.
  const suspects=[
    {name:'Switch',driver:'Nia Vale',plate:'SW-041',model:1,paint:0xfa3f6a,roads:[1,2,0],
      charge:'Stolen transponders',tactic:'Late lane changes',pattern:[-4,3,-2,5,-4],
      intel:['A stolen toll tag is still pinging along the freight road.',
        'The tag moved to a pink Mako. Follow it to the pickup.',
        'Vale collected the cloned tags. Cut her off at the causeway.'],
      close:'The tags all carry a Red Mesa freight code.'},
    {name:'Kiloton',driver:'Otis Crane',plate:'KT-808',model:2,paint:0xfe7b19,roads:[0,3,1],
      charge:'Cargo hijacking',tactic:'Armoured getaway',pattern:[4,-3,-5,4,-3],
      intel:['Crane used a cloned tag. Pull the crossing times from the bridge.',
        'An orange Rampart is collecting the cargo. Record its handoff.',
        'The cargo is on the move. The reinforced rear needs an extra hit.'],
      close:'The manifest lists a relay hut in the pines.'},
    {name:'Echo',driver:'Iris Kade',plate:'EC-390',model:0,paint:0x1af8ae,roads:[3,1,2],
      charge:'Dispatch interference',tactic:'Speed bursts',pattern:[-5,2,5,-4,3,-5],
      intel:['A relay is rebroadcasting patrol traffic. Sample the signal.',
        'The transmitter is mobile. Stay behind the green Jackal.',
        'Kade is heading for the ridge. Save turbo for her bursts.'],
      close:'A harbour broker paid for the interference.'},
    {name:'Mirage',driver:'Remy Sol',plate:'MR-176',model:1,paint:0xb669ff,roads:[2,4,3],
      charge:'Vehicle laundering',tactic:'Rapid weaving',pattern:[5,-4,4,-5,-3,5],
      intel:['Scan the roadside cameras for duplicate registrations.',
        'Sol swapped plates in the rain. Keep the purple Mako in view.',
        'The chassis number matches. Watch the weave under the skyways.'],
      close:'One client bought every cloned registration.'},
    {name:'King Tide',driver:'Axel Voss',plate:'KT-001',model:2,paint:0xfdea48,roads:[3,0,4],
      charge:'Organised theft',tactic:'Weave and sprint',pattern:[-5,4,-5,5,-4,5],
      intel:['Recover the last dispatches before Voss wipes the ring.',
        'Hold the yellow Rampart in range to confirm the convoy leader.',
        'Voss is making a run across the flooded bridge. End the operation.'],
      close:'The freight ring is dismantled. All five warrants served.'}
  ];
  const count=suspects.length*3;
  const roads=(slot)=>pursuit.cases[suspects[Math.floor(slot/3)].roads[slot%3]];
  const goal=id=>[3,4,4,5,5][id];
  const seconds=id=>8+id*1.5;
  const range=level=>[[24,116],[28,100],[32,89]][level];
  const contacts=id=>pursuit.cases[id].hits+(id===1?1:0);
  function instructions(slot,level){
    const id=Math.floor(slot/3),[min,max]=range(level);
    return [
      'Drive through '+goal(id)+' of '+suspects[id].pattern.length+' cyan scanners. Keep the whole car inside.',
      'Stay '+min+'–'+max+' m behind for '+seconds(id)+' s total. Brake to avoid detection.',
      'Close to 150 m. Land '+contacts(id)+' rear hits. Leave over 9 m between hits.'
    ][slot%3];
  }
  function describe(level,scores,unit){
    const arrests=Math.floor(scores.length/3);
    return {level,scores,arrests,rank:ranks[arrests],next:Math.min(count-1,scores.length),
      total:scores.reduce((a,b)=>a+b,0),unit:Number.isInteger(unit)&&unit>=0&&unit<=arrests?unit:0};
  }
  function records(read,save,handling){
    const memory=new Map();
    const key=level=>Ruin.resultKey('pursuit.career.v1.'+level,handling);
    function load(level){
      let data;
      try{data=JSON.parse(read(key(level)));}catch{/* Keep the in-session file. */}
      const current=memory.get(level),scores=current?.scores.slice()||[];
      if(Array.isArray(data?.scores)){
        for(const [i,value] of data.scores.slice(0,count).entries()){
          if(!Number.isSafeInteger(value)||value<1||value>10000000)break;
          scores[i]=Math.max(value,scores[i]||0);
        }
      }
      const file=describe(level,scores,current?.unit??data?.unit);
      // Preserve a successful read even if storage disappears before Deploy.
      if(scores.length)memory.set(level,{...file,scores:scores.slice()});
      return file;
    }
    function write(profile){
      const {level,scores,unit}=profile;
      memory.set(level,{...profile,scores:scores.slice()});
      try{save(key(level),JSON.stringify({scores,unit}));}catch{/* Session progress survives denial. */}
    }
    function launch(level,slot,unit){
      const file=load(level);
      if(!Number.isInteger(slot)||slot<0||slot>=count||slot>file.scores.length||
        !Number.isInteger(unit)||unit<0||unit>file.arrests)return null;
      write({...file,unit});
      return start(level,slot,unit,handling);
    }
    function submit(g){
      const c=g.casework,q=g.pursuit;
      if(!c||!g.done||q.phase!=='filed'||g.handling!==handling)return null;
      const old=load(g.level),scores=old.scores.slice();
      if(c.slot>scores.length || c.unit>old.arrests || !Number.isSafeInteger(q.score) ||
        q.score<1 || q.score>10000000)return null;
      const improved=q.score>(scores[c.slot]||0);
      scores[c.slot]=Math.max(scores[c.slot]||0,q.score);
      const file=describe(g.level,scores,c.unit);
      write(file);
      return {file,improved,promoted:file.arrests>old.arrests};
    }
    return {load,launch,submit};
  }
  function start(level,slot,unit,handling){
    const id=Math.floor(slot/3),stage=slot%3,who=suspects[id],car=units[unit];
    const road=who.roads[stage],base=pursuit.cases[id];
    const g=pursuit.start(car.model,level,road,0,100,handling),q=g.pursuit,[p,t]=g.cars;
    const c=g.casework={slot,id,stage,unit};
    Object.assign(p,{paint:car.paint,hp:car.armour,capacity:car.armour,unit,
      spec:{...garage[car.model],power:car.power,grip:car.grip}});
    q.entry.armour=car.armour;q.top=car.top;q.turbos=car.turbos;
    q.file={...q.file,name:who.name,model:who.model,paint:who.paint,hits:contacts(id),
      traffic:id===4?125:base.traffic,speed:id===4?65:base.speed,gap:base.gap};
    Object.assign(t,{name:who.name,model:who.model,paint:who.paint,spec:garage[who.model],
      s:base.gap,v:q.file.speed+q.rule.pace});
    if(stage===0){
      // The searchlight can use the scanner as its target. There is no
      // suspect on this road until the evidence identifies a vehicle.
      g.cars.length=1;
      q.phase='trace';q.remaining=[53,45,40][level]+id;
      c.gates=who.pattern.map((x,i)=>({x,s:340+310*i+(i>=2?305:0)}));
      c.cursor=0;c.scans=0;c.half=[3.45,3.05,2.8][level];
    }else if(stage===1){
      q.phase='shadow';q.remaining=[60,52,46][level]+id;
      q.file.speed=48+id*2;
      t.s=240+id*22;t.v=q.file.speed+q.rule.pace;
      [c.near,c.far]=range(level);
      c.tracked=0;c.exposure=0;c.lock=false;
    }
    return g;
  }
  function retry(g){
    const {slot,unit}=g.casework;
    return start(g.level,slot,unit,g.handling);
  }
  function event(g,type){
    const p=g.cars[0];
    g.events.push({type,id:0,s:p.s,x:p.x});
  }
  function finish(g,reason){
    const q=g.pursuit;
    g.done=true;q.phase=reason?'lost':'filed';q.reason=reason||'';
    if(!reason)q.score+=2000+Math.ceil(q.remaining)*100;
    event(g,reason?'escape':'clear');
  }
  function investigate(g,old,oldX,dt){
    const c=g.casework,q=g.pursuit,[p,t]=g.cars;
    if(!q.launched){
      q.launched=true;pursuit.transmit(g,c.stage?'tailStart':'traceStart');
    }
    if(c.stage===0){
      const gate=c.gates[c.cursor];
      if(p.s<gate.s)return;
      const x=oldX+(p.x-oldX)*clamp((gate.s-old)/(p.s-old));
      const hit=Math.abs(x-gate.x)<=c.half-1.1;
      c.cursor++;
      if(hit){
        c.scans++;q.score+=500;event(g,'sighted');
      }
      const spare=c.scans+c.gates.length-c.cursor-goal(c.id);
      g.notice=hit?'Signal copied  +500':spare===0?'Missed · Need every scan':'Signal missed';
      g.noticeTime=1.3;
      pursuit.transmit(g,hit?'copied':'missed',hit?2:3);
      if(c.scans===goal(c.id))finish(g);
      else if(spare<0)finish(g,'Signal lost');
    }else{
      const gap=t.s-p.s,close=gap<c.near,locked=!close&&gap<=c.far;
      if(close)pursuit.transmit(g,'backOff',5);
      // Allow for roundoff at the exact 120 Hz exposure and lock boundaries.
      c.exposure=clamp(c.exposure+(close?dt:-dt*1.5),0,2);
      if(gap<=0 || c.exposure>=2-1e-9)return finish(g,'Cover blown');
      if(locked){
        if(!c.lock || q.heard.tracking===undefined)pursuit.transmit(g,'tracking');
        c.tracked+=dt;
        if(c.tracked>=seconds(c.id)-1e-9){
          c.tracked=seconds(c.id);
          q.score+=1000;finish(g);
        }
      }
      c.lock=locked;
    }
  }
  Ruin.career={ranks,stages,suspects,units,count,roads,goal,seconds,range,contacts,instructions,records,investigate,retry};
})();
