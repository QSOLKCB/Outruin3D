import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/car.js';
import '../src/armour.js';
import '../src/seat.js';
import '../src/controls.js';
import '../src/garage.js';

const {steer,seat,create,garage,random,axes}=Ruin;

test('stick defaults preserve linear travel and calibrated curves stay bounded and symmetric',()=>{
  for(const v of [NaN,Infinity,-Infinity,undefined,null,'1',0,.13,-.13])expect(steer(v)).toBe(0);
  for(const v of [-1,-.6,-.130001,.2,.81,1])expect(steer(v)).toBe(v);
  for(const curve of [1,1.5,2])for(const dead of [0,13,40])for(const gain of [50,100,150]){
    let last=0;
    for(let i=0;i<=121;i++){
      const n=steer(i/100,dead,gain,curve);
      if(n<last||n>1||n!==-steer(-i/100,dead,gain,curve)||i<=dead && n!==0)throw Error(i);
      last=n;
    }
    expect(last).toBeGreaterThan(0);
  }
});

test('raw axes need explicit mapping and neutral after malformed, changed or disconnected snapshots',()=>{
  const {sample,reset}=Ruin.pedals();
  const map={turnAxis:2,gasAxis:0,brakeAxis:3,polarity:-1};
  const axes=[1,0,0,1],pad={id:'local',index:2,axes};
  expect(sample(pad,map)).toBeUndefined();
  map.rawWheel=true;
  for(const bad of [0,-1,NaN,1.01]){
    axes[0]=bad;
    expect(sample(pad,map)).toBeUndefined();
  }
  axes[0]=1;
  expect(sample(pad,map)).toEqual({gas:0,wheel:0,brake:0});
  axes[0]=-.5;axes[2]=-.73;axes[3]=.5;
  expect(sample(pad,map)).toEqual({gas:.75,wheel:-.73,brake:.25});
  for(const change of [()=>reset(),()=>sample(null,map),()=>sample(pad,{...map,gasAxis:2}),
    ()=>sample({...pad,id:'new'},map),()=>sample({...pad,axes:[1]},map)]){
    change();
    expect(sample(pad,map)).toBeUndefined();
    axes[2]=0;axes[0]=axes[3]=1;
    expect(sample(pad,map)).toBeDefined();
    axes[2]=.5;
  }
  map.polarity=1;axes[2]=0;axes[0]=axes[3]=-1;
  expect(sample(pad,map)).toEqual({gas:0,wheel:0,brake:0});
});

test('onboard poses clear the road and keep an orthonormal view at the steering limits',()=>{
  const roll=random(1010);
  for(const route of [0,1,2])for(const model of [0,1,2])for(const handling of [undefined,Ruin.DYNAMIC]){
    const g=create(route,model,2),c=g.cars[0];
    g.handling=handling;
    for(let i=0;i<64;i++){
      Object.assign(c,{s:g.end*roll(),x:i%2?-9:9,v:i%3?90:0,vx:roll()*70-35,lean:.17,pitch:-.13});
      for(const camera of ['bonnet','cockpit']){
        const aspect=i%2?320/568:2.4;
        const {eye,basis,f}=seat.position(g,aspect,camera,false,.03);
        const lift=eye[1]-Ruin.height(g.r,eye[2]);
        if(!(lift>=.99 && lift<1.6 && f>.6 && f<1.6 && eye.every(Number.isFinite)))throw Error(camera);
        for(const a of basis)for(const b of basis){
          const product=a.reduce((n,x,j)=>n+x*b[j],0);
          if(!(Math.abs(product-Number(a===b))<1e-10))throw Error('Invalid view');
        }
      }
    }
    const still=seat.position(g,1.5,'cockpit',true,0);
    c.v=0;c.vx=0;c.lean=0;c.pitch=0;
    expect(seat.position(g,1.5,'cockpit',true,0)).toEqual(still);
    expect(still.basis[0][1]).toBe(0);
  }
});

test('the near pass reuses geometry, rotates the wheel and leaves the car and its record alone',()=>{
  for(const [model,spec] of garage.entries()){
    const g=create(0,model),c=g.cars[0],store=new Map(),labels=[],draws=[];
    const ctx={canvas:{width:960,height:540},clearRect(){},save(){},restore(){},scale(){},translate(){},
      fillRect(){},fillText(t){labels.push(t);}};
    const renderer={begin(cam,route,clock,near){expect(near).toBe(true);expect(cam.basis).toEqual(axes());},
      draw(...args){draws.push(args);}};
    const memo=(k,fn)=>{if(!store.has(k))store.set(k,fn());return store.get(k);};
    const coach=Ruin.coachwork(renderer,memo);
    coach.apply(model,Ruin.livery(model,'1000'));
    Object.assign(c,{steer:1,v:60,hp:spec.hp*.3});
    const before=JSON.stringify(g);
    const draw=()=>seat.interior(renderer,ctx,g,coach,memo,true,{motor:{gear:5,rate:4},hudScale:100});
    draw();
    expect(JSON.stringify(g)).toBe(before);
    expect(labels).toContain(216);
    expect(labels).toContain(5);
    expect(labels).toContain('ARMOUR !');
    expect(draws.length).toBe(4);
    for(const [mesh] of draws){
      expect(mesh.length).toBeGreaterThan(30);
      expect(mesh.length%30).toBe(0);
      expect(mesh.every(Number.isFinite)).toBe(true);
    }
    c.steer=-1;draw();
    for(let i=0;i<4;i++)expect(draws[i][0]).toBe(draws[i+4][0]);
    expect(draws[3][2][0][1]).toBe(-draws[7][2][0][1]);
    expect(draws[3][2][0][1]).toBeLessThan(0);
  }
});

test('an evicted rear mesh cannot leave detached attributes enabled for the next sky triangle',()=>{
  const enabled=new Set(),bindings=new Map(),calls=[];
  let bound;
  const gl=new Proxy({
    getShaderParameter:()=>true,getProgramParameter:()=>true,
    getAttribLocation:(_,name)=>'ancm'.indexOf(name),
    createBuffer:()=>({}),
    bindBuffer:(_,buffer)=>bound=buffer,
    enableVertexAttribArray:i=>enabled.add(i),
    disableVertexAttribArray:i=>enabled.delete(i),
    vertexAttribPointer:i=>bindings.set(i,bound),
    deleteBuffer:buffer=>{for(const [i,b] of bindings)if(b===buffer)bindings.delete(i);},
    drawArrays:()=>{
      for(const i of enabled)expect(bindings.has(i)).toBe(true);
      calls.push([...enabled]);
    }
  },{get:(t,k)=>t[k]??(()=>{})});
  const renderer=Ruin.renderer({getContext:()=>gl,width:640,height:360});
  const camera={eye:[0,0,0],basis:axes(),f:1.6,aspect:16/9};
  const data=new Float32Array(30);
  renderer.begin(camera,0,0,false,undefined,undefined,null,{x:200,y:4,w:240,h:60});
  renderer.draw(data);
  renderer.release(data);
  renderer.begin(camera,0,0);
  renderer.draw(data);
  expect(calls).toEqual([[0],[0,1,2,3],[0],[0,1,2,3]]);
});
