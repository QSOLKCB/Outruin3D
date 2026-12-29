// Deterministic 96 m road chunks. Only the visible neighbourhood stays resident.
(() => {
  'use strict';
  const {mesh,random,centre,height,bend,rgb,mul,mix,clamp}=Ruin;
  const cycle=(n,period)=>n-Math.floor(n/period)*period;
  const tide=-6.4;
  // The crossing occupies five sections. Carve its approaches over another
  // section on either side, including the negative stations seen in mirrors.
  function inlet(s){
    const u=cycle(s/96,14),v=clamp(Math.min(u-3,10-u));
    return v*v*(3-2*v);
  }
  function horizon(route,caseIndex=-1) {
    const {tri,quad,finish}=mesh();
    const coast=route===1 && caseIndex<8,alpine=caseIndex===2 || caseIndex>=9;
    const tint=caseIndex>=5?0x151b3a:caseIndex===2?0x244753:caseIndex===4?0x2f455b:[0x934041,0x3c6171,0x34315c][route];
    // Angular harmonics wrap at the back of the horizon. Each layer has
    // one continuous crest and a lighter, broken rock face below it.
    for(let j=0;j<3;j++){
      const radius=540-j*92,count=224-j*32;
      const col=mul(rgb(tint),1.24-.25*j);
      const ring=[];
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count,x=radius*Math.sin(a),z=radius*Math.cos(a);
        const peaks=Math.abs(Math.sin(5*a+j*1.81)+.34*Math.cos(13*a-j));
        const relief=.067+.105*peaks+.023*Math.sin(37*a+j)+.013*Math.cos(83*a-j);
        const scale=coast?1-.9*clamp(.5+x/265):alpine?1.48:1;
        const h=radius*scale*relief*(1-j*.23);
        ring.push([[x,h,z],[x*.96,h*(.58+.23*Math.sin(31*a)),z*.96],[x,-90,z]]);
      }
      for(let i=0;i<count;i++){
        const [a,b,c]=ring[i],[d,e,f]=ring[(i+1)%count];
        const sun=d[1]<a[1];
        const top=alpine && j===0 && a[1]>111?[.56,.69,.77]:mul(col,sun?1.28:1);
        tri(a,d,b,top,3);tri(b,d,e,mul(col,sun?1.09:.89),3);
        quad(b,e,f,c,col,3);
      }
    }
    return finish();
  }

  // A global lateral lattice shared by neighbouring chunks and both backends.
  // Relief varies over hundreds of metres. Keep the inner edge on the road.
  const highwayWidths=[10.6,12,15,19,25,32,46,65,96,152,245];
  const rallyWidths=[10.6,13,19,28,46,85,190];
  function verge(route,x,s){
    const d=Math.abs(x)-10.6;
    if(route===1 && x>0)return -Math.min(3.7,d*.55);
    if(route===2)return -.07*Math.min(12,d);
    const u=s*.041+x*.096;
    const ridges=.54+.24*Math.sin(u)+.19*Math.cos(.094*s-x*.18)+.12*Math.sin(u*3.4);
    const back=clamp((d-20)/76),crest=Math.abs(Math.sin(s*.011+x*.024)+.3*Math.sin(s*.035-x*.042));
    return Math.min(1,d*.21)*(-.23+Math.min(38,d)*(route===1?.49:.28)*ridges)+
      back*back*(route===1?39:25)*crest;
  }
  function road(r,route,index,low=false,caseIndex=-1,{detail,stops=[]}={}) {
    const main=mesh(),{tri,quad,box,tube,finish}=main;
    // Direct callers get the complete mesh. The view batches small details
    // separately so it can skip them without regenerating the landscape.
    detail??=main;
    const start=index*96,night=route===2,bay=route===1;
    const rally=caseIndex>=8,forest=caseIndex===2 || (rally && route!==0),courier=caseIndex>=5 && !rally;
    const coast=bay && !rally,phase=cycle(index,14);
    const tower=coast && phase>=4 && phase<=9,bridge=tower && phase<9;
    const dock=(d,s)=>stops.some(b=>d*b.x>0 && s>b.s-10 && s<b.end+10);
    const step=rally?4:6,widths=rally?rallyWidths:highwayWidths;
    const pt=(x,s,h=0)=>[centre(r,s)+x,height(r,s)+h,s];
    const ground=night?0x4c415e:bay?0xa39c70:0xca8553;
    const accent=night?0x01f5ff:0xffbd24;
    const banks=[new Map(),new Map()];
    function row(d,s){
      const rows=banks[d===1?1:0];
      if(!rows.has(s)){
        const x=centre(r,s),y=height(r,s),cut=coast?inlet(s):0;
        // Grade the building plots, tapering back into the natural bank.
        const street=coast?cycle(s,14*96)-960:cycle(s,11*96)-672;
        const village=d<0 && !rally && !forest && !night?clamp(1+Math.min(street,(coast?192:96)-street)/24):0;
        rows.set(s,widths.map(w=>{
          const terrace=village*clamp((w-10.6)/4.4)*clamp((46-w)/14);
          const h=y+mix(verge(forest?1:route,forest?-w:d*w,s),1.5,terrace);
          const depth=clamp((w-10.6)/1.4)*clamp((152-w)/87);
          return [x+d*w,mix(h,tide-3,depth*cut),s];
        }));
      }
      return rows.get(s);
    }
    // Intersect the actual two triangles, including the centreline chord,
    // so trunks and foundations sit on the same facets the player sees.
    function terrain(x,s){
      const d=Math.sign(x),a=Math.floor(s/step)*step,v=(s-a)/step;
      const lo=row(d,a),hi=row(d,a+step);
      const offset=d*(centre(r,s)+x-mix(lo[0][0],hi[0][0],v))+10.6;
      let j=1;
      while(j<widths.length-1 && widths[j]<offset)j++;
      const u=clamp((offset-widths[j-1])/(widths[j]-widths[j-1]));
      const y=lo[j-1][1]*(1-Math.max(u,v))+hi[j][1]*Math.min(u,v)+
        (u>v?lo[j][1]:hi[j-1][1])*Math.abs(u-v);
      return y-height(r,s);
    }
    function bank(d,a,b,tint){
      const lo=row(d,a),hi=row(d,b);
      for(let j=1;j<widths.length;j++){
        const colour=tint??(bay||forest?(widths[j]>19?0x537344:0x918263):ground);
        quad(lo[j-1],hi[j-1],hi[j],lo[j],colour,7);
      }
    }
    function strip(a,b,x1,x2,h,col,material=8,h2=h) {
      if(material===4){
        main.asphalt(pt(x1,a,h),pt(x1,b,h),x1,x2,col);
        return;
      }
      quad(pt(x1,a,h),pt(x1,b,h),pt(x2,b,h2),pt(x2,a,h2),col,material);
    }
    function pole(x,s,y,w,h,l,col,mat=0) {
      box(centre(r,s)+x,height(r,s)+y,s,w,h,l,col,mat);
    }
    function truss(x,s) {
      const p=(a,h)=>pt(x+a,s,h);
      const dark=0x3c3e42;
      for(const d of [-1,1]) {
        tube(p(d*2,0),p(d*.36,17),.119,dark,0,4);
        for(let i=0;i<6;i++) {
          const t=i*2.7,f=t+2.7;
          detail.tube(p(d*(2-t*.098),t),p(-d*(2-f*.098),f),.071,dark,0,4);
        }
        for(const y of [12,15]) {
          tube(p(0,y+1.21),p(d*4,y),.078,dark,0,4);
          tube(p(0,y),p(d*4,y),.089,dark,0,4);
          pole(x+d*3.7,s,y-.4,.191,.94,.19,dark);
          let old=p(d*3.7,y-.8);
          for(let j=1;j<=8;j++) {
            const f=j/8;
            const point=[centre(r,s)*(1-f)+centre(r,s+96)*f+x+d*3.7,
              height(r,s)*(1-f)+height(r,s+96)*f+y-.8-2.45*Math.sin(f*Math.PI),s+f*96];
            quad(old,point,[point[0],point[1]+.046,point[2]],[old[0],old[1]+.046,old[2]],dark);
            old=point;
          }
        }
      }
    }
    // Offsets on one structure share its origin even in a tight bend.
    function trim(x,s){
      const X=centre(r,s)+x,Y=height(r,s);
      return (dx,y,dz,w,h,l,col,mat=0)=>detail.box(X+dx,Y+y,s+dz,w,h,l,col,mat);
    }
    // Shape is local to a formation. Lowering the facet count never changes
    // the placement, colours or dimensions of another landmark.
    function rock(x,s,w,h,y=height(r,s)-4){
      const roll=random(r.seed+Math.floor(s*331+x*131));
      const count=low?6:9,tilt=roll()*.27-.135;
      const green=coast||forest;
      const bands=green?[0x445359,0x73695c,0x868875,0x546845]:
        [0x87362b,0xd57942,0x95372b,0xbb5031,0xf69c56];
      const levels=green?[[0,1.21],[.46,.84],[.63,.79],[.93,.54],[1,.43]]:
        [[0,1.22],[.34,.76],[.4,.68],[.78,.57],[.89,.56],[1,.45]];
      const rings=[];
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count,rad=w*(.83+.24*roll());
        rings.push(levels.map(([k,size])=>[
          x+rad*size*Math.cos(a)+k*w*tilt,y+h*(k+.025*Math.sin(3*a+s)),s+rad*size*.86*Math.sin(a)
        ]));
      }
      for(let i=0;i<count;i++){
        const a=rings[i],b=rings[(i+1)%count];
        for(let k=0;k<bands.length;k++)
          quad(a[k],b[k],b[k+1],a[k+1],mul(rgb(bands[k]),.91+.17*roll()),5);
        tri(a.at(-1),b.at(-1),[x,y+h,s],green?0x62764c:0xffaf63,5);
      }
    }
    // A freestanding sandstone window out on the right-hand escarpment.
    // Each rib runs from the eroded opening up to the cap.
    function arch(s){
      const X=centre(r,s)+51,Y=height(r,s);
      const ribs=[[-24,-9,6],[-19,-10,29],[-15,-9,33],[-12,15,32],[-7,21,30],
        [1,24,31],[8,22,32],[13,16,38],[16,-9,39],[21,-9,36],[27,-9,9]];
      const bands=[0x8e3929,0xc25530,0xe88e4b,0xab4b2d];
      let previous;
      for(const [x,base,top] of ribs){
        const rib=[0,.58,.71,.92,1].map((t,i)=>{
          const h=mix(base,top,t),w=5+1.4*Math.sin(x+i*.73);
          return [[X+x,Y+h,s-w-.35*x],[X+x,Y+h,s+w-.35*x]];
        });
        if(previous){
          for(const side of [0,1])for(let j=0;j<4;j++)
            quad(previous[j][side],rib[j][side],rib[j+1][side],previous[j+1][side],bands[j],5);
          for(const j of [0,4])quad(previous[j][0],previous[j][1],rib[j][1],rib[j][0],j?0xe6975a:0x653031,5);
        }
        if(!previous || x===ribs.at(-1)[0])quad(rib[0][0],rib[0][1],rib[4][1],rib[4][0],0x803826,5);
        previous=rib;
      }
    }
    function pine(x,s,h,far){
      const [X,Y]=pt(x,s,terrain(x,s)-.24);
      const angle=s*5.73,shade=.89+.19*Math.cos(angle),snow=rally && route===2;
      const top=Y+h,wide=h*(.16+.026*Math.sin(angle));
      // A trunk and the topmost crown remain even on the distant silhouettes.
      if(far){
        quad([X-.16,Y,s],[X+.16,Y,s],[X+.08,top-h*.6,s],[X-.08,top-h*.6,s],0x443129);
      }else tube([X,Y,s],[X,top-h*.5,s],.18,0x483427,0,4,.06);
      // Small stands of golden broadleaf trees on the lower slopes.
      if(!snow && Math.sin(s*.042+x*.061)>.69 && h<15){
        const tip=[X,top,s],root=[X,Y+h*.32,s],w=wide*1.53;
        const edge=a=>[X+w*Math.cos(a),Y+h*(.66+.06*Math.sin(3*a)),s+w*Math.sin(a)];
        const sides=far?5:8;
        for(let i=0;i<sides;i++){
          const a=edge(i*2*Math.PI/sides),b=edge((i+1)*2*Math.PI/sides);
          tri(a,b,tip,coast?0xd5ac37:0xbc7529);tri(a,b,root,0x856124);
        }
        return;
      }
      const facets=far?2:6;
      for(let j=0;j<3;j++){
        const y=Y+h*(.14+j*.225),w=wide*(1-.20*j);
        const peak=[X+w*.08,j===2?top:y+h*.437,s];
        const col=mul(rgb(snow && j===2?0xc7e6ee:[0x123e39,0x206047,0x447c49][j]),shade);
        const foot=a=>[X+w*Math.sin(a),y+.26*Math.sin(3*a),s+w*Math.cos(a)];
        for(let i=0;i<facets;i++){
          const a=angle+i*(far?Math.PI/2:Math.PI/3);
          tri(foot(a),peak,foot(a+(far?Math.PI:Math.PI/3)),col);
        }
      }
    }
    function cactus(x,s,h){
      const base=pt(x,s,terrain(x,s)-.44);
      const v=(a,b)=>[base[0]+a,base[1]+b*h,s];
      if(low){
        detail.quad(v(-.21,0),v(.21,0),v(.15,3.7),v(-.15,3.7),0x4d733e);
        for(const d of [-1,1]){
          const a=1.4+d*.32;
          detail.quad(v(0,a-.15),v(.8*d,a),v(.8*d,a+.31),v(0,a+.12),0x41593c);
          detail.quad(v(.54*d,a),v(.81*d,a),v(.79*d,a+1.28),v(.56*d,a+1.28),0x60763e);
        }
        return;
      }
      detail.tube(base,v(0,3.7),.225,0x4d733e,0,6,.155);
      for(const d of [-1,1]){
        const a=1.4+d*.32;
        detail.tube(v(0,a),v(.67*d,a+.23),.136,0x41593c,0,5);
        detail.tube(v(.67*d,a+.16),v(.69*d,a+1.28),.144,0x60763e,0,5,.109);
        detail.tube(v(.69*d,a+1.28),v(.69*d,a+1.39),.106,0xd74926,0,5,.081);
      }
    }
    // Water stays on a single world plane as the road climbs. The right
    // beach narrows to the bridge fascia, then opens again on the far side.
    const water=(x,s,y=0)=>[centre(r,s)+x,tide+y,s];
    function shore(a,b){
      function edge(s){
        const beach=(1-inlet(s))*(9+4*Math.sin(s*.045)+3*Math.sin(s*.091));
        const x=11.1+beach;
        return [pt(10.6,s),pt(11,s,-.63),water(x,s,.28),water(x+.48,s),
          water(x+1.03+.27*Math.cos(s*.32),s),water(x+9,s),water(290,s)];
      }
      const p=edge(a),q=edge(b);
      const colour=[0x554f4a,0x796859,0xf3d28d,0xe4ffed,0x24bfb9,0x07638a];
      for(let j=0;j<6;j++)quad(p[j],q[j],q[j+1],p[j+1],colour[j],j<3?7:j===3?3:11);
      if(inlet(a)||inlet(b)){
        quad(water(-10.6,a),water(-10.6,b),water(-152,b),water(-152,a),0x097198,11);
      }
    }
    function span(){
      const red=0xbd402b,steel=0x762733,ivory=0xffedbc;
      if(tower){
        const s=start;
        for(const d of [-1,1]){
          const x=d*11.9;
          const floor=tide-height(r,s);
          pole(x,s,(floor+21)/2,1.72,21-floor,2.2,red);
          pole(x,s,1.08,2.26,3.8,2.9,steel);
          pole(x,s,20.36,2.03,1.09,2.45,ivory);
          pole(x,s,21.26,.55,.5,.55,0xff3b12,3);
          for(const dx of [-.58,.58])trim(x,s)(dx,11.3,-1.11,.11,16,.06,0xf79758);
        }
        for(const y of [14.6,19.5])pole(0,s,y,23.9,.9,1.82,red);
        for(let j=0;j<6;j++){
          const x=-11.25+j*3.75;
          tube(pt(x,s,j%2?19.5:14.6),pt(x+3.75,s,j%2?14.6:19.5),.26,steel,0,4);
        }
        trim(0,s)(0,14.7,-1,21.9,.18,.16,ivory);
      }
      if(!bridge)return;
      // Follow the curve rather than stretching a chord across the lanes.
      for(const d of [-1,1]){
        const cable=t=>pt(d*11.9,start+t,20-16*(1-((t-48)/48)**2));
        for(let t=0;t<96;t+=6){
          const a=cable(t),b=cable(t+6);
          tube(a,b,.16,red,0,4);
          if(t){
            const foot=pt(d*10.83,start+t,.34);
            for(const k of [0,2]){
              const side=p=>{const q=p.slice();q[k]+=.12;return q;};
              quad(a,side(a),side(foot),foot,ivory);
            }
          }
          // Blend onto this deck. The previous section draws later.
          const v=(x,z)=>pt(x,start+t+z,.035);
          if(d>0)quad(v(-10,3),v(10,0),v(10,.15),v(-10,3.15),[.17,0,0],6);
        }
      }
      for(const y of [83,88])strip(start+y,start+y+1.4,-10,10,.034,[.27,0,0],6);
    }
    function offshore(){
      const rng=random(r.seed+index*1553);
      const s=start+59;
      if(phase===1 || phase===10){
        // Whitewashed headland, red bands, glazed lantern and gallery rail.
        const x=48;
        rock(centre(r,s)+x,s,15,8,tide-3);
        for(let i=0;i<6;i++)
          tube(water(x,s,3+i*3),water(x,s,6+i*3),3.5-i*.3,i%2?0xdf3326:0xfff6de,0,10,3.2-i*.3);
        const house=(y,w,h,col,m=0)=>box(centre(r,s)+x,tide+y,s,w,h,w,col,m);
        house(21,5,.74,0x1d3344);house(22.4,2.85,2.3,0xffec89,3);
        house(23.65,4,.44,0x713134);
        tube(water(x,s,23.8),water(x,s,25.5),2.45,0xce392d,0,8,.18);
      }else if(phase%3===0){
        const x=43+rng()*17;
        tube(water(x,s,-.45),water(x,s,.85),2.1,0x67382e,0,7,3.25);
        tube(water(x,s),water(x,s,13),.09,0x504333,0,4);
        for(const d of [-1,1])
          tri(water(x+d*.27,s,1.5),water(x+d*4.7,s+d*2,1.5),water(x+d*.27,s,d>0?12.7:10),
            d>0?0xfff6d8:0xf16c39);
      }
      for(let j=0;j<3;j++){
        const z=start+16+j*31;
        rock(centre(r,z)+96+rng()*67,z,9+rng()*20,7+rng()*23,tide-6);
      }
    }
    // Small settlements interrupt the cuts. Keep the front doors outside
    // the rail, with foundations sunk into the local hillside.
    function village(d){
      for(let i=0;i<4;i++){
        const s=start+13+i*23,x=d*(23+((i+index)&3)*2);
        if(dock(d,s))continue;
        const y=terrain(x,s)+5+(i%3===0?1.4:0),add=trim(x,s);
        const v=(a,z,h)=>[centre(r,s)+d*a+x,height(r,s)+y+h,s+z];
        const colour=coast?[0xffe2aa,0x9accd3,0xfff3d4,0xe09766][i]:0xe7ab6e;
        const roof=coast?(i%2?0xc34232:0x276078):0x913229;
        pole(x,s,y-9,9,18,13,colour);
        for(const k of [-1,1]){
          quad(v(0,-7,2.5),v(5*k,-7,0),v(5*k,7,0),v(0,7,2.5),roof);
          tri(v(-4.5,k*6.5,0),v(4.5,k*6.5,0),v(0,k*6.5,2.5),colour);
        }
        const glass=courier?0xffbe61:0x254351;
        for(const k of [-1,0,1]){
          const z=k*3.7;
          quad(v(-4.52,z-1.2,-1.1),v(-4.52,z+1.2,-1.1),v(-4.52,z+1.2,-2.8),v(-4.52,z-1.2,-2.8),glass,courier?3:0);
        }
        detail.quad(v(-4.6,-6,-.36),v(-4.6,6,-.36),v(-6,6,-.94),v(-6,-6,-.94),roof);
        for(const k of [-1,1]){
          add(-d*5.78,y-4.8,k*5,.17,8,.17,0x492b29);
          // End walls are visible on the approach and in the mirror.
          const z=k*6.54;
          add(0,y-5.5,z,2,7,.15,0x583639);
          add(0,y-1.84,z,3,.28,1.1,roof);
          add(0,y+.76,z,1.32,.82,.13,glass,courier?3:0);
          for(const a of [-3,3]){
            add(a,y-2,z,1.64,1.76,.12,glass,courier?3:0);
            add(a,y-3,z,2,.21,.57,roof);
          }
        }
        add(2*d,y+1.4,3,.75,3.5,1,0x754034);
      }
      if(coast)return;
      // Riveted water tank and its cross-braced timber legs.
      const s=start+48,x=d*39,y=terrain(x,s)+13;
      for(const k of [-1,1])for(const l of [-1,1]){
        const X=centre(r,s)+x,Y=height(r,s)+y,z=s+l*3;
        box(X+k*3,Y-11,z,.41,23,.41,0x543439);
        detail.tube([X+k*3,Y,z],[X-k*3,Y-11,z],.12,0x5d3632,0,3);
      }
      tube(pt(x,s,y),pt(x,s,y+6),4.7,0xaa432d,0,12);
      tube(pt(x,s,y+2),pt(x,s,y+3.4),4.78,0xffde94,0,12);
      tube(pt(x,s,y+6),pt(x,s,y+8),5,0x592d2b,0,12,.15);
    }
    function city(d){
      const rng=random(r.seed+index*3571+d);
      const district=cycle(index,9),port=district>=4 && district<=5,market=district>=7;
      // Identical parcels in the CPU and WebGL city. Never use trim draws
      // to choose the next building. The skyline rides the local grade.
      for(let i=0;i<8;i++){
        const s=start+i*12+6,x=d*(57+42*rng()),w=11+16*rng(),h=18+rng()*(port?29:65);
        const neon=i%2?0xfb5875:0x49ceff;
        pole(x,s,h*.5-4,w,h,w,0x252139,15);
        pole(x,s,h-3,w*.66,2.76,w*.7,0x192237);
        pole(x,s,h-4,w+.2,.39,w+.2,neon,3);
        if(i%3===0){
          pole(x,s,h,.21,8,.21,0x0d1124);
          pole(x,s,h+4,.33,.49,.33,0xff4455,3);
        }
        if(low)for(let y=4;y<h-7;y+=5){
          const v=(a,b)=>[centre(r,s)+x+a,height(r,s)+b,s-w/2-.06];
          quad(v(-w*.42,y),v(w*.42,y),v(w*.42,y+.7),v(-w*.42,y+.7),i%3?0x625494:0xffb561,3);
        }
      }
      if(port){
        for(let j=0;j<3;j++){
          const s=start+19+j*28,x=d*(25+9*rng()),h=12+7*rng();
          if(dock(d,s))continue;
          tube(pt(x,s,-3),pt(x,s,h),7,0x485577,0,10);
          for(const y of [2,h-1])tube(pt(x,s,y),pt(x,s,y+.27),7.1,0xff803d,3,10);
          pole(x,s,h+4,1.6,9,1.6,0x252235);
          pole(x,s,h+8.6,1.7,.45,1.7,0xff282b,3);
        }
        return;
      }
      for(let i=0;i<4;i++){
        const s=start+12+i*24,x=d*(23+8*rng()),h=market?7+7*rng():15+36*rng();
        if(dock(d,s))continue;
        const add=trim(x,s);
        const col=(index+i)%2?0x00dbff:0xf93988;
        pole(x,s,h*.5-2,14,h+4,15,0x24203e,15);
        pole(x,s,h,14.24,.24,15.24,col,3);
        box(centre(r,s)+x-d*7,height(r,s)+h*.46,s-7.5,.264,h*.82,.242,col,3);
        if(market){
          pole(x-d*8,s,4.6,3.8,.52,16,col,3);
          for(let j=-2;j<=2;j++){
            add(-d*8.6,3.57,j*2.85,.89,1.55,.89,j%2?0xff4e28:0xffb52a,3);
          }
        }else for(let j=0;j<4;j++)add(-d*6,5+j*1.11,-7.58,2.21,.21,.13,col,3);
      }
      if(d===1 && district===1){
        pole(0,start+49,13,76,4,7,0x181424,15);
        pole(0,start+49,11.06,76,.21,7.2,0xff4597,3);
      }
    }
    function sign(x,s,d) {
      pole(x,s,1.03,.15,2.28,.15,0x424246);
      pole(x,s,1.97,2.32,1.48,.117,0x18171d);
      const v=(a,b)=>pt(x+d*a,s-.074,1.97+b);
      for(const a of [-.84,.018]) for(const k of [-1,1])
        quad(v(a,.595*k),v(a+.438,.595*k),v(a+1,0),v(a+.561,0),accent,3);
    }
    if(rally)return Ruin.rallyView.road(r,route,start,low,{quad,finish,pt,pole,strip,terrain,pine,mesa:rock,cactus,bank,detail});
    for(let a=start;a<start+96;a+=6) {
      const b=a+6;
      strip(a,b,-10.6,10.6,0,courier?0x252b40:night?0x27273c:0x414248,4);
      for(const d of [-1,1]){
        if(coast && d>0)shore(a,b);else bank(d,a,b);
        // Layered occlusion under the guardrail and rubber on the racing lines.
        strip(a,b,d*8.89,d*9.45,.019,[.14,0,0],6);
        for(const x of [1.21,2.91,5.18,6.94])
          strip(a,b,d*x,d*(x+.33),.009,[night?.08:.094,0,0],6);
      }
      if(a%12===0) for(const x of [-4.1,0,4.1]) strip(a,a+4.4,x-.079,x+.079,.014,0xefeadd);
      for(const d of [-1,1]) {
        strip(a,b,8*d,8.18*d,.012,0xffffff);
        strip(a,b,8.43*d,9.18*d,.015,a%12===0?night?0x993c70:0xc03621:0xeee5d0);
        strip(a,b,9.45*d,10.7*d,.011,0x524c4c,6);
        if(courier){
          // Reflective cats' eyes trace both shoulders, even on the CPU.
          pole(8.3*d,a,.058,.17,.07,.32,d<0?0xffb551:0x9eeeff,3);
          if(!night && a%24===0){
            const glow=d<0?0xffb25c:0x86dfff;
            pole(10.69*d,a,3.4,.16,6.8,.19,0x283448);
            pole(9.42*d,a,6.81,2.69,.17,.24,0x353744);
            pole(8.46*d,a,6.67,1.13,.15,.48,glow,3);
            pole(10.58*d,a,1.44,.24,.37,.23,glow,3);
          }
        }
        const x=10.41*d;
        strip(a,b,x,x,.334,0x5b6068,0,.762);
        strip(a,b,x-d*.115,x+d*.117,.772,0x97999b,10);
        strip(a,b,x-.04*d,x-.04*d,.55,night?(d>0?0x00daff:0xff2c94):0x90959c,night?3:10,.654);
        pole(x,a,.48,.175,1.02,.206,0x36363c);
        pole(x-d*.173,a,.847,.152,.124,.103,d>0?0xff4428:0xffeeae,3);
        if(!r.corners && a%24===0 && Math.abs(bend(r,a+24))>.003 && bend(r,a+24)*d<0){
          // Keep the warning board in front of the tower's 2.9 m footing.
          sign(d*11.3,tower && a===start?a-2:a,-d);
        }
      }
    }
    if(bay){span();offshore();}
    else if(forest){
      for(const d of [-1,1]){
        const s=start+48;
        pole(d*11.5,s,4,.174,8,.174,0x152431);
        pole(d*10.4,s,8,2.58,.193,.34,0xffce76,3);
      }
    }else if(!night)truss(18,start+22);
    if(night){
      for(let a=start;a<start+96;a+=24)for(const d of [-1,1]){
        pole(d*10.9,a,4,.211,8,.211,0x343447);
        pole(d*9.38,a,7.95,3.26,.143,.24,0xf9d9ff,3);
        if(index%3===0){
          pole(d*10.4,a,4,.44,8,.45,d>0?0x00ccff:0xff5089,3);
          if(d>0)pole(0,a,8,21,.32,.43,0xbc7bff,3);
        }
      }
    }
    for(const d of [-1,1]){
      if(night){city(d);continue;}
      if(bay && d>0)continue;
      const town=!forest && (bay?phase===10 || phase===11:cycle(index,11)===7 && d<0);
      if(town)village(d);
      const windowRock=!bay && !forest && d>0 && cycle(index,13)===4;
      if(windowRock)arch(start+29);
      const rng=random(r.seed+index*7919+d);
      const cut=clamp(.5+.57*Math.sin(start*.0081+.9*d));
      for(let j=0;j<6;j++){
        const z=start+8+j*16,w=9+rng()*13;
        const dist=bay||forest?85+rng()*42:town||windowRock?83+rng()*39:27+w*1.36+rng()*38+38*(1-cut);
        const x=centre(r,z)+d*dist;
        rock(x,z,w,19+cut*21+rng()*21,bay?tide-5:undefined);
        if(!bay && !forest && j%2===0)rock(x+d*w,z+9,w*.6,28+cut*23+rng()*22);
      }
      if(bridge)continue;
      const plants=random(r.seed+index*6029+d);
      if(bay || forest)for(let j=0;j<80;j++){
        const s=start+plants()*96,x=d*(15+plants()*53);
        const h=7+plants()*11+3*Math.sin(.083*s+d);
        if((town && Math.abs(x)<36) || (bay && inlet(s)>.05) || (Math.abs(x)<26 && dock(d,s)))continue;
        pine(x,s,h,low || Math.abs(x)>29);
      }
      if(town)continue;
      const cover=random(r.seed+index*419+d);
      for(let k=0;k<(low?23:49);k++){
        const s=start+cover()*96,x=d*(12.2+cover()*15),h=.48+1.12*cover();
        if((bay && inlet(s)>.05) || dock(d,s))continue;
        const v=pt(x,s,terrain(x,s)-.28);
        if(!bay && !forest && k%7===0)cactus(x,s,h);
        else if(k%3===0){
          const peak=[v[0]-.22,v[1]+h*1.07,s+.2];
          const ring=i=>[v[0]+h*1.2*Math.cos(i*1.257),v[1]-.49,s+h*Math.sin(i*1.257)];
          for(let j=0;j<5;j++)detail.tri(ring(j),ring(j+1),peak,bay||forest?0x766d60:0x974b33,5);
        }else for(let j=0;j<6;j++)detail.tri([v[0]-.22,v[1],s],[v[0]+.22,v[1],s+.24],
          [v[0]+cover()*2-1,v[1]+.27+cover()*h*.92,s+cover()*2-1],bay||forest?0x455b3c:0x96613a);
      }
    }
    if(r.lines){
      Ruin.lastView.mark(r,start,{quad,pt,pole,strip});
      return finish();
    }
    if(r.corners)Ruin.driftView.mark(r,start,{quad,pt,pole,strip});
    // Repeating gantries and a chequered finish gate.
    // Pursuits can run past the normal finish and have no chequered flag.
    const finishAt=caseIndex<0?r.km*1000:Infinity;
    const gate=finishAt>=start && finishAt<start+96 ? finishAt : !r.corners && index%5===0?start+68:null;
    if(!courier && gate!==null && gate<=finishAt) {
      const last=gate===finishAt;
      for(const side of [-1,1]) {
        pole(10.8*side,gate,3.65,.52,7.36,.63,0x343840);
        pole(10.4*side,gate,3.8,.167,5.93,.64,accent,3);
      }
      pole(0,gate,6.73,22.2,1.58,.5,0x121723);
      pole(0,gate,7.54,22.3,.139,.65,accent,3);
      if(last) {
        for(let i=0;i<28;i++) {
          pole((i-13.5)*.76,gate-.27,6.33+i%2*.766,.76,.755,.05,0xffffff,3);
          strip(gate+i%2*.755,gate+i%2*.755+.755,(i-14)*.75,(i-13)*.75,.044,0xffffff);
        }
      } else {
        for(let j=-2;j<=2;j++) for(const d of [-1,1]){
          const v=(a,b)=>pt(4*j+d*a,gate-.266,6.73+b);
          quad(v(0,.54),v(1.01,-.17),v(1.01,-.56),v(0,.133),accent,3);
        }
      }
      strip(gate-3,gate-.8,-10,10,.028,[.35,0,0],6);
    }
    return finish();
  }
  function gateMesh({x,half}){
    const {box,quad,finish}=mesh();
    for(const d of [-1,1]){
      const edge=x+d*half,w=10.48-d*edge;
      box(edge+d*w*.5,.68,0,w,1.36,.74,0x271722,12);
      for(let j=0;j<w-.82;j+=1.15){
        const p=(a,b)=>[edge+d*(a+j),b,-.395];
        quad(p(.47,.12),p(.89,.12),p(.46,1.24),p(.04,1.24),0xff4d12,3);
      }
      box(edge+d*w*.5,1.39,0,w,.119,.74,0xff2213,3);
      box(edge+d*.17,2.03,0,.34,4.06,.44,0x113331,12);
      box(edge+d*.117,2.08,-.417,.226,4.16,.136,0x51ff93,3);
      for(let j=0;j<3;j++){
        const q=(a,b)=>[edge+d*a,2.34+b+j*.57,-.468];
        quad(q(.86,.47),q(.55,.47),q(.19,0),q(.5,0),0x68ff93,3);
      }
    }
    box(x,4.14,0,2*half+.52,.22,.44,0x62ffaa,3);
    return finish();
  }
  Object.assign(Ruin,{road,horizon,gateMesh,verge,inlet});
})();
