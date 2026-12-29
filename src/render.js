// A small flat-shaded mesh builder and an unindexed WebGL renderer.
// +Z goes down the road. Normals are two-sided, distances are metres.
(() => {
  'use strict';
  const {random,clamp}=Ruin;
  const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
  const mul=(a,v)=>a.map(x=>x*v);
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  function axes(yaw=0,pitch=0,roll=0) {
    const s=Math.sin(yaw),c=Math.cos(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
    const f=[s*q,p,c*q],x=[c,0,-s],y=[-p*s,q,-p*c];
    const a=Math.cos(roll),b=Math.sin(roll);
    return [add(mul(x,a),mul(y,b)),add(mul(y,a),mul(x,-b)),f];
  }
  // The shell, projected beam and mist volume turn through the same angle.
  // Suspension pitch and roll stay on the body to keep the cutoff steady.
  function carYaw(r,p){
    return Math.atan(Ruin.tangent(r,p.s))+.7*Math.atan2(p.vx,Math.max(17,p.v));
  }
  function lampPose(g){
    const p=g.cars[0],yaw=carYaw(g.r,p),grade=Ruin.slope(g.r,p.s)*Math.cos(yaw);
    const mode=g.rally?(g.rally.high?3:2):1;
    return {frame:axes(yaw,Math.atan(grade)),headlights:[Math.sin(yaw),Math.cos(yaw),mode,grade]};
  }
  function mesh() {
    const data=[];
    function tri(a,b,c,col,m=0) {
      const n=unit(cross(sub(b,a),sub(c,a))),v=typeof col==='number'?rgb(col):col;
      for(const p of [a,b,c]) data.push(...p,...n,...v,m);
    }
    function quad(a,b,c,d,col,m) {tri(a,b,c,col,m);tri(a,c,d,col,m);}
    // Asphalt is level across its width. Its three normal slots can carry
    // lateral position and the two chord slopes instead. Both renderers
    // then know the actual ribbon, even on a non-sinusoidal drift course.
    function asphalt(a,b,left,right,col){
      const c=[b[0]+right-left,b[1],b[2]],d=[a[0]+right-left,a[1],a[2]];
      const dz=b[2]-a[2],dx=(b[0]-a[0])/dz,dy=(b[1]-a[1])/dz,v=rgb(col);
      for(const p of [a,b,c,a,c,d])data.push(...p,p===a||p===b?left:right,dx,dy,...v,4);
    }
    function box(x,y,z,w,h,l,col,m=0) {
      const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,e=z-l/2,f=z+l/2;
      quad([a,c,e],[a,d,e],[b,d,e],[b,c,e],col,m);
      quad([a,c,f],[a,d,f],[b,d,f],[b,c,f],col,m);
      quad([a,c,e],[a,d,e],[a,d,f],[a,c,f],col,m);
      quad([b,c,e],[b,d,e],[b,d,f],[b,c,f],col,m);
      quad([a,d,e],[b,d,e],[b,d,f],[a,d,f],col,m);
      quad([a,c,e],[b,c,e],[b,c,f],[a,c,f],col,m);
    }
    function tube(a,b,r,col,m=0,n=8,r2=r) {
      const u=unit(sub(b,a)),v=unit(cross(u,Math.abs(u[1])>.9?[1,0,0]:[0,1,0])),w=cross(u,v);
      let p=v;
      for(let i=1;i<=n;i++) {
        const t=i*Math.PI*2/n,q=add(mul(v,Math.cos(t)),mul(w,Math.sin(t)));
        const A=add(a,mul(p,r)),B=add(a,mul(q,r)),C=add(b,mul(q,r2)),D=add(b,mul(p,r2));
        quad(A,B,C,D,col,m);
        tri(a,A,B,col,m);tri(b,C,D,col,m);
        p=q;
      }
    }
    return {tri,quad,asphalt,box,tube,finish:()=>new Float32Array(data)};
  }
  const vert=`
  attribute vec3 a,n,c;
  attribute float m;
  uniform vec3 eye,origin;
  uniform mat3 model,view;
  uniform vec2 scale;
  varying vec3 world,normal,colour,local;
  varying float mat;
  void main(){
    world=model*a+origin;
    vec3 p=(world-eye)*view;
    gl_Position=vec4(p.xy*scale,p.z*1.0002-.22,p.z);
    normal=model*n; colour=c; mat=m; local=a;
    if(m==4.){local=n;normal=vec3(0.,1.,-n.z);}
  }`;
  const common=`
  precision highp float;
  uniform vec3 eye,sun,fog,sky,tint;
  uniform vec4 headlights; // horizontal forward, mode (off, courier, low, high), grade
  uniform float night,time;
  uniform vec4 bank;
  float density(float z){
    return mix(mix(mix(bank.x,bank.y,clamp(z/40.,0.,1.)),bank.z,clamp(z/40.-1.,0.,1.)),
               bank.w,clamp(z/80.-1.,0.,1.));
  }
  uniform sampler2D grain;
  float noise(vec2 p){return texture2D(grain,p).r;}
  vec3 atmosphere(vec3 d){
    float h=max(d.y,0.);
    vec3 a=mix(fog,sky,1.-exp(-h*3.8));
    float s=max(0.,dot(d,sun));
    float halo=pow(s,8.)*.28+.71*pow(s,105.);
    return a+tint*(halo+1.8*smoothstep(.99925,.99955,s));
  }`;
  const skyVertex=`
  attribute vec2 a;
  uniform mat3 view;
  uniform vec2 scale;
  varying vec3 dir;
  void main(){dir=view*vec3(a/scale,1.);gl_Position=vec4(a,1.,1.);}`;
  const skyFrag=common+`
  varying vec3 dir;
  void main(){
    vec3 d=normalize(dir),col=atmosphere(d);
    vec2 uv=d.xz/(.07+max(.01,d.y))*vec2(.018,.033);
    uv.x+=time*.00023;
    float cloud=noise(uv)*.59+noise(uv*2.6)*.25+noise(uv*6.3)*.11+.05*noise(uv*13.4);
    col=mix(col,mix(fog*.70,vec3(1.,.99,.93),.75-night*.66),smoothstep(.49,.74,cloud)*smoothstep(.01,.23,d.y)*.48);
    // Angular noise disperses outwards from the sun, fading at the horizon.
    vec2 ray=vec2(d.x*sun.z-sun.x*d.z,d.y*sun.z-sun.y*d.z);
    float shaft=noise(vec2(atan(ray.y,ray.x+.00001)*.047+time*.0004,.52));
    col+=tint*shaft*pow(max(0.,dot(d,sun)),12.)*smoothstep(.0,.16,d.y)*.16;
    if(headlights.z>.5){
      // Fixed stars and a soft lunar corona in direction space.
      vec2 st=d.xy*310.;
      float seed=noise((floor(st)+.5)/256.);
      float star=1.-smoothstep(.01,.28,length(fract(st)-.5));
      col+=vec3(.71,.86,1.)*star*step(.955,seed)*smoothstep(.04,.22,d.y);
      float moon=length(d-sun);
      col+=vec3(.64,.83,1.)*(.75*(1.-smoothstep(.029,.032,moon))+.22*exp(-moon*11.));
      if(headlights.z>1.5)col=mix(col,fog,.83*max(bank.x,bank.w)*(1.-smoothstep(.0,.48,d.y)));
    }
    gl_FragColor=vec4(col,1.);
  }`;
  const frag=common+`
  varying vec3 world,normal,colour,local;
  varying float mat;
  uniform float flash;
  uniform vec4 flare,vehicle,spot,escort;
  uniform vec3 lampOrigin;
  uniform vec3 course;
  uniform vec2 beacons;
  uniform vec3 dock;
  void main(){
    vec3 delta=world-vehicle.xyz;
    float ahead=dot(delta.xz,headlights.xy);
    vec2 off=vec2(delta.x*headlights.y-delta.z*headlights.x,delta.y-ahead*headlights.w);
    float mist=density(delta.z);
    if(mat>20.5){
      // Tail light projected in the moving vehicle's frame. Ground grain
      // stays fixed to the road. Use a sharper core inside a longer streak.
      float grain=noise(world.xz*vec2(.48,.12));
      vec2 q=vec2(abs(local.x)-.72,-local.z-2.54);
      float u=q.x+.18*(grain-.5);
      float gain=.55*exp(-4.*u*u-1.33*q.y*q.y)
                +.65*exp(-19.*u*u-.49*q.y*q.y);
      gl_FragColor=vec4(colour*gain*(.45+grain),1.);
      return;
    }
    if(mat>18.5){
      // Retroreflective sheeting. Return peaks near the beam axis and falls
      // away in the fog. Keep a faint marker outside direct illumination.
      float z=max(.0,ahead),high=step(2.5,headlights.z);
      float side=off.x/(6.2+z*.19);
      float aim=exp(-side*side)*(.4+.6*(1.-smoothstep(2.,6.,abs(off.y))));
      // Extend only the arrow's dipped-beam return in fog.
      float guide=step(19.5,mat)*(1.-high)*mist;
      float lit=smoothstep(0.,2.,z)*aim*(1.-smoothstep(46.+high*24.+guide*20.,106.+high*62.+guide*32.,z));
      float haze=1.-exp(-length(eye-world)*(.005+mist*(.009+.010*high)));
      gl_FragColor=vec4(mix(colour*(.18+3.2*lit),fog,haze),1.);
      return;
    }
    if(mat>17.5){
      // Slipstream tint rises towards the two edges of the ribbon.
      gl_FragColor=vec4(colour,.085+.22*pow(min(1.,abs(local.x)),3.));
      return;
    }
    if(mat>16.5){
      float rim=1.-abs(dot(normalize(eye-world),normalize(normal)));
      float scan=step(2.,mod(gl_FragCoord.y,4.));
      gl_FragColor=vec4(colour+vec3(.38,.56,.62)*rim*rim,.46+.17*scan+.2*rim);
      return;
    }
    if(mat>15.5){
      float depth=headlights.z>.5?clamp((local.z-2.37)/28.,0.,1.):local.z;
      gl_FragColor=vec4(.83,.94,1.,colour.r*(1.72-.83*depth));
      return;
    }
    vec3 v=eye-world;
    float dist=length(v);
    v/=max(.001,dist);
    vec3 n=normalize(normal);
    if(dot(v,n)<0.) n=-n;
    vec3 ref=reflect(-v,n);
    float up=n.y*.5+.5,lit=max(0.,dot(n,sun)),glint=max(0.,dot(sun,ref));
    float rim=pow(1.-max(0.,dot(n,v)),3.);
    vec3 ambient=mix(vec3(.40,.31,.34),vec3(.75,.79,.87),up*up);
    vec3 sunlit=mix(vec3(1.,.83,.65),vec3(.71,.62,1.),night);
    vec3 light=ambient*(1.-night*.43)+sunlit*(.87-night*.40)*lit;
    vec3 col=colour*light;
    float alpha=1.;
    if(mat>.5 && mat<2.5){
      vec3 env=atmosphere(ref);
      env=mix(vec3(.09,.07,.075),env,smoothstep(-.1,.06,ref.y));
      float line=smoothstep(.30,.33,ref.y)*(1.-smoothstep(.33,.44,ref.y));
      if(mat<1.5) col=colour*(light*1.12+.20)+env*(.075+rim*.5+line*.15);
      else col=colour*.54+env*(.16+rim*.68+line*.22);
      // Layer a narrow clear coat and coloured rail reflections over the sky probe.
      float band=exp(-abs(ref.y+.08)*23.);
      vec3 neon=mix(vec3(1.,.048,.27),vec3(.03,.79,1.),smoothstep(-.1,.1,ref.x));
      col+=sunlit*(2.3*pow(glint,108.)+.21*pow(glint,12.));
      col+=mix(tint,neon,night)*(.09+.49*night)*band;
      col+=rim*(.13+night*.26)*mix(sky,neon,night);
      if(mat>1.06 && mat<1.45){
        // Cool and warm strips in the reflected hemisphere. Broaden the
        // highlight on satin and shift the edge colour on pearl.
        vec3 panel=mix(vec3(1.,.76,.48),vec3(.56,.84,1.),smoothstep(-.2,.2,ref.x));
        float edge=abs(ref.y-.54);
        if(mat>1.19 && mat<1.31){
          col=mix(col,colour*(light*.92+.15),.84)+panel*(.07+.12*rim)*exp(-edge*5.);
        }else{
          col+=panel*(.14+.26*rim)*exp(-edge*32.)*(1.-night*.55);
          if(mat>1.31)col+=mix(vec3(.62,.23,.9),vec3(.04,.94,1.),up)*(.055+.71*rim+.16*line);
        }
      }
    }else if(mat>2.5 && mat<3.5){
      col=colour;
    }else if(mat>3.5 && mat<4.5){
      vec2 uv=world.xz;
      float fine=noise(uv*.21),patch=noise(uv*.007);
      float grooves=noise(uv*vec2(.17,.003));
      col=colour*(.67+patch*.34+.24*grooves+fine*.45);
      col+=(fine-.5)*.095;
      col+=sunlit*(.36*pow(glint,24.)+.065)*(.55+grooves*.6)*rim;
      col*=1.-.32*night;
      // Wet track. Project the 24 m grid of lights onto a noisy reflection ray.
      float z=world.z;
      float lane=local.x;
      float edge=abs(lane);
      if(headlights.z<1.5)col*=.78+.22*smoothstep(0.,2.,10.7-edge);
      if(headlights.z>1.5){
        col+=vec3(.07,.10,.15)*rim*(.8+fine);
      }else if(beacons.y>.5){
        // Stormfront has no street lamps. Pick up the cold sky and rails.
        col+=(sky*.54+vec3(.34,.48,.68)*exp(-abs(edge-9.2)*.62))*(.35+grooves)*rim;
      }else if(night>.9){
        // Shear the reflected ray into road space before meeting the lamps.
        float arm=course.z,lower=1.-step(9.,arm);
        vec2 ray=vec2(ref.x-local.y*ref.z,ref.z);
        vec2 bounce=vec2(lane,z)+ray*(7.95-1.28*lower)/max(.11,ref.y-local.z*ref.z);
        float pool=exp(-length(vec2(edge-arm,mod(z+12.,24.)-12.))*.26);
        float ribbon=abs(abs(bounce.x)-arm+.65*(fine-.5)+1.2*(grooves-.5));
        float streak=abs(mod(bounce.y+12.,24.)-12.);
        float sheen=exp(-ribbon*.63-streak*.15);
        float reflection=.47*pool+.78*sheen+.48*exp(-abs(edge-9.2)*.72);
        vec3 rail=mix(vec3(1.,.05,.35),vec3(.0,.72,1.),smoothstep(-2.,2.,lane));
        if(lower>.5)rail=mix(vec3(.99,.37,.075),vec3(.05,.53,1.),smoothstep(-2.,2.,lane));
        col+=(rail*reflection+sky*.38+vec3(.54,.47,.65)*sheen*sheen)*(.3+grooves*.94+fine*.36)*rim;
        col+=rail*pool*.18;
        if(dock.z>0.){
          float edgeGlow=exp(-abs(lane-dock.x)*.39);
          col+=edgeGlow*(vec3(.08,.93,.76)*exp(-abs(z-dock.y)*.16)
                     +vec3(1.,.47,.14)*exp(-abs(z-dock.z)*.16))*(.38+.28*fine);
        }
      }
      if(night<.65){
        vec2 rear=vec2(abs(delta.x)-.71,delta.z+2.52);
        col+=mix(vec3(.99,.076,.02),vec3(.01,.61,1.),max(0.,vehicle.w))*
          exp(-dot(rear,rear*vec2(2.1,.49)))*(.23+.41*night+.42*abs(vehicle.w))*(fine+.53);
      }
    }else if(mat>4.5 && mat<5.5){
      float f=noise(world.xz*.002+world.y*.0009);
      float grain=noise(world.xz*.023+world.y*.016);
      float layer=fract(world.y*.32+f*.43+world.x*.017+sin(world.z*.18)*.081);
      col*=.72+f*.32+grain*.27+.084*sin(world.y*2.+f*8.)-.16*smoothstep(.85,1.,layer);
    }else if(mat>5.5 && mat<6.5){
      alpha=colour.r;
      col=vec3(.019,.014,.026);
    }else if(mat>6.5 && mat<7.5){
      col*=.72+.38*noise(world.xz*.013)+.28*noise(world.xz*.16);
    }else if(mat>7.5 && mat<8.5){
      col=colour*(.72+.3*noise(world.xz*.24)-.34*night);
    }else if(mat>8.5 && mat<9.5){
      col*=.62+noise(local.xy*.15+local.z*.23)*.54;
    }else if(mat>9.5 && mat<10.5){
      col=colour*(light*.63+.18)+smoothstep(-.10,.0,ref.y)*atmosphere(ref)*.32+pow(glint,80.);
    }else if(mat>10.5 && mat<11.5){
      float surf=noise(world.xz*vec2(.002,.03)+time*.003);
      col=mix(colour,atmosphere(ref),.16+.43*rim)+tint*(.63*surf+1.1*step(.8,surf))*pow(glint,8.);
      col+=vec3(.58,.91,1.)*smoothstep(.74,.96,surf)*.56;
    }else if(mat>11.5 && mat<12.5){
      // Armour and gunmetal. Catch the light strips along bevels and visor edges.
      float fleck=noise(local.xy*1.4+local.z);
      float ribbon=smoothstep(.84,.98,abs(ref.y));
      float gloss=pow(max(0.,dot(ref,normalize(vec3(-.4,.7,-.5)))),28.);
      col=colour*(.52+up*.38+lit*.46+.12*fleck);
      col+=vec3(.23,.37,.53)*(.54*rim+.38*ribbon+gloss*.67)+tint*.12*rim;
    }else if(mat>14.5){
      // Lab 08. Recess a second plane behind each pane, shifted by view angle.
      bool side=abs(n.x)>.5;
      vec2 face=vec2(side?world.z:world.x,world.y);
      vec2 uv=face/vec2(2.3,3.25);
      vec2 pane=fract(uv),cell=floor(uv);
      float room=texture2D(grain,(cell+vec2(.5))/256.,-8.).r;
      vec2 back=pane-vec2(side?v.z:v.x,v.y)*.29/max(.16,dot(v,n));
      float recess=step(.0,min(back.x,back.y))*step(max(back.x,back.y),1.);
      float frame=step(.074,pane.x)*step(pane.x,.936)*step(.19,pane.y)*step(pane.y,.84);
      vec3 hue=mix(vec3(.1,.65,1.),vec3(1.,.47,.32),step(.77,room));
      float lamp=step(.67,back.y)*step(.18,back.x)*step(back.x,.84);
      col=colour*.65+frame*(vec3(.048,.093,.158)+hue*step(.53,room)*(.16+recess*(.47*room+.31*lamp)));
      col+=rim*sky*.46;
    }else if(mat>12.5){
      // Repeating ceiling fixtures and recessed work lights in the service lanes.
      vec2 cell=mod(world.xz+vec2(4.,3.),vec2(8.,6.))-vec2(4.,3.);
      float lamp=exp(-length(cell)*.67);
      float grain=noise((world.xz+world.y*vec2(1.2,.37))*.34);
      vec3 cool=vec3(.36,.78,1.);
      if(mat<13.5) {
        vec2 tile=abs(fract(world.xz*.5)-.5);
        float gap=smoothstep(.486,.498,max(tile.x,tile.y));
        float wet=noise(world.xz*vec2(.068,.015));
        vec2 bounce=mod(world.xz+ref.xz*6./max(.23,ref.y)+vec2(4.,3.),vec2(8.,6.))-vec2(4.,3.);
        float spec=exp(-length(bounce*vec2(.72,2.4)));
        float stripe=exp(-abs(abs(cell.x)-2.25)*2.);
        col=colour*(.51+.31*grain+.27*wet-.34*gap)+cool*(lamp*.24+.04*rim);
        col+=rim*(cool*spec*.54+tint*stripe*.22)*(.37+wet);
      }else{
        float edge=exp(-abs(world.y-.42)*1.46)+.58*exp(-abs(world.y-4.4));
        col=colour*(.27+up*.29+lit*.39+.23*grain+lamp*.41);
        col+=cool*(.056*rim+lamp*.115)+tint*(.155*edge+.045*rim);
        col*=.5+.5*smoothstep(0.,.46,world.y);
      }
    }
    // Near street lamps skim the sides and roofs of passing vehicles.
    if(night>.9 && headlights.z<1.5 && beacons.y<.5 && mat>.5 && mat<2.5){
      float z=world.z;
      float pulse=1.-smoothstep(0.,12.,abs(mod(z+12.,24.)-12.));
      vec3 strip=mix(vec3(1.,.14,.26),vec3(.04,.69,1.),.5+.5*ref.x);
      col+=strip*(.08+.42*rim)*pulse+vec3(.18,.19,.22)*up*pulse;
    }
    if(headlights.z>.5){
      // Fan the dipped pair out towards the shoulders. Long range comes
      // with a higher cutoff and more backscatter in the driver's sight line.
      float rally=step(1.5,headlights.z);
      float high=step(2.5,headlights.z);
      float z=ahead;
      float range=84.-8.*rally+66.*high;
      if(mat<.5 || (mat>4.5 && mat<8.5))col*=mix(vec3(.59,.63,.86),vec3(.46,.53,.72),rally);
      if(z>2. && z<range && abs(mat-3.)>.5 && abs(mat-6.)>.5){
        float spread=.82+z*(.151+.057*rally-.076*high);
        float side=(abs(off.x)-.74-z*(.064-.037*high))/spread;
        float cone=exp(-side*side)*(1.-smoothstep(.91+high,2.25+high*2.,off.y));
        float reach=smoothstep(2.,5.,z)*(1.-smoothstep(20.+high*36.,range,z));
        vec3 lamps=mix(vec3(.72,.89,1.),vec3(1.,.81,.51),rally-high);
        float gain=cone*reach;
        if(mat>3.5 && mat<4.5)col+=lamps*gain*(.29+.62*col);
        else col+=lamps*gain*(.61*colour+vec3(.12,.15,.18));
      }
    }
    if(beacons.x>=0.){
      // Light-bar spill. Project the coloured pools along the road tangent,
      // so both sides of the reflection follow the car through a bend.
      vec3 offset=world-vehicle.xyz;
      float z=vehicle.z;
      float slope=course.x*(.338*cos(z/151.)+.253*cos(z/87.+course.y)+.145*cos(z/55.));
      float side=offset.x-offset.z*slope;
      float pool=exp(-.18*abs(offset.z)-.46*abs(abs(side)-1.35)-.21*abs(offset.y));
      vec3 red=vec3(1.,.018,.036),blue=vec3(.006,.29,1.);
      vec3 beam=mix(blue*(1.-beacons.x),red*beacons.x,smoothstep(-.95,.95,side));
      col+=beam*pool*(mat>3.5 && mat<4.5?.89+.69*night:.37);
      // Project the same tapered beam onto vehicles and sloping tarmac.
      vec3 ray=spot.xyz-lampOrigin,deltaSpot=world-lampOrigin;
      float reach=dot(deltaSpot,ray)/max(.01,dot(ray,ray));
      if(reach>0. && reach<1.1){
        vec3 radial=deltaSpot-ray*reach;
        float radius=spot.w*reach;
        float cone=1.-smoothstep(.03,1.,dot(radial,radial)/max(.01,radius*radius));
        col+=(.46*col+vec3(.39,.48,.58))*cone*(.76+.32*night);
      }
      if(escort.w>0.){
        vec3 delta=world-escort.xyz;
        col+=mix(blue,red,beacons.x)*.57*exp(-dot(delta,delta*vec3(.27,.72,.092)));
      }
      if(beacons.y>.5){
        col=mix(col,vec3(.29,.42,.55),.42*smoothstep(24.,148.,dist));
      }
    }
    if(flare.w!=0.){
      vec3 delta=flare.xyz-world;
      vec3 hue=flare.w<0.?vec3(.08,.74,1.):vec3(1.,.3,.038);
      col+=hue*abs(flare.w)*(.35+.65*max(0.,dot(n,normalize(delta))))/(1.+.096*dot(delta,delta));
    }
    col=mix(col,vec3(1.,.39,.10),flash);
    float haze=1.-exp(-dist*(night==.25?.014:(.00255+.0011*night)));
    if(headlights.z>1.5){
      float high=step(2.5,headlights.z);
      float lowLayer=.76+.34*noise(world.xz*.012);
      haze=1.-exp(-max(0.,dist-8.)*(.007+mist*(.018+.012*high)*lowLayer));
      float cone=1.-smoothstep(.0,1.,length(off*vec2(1.,2.))/(2.+.31*max(0.,ahead)));
      float veil=mist*cone*smoothstep(3.,28.,ahead)*(.07+.34*high);
      col=mix(col,fog+vec3(.37,.46,.54)*veil,haze);
    }else{
      col=mix(col,fog,haze);
    }
    gl_FragColor=vec4(col,alpha);
  }`;
  const palettes=[
    [0x196aa5,0xffbc83,0xffb65b,[.775,.30,.69],0],
    [0x2076b7,0xffede2,0xffefc0,[-.38,.45,.73],0],
    [0x140e41,0xa84786,0xff7854,[.43,.16,.89],1],
    [0x1e3040,0x51405a,0xff5d16,[-.5,.86,.44],.25],
    [0x1e3040,0x1f4e6a,0x00cfff,[-.5,.86,.44],.25],
    [0x221842,0x4e385d,0xf529a9,[-.5,.86,.44],.25],
    // Patrol cases share road profiles, with a different sky and key light.
    [0x3c427e,0xff9c6e,0xffae48,[.34,.205,.93],.18],
    [0x2875a7,0xf6bb84,0xffc75a,[-.55,.38,.81],.04],
    [0x101f40,0x62a49d,0xb2f7ff,[-.37,.23,.9],.7],
    [0x151441,0xc2478c,0xf55430,[.51,.12,.84],1],
    [0x0d1937,0x7f9eae,0x7589a0,[-.58,.37,.68],.95],
    // Midnight Courier. These three palettes follow the three road profiles.
    [0x060823,0x604268,0x26315b,[.31,.22,1],1],
    [0x030922,0x274976,0x193459,[.12,.21,1],1],
    [0x080521,0x442b68,0x281441,[-.37,.24,1],1],
    // Blackout Rally. Canyon, pine descent and snowy ridge.
    [0x090a25,0x58405d,0x9a8278,[.32,.24,1],1],
    [0x051028,0x295068,0x62879f,[-.26,.23,1],1],
    [0x0a122d,0x475889,0x90b1cd,[.14,.26,1],1]
  ];
  function renderer(canvas) {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true});
    if(!gl) return null;
    function program(v,f) {
      const prog=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]) {
        const sh=gl.createShader(type);
        gl.shaderSource(sh,source); gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(prog,sh);
      }
      gl.bindAttribLocation(prog,0,'a');
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
      const u={prog};
      for(const key of 'origin model view eye scale time sky sun fog night tint flash flare vehicle course beacons spot escort lampOrigin headlights bank dock'.split(' ')) u[key]=gl.getUniformLocation(prog,key);
      return u;
    }
    const p=program(vert,frag), sky=program(skyVertex,skyFrag);
    const rand=random(977);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    const bytes=Uint8Array.from({length:256*256},()=>rand()*256);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const background=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,background);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const attributes=['a','n','c','m'].map(a=>gl.getAttribLocation(p.prog,a));
    const cache=new Map(), identity=axes().flat();
    gl.enableVertexAttribArray(0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL);
    let tick=0;
    function release(data){
      const b=cache.get(data);
      if(b){gl.deleteBuffer(b.buffer);cache.delete(data);}
    }
    function begin(cam,route,time,foreground=false,flare=[0,0,0,0],vehicle=[0,0,0,0],patrol=null,rect=null) {
      tick++;
      for(const [data,b] of cache)if(tick-b.tick>90)release(data);
      if(rect){
        const {x,y,w,h}=rect,bottom=canvas.height-y-h;
        gl.viewport(x,bottom,w,h);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x,bottom,w,h);
      }else gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if(rect)gl.disable(gl.SCISSOR_TEST);
      const [top,fog,tint,sun,night]=palettes[patrol?6+patrol.index:route];
      for(const u of foreground?[p]:[sky,p]) {
        gl.useProgram(u.prog);
        gl.uniformMatrix3fv(u.view,false,cam.basis.flat());
        gl.uniform2f(u.scale,cam.f/cam.aspect,cam.f);
        for(const [key,val] of Object.entries({eye:cam.eye,sky:rgb(top),fog:rgb(fog),tint:rgb(tint),sun:unit(sun)})) gl.uniform3fv(u[key],val);
        gl.uniform4fv(u.headlights,patrol?.headlights||[0,0,0,0]);
        gl.uniform4fv(u.bank,patrol?.bank||[0,0,0,0]);
        gl.uniform1f(u.night,night);gl.uniform1f(u.time,time);
        if(u===sky) {
          gl.disable(gl.DEPTH_TEST);
          // A section eviction can detach the previous mesh's attribute
          // buffers. The sky triangle reads only position at location 0.
          for(const i of attributes)if(i!==0)gl.disableVertexAttribArray(i);
          gl.bindBuffer(gl.ARRAY_BUFFER,background);
          gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
          gl.drawArrays(gl.TRIANGLES,0,3);
        }
      }
      gl.uniform2f(p.beacons,patrol?.red??-1,patrol?.index===4?1:0);
      gl.uniform4fv(p.flare,flare);
      gl.uniform4fv(p.vehicle,vehicle);
      const bay=patrol?.dock;
      gl.uniform3f(p.dock,bay?.x||0,bay?.s||0,bay?.end||0);
      gl.uniform4fv(p.spot,patrol?.spot||[0,0,0,0]);
      gl.uniform3fv(p.lampOrigin,patrol?.origin||[0,0,0]);
      gl.uniform4fv(p.escort,patrol?.escort||[0,0,0,0]);
      const profile=Ruin.routes[route];
      gl.uniform3f(p.course,profile?.bend||0,profile?.seed||0,route===2?9.38:8.46);
      gl.enable(gl.DEPTH_TEST);
      for(const i of attributes) gl.enableVertexAttribArray(i);
    }
    function draw(data,pos=[0,0,0],basis=null,flash=0) {
      if(!data?.length) return;
      const count=data.length/10;
      if(!cache.has(data)){
        const buffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
        // Depot columns and Flag Run obstacles start with floor shadows.
        // Cache the end of that prefix in vertices, sharing one GPU buffer.
        let shadow=0;
        while(shadow<count && data[shadow*10+9]===6)shadow+=3;
        cache.set(data,{buffer,shadow});
      }
      const b=cache.get(data);
      b.tick=tick;
      gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
      attributes.forEach((id,i)=>gl.vertexAttribPointer(id,i===3?1:3,gl.FLOAT,false,40,i*12));
      gl.uniform3fv(p.origin,pos);gl.uniformMatrix3fv(p.model,false,basis?basis.flat():identity);
      gl.uniform1f(p.flash,flash);
      const first=b.shadow;
      if(first){
        gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES,0,first);
        gl.depthMask(true);
        if(first===count)return;
      }
      const material=data[first*10+9];
      // One depth prepass keeps the translucent replay from showing its
      // interior and building up opacity across dozens of overlapping parts.
      if(material===17){
        gl.colorMask(false,false,false,false);
        gl.drawArrays(gl.TRIANGLES,first,count-first);
        gl.colorMask(true,true,true,true);
      }
      const pool=material===21;
      const translucent=material===16 || material===18 || pool;
      if(pool)gl.blendFunc(gl.ONE,gl.ONE);
      if(translucent)gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES,first,count-first);
      if(translucent)gl.depthMask(true);
      if(pool)gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    }
    return {begin,draw,release};
  }
  Object.assign(Ruin,{add,sub,mul,unit,cross,axes,rgb,mesh,renderer,palettes,carYaw,lampPose});
})();
