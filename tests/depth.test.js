import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/software.js';
import '../src/car.js';
import '../src/raid.js';
import '../src/armour.js';
import '../src/depot.js';
import '../src/flag-view.js';

// Observe the real renderer's draw ranges and depth state without a GPU.
// A mesh can contain both a translucent floor shadow and solid cover.
function recordDepth(){
  const buffers=new Map(),calls=[];
  let bound,writes=true;
  const gl=new Proxy({
    getShaderParameter:()=>true,getProgramParameter:()=>true,
    createBuffer:()=>({}),
    bindBuffer:(_,buffer)=>bound=buffer,
    bufferData:(_,data)=>buffers.set(bound,data),
    depthMask:enabled=>writes=enabled,
    drawArrays:(_,first,count)=>calls.push({data:buffers.get(bound),first,count,writes})
  },{get:(target,key)=>target[key]??(()=>{})});
  const renderer=Ruin.renderer({getContext:()=>gl});
  return data=>{
    calls.length=0;
    renderer.draw(data);
    let next=0;
    for(const call of calls){
      expect(call.data).toBe(data);
      expect(call.first).toBe(next);
      expect(call.count%3).toBe(0);
      next+=call.count;
      for(let v=call.first;v<next;v+=3){
        const mat=data[v*10+9];
        if(call.writes!==(mat!==6))throw Error('Wrong depth mask for material '+mat+' at vertex '+v);
      }
    }
    expect(next).toBe(data.length/10);
    expect(writes).toBe(true);
  };
}

function columns(low){
  const meshes=[];
  for(let route=0;route<3;route++){
    const r=Ruin.depot.createRaid(route);
    const hall=Ruin.buildDepot(r,low);
    // Disable occlusion only for this enumeration so no distant bay is skipped.
    const start=meshes.length;
    hall({draw(data,pos){
      if(pos?.[1]!==0)return;
      const index=r.boxes.findIndex(b=>b.x===pos[0] && b.z===pos[2]);
      meshes.push({route,data,number:index+1,depth:r.boxes[index].d});
    }},0,()=>true,{p:r.p,boxes:[]});
    expect(meshes.length-start).toBe(r.boxes.length);
  }
  return meshes;
}

test('all depot columns write depth behind their contact shadows, including cached draws',()=>{
  const check=recordDepth();
  for(const {data} of columns(false)){
    check(data);
    check(data);
  }
});

test('the near panel reads the same two digits from either approach to every bay',()=>{
  const width=128,height=100;
  let pixels;
  const ctx={createImageData:()=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData:image=>pixels=image.data};
  const pass=Ruin.software({width,height,getContext:()=>ctx});
  // Read the seven strokes clockwise from the top, then the centre.
  // The camera is one metre from the lettering at 100 pixels per metre.
  const digits=['1111110','0110000','1101101','1111001','0110011',
                '1011011','1011111','1110000','1111111','1111011'];
  const read=x=>{
    const lit=(u,v)=>pixels[4*((50+v)*width+x+u)]>200?'1':'0';
    return digits.indexOf(lit(0,-34)+lit(16,-17)+lit(16,17)+lit(0,34)+
                          lit(-16,17)+lit(-16,-17)+lit(0,0));
  };
  for(const {route,data,number,depth} of columns(true)){
    for(const side of [-1,1]){
      const eye=[0,2.68,side*(depth/2+1.1275)];
      pass.begin({eye,basis:Ruin.axes(side<0?0:Math.PI),f:2,aspect:width/height},route+3,0);
      pass.draw(data);
      pass.end();
      expect([read(40),read(88)]).toEqual([Math.floor(number/10),number%10]);
    }
  }
});

test('Flag Run barriers and tyre stacks occlude, standalone car shadows stay depth read-only',()=>{
  const check=recordDepth();
  for(const night of [false,true])check(Ruin.contact(night));
  for(const low of [false,true]){
    for(const kind of ['wall','tyres'])check(Ruin.flagView.obstacle(kind,low));
  }
});
