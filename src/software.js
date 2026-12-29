// CPU path for machines without WebGL. Same meshes, camera, depth test and
// gameplay. Trade procedural materials and distant chunks for a smaller buffer.
Ruin.software = canvas => {
  'use strict';
  const {axes,palettes,rgb,unit,sub,clamp}=Ruin;
  const ctx=canvas.getContext('2d',{alpha:false});
  const identity=axes(),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  let image,pixels,z,w,h,f,eye,view,fog,sun,night,origin,lamps,car,bank,high,rally,arm,dock;
  let asphalt=false,dx,base,cr,cg,cb;
  const pack=(r,g,b)=>0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
  function begin(cam,route,time,foreground=false,flare,vehicle,patrol=null,rect=null) {
    origin=rect;lamps=patrol?.headlights;
    car=vehicle;bank=patrol?.bank;high=lamps?.[2]===3;rally=lamps?.[2]>1;
    arm=rally?0:route===2?9.38:lamps?8.46:0;
    dock=patrol?.dock;
    w=rect?.w??canvas.width;h=rect?.h??canvas.height;f=cam.f*h/2;eye=cam.eye;view=cam.basis;
    if(!image || image.width!==w || image.height!==h) {
      image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);
      z=new Float32Array(w*h);
    }
    z.fill(0);
    const p=palettes[patrol?6+patrol.index:route],sky=rgb(p[0]);fog=rgb(p[1]);sun=unit(p[3]);night=p[4];
    if(foreground)return;
    const cover=bank?Math.max(bank[0],bank[3]):0;
    for(let i=0;i<h;i++) {
      const k=clamp(.13+(h*.5-i)/f*1.8)*(1-.72*cover);
      const col=fog.map((c,j)=>255*(c*(1-k)+sky[j]*k));
      pixels.fill(pack(...col),i*w,(i+1)*w);
    }
    if(lamps){
      // Draw before the skyline so nearer mountains can hide the moon.
      const z=dot(sun,view[2]);
      if(z<.35)return;
      const cx=w*.5+dot(sun,view[0])*f/z,cy=h*.5-dot(sun,view[1])*f/z;
      const radius=f*.031/z,reach=radius*5;
      for(let y=Math.max(0,Math.floor(cy-reach));y<Math.min(h,cy+reach);y++){
        for(let x=Math.max(0,Math.floor(cx-reach));x<Math.min(w,cx+reach);x++){
          const d=((x-cx)**2+(y-cy)**2)/(radius*radius);
          const gain=(clamp(8-7*d)+.38*clamp(1-d/25)/(1+.44*d))*(1-.68*cover);
          const p=pixels[y*w+x];
          pixels[y*w+x]=pack((p&255)+212*gain,((p>>8)&255)+242*gain,((p>>16)&255)+255*gain);
        }
      }
    }
  }
  function density(z){
    if(!bank)return 0;
    const i=z<40?0:z<80?1:2;
    return bank[i]+(bank[i+1]-bank[i])*clamp((z-i*40)/(i===2?80:40));
  }
  // Reconstruct the actual asphalt sample from the reciprocal depth.
  // One triangle can cross both beams and the unlit strip between them.
  function roadPixel(x,y,depth){
    const d=1/depth;
    const X=eye[0]+(view[2][0]+view[0][0]*x+view[1][0]*y)*d;
    const Z=eye[2]+(view[2][2]+view[0][2]*x+view[1][2]*y)*d;
    let r=cr,g=cg,b=cb;
    let haze=clamp(d*.00228,0,.82),veil=0;
    if(arm){
      const lane=X-base-dx*Z;
      const edge=Math.abs(lane),gap=Z-24*Math.round(Z/24);
      const u=edge-arm,light=1/(1+.22*u*u+.11*gap*gap)+.29/(1+(edge-9)**2);
      r+=light*(lane<0?.48:.04);
      g+=light*(lane<0?(arm<9?.23:.04):.32);
      b+=light*(lane<0?(arm<9?.045:.19):.51);
      if(dock){
        const pool=1/(1+.12*(lane-dock.x)**2);
        const entry=pool/(1+.032*(Z-dock.s)**2),exit=pool/(1+.032*(Z-dock.end)**2);
        r+=.46*exit;g+=.41*entry+.19*exit;b+=.33*entry;
      }
    }
    if(lamps){
      const a=X-car[0],bZ=Z-car[2],ahead=a*lamps[0]+bZ*lamps[1];
      const side=Math.abs(a*lamps[1]-bZ*lamps[0]);
      const range=high?142:rally?76:84;
      if(ahead>2 && ahead<range){
        const offset=(side-.74-ahead*(high?.027:.064))/(.82+ahead*(high?.132:rally?.208:.151));
        const Y=eye[1]+(view[2][1]+view[0][1]*x+view[1][1]*y)*d;
        const cut=clamp((high?4.25:2.25)-Y+car[1]+ahead*lamps[3]);
        const gain=.42*clamp((ahead-2)/3)*clamp((range-ahead)/(range-(high?56:20)))*cut/(1+offset*offset)**2;
        r+=gain*(rally&&!high?1:.72);g+=gain*.86;b+=gain*(rally&&!high?.51:1);
      }
      if(rally){
        const mist=density(bZ);
        haze=1-Math.exp(-Math.max(0,d-8)*(.007+mist*(high?.030:.018)));
        if(ahead>3)veil=mist*clamp(1-side/(2+.31*ahead))*clamp((ahead-3)/25)*(high?.34:.07);
      }
    }
    const a=255*(1-haze),q=255*haze;
    return pack(r*a+(fog[0]+.37*veil)*q,g*a+(fog[1]+.46*veil)*q,b*a+(fog[2]+.54*veil)*q);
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
      if(asphalt){
        // Interpolate light over short spans, keeping the exact per-pixel
        // depth test at guardrails, kerbs, vehicle edges and the near clip.
        const v=(h*.5-y)/f;
        let x=left;
        while(x<right){
          const n=Math.min(8,right-x);
          const u=(x+.5-w*.5)/f;
          const start=roadPixel(u,v,depth);
          const end=n===1?start:roadPixel(u+(n-1)/f,v,depth+delta*(n-1));
          const t=1/Math.max(1,n-1);
          let r=start&255,g=(start>>8)&255,b=(start>>16)&255;
          const dr=((end&255)-r)*t,dg=(((end>>8)&255)-g)*t,db=(((end>>16)&255)-b)*t;
          for(let j=i*w+x,stop=j+n;j<stop;j++,depth+=delta,r+=dr,g+=dg,b+=db){
            if(depth>z[j]){z[j]=depth;pixels[j]=pack(r,g,b);}
          }
          x+=n;
        }
        continue;
      }
      for(let j=i*w+left,end=i*w+right;j<end;j++,depth+=delta) {
        if(alpha===3){
          if(depth>=z[j]-1e-6){
            const q=pixels[j];
            pixels[j]=pack((q&255)+(color&255),((q>>8)&255)+((color>>8)&255),((q>>16)&255)+((color>>16)&255));
          }
          continue;
        }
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
      asphalt=mat===4 && !!(lamps||arm);
      if(asphalt){
        dx=y;base=data[i]-x-dx*data[i+2];
        cr=data[i+6];cg=data[i+7];cb=data[i+8];
      }
      const side=matrix[2][0]*x+matrix[2][1]*y+matrix[2][2]*k>0?-1:1;
      const diff=Math.max(0,side*(x*light[0]+y*light[1]+k*light[2]));
      const up=side*(x*vertical[0]+y*vertical[1]+k*vertical[2]);
      const shade=mat===12?.65+.21*up+.41*diff:mat===3||mat===4||mat===8||mat===11?1:(.57+.26*up+.65*diff)*(1-night*.36);
      const distance=(p[2]+p[5]+p[8])/3;
      let haze=clamp(distance*.00228,0,.82);
      let beam=0;
      if(lamps && !asphalt && mat!==21){
        // Use the camera transform already computed above, including
        // vehicles with a non-identity model matrix.
        const u=(p[0]+p[3]+p[6])/3,v=(p[1]+p[4]+p[7])/3;
        const X=eye[0]-car[0]+u*view[0][0]+v*view[1][0]+distance*view[2][0];
        const Z=eye[2]-car[2]+u*view[0][2]+v*view[1][2]+distance*view[2][2];
        const ahead=X*lamps[0]+Z*lamps[1],mist=density(Z);
        if(rally)haze=1-Math.exp(-Math.max(0,distance-8)*(.007+mist*(high?.030:.018)));
        const reach=mat>=19?(high?168:98+(mat===20?mist*40:0)):high?142:rally?76:84;
        if(ahead>1 && ahead<reach && mat!==3 && mat!==6){
          const side=X*lamps[1]-Z*lamps[0];
          const up=eye[1]-car[1]+u*view[0][1]+v*view[1][1]+distance*view[2][1]-ahead*lamps[3];
          const spread=mat>=19?6.2+ahead*.19:2.6+ahead*(high?.18:.24);
          beam=Math.exp(-((side/spread)**2))*clamp(5-up)*clamp((reach-ahead)/(high?90:65));
        }
      }
      const dim=lamps && (mat===0||mat===5||mat===7||mat===11)?.56:1;
      const lit=mat===21?1:mat>=19?.2+3.6*beam:shade*dim+beam*1.05;
      if(mat===21)haze=0;
      const a=255*lit*(1-haze)*(1-flash),b=255*haze;
      let red=data[i+6]*a+fog[0]*b+flash*255,green=data[i+7]*a+fog[1]*b+flash*80,blue=data[i+8]*a+fog[2]*b;
      if(mat>1 && mat<1.5){
        const facing=Math.abs(front[0]*x+front[1]*y+front[2]*k);
        const edge=1-Math.min(1,facing);
        const sheen=(mat===1.25?8*edge:33*edge*edge+35*diff**8)*(1-night*.62)*(1-flash);
        red+=sheen;green+=sheen;blue+=sheen;
        if(mat===1.375){green+=52*edge;blue+=82*edge;}
      }
      const col=pack(red,green,blue);
      const alpha=mat===21?3:mat===17?2:mat===16?-data[i+6]:mat===6?1-data[i+6]:1;
      if(Math.min(p[2],p[5],p[8])<.15)clip(p,col,alpha);
      else raster(p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],col,alpha);
    }
  }
  return {low:true,begin,draw,end:()=>ctx.putImageData(image,origin?.x??0,origin?.y??0)};
};
