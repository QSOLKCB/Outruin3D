import {test,expect} from 'bun:test';
import '../src/race.js';
import '../src/rally.js';
import '../src/drift.js';
import '../src/courier.js';
import '../src/render.js';
import '../src/software.js';
import '../src/car.js';
import '../src/road.js';
import '../src/rally-view.js';
import '../src/drift-view.js';
import '../src/courier-view.js';

const {axes,centre,height,rally,rallyView,courier,drift,road,lampPose}=Ruin;

test('projected lamps and mist volumes share the chassis heading through a skid or stop',()=>{
  for(const route of [0,1,2])for(const game of [rally,courier]){
    const g=game.start(route),p=g.cars[0];
    for(const [s,v,vx] of [[0,0,0],[372,12,-8],[704,41,12],[1730,66,-4]]){
      Object.assign(p,{s,v,vx});
      const angle=Math.atan((centre(g.r,s+1)-centre(g.r,s-1))*.5)+.7*Math.atan2(vx,Math.max(17,v));
      const gradient=(height(g.r,s+1)-height(g.r,s-1))*.5;
      for(const high of g.rally?[false,true]:[false]){
        if(g.rally)g.rally.high=high;
        const {headlights:[x,z,mode,pitch],frame}=lampPose(g);
        expect(mode).toBe(g.rally?(high?3:2):1);
        expect(Math.atan2(x,z)).toBeCloseTo(angle,10);
        expect(pitch).toBeCloseTo(z*gradient,10);
        const f=frame[2];
        expect(f[0]*z-f[2]*x).toBeCloseTo(0,10);
        expect(f[1]/Math.hypot(f[0],f[2])).toBeCloseTo(pitch,10);
        const beam=Ruin.courierView.beams(high);
        let start=Infinity;
        for(let i=2;i<beam.length;i+=10)start=Math.min(start,beam[i]);
        expect(start*(high?1.68:1)).toBeCloseTo(2.37,5);
      }
    }
  }
});

test('fog appears ahead of entry and clears at the exit without moving the call or changing the car',()=>{
  for(let route=0;route<3;route++)for(let level=0;level<3;level++){
    const g=rally.start(route,0,level),q=g.rally;
    for(const n of g.r.notes.filter(n=>n.fog)){
      const sample=s=>{
        g.cars[0].s=s;q.fog=rally.mist(g.r,s,level);
        const initial=JSON.stringify(g);
        const densities=rallyView.densities(g);
        expect(JSON.stringify(g)).toBe(initial);
        expect(densities[0]).toBe(q.fog);
        // Independent midpoint quadrature at 1 m intervals.
        for(const [i,len] of [40,80,160].entries()){
          let sum=0;
          for(let k=0;k<len;k++)sum+=rally.mist(g.r,s+k+.5,level);
          expect(Math.abs(sum/len-densities[i+1])).toBeLessThan(.022);
        }
        return densities;
      };
      const approach=sample(n.s-192);
      expect(approach[0]).toBe(0);
      expect(approach[3]).toBeGreaterThan(.4);
      expect(sample(n.s)[0]).toBe([.72,.87,1][level]);
      expect(sample(n.s+118)).toEqual([0,0,0,0]);
    }
  }
});

test('asphalt carries actual lateral positions and grades through drift, rally and sprint joins',()=>{
  for(let route=0;route<3;route++){
    for(const r of [Ruin.routes[route],drift.profile(route),rally.profile(route)]){
      const step=r.notes?4:6,env=r.notes?8+route:-1;
      for(const section of [-1,3,4,17]){
        const data=road(r,route,section,false,env);
        let count=0;
        for(let i=0;i<data.length;i+=30){
          if(data[i+9]!==4)continue;
          const a=data[i+2],b=a+step;
          if(Math.abs(data[i+4]-(centre(r,b)-centre(r,a))/step)>1e-6 ||
             Math.abs(data[i+5]-(height(r,b)-height(r,a))/step)>1e-6)throw Error('Wrong road frame');
          for(let k=i;k<i+30;k+=10){
            const lane=data[k]-centre(r,data[k+2]);
            if(Math.abs(lane-data[k+3])>1e-4 || Math.abs(Math.abs(lane)-(r.notes?5.55:10.6))>1e-4)
              throw Error('Wrong lane at '+data[k+2]);
          }
          count++;
        }
        expect(count).toBe(2*96/step);
      }
    }
  }
});

test('brakes brighten the projected tail and a signal changes only the indicating side',()=>{
  for(const low of [false,true]){
    const pool=(brake,signal)=>Ruin.rearPool(false,brake,false,signal,low);
    const dim=pool(false,0),bright=pool(true,0),turn=pool(false,1);
    let amber=0;
    for(let i=0;i<dim.length;i+=30){
      const x=dim[i]+dim[i+10]+dim[i+20];
      expect(dim[i+9]).toBe(21);
      expect(bright[i+6]).toBeGreaterThan(dim[i+6]);
      if(x>0 && turn[i+7]>dim[i+7])amber++;
      if(x<0)expect(turn.slice(i,i+30)).toEqual(dim.slice(i,i+30));
    }
    expect(amber).toBeGreaterThan(0);
  }
});

// Draw one unbroken strip in the real CPU rasteriser. At fixed depth a
// triangle-centre approximation cannot put two peaks inside one triangle.
test('software lighting resolves two warm beams, changes with steering and clears on the next pass',()=>{
  let image;
  const ctx={createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    putImageData:value=>image=value};
  const renderer=Ruin.software({width:320,height:180,getContext:()=>ctx});
  const mesh=Ruin.mesh();
  mesh.asphalt([-10,0,1],[-10,0,50],-10,10,0x333333);
  const data=mesh.finish();
  function sample(yaw,mode){
    const cam={eye:[0,2,-4],basis:axes(),f:2};
    const lights=mode?{index:8,headlights:[Math.sin(yaw),Math.cos(yaw),mode,0],bank:[0,0,0,0]}:null;
    renderer.begin(cam,0,0,false,undefined,[0,0,0,0],lights);
    renderer.draw(data);renderer.end();
    const at=x=>image.data.slice((130*320+x)*4,(130*320+x)*4+3);
    return [at(140),at(160),at(180)];
  }
  const day=sample(0,0),[left,middle,right]=sample(0,2);
  expect(left[0]).toBeGreaterThan(middle[0]+15);
  expect(right[0]).toBeGreaterThan(middle[0]+15);
  expect(right[0]).toBeGreaterThan(right[2]);
  expect(sample(.37,2)[0][0]).toBeLessThan(left[0]);
  expect(sample(0,0)).toEqual(day);
});
