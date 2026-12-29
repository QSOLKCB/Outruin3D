// Source-only contracts. All imports are fixed at build time.
import '../src/race.js';
import '../src/last-car.js';
import '../src/drift.js';
import '../src/rally.js';
import '../src/relay.js';
import '../src/courier.js';
import '../src/flag-run.js';
import '../src/pursuit.js';
import '../src/career.js';
import '../src/raid.js';

export const format=kind=>'outruin3d.'+kind+'/1';
export const limits=Object.freeze({bytes:8388608,ticks:21600,batch:64,totalTicks:345600,items:65536});
export const modes=Object.freeze(['combat','raidRace','raid','flags','pursuit','career',
  'courier','relay','rally','drift','lastCar']);

export function check(ok,field){
  if(!ok)throw new RangeError('Invalid '+field);
}
export function integer(x,min,max,field){
  check(Number.isSafeInteger(x)&&x>=min&&x<=max,field);
  return x;
}
function range(x,min,max,field){
  check(Number.isFinite(x)&&x>=min&&x<=max,field);
}
export function fields(obj,allowed){
  check(obj!==null && typeof obj==='object' && !Array.isArray(obj),'object');
  for(const key of Object.keys(obj))check(allowed.includes(key),'field '+key);
}

// Reject non-data properties before reading values or invoking JSON.stringify.
// The public object API is for plain data. Use parse for untrusted bytes.
export function data(value){
  let nodes=0;
  function visit(v,depth){
    check(++nodes<=800000 && depth<=24,'JSON complexity');
    if(v===null||typeof v==='boolean'||Number.isFinite(v))return;
    if(typeof v==='string')return check(v.length<=512,'string length');
    check(typeof v==='object','JSON value');
    const array=Array.isArray(v),proto=Object.getPrototypeOf(v);
    check(array?proto===Array.prototype:proto===Object.prototype||proto===null,'prototype');
    const keys=Reflect.ownKeys(v);
    // Events can outnumber ticks, e.g. a light toggle on every countdown step.
    if(array)check(keys.length===v.length+1 && v.length<=limits.items,'array length');
    for(const k of keys){
      if(array && k==='length')continue;
      check(typeof k==='string' && k.length<=80 && !['__proto__','prototype','constructor'].includes(k),'key');
      if(array)check(String(+k)===k && Number.isInteger(+k) && +k>=0 && +k<v.length,'array index');
      const d=Object.getOwnPropertyDescriptor(v,k);
      check(d.enumerable && Object.hasOwn(d,'value'),'data property');
      visit(d.value,depth+1);
    }
  }
  visit(value,0);
  return value;
}
const bytes=s=>new TextEncoder().encode(s).length;
export function parse(text){
  check(typeof text==='string' && text.length<=limits.bytes && bytes(text)<=limits.bytes,'input size');
  return data(JSON.parse(text));
}
export function serialize(value){
  data(value);
  const text=JSON.stringify(value,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  check(bytes(text)<=limits.bytes,'output size');
  return text;
}

const road=['gas','brake','steer'];
const depot=['forward','side','turn','tilt','slot','cycle','fire','ads','reload','use','sprint','abort'];
const fight=[...road,'boost','fire','rocket','ordnance'];
const inputs={
  combat:[...fight,'enter',...depot],raidRace:[...fight,...depot],raid:depot,
  flags:[...road,'boost','handbrake'],drift:[...road,'handbrake'],rally:[...road,'lights'],
  courier:road
};
export function controls(mode,input){
  fields(input,inputs[mode]??[...road,'boost']);
  for(const [key,value] of Object.entries(input)){
    if(['steer','forward','side','turn','tilt'].includes(key))range(value,-1,1,key);
    else if(key==='ordnance'||key==='slot')integer(value,0,3,key);
    else if(key==='cycle')integer(value,-1,1,key);
    else check(typeof value==='boolean',key);
  }
  check(!(input.cycle && input.slot!==undefined),'simultaneous cycle and slot');
  if(input.enter||input.abort)check(Object.keys(input).length===1,'transition command');
  return input;
}
export function checkPhase(input,onFoot){
  fields(input,onFoot?depot:[...fight,'enter']);
}

export function validateScenario(s){
  data(s);
  check(s?.format===format('scenario') && modes.includes(s.mode),'scenario format or mode');
  const allowed=['mode','format','ticks','seed','initial','commands'];
  const index=(key,max)=>{
    allowed.push(key);
    if(Object.hasOwn(s,key))integer(s[key],0,max,key);
  };
  if(s.mode!=='flags')index('level',2);
  if(s.mode==='career'){index('stage',14);index('unit',5);}
  else{
    if(s.mode==='pursuit')index('case',4);
    else index('route',2);
    if(s.mode!=='raid')index('model',2);
  }
  if(s.mode!=='raid'){
    allowed.push('handling');
    if('handling' in s)check(['classic','dynamic'].includes(s.handling),'handling');
  }
  if(s.mode==='flags'){
    allowed.push('grip','ghost');
    if('grip' in s)range(s.grip,60,140,'grip');
    if('ghost' in s){
      const profile=s.handling==='dynamic'?Ruin.DYNAMIC:undefined;
      check(Ruin.flagRun.decode(JSON.stringify(s.ghost),s.route??0,s.model??0,profile),'ghost');
      fields(s.ghost,['key','raw','misses','splits','trace']);
    }
  }
  fields(s,allowed);
  integer(s.ticks,1,limits.ticks,'ticks');
  if('seed' in s)integer(s.seed,0,4294967295,'seed');
  if('initial' in s){
    const i=s.initial;
    fields(i,s.mode==='raid'?['yaw']:['countdown','speed','offset','armour']);
    if('countdown' in i)check(typeof i.countdown==='boolean','countdown');
    if('speed' in i)range(i.speed,0,85,'speed');
    if('offset' in i)range(i.offset,-1,1,'offset');
    if('yaw' in i)range(i.yaw,-Math.PI,Math.PI,'yaw');
    if('armour' in i){
      check(['career','combat','raidRace','pursuit'].includes(s.mode),'armour mode');
      const hp=s.mode==='career'?Ruin.career.units[s.unit??0].armour:
        s.mode==='pursuit'?100:Ruin.garage[s.model??0].hp;
      integer(i.armour,1,hp,'armour');
    }
  }
  check(Array.isArray(s.commands) && s.commands.length<=s.ticks,'commands');
  let prior=0;
  for(const row of s.commands){
    fields(row,['tick','input']);
    prior=integer(row.tick,prior+1,s.ticks,'command tick');
    controls(s.mode,row.input);
  }
  return s;
}
export function createScenario(options={}){
  fields(data(options),['format','mode','ticks','seed','commands','initial','level','model','route',
    'case','unit','stage','handling','grip','ghost']);
  const s={format:format('scenario'),mode:'combat',ticks:1200,seed:0,commands:[],...options};
  return structuredClone(validateScenario(s));
}
