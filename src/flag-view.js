// Road furniture uses the same (x,s) bounds as the timed course. The axis
// along the road is sheared to follow the ribbon, even on the bridge crests.
(() => {
  'use strict';
  const {mesh,axes,clamp,tangent,slope,body,wheel}=Ruin;
  const white=0xfffbdf,dark=0x111627,orange=0xff3916,yellow=0xffc319;
  function pennant(side,phase,low){
    const {box,quad,tube,finish}=mesh();
    box(0,.095,0,.76,.19,.76,dark);
    box(0,.225,0,.54,.13,.54,yellow,3);
    tube([0,.25,0],[0,4.9,0],.089,white,3,6);
    for(const y of [.46,1.25,2.04,2.83,4.81]){
      tube([0,y-.18,0],[0,y+.18,0],.1,orange,3,6);
    }
    tube([0,4.91,0],[0,5.06,0],.14,yellow,3,6);
    // Folded triangular silk. The bright inset points into the opening.
    const n=low?4:8;
    const wave=u=>u*(.29*Math.sin(u*9+phase*Math.PI/4)+.14);
    // Interpolate in the same pleat as the cloth, including for the decals.
    const v=(u,y)=>{
      const a=Math.floor(u*n)/n;
      return [-side*(.075+u*2.42),3.94+y-.12*u,Ruin.mix(wave(a),wave(a+1/n),(u-a)*n)];
    };
    for(let i=0;i<n;i++){
      const u=i/n,w=(i+1)/n;
      const h=t=>.16+.78*Math.min(1,(1-t)*2);
      quad(v(u,-h(u)),v(u,h(u)),v(w,h(w)),v(w,-h(w)),orange,3);
    }
    // Stitch a contrasting chevron and a chequered hoist onto the front face.
    const mark=(u,y)=>{const p=v(u,y);p[2]-=.072;return p;};
    for(const d of [-1,1])for(let i=0;i<4;i++){
      const a=.36+i*.125,b=a+.125;
      const point=(x,y)=>mark(x,y*d);
      const h=x=>Math.min(.56,Math.max(0,(.86-x)*1.8));
      const l=x=>Math.max(0,(.67-x)*1.8);
      quad(point(a,h(a)),point(b,h(b)),point(b,l(b)),point(a,l(a)),white,3);
    }
    for(let i=0;i<2;i++)for(let j=0;j<6;j++){
      const a=i*.114,b=j*.312-.936;
      quad(mark(a,b),mark(a+.114,b),mark(a+.114,b+.312),mark(a,b+.312),(i+j)%2?dark:white,3);
    }
    return finish();
  }
  function ribbon(half){
    const {quad,box,finish}=mesh();
    box(0,.052,0,2*half,.018,.36,0xeaff62,3);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        const x=side*(half-.17);
        box(x,.05,-1.5-2.65*i,.205,.022,1.43,0xf2ff89,3);
      }
      const v=(x,z)=>[side*(half-x),.061,z];
      for(let j=0;j<3;j++){
        const a=.15+j*.13;
        quad(v(-.5-a,-a),v(-.5-a,a),v(.5+a,a),v(.5+a,-a),[.22,0,0],6);
      }
    }
    return finish();
  }
  function obstacle(kind,low){
    const {box,quad,tube,finish}=mesh(),wall=kind==='wall',w=wall?2.4:1.8;
    for(let i=0;i<3;i++){
      const a=w+.08*i,b=.63+.09*i;
      quad([-a,.037,-b],[-a,.037,b],[a,.037,b],[a,.037,-b],[.21,0,0],6);
    }
    if(wall){
      box(0,.53,0,4.8,1.06,1.2,0xccc7af);
      box(0,.62,-.61,4.75,.76,.036,dark);
      for(let i=-3;i<=3;i++){
        const p=(x,y)=>[i*.64+x+y*.41,.62+y,-.635];
        quad(p(-.17,-.37),p(-.17,.37),p(.17,.37),p(.17,-.37),yellow,3);
      }
      box(0,1.09,0,4.8,.105,1.2,orange,3);
      for(const x of [-2,0,2]){
        box(x,1.17,0,.44,.13,.31,dark);
        box(x,1.31,0,.31,.17,.24,0xff5412,3);
      }
    }else{
      for(const x of [-1.2,0,1.2]){
        const disc=(y,z,r,c,m=0)=>tube([x,y,0],[x,z,0],r,c,m,low?8:12);
        for(let j=0;j<4;j++){
          const y=.03+j*.329;
          disc(y,y+.32,low?.6:.594,j===1||j===2?(x===0?white:orange):dark,1);
          if(!low)disc(y+.138,y+.177,.6,0x181724);
        }
        disc(1.34,1.35,.348,0x050711);
        box(x,1.35,-.45,.16,.035,.2,yellow,3);
      }
    }
    return finish();
  }

  // Flatten the unarmed shell and four wheels into one depth-tested silhouette.
  function ghostMesh(model){
    const shell=body(model,0x55efff,true,'solo'),tyre=wheel(true);
    const data=new Float32Array(shell.length+tyre.length*4);
    data.set(shell);
    let at=shell.length;
    for(const side of [-1,1])for(const end of [-1,1]){
      data.set(tyre,at);
      for(let k=at;k<at+tyre.length;k+=10){
        data[k]=side*(data[k]+1.014);data[k+1]+=.428;data[k+2]+=1.46*end;
        data[k+3]*=side;
      }
      at+=tyre.length;
    }
    for(let k=0;k<data.length;k+=10){
      const band=data[k+9]===3,light=band?1:clamp(.18+.76*data[k+7]+.14*Math.abs(data[k+4]));
      data[k+6]=band?.85:.035;data[k+7]=.26+.74*light;data[k+8]=.54+.46*light;
      data[k+9]=17;
    }
    return data;
  }
  function drawCourse(g,renderer,world,memo,reduced,behind=false){
    const {trial:f,r}=g,s=g.cars[0].s,low=renderer.low;
    const roadAt=z=>[[1,0,0],[0,1,0],[tangent(r,z),slope(r,z),1]];
    for(let i=f.cursor;!behind && i<f.flags.length;i++){
      const gate=f.flags[i];
      if(gate.s-s>(low?189:286))break;
      const near=gate.s-s<87;
      const phase=near&&!reduced?Math.floor(Math.max(0,g.clock)*10)%8:0;
      for(const d of [-1,1]){
        const key=['flag',d,phase,!near||low].join('/');
        renderer.draw(memo(key,()=>pennant(d,phase,!near||low)),world(gate.x+d*gate.half,gate.s));
      }
      renderer.draw(memo('line/'+gate.half,()=>ribbon(gate.half)),world(gate.x,gate.s),roadAt(gate.s));
    }
    for(const o of f.obstacles){
      const gap=behind?s-o.s:o.s-s;
      if(gap< -4 || gap>(low?172:230))continue;
      const t=o.hit===undefined?0:(g.clock-o.hit)*3;
      if(t>=1 || (o.hit!==undefined&&reduced))continue;
      const lod=low||gap>72;
      const geom=memo('trial/'+o.kind+'/'+lod,()=>obstacle(o.kind,lod));
      const at=t?world(o.x-t*o.side*5,o.s+t*4,3.3*t*(1-t)):world(o.x,o.s);
      renderer.draw(geom,at,t?axes(t*o.side,t,-t*o.side*.6):roadAt(o.s));
    }
  }
  function drawGhost(g,renderer,world,memo){
    const {ghost,hideGhost}=g.trial,p=g.cars[0];
    if(!ghost||hideGhost)return;
    const {s,x,yaw}=ghost,gap=s-p.s;
    if(gap< -2 || gap>142 || Math.hypot(gap,x-p.x)<1.45)return;
    const angle=Math.atan(tangent(g.r,s))+yaw;
    const basis=axes(angle,Math.atan(slope(g.r,s)*Math.cos(angle)));
    renderer.draw(memo('trace/'+g.model,()=>ghostMesh(g.model)),world(x,s,.026),basis);
  }
  Ruin.flagView={drawCourse,drawGhost,pennant,ribbon,obstacle,ghostMesh};
})();
