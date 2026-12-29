import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/drift.js';
import '../src/courier.js';
import '../src/rally.js';
import '../src/render.js';
import '../src/road.js';
import '../src/rally-view.js';
import '../src/drift-view.js';

const {road,mesh,routes,centre,height,drift,rally}=Ruin;
function build(route,i,low=false,environment=-1,r=routes[route]){
  const parts=mesh();
  const core=road(r,route,i,low,environment,{detail:parts,stops:environment>=5 && environment<=7?Ruin.courier.contract(route,0):[]});
  return {core,trim:parts.finish()};
}

// Compare the rendered edges, including their connectivity. Ignore the ends
// of the submerged inlet plane where both banks are high and dry.
function seam(r,data,s){
  const edges=[];
  for(let i=0;i<data.length;i+=30){
    const m=data[i+9];
    if(m!==4 && m!==7 && m!==11)continue;
    for(let j=0;j<3;j++){
      const a=i+j*10,b=i+(j+1)%3*10;
      if(data[a+2]!==s || data[b+2]!==s)continue;
      if(m===11 && data[a]<centre(r,s) && (s%1344===288 || s%1344===960))continue;
      const v=k=>[data[k],data[k+1]];
      edges.push([m,...[v(a),v(b)].sort((a,b)=>a[0]-b[0])]);
    }
  }
  return edges.sort();
}

test('adjacent terrain edges meet even if generated out of order and at different detail levels',()=>{
  for(let route=0;route<3;route++){
    for(const [r,env,n] of [[routes[route],-1,16],[drift.profile(route),-1,5],[rally.profile(route),8+route,5]]){
      let next;
      for(let i=n;i>=-2;i--){
        const {core,trim}=build(route,i,i%2===0,env,r);
        if(!core.every(Number.isFinite)||!trim.every(Number.isFinite))throw Error('Non-finite '+[route,i,env]);
        if(next)expect(seam(r,core,(i+1)*96)).toEqual(next);
        next=seam(r,core,i*96);
        expect(next.length).toBeGreaterThan(10);
      }
    }
    for(const env of [-1,route+8]){
      const data=Ruin.horizon(route,env);
      expect(data.every(Number.isFinite)).toBe(true);
      expect(data).toEqual(Ruin.horizon(route,env));
    }
  }
},30000);

function vertices(data,material){
  const points=[];
  for(let i=0;i<data.length;i+=10)if(data[i+9]===material)points.push([data[i],data[i+1],data[i+2]]);
  return points;
}

test('sea level stays fixed through the bridge, the beach and the downhill drift road',()=>{
  for(const r of [routes[1],drift.profile(1)])for(const i of [-1,0,1,3,4,7,8,9,10,14]){
    const {core}=build(1,i,false,-1,r);
    const water=vertices(core,11);
    expect(water.length).toBeGreaterThan(0);
    expect(water.every(v=>v[1]===Math.fround(-6.4))).toBe(true);
    expect(water.some(([x,,s])=>x<centre(r,s))).toBe(i>=3 && i<=9);
    for(const [x,y,s] of vertices(core,4)){
      if(Math.abs(Math.abs(x-centre(r,s))-10.6)>1e-4 || y!==Math.fround(height(r,s)))
        throw Error('Road moved at '+s);
    }
  }
});

test('CPU and WebGL keep parcels, rally glyphs, road and water at the same locations',()=>{
  for(const [route,i,env] of [[2,0,-1],[2,4,-1],[2,7,-1],[2,10,7],[1,4,-1],[1,10,6],[0,8,8],[1,1,9],[2,1,10]]){
    const r=env>=8?rally.profile(route):routes[route];
    const a=build(route,i,false,env,r),b=build(route,i,true,env,r);
    for(const m of [4,11,15,19,20]){
      const v=vertices(a.core,m);
      expect(vertices(b.core,m)).toEqual(v);
      expect(vertices(a.trim,m).length+vertices(b.trim,m).length).toBe(0);
      if(m===15 && route===2 && env<8)expect(v.length).toBeGreaterThan(0);
    }
    const again=build(route,i,false,env,r);
    expect(again.core).toEqual(a.core);
    expect(again.trim).toEqual(a.trim);
  }
  const {core,trim}=build(0,4);
  expect(trim.length).toBeGreaterThan(core.length*.15);
  expect(core.length+trim.length).toBe(road(routes[0],0,4).length);
});

// Barycentric reference over submitted triangles. No use of the generator's
// row selection, centreline correction or interpolation weights.
function ground(data,x,z){
  for(let i=0;i<data.length;i+=30){
    if(data[i+9]!==7)continue;
    const a=data[i],b=data[i+2],u=data[i+10]-a,v=data[i+12]-b,p=data[i+20]-a,q=data[i+22]-b;
    const det=u*q-p*v;
    if(!det)continue;
    const t=((x-a)*q-(z-b)*p)/det,s=((z-b)*u-(x-a)*v)/det;
    if(t>=-1e-5 && s>=-1e-5 && t+s<=1+1e-5)
      return data[i+1]*(1-s-t)+data[i+11]*t+data[i+21]*s;
  }
  throw Error('No ground under trunk');
}

test('roots sit just below the drawn facets on both sides of sloped and curved roads',()=>{
  for(const [route,i,env] of [[1,1,-1],[0,5,2],[1,5,9],[2,9,10]]){
    const r=env>=8?rally.profile(route):routes[route];
    const {core}=build(route,i,true,env,r);
    let trunks=0;
    for(let j=0;j<core.length;j+=30){
      if(core[j+9]!==0 || core[j+6]!==Math.fround(0x44/255) || core[j+7]!==Math.fround(0x31/255))continue;
      if(core[j+1]!==core[j+11])continue;
      const x=(core[j]+core[j+10])/2;
      expect(ground(core,x,core[j+2])-core[j+1]).toBeCloseTo(.24,3);
      trunks++;
    }
    expect(trunks).toBeGreaterThan(30);
  }
});

test('bridge warning glyphs clear the tower base on every signed approach',()=>{
  const r=routes[1];
  let signs=0;
  for(let i=0;i<Math.ceil(r.km*1000/96);i++){
    const s=i*96;
    if(i%14<4 || i%14>9 || Math.abs(Ruin.bend(r,s+24))<=.003)continue;
    signs++;
    for(const low of [false,true]){
      const {core}=build(1,i,low);
      const arrows=vertices(core,3).filter(([x,y,z])=>z>=s-4 && z<=s &&
        y-height(r,z)>1 && y-height(r,z)<3 && Math.abs(x-centre(r,z))>10);
      expect(arrows.length).toBe(24);
      expect(arrows.every(([,,z])=>z<s-1.45)).toBe(true);
    }
  }
  expect(signs).toBe(11);
});

test('bridge shadows only blend over the deck in their own section',()=>{
  for(const low of [false,true])for(let i=4;i<9;i++){
    const {core}=build(1,i,low);
    const shadows=vertices(core,6);
    expect(shadows.length).toBeGreaterThan(0);
    expect(shadows.every(([,,s])=>s>=96*i && s<=96*(i+1))).toBe(true);
  }
});
