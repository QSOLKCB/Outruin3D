// Structural geometry shares the simulation's exact bay sizes and column footprints.
(() => {
  'use strict';
  const {forge,axes}=Ruin;
  const wall=0x394965,trim=0x101829,rib=0x536883,metal=0x83909e;
  const cool=0x91efff,yellow=0xffb82a,green=0xbcff42;
  // Each obstacle casts a convex shadow in plan view. Test all corners
  // against the SAME full-height blocker so a gap never hides a driver.
  function obscured(r,x,z,halfWidth,halfDepth=halfWidth) {
    const {p}=r;
    return r.boxes.some(b=>{
      if(Math.abs(b.x-x)<=b.w/2+halfWidth && Math.abs(b.z-z)<=b.d/2+halfDepth)return false;
      const one={boxes:[b]};
      for(const dx of [-halfWidth,halfWidth]){
        for(const dz of [-halfDepth,halfDepth]){
          if(Ruin.depot.clear(one,p,{x:x+dx,z:z+dz}))return false;
        }
      }
      return true;
    });
  }
  function buildDepot(r,low) {
    const {length,width,light}=r.map,W=width/2;
    const fans=[],lamps=[],pillars=[],chunks=[];
    const shell=forge(({box,quad})=>{
      quad([-W,0,0],[W,0,0],[W,0,length],[-W,0,length],0x333946,13);
      box(0,8.14,length/2,width,.27,length,trim,14);
      for(const s of [-1,1]){
        box(s*(W+.1),4,length/2,.2,8,length,wall,14);
        const z=s<0?0:length;
        box(0,4,z+s*.1,width,8,.2,wall,14);
        for(let x=-W+2;x<W;x+=4){
          box(x,4,z-s*.07,.36,8,.17,trim,14);
          box(x,4.8,z-s*.162,.16,4.4,.032,light,3);
        }
        for(let i=0;i<5;i++)box(0,5.6+i*.27,z-s*.05,width,.11,.155,rib,14);
        box(0,4,z-s*.15,width,.34,.24,trim,14);
        box(0,4,z-s*.28,width,.057,.03,light,3);
      }
      // Recessed extraction shutter, chevrons and illuminated threshold.
      box(0,2,length-.227,6,4,.28,trim,14);
      for(let k=0;k<17;k++)box(0,.119+.21*k,length-.397,5.4,.186,.088,rib,14);
      for(const s of [-1,1]){
        box(2.79*s,1.9,length-.398,.17,3.8,.185,green,3);
        box(2.49*s,.017,length-1.52,.096,.014,2.31,green,3);
        for(let j=0;j<3;j++){
          const y=1.4+j*.51,z=length-.452;
          quad([0,y,z],[s*.72,y-.34,z],[s*.72,y-.16,z],[0,y+.18,z],green,3);
        }
      }
      box(0,3.73,length-.39,5.67,.11,.247,green,3);
      box(0,.021,length-2.7,5,.018,.1,green,3);
    });
    const rotor=forge(({quad,tube})=>{
      tube([0,0,-.18],[0,0,.16],.31,rib,12);
      tube([0,0,.157],[0,0,.18],.18,light,3);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const v=(d,t,z)=>[d*Math.cos(a+t),d*Math.sin(a+t),z];
        quad(v(.27,0,.05),v(1.39,.11,.09),v(1.41,.62,-.08),v(.27,.55,-.08),metal,12);
      }
    });
    for(let z=3;z<length;z+=6) {
      const data=forge(({box,tube,quad})=>{
        const part=(x,y,d,w,h,l,c=trim)=>box(x,y,d,w,h,l,c,14);
        const lit=(x,y,d,w,h,l,c=light)=>box(x,y,d,w,h,l,c,3);
        // Roof crossbeams and suspended battery of inspection lights.
        part(0,7.52,z+2.7,width,.92,.43);
        part(0,7,z+2.7,width,.104,.63,rib);
        for(let x=-W+1;x<=W-2;x+=3){
          if(!low)tube([x,7.06,z+2.42],[x+1.5,7.89,z+2.42],.086,rib,14,4);
        }
        for(let x=-8;x<=8;x+=8){
          part(x,7.58,z,5,.814,1.34,rib);
          part(x,7.12,z,4.71,.25,1.53);
          lit(x,6.98,z,4.18,.049,.94,cool);
          lamps.push([x,6.88,z]);
          for(const s of [-1,1]){
            part(x+s*2.25,7.29,z,.27,.427,6);
            lit(x+s*2.25,7.068,z,.105,.059,5.44);
          }
        }
        for(const s of [-1,1]) {
          // Service walkways and pipes above the running surface.
          part(s*(W-1),4.66,z,2,.36,6,rib);
          part(s*(W-2),4.66,z,.26,.56,6);
          lit(s*(W-2.14),4.59,z,.043,.075,5.84);
          for(let k=0;k<3;k++)part(s*(W-1.98),5.34,z+k*2-2,.08,1.28,.08,metal);
          for(const y of [5.41,5.95])part(s*(W-1.98),y,z,.074,.072,6,y===5.95?yellow:metal);
          for(let j=0;j<(low?1:3);j++){
            const x=s*(W-.61-j*.41);
            tube([x,6.77,z-3],[x,6.77,z+3],.18,j===1?light:rib,12,7);
          }
          part(s*(W-.079),2.24,z,.132,4.26,5.74);
          lit(s*(W-.21),.35,z,.074,.113,5.61);
          for(let j=-1;j<=1;j+=2){
            part(s*(W-.122),2.19,z+j*2.63,.277,4.42,.32,rib);
            lit(s*(W-.271),2.49,z+j*2.63,.04,2.69,.083);
          }
          if(r.route===0) {
            for(let k=-3;k<=3;k++){
              part(s*(W-.176),2.29,z+.63*k,.151,3.6,.552,rib);
              lit(s*(W-.261),2.28,z+.63*k,.021,3.17,.243,k%2?light:yellow);
            }
            for(let j=0;j<6;j++)part(s*(W-.277),.99+j*.53,z,.074,.139,4.66);
          } else if(r.route===1) {
            fans.push([s*(W-.158),2.28,z]);
            for(let i=0;i<16;i++) {
              const a=i*Math.PI/8,b=a+Math.PI/8;
              const v=(t,d)=>[s*(W-.27),2.28+d*Math.cos(t),z+d*Math.sin(t)];
              quad(v(a,1.47),v(b,1.47),v(b,1.57),v(a,1.57),light,3);
            }
          }else{
            for(let i=-2;i<=2;i++){
              part(s*(W-.148),2.1,z+i*.913,.19,3.9,.779,wall);
              for(let j=0;j<9;j++){
                part(s*(W-.243),.68+j*.37,z+i*.913,.072,.28,.651);
                lit(s*(W-.284),.68+j*.37,z+i*.913+.14,.03,.058,.203,(j+i)%3?light:cool);
              }
            }
          }
          // Lane paint and recessed drains.
          lit(s*1.45,.009,z,.071,.009,5.73,0xb69355);
          for(let j=0;j<3;j++){
            part(s*2.25,.009,z-2+j*2,.442,.012,1.965);
            lit(s*2.25,.017,z-2+j*2,.08,.008,1.58);
          }
          for(let i=1;i<=3;i++)lit(s*(W-3.6),.012,z-4+i*2,.098,.012,1.34,cool);
          if(low)continue;
          for(let j=0;j<7;j++)part(s*2.25,.017,z-2.61+j*.851,.46,.01,.11,rib);
          for(let i=0;i<2;i++){
            const a=z-1+i*.48;
            quad([0,.016,a],[.47*s,.016,a-.34],[.47*s,.016,a-.16],[0,.016,a+.18],0xd2cbb2,14);
          }
        }
      });
      chunks.push({z,data});
    }
    // Build one reusable scene batch per obstacle. The floor skirt fakes contact AO.
    r.boxes.forEach(({x,z,w,d},index)=>{
      const data=forge(({box,quad,tube})=>{
        const block=(u,y,v,a,b,c,col=trim)=>box(u,y,v,a,b,c,col,14);
        const led=(u,y,v,a,b,c,col=light)=>box(u,y,v,a,b,c,col,3);
        for(let i=4;i>0;i--){
          const a=w*.5+i*.144,b=d*.5+i*.144;
          quad([-a,.021, -b],[a,.021,-b],[a,.021,b],[-a,.021,b],[.129,0,0],6);
        }
        block(0,4,0,w,8,d,wall);
        for(const y of [.19,3.9,6.95])block(0,y,0,w+.219,.333,d+.219);
        for(const y of [.405,3.665])led(0,y,0,w+.053,.073,d+.053,y<1?cool:light);
        for(const s of [-1,1]){
          const f=s*(d/2+.026);
          block(0,2.18,f,w-.363,2.69,.064);
          block(0,2.68,f+.05*s,w-.494,1.374,.054,rib);
          for(let j=0;j<6;j++)block(0,1.033+.112*j,f+s*.047,w-.637,.051,.09,metal);
          for(const t of [-1,1]){
            block(t*(w/2-.133),2.18,f,.172,3.51,.24,rib);
            led(t*(w/2-.133),2.243,f+.131*s,.054,1.67,.042);
            if(!low)tube([t*(w*.5-.259),4.05,f],[t*(w*.5-.259),7,f],.089,metal,12,6);
          }
          block(s*w*.5,2.03,0,.144,3.17,d*.697);
          for(let j=0;j<3;j++)led(s*(w*.5+.074),2.11+j*.12,0,.013,.058,d*.46);
          for(let j=0;j<5;j++){
            const u=-.5+j*.225,y=.52;
            const v=(a,h)=>[u+a,y+h,f+.069*s];
            quad(v(0,0),v(.13,0),v(.274,.26),v(.144,.26),yellow,3);
          }
          // Seven-segment service numbers are real geometry on the panel.
          for(let j=0;j<2;j++){
            const digit=+(index+1).toString().padStart(2,'0')[j],u=(j-.5)*.48;
            const segments=[63,6,91,79,102,109,125,7,127,111][digit];
            for(const [k,[a,b]] of [[0,1],[1,.5],[1,-.5],[0,-1],[-1,-.5],[-1,.5],[0,0]].entries()){
              if(segments&(1<<k))led((u+a*.16)*-s,2.68+b*.34,f+.09*s,a?.069:.307,a?.3:.069,.023,0xe7f6f9);
            }
          }
        }
      });
      pillars.push({data,x,z,w,d,radius:Math.hypot(w,d)*.5+.69});
    });
    return function render(renderer,t,visible,raid) {
      renderer.draw(shell);
      for(const c of chunks)if(visible(0,c.z,W+4))renderer.draw(c.data);
      for(const p of pillars){
        if(visible(p.x,p.z,p.radius) && !obscured(raid,p.x,p.z,p.w/2+.6,p.d/2+.6))
          renderer.draw(p.data,[p.x,0,p.z]);
      }
      for(const pos of fans)if(visible(pos[0],pos[2],2))renderer.draw(rotor,pos,axes(-Math.sign(pos[0])*Math.PI/2,0,t*1.37));
      return lamps;
    };
  }
  Object.assign(Ruin,{buildDepot,obscured});
})();
