// Run this file from each trusted checkout to compare the exact same fixtures.
import {heapStats} from 'bun:jsc';
for(const name of ['race','raid'])await import(process.cwd()+'/src/'+name+'.js');
const {create,step,depot,random,DYNAMIC}=Ruin;
const kinds=['barrier','mine','rear','side','pileup','reboot','rockets','shield','glance','duel'];
function encounter(seed){
  const roll=random(seed),i=seed%10,n=Math.floor(seed/10);
  const route=n%3,model=Math.floor(n/3)%3,level=Math.floor(n/9)%3;
  const g=create(route,model,level),[p,b,c]=g.cars;
  if(Math.floor(n/27)%2)g.handling=DYNAMIC;
  g.clock=1;g.gates=[];g.items=[];g.cars.length=i===4?3:[2,3,6,9].includes(i)?2:1;
  const sign=n<54?1:-1;
  const speed=40+25*roll(),lane=sign*roll();
  for(const a of g.cars)Object.assign(a,{x:0,s:50,v:speed,burst:0,reload:a.id?10:0});
  if(i<=3){
    // Deliberately cross the entire bounds in one tick at extreme velocity.
    if(i===3){p.x=-5*sign;p.vx=sign*(1300+roll()*200);}
    else p.v=1650+roll()*200;
    if(i===0)g.items.push({type:'barrier',s:56,x:lane});
    if(i===1)g.shots.push({kind:'mine',owner:1,x:lane,s:56,life:6});
    if(i===2){b.s=56;b.x=lane;}
  }
  if(i===4){
    p.hp=1;b.s=45.6;b.v=speed+24;c.s=54.4;c.v=speed-22;
    g.items.push({type:'repair',s:50,x:lane});
  }
  if(i===6){b.x=lane;b.s=58;p.hp=b.hp=1;}
  if(i===7)p.shield=.5;
  if(i===8){p.x=9*sign;p.vx=sign*(21+roll()*6);}
  if(i===9){b.x=lane;b.s=69+roll()*17;b.reload=0;}
  let shots=0,hits=0,maxBlast=0;
  const ticks=i===5?770:i===9?480:i>=6?60:1;
  for(let tick=0;tick<ticks;tick++){
    if((i===5 && tick%310===0)||((i===6||i===7)&&!tick)){
      for(const a of g.cars){
        if(i===5)a.hp=1;
        g.shots.push({kind:'rocket',owner:a.id?0:1,target:a.id,x:a.x+lane,s:a.s-2,v:173,life:2});
      }
    }
    step(g,{fire:i===9,gas:true,rocket:!tick&&i===9,ordnance:n%4,steer:lane*.1});
    hits+=g.events.filter(e=>e.type==='impact').length;
    maxBlast=Math.max(maxBlast,g.events.filter(e=>e.type==='blast').length);
    g.events.length=0;
  }
  if(!g.cars.every(a=>[a.hp,a.s,a.x,a.v,a.vx].every(Number.isFinite)))throw Error('Bad car '+seed);
  const frozen=JSON.stringify(g);
  const r=g.raid=depot.createRaid(route,level);
  r.slot=seed%4;
  r.p.yaw=(roll()-.5)*.38;
  for(let j=0;j<240;j++){
    depot.raidStep(r,{fire:true,ads:j>40,reload:j===60,slot:j===82?(seed+1)%4:null,side:lane*.25});
    step(g,{fire:true,gas:true});
    shots+=r.events.filter(e=>e===r.weapon.sound).length;
    r.events.length=0;
  }
  delete g.raid;
  if(JSON.stringify(g)!==frozen)throw Error('Grid advanced during raid '+seed);
  if(r.traces.some(t=>!t.end.every(Number.isFinite)))throw Error('Bad ray '+seed);
  const outcomes={hits,blastPairs:Number(maxBlast>1),wrecks:g.wrecks,kills:g.kills,
    damage:g.cars.reduce((sum,a)=>sum+a.spec.hp-a.hp,0),supplies:g.supplies,
    sideImpulse:Number(i===3&&b.vx*sign>.1),shots,downs:r.kills};
  return {outcomes,state:Bun.hash(frozen+JSON.stringify([r,outcomes]))};
}
function batch(count,states,verify=false){
  const result={};
  for(let seed=0;seed<count;seed++){
    const {outcomes,state}=encounter(seed),row=result[kinds[seed%10]]??={};
    if(verify && states[seed]!==state)throw Error('Restart diverged at seed '+seed);
    states[seed]=state;
    for(const [key,v] of Object.entries(outcomes))row[key]=(row[key]||0)+v;
  }
  return result;
}
const states=new BigUint64Array(1080);
batch(100,states);
const heap=()=>{Bun.gc(true);return heapStats().heapSize;};
const before=heap(),rows=batch(1080,states),middle=heap();
batch(1080,states,true);
const after=heap();
console.table(rows);
console.log('Post-GC JS heap bytes',before,middle,after);
