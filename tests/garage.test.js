import {expect,test} from 'bun:test';
import '../src/race.js';
import '../src/render.js';
import '../src/car.js';
import '../src/garage.js';

const {garage,livery,body,wheel,cabin,coachwork}=Ruin;

test('per-car defaults reject partial, malformed and out-of-range preferences',()=>{
  for(const [model,spec] of garage.entries()){
    const stock={colour:0,paint:spec.paint,finish:0,stripe:0,wheel:model};
    for(const code of [null,undefined,1222,{},['0001'],'','00','00000','123x','8001','7300','0131','2223',' 2212'])
      expect(livery(model,code)).toEqual(stock);
    const set=new Set();
    for(let i=0;i<8;i++)for(let f=0;f<3;f++)for(let s=0;s<3;s++)for(let w=0;w<3;w++){
      const look=livery(model,[i,f,s,w].join(''));
      expect([look.colour,look.finish,look.stripe,look.wheel]).toEqual([i,f,s,w]);
      set.add([look.paint,look.finish,look.stripe,look.wheel].join('/'));
    }
    expect(set.size).toBe(216);
  }
});

test('finish tags, roof cutaways and rims use finite, repeatable geometry',()=>{
  const designs=new Set();
  for(const [model,spec] of garage.entries()){
    const tyre=wheel(false,model);
    designs.add(Bun.hash(new Uint8Array(tyre.buffer)));
    expect(tyre).toEqual(wheel(false,model));
    expect(tyre.length).toBeGreaterThan(wheel(true).length);
    let radius=0;
    for(let i=0;i<tyre.length;i+=10)radius=Math.max(radius,Math.hypot(tyre[i+1],tyre[i+2]));
    expect(radius).toBeCloseTo(.426,5);
    const interior=cabin(model,spec.paint);
    expect(interior).toEqual(cabin(model,spec.paint));
    for(let finish=0;finish<3;finish++){
      const look=livery(model,'5'+finish+'12');
      const closed=body(model,look.paint,false,'solo',look);
      const open=body(model,look.paint,false,'solo',look,true);
      expect(open.length).toBeLessThan(closed.length);
      for(const data of [tyre,interior,closed,open]){
        expect(data.length%30).toBe(0);
        expect(data.every(Number.isFinite)).toBe(true);
      }
      const tags=new Set();
      for(let i=9;i<closed.length;i+=10)tags.add(closed[i]);
      expect(tags.has(1.125+.125*finish)).toBe(true);
    }
  }
  expect(designs.size).toBe(3);
});

test('one draft and two road trims per chassis, shared wheels and no race mutations',()=>{
  const cache=new Map(),live=new Set(),released=[],calls=[];
  const renderer={
    begin(){calls.length=0;},
    draw(data){live.add(data);calls.push(data);},
    release(data){live.delete(data);released.push(data);}
  };
  const coach=coachwork(renderer,(key,build)=>{
    if(!cache.has(key))cache.set(key,build());
    return cache.get(key);
  });
  const game=Ruin.create(),before=JSON.stringify(game),specs=JSON.stringify(garage);
  const state={model:0,look:livery(0),angle:0,open:false,armed:false};
  coach.apply(0,state.look);
  const armed=coach.shell(0,'race'),solo=coach.shell(0,'solo');
  coach.preview(1,state);
  const front=calls.slice();
  expect(front.length).toBe(7);
  state.angle=1;
  coach.preview(1,state);
  expect(calls.every((data,i)=>data===front[i])).toBe(true);
  state.look=livery(0,'0001');
  coach.preview(1,state);
  expect(calls[2]).toBe(front[2]);
  expect(calls[3]).not.toBe(front[3]);
  expect(released).toHaveLength(0);
  for(let i=0;i<24;i++){
    state.look=livery(0,[i%8,1,2,i%3].join(''));
    state.open=!!(i%2);
    coach.preview(1.5,state);
    // The stage, contact and up to three rims are all shared.
    expect(live.size).toBeLessThanOrEqual(5+1+Number(state.open));
    expect(coach.shell(0,'race')).toBe(armed);
  }
  coach.discard();
  expect(live.size).toBe(5);
  coach.apply(0,state.look);
  expect(released.includes(armed)&&released.includes(solo)).toBe(true);
  expect(coach.shell(0,'solo')).not.toBe(solo);
  expect(coach.shell(0,'race')).toEqual(body(0,state.look.paint,false,'race',state.look));
  expect(JSON.stringify(game)).toBe(before);
  expect(JSON.stringify(garage)).toBe(specs);
});
