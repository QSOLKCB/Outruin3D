// CPU path for machines without WebGL. Same meshes, camera, depth test and
// gameplay. Trade procedural materials and distant chunks for a smaller buffer.
Ruin.software = canvas => {
  'use strict';
  const {axes,palettes,rgb,unit,sub,clamp}=Ruin;
  const ctx=canvas.getContext('2d',{alpha:false});
  const identity=axes(),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  let image,pixels,z,w,h,f,eye,view,fog,sun,night,origin,midnight,lamps,car,mist,high;
  const pack=(r,g,b)=>0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
  function begin(cam,route,time,foreground=false,flare,vehicle,patrol=null,rect=null) {
    origin=rect;midnight=!!patrol?.headlights;
    lamps=patrol?.headlights?.[2]>1?patrol.headlights:null;
    car=vehicle;mist=patrol?.fog||0;high=lamps?.[2]===3;
    w=rect?.w??canvas.width;h=rect?.h??canvas.height;f=cam.f*h/2;eye=cam.eye;view=cam.basis;
    if(!image || image.width!==w || image.height!==h) {
      image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);
      z=new Float32Array(w*h);
    }
    z.fill(0);
    const p=palettes[patrol?6+patrol.index:route],sky=rgb(p[0]);fog=rgb(p[1]);sun=unit(p[3]);night=p[4];
    if(foreground)return;
    for(let i=0;i<h;i++) {
      const k=clamp(.13+(h*.5-i)/f*1.8)*(1-.6*mist);
      const col=fog.map((c,j)=>255*(c*(1-k)+sky[j]*k));
      pixels.fill(pack(...col),i*w,(i+1)*w);
    }
  }
  function raster(x0,y0,z0,x1,y1,z1,x2,y2,z2,color,alpha) {
    z0=1/z0;z1=1/z1;z2=1/z2;
    x0=x0*f*z0+w*.5;x1=x1*f*z1+w*.5;x2=x2*f*z2+w*.5;
    y0=h*.5-y0*f*z0;y1=h*.5-y1*f*z1;y2=h*.5-y2*f*z2;
    if(Math.max(x0,x1,x2)<0 || Math.min(x0,x1,x2)>w || Math.max(y0,y1,y2)<0 || Math.min(y0,y1,y2)>h)return;
    // Tiny, distant bevels often cover no pixel centre.
    if(Math.ceil(Math.min(y0,y1,y2)-.5)>=Math.ceil(Math.max(y0,y1,y2)-.5) ||
       Math.ceil(Math.min(x0,x1,x2)-.5)>Math.floor(Math.max(x0,x1,x2)-.5))return;
    if(y1<y0){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0];[z0,z1]=[z1,z0];}
    if(y2<y1){[x2,x1]=[x1,x2];[y2,y1]=[y1,y2];[z2,z1]=[z1,z2];}
    if(y1<y0){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0];[z0,z1]=[z1,z0];}
    const lo=Math.max(0,Math.ceil(y0-.5)),hi=Math.min(h,Math.ceil(y2-.5));
    for(let i=lo;i<hi;i++) {
      const y=i+.5,l=(y-y0)/(y2-y0),u=y<y1?(y-y0)/(y1-y0):(y-y2)/(y1-y2);
      let a=x0+(x2-x0)*l,b=y<y1?x0+(x1-x0)*u:x2+(x1-x2)*u;
      let c=z0+(z2-z0)*l,d=y<y1?z0+(z1-z0)*u:z2+(z1-z2)*u;
      if(a>b){[a,b]=[b,a];[c,d]=[d,c];}
      const left=Math.max(0,Math.ceil(a-.5)),right=Math.min(w,Math.ceil(b-.5));
      const delta=(d-c)/(b-a);
      let depth=c+delta*(left+.5-a);
      for(let j=i*w+left,end=i*w+right;j<end;j++,depth+=delta) {
        if(alpha>1){
          // Screen-door transparency for the replay. Hidden faces use the same
          // pixel mask, so multiple layers cannot fill in the transparent rows.
          if(depth>z[j] && ((j-i*w+i)&1)){
            z[j]=depth;pixels[j]=color;
          }
          continue;
        }
        if(alpha===1?depth<=z[j]:depth<z[j]-1e-6)continue;
        if(alpha<0){
          // Translucent light shells share the opaque depth buffer read-only.
          const q=pixels[j],v=1+alpha;
          pixels[j]=pack((q&255)*v-200*alpha,((q>>8)&255)*v-232*alpha,((q>>16)&255)*v-255*alpha);
          continue;
        }
        z[j]=depth;
        if(alpha===1)pixels[j]=color;
        else {
          const q=pixels[j];
          pixels[j]=pack((q&255)*alpha,((q>>8)&255)*alpha,((q>>16)&255)*alpha);
        }
      }
    }
  }
  // Clip triangles that straddle the eye before projecting them.
  function clip(p,col,alpha) {
    const points=[];
    for(let i=0;i<9;i+=3) {
      const j=(i+3)%9,a=p[i+2],b=p[j+2];
      if(a>=.15)points.push([p[i],p[i+1],a]);
      if((a>=.15)!==(b>=.15)){
        const t=(.15-a)/(b-a);
        points.push([p[i]+(p[j]-p[i])*t,p[i+1]+(p[j+1]-p[i+1])*t,.15]);
      }
    }
    for(let i=2;i<points.length;i++)raster(...points[0],...points[i-1],...points[i],col,alpha);
  }
  function draw(data,pos=[0,0,0],basis=identity,flash=0) {
    const p=new Float64Array(9),offset=sub(pos,eye);
    const matrix=view.map(axis=>basis.map(b=>dot(axis,b)).concat(dot(offset,axis)));
    const light=basis.map(b=>dot(b,sun)),vertical=basis.map(b=>b[1]);
    const [right,upAxis,front]=matrix;
    for(let i=0;i<data.length;i+=30) {
      for(let j=0;j<3;j++) {
        const k=i+j*10,a=data[k],b=data[k+1],c=data[k+2];
        p[j*3]=right[0]*a+right[1]*b+right[2]*c+right[3];
        p[j*3+1]=upAxis[0]*a+upAxis[1]*b+upAxis[2]*c+upAxis[3];
        p[j*3+2]=front[0]*a+front[1]*b+front[2]*c+front[3];
      }
      if(Math.max(p[2],p[5],p[8])<=.15)continue;
      const mat=data[i+9],x=data[i+3],y=data[i+4],k=data[i+5];
      const side=matrix[2][0]*x+matrix[2][1]*y+matrix[2][2]*k>0?-1:1;
      const diff=Math.max(0,side*(x*light[0]+y*light[1]+k*light[2]));
      const up=side*(x*vertical[0]+y*vertical[1]+k*vertical[2]);
      const shade=mat===12?.65+.21*up+.41*diff:mat===3||mat===4||mat===8||mat===11?1:(.57+.26*up+.65*diff)*(1-night*.36);
      const distance=(p[2]+p[5]+p[8])/3;
      let haze=clamp(distance*.00228,0,.82);
      let beam=0;
      if(lamps){
        // World-space road chunks have identity transforms. Sample the
        // light cones at triangle centres rather than in the pixel loop.
        haze=1-Math.exp(-Math.max(0,distance-8)*(.007+mist*(high?.034:.02)));
        if(basis===identity && pos[2]===0){
          const ahead=(data[i+2]+data[i+12]+data[i+22])/3-car[2];
          const reach=high?142:76+(mat===20?mist*32:0);
          if(ahead>1 && ahead<reach){
            const side=(data[i]+data[i+10]+data[i+20])/3-car[0]-ahead*lamps[0];
            const up=(data[i+1]+data[i+11]+data[i+21])/3-car[1]-ahead*lamps[1];
            const spread=mat>=19?6.2+ahead*.19:2.6+ahead*(high?.18:.24);
            beam=Math.exp(-((side/spread)**2))*clamp(5-up)*
              clamp((reach-ahead)/(high?78:52));
          }
        }
      }
      const dim=midnight && (mat===0||mat===5||mat===7||mat===11)?.56:1;
      const lit=mat>=19?.2+3.6*beam:shade*dim+beam*(1.38+(high?.65*mist:0));
      const a=255*lit*(1-haze)*(1-flash),b=255*haze;
      const col=pack(data[i+6]*a+fog[0]*b+flash*255,data[i+7]*a+fog[1]*b+flash*80,data[i+8]*a+fog[2]*b);
      const alpha=mat===17?2:mat===16?-data[i+6]:mat===6?1-data[i+6]:1;
      if(Math.min(p[2],p[5],p[8])<.15)clip(p,col,alpha);
      else raster(p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],col,alpha);
    }
  }
  return {low:true,begin,draw,end:()=>ctx.putImageData(image,origin?.x??0,origin?.y??0)};
};
