// Lofted hard surfaces. A ring is [height, width, depth, fore/aft offset].
// For a receiver, the same numbers describe length, width, height and lift.
(() => {
  'use strict';
  const {mesh,add,mul,axes,sub,unit,cross}=Ruin;
  const rotate=(basis,p)=>add(add(mul(basis[0],p[0]),mul(basis[1],p[1])),mul(basis[2],p[2]));
  const compose=(outer,inner)=>inner.map(v=>rotate(outer,v));
  const point=(origin,basis,x,y,z)=>add(origin,rotate(basis,[x,y,z]));
  function forge(build) {
    const m=mesh();
    function loft(x,y,z,rings,colour,mat=12,alongZ=false,bevel=.26) {
      let last;
      for(const [v,w,h,d=0] of rings) {
        const a=w/2,b=h/2,c=Math.min(a,b)*bevel;
        const ring=[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]]
          .map(([i,j])=>alongZ?[x+i,y+j+d,z+v]:[x+i,y+v,z+j+d]);
        if(last)for(let k=0;k<8;k++){
          const n=(k+1)%8;
          m.quad(last[k],last[n],ring[n],ring[k],colour,mat);
        }
        if(!last || v===rings[rings.length-1][0])
          for(let k=1;k<7;k++)m.tri(ring[0],ring[k],ring[k+1],colour,mat);
        last=ring;
      }
    }
    function plate(x,y,z,w,h,l,colour,mat=12,c=.32) {
      loft(x,y,z,[[-l/2,w,h],[l/2,w,h]],colour,mat,true,c);
    }
    build({...m,plate,loft});
    return m.finish();
  }
  // Build a right-handed local frame whose vertical axis follows a limb.
  function limb(renderer,data,a,b,forward,length,flash) {
    const v=sub(b,a),up=unit(v),right=unit(cross(up,forward));
    renderer.draw(data,a,[right,mul(v,1/length),cross(right,up)],flash);
  }
  // Equal-length two-bone chain, with an explicit bend direction.
  function joint(a,b,pole,length) {
    const line=sub(b,a),d=Math.hypot(...line),n=unit(line);
    const bend=unit(cross(n,cross(pole,n)));
    return add(mul(add(a,b),.5),mul(bend,Math.sqrt(Math.max(.0001,length*length-d*d*.25))));
  }
  Object.assign(Ruin,{forge,point,rotate,compose,limb,joint});
})();
