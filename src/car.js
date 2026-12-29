// Bespoke lofted body shells. +Z is the nose. The wheel centres are 2.92 m apart.
(() => {
  'use strict';
  const {mesh}=Ruin;
  const carbon=0x151720,black=0x080c12,steel=0x5a6170,alloy=0x92989c,glass=0x102942;
  const red=0xff1824;
  function body(model,paint,lod=false,trim='race') {
    const {box,quad,tube,finish}=mesh();
    const heavy=model===2, low=model===1, stripe=trim==='patrol'?0x061d46:heavy?0xb71b21:0x12171c;
    // Length, half-width, shoulder height, crown height, half cabin width.
    const sections=heavy?[
      [-2.32,1.04,.94,1.02,.87],[-2.19,1.17,1.04,1.1,.93],
      [-1.46,1.18,1.07,1.12,.95],[-1.13,1.14,1.09,1.13,.93],
      [-.78,1.10,1.07,1.64,.86],[.31,1.1,1.04,1.61,.84],
      [.91,1.12,1.05,1.12,.91],[1.49,1.16,1.03,1.1,.96],
      [2.12,1.11,.99,1.02,.94],[2.38,1.03,.85,.92,.87]
    ]:low?[
      [-2.32,1.02,.8,.88,.83],[-2.19,1.15,.98,1,.86],
      [-1.46,1.17,1,1.065,.86],[-1.23,1.12,.86,1.08,.86],
      [-.48,1.028,.83,1.33,.66],[.08,1,.82,1.28,.64],
      [1.23,1.09,.82,.87,.8],[1.49,1.14,.89,.79,.91],
      [2.12,1.04,.63,.59,.88],[2.49,.82,.45,.46,.74]
    ]:[
      [-2.32,1.01,.81,.92,.74],[-2.19,1.13,.93,1.0,.83],
      [-1.46,1.16,1.01,1.075,.9],[-1.13,1.13,.99,1.1,.9],
      [-.52,1.07,.94,1.45,.745],
      [.32,1.05,.91,1.42,.732],
      [1.12,1.13,.95,.968,.91],[1.49,1.14,.957,.916,.92],
      [2.12,1.09,.78,.766,.9],[2.38,.94,.61,.643,.83]
    ];
    box(0,.42,.03,1.81,.56,4.51,black);
    const edge=heavy?0xff3b12:low?0x68ffff:0xffb633;
    const wing=heavy?1.19:low?1.28:1.492;
    if(heavy){
      // Squared hauler with a ram, blower, cage and six roof-mounted spots.
      box(0,1.185,1.49,.84,.24,.92,carbon,12);
      box(0,1.3,1.57,.69,.15,.68,steel,10);
      box(0,1.297,1.915,.605,.098,.02,black);
      box(0,1.7,.17,1.68,.091,.14,black);
      for(const d of [-1,1])for(let i=0;i<3;i++){
        const x=d*(.32+i*.185);
        tube([x,1.81,.09],[x,1.81,.25],.093,carbon,12);
        tube([x,1.81,.25],[x,1.81,.26],.077,0xffebba,3);
      }
      box(0,.42,2.49,2.43,.29,.23,carbon,12);
    }else{
      box(0,low?1.34:1.475,-.32,.59,.07,.36,carbon,1);
      box(0,low?1.367:1.513,-.46,.46,.035,.058,edge,3);
    }
    for(const sign of [-1,1]) {
      for(let i=1;i<sections.length;i++) {
        function profile([z,w,h,roof,r]) {
          const x=w*sign,a=r*sign;
          return [[x*.91,.225,z],[x,.47,z],[x,h-.096,z],[x*.932,h,z],[a,h+.014,z],
            [a*.946,roof-.025,z],[a*.84,roof,z],[sign*.268,roof+.018,z],
            [sign*.045,roof+.021,z],[0,roof+.021,z]];
        }
        const a=profile(sections[i-1]),b=profile(sections[i]);
        for(let k=0;k<a.length-1;k++) {
          const cabin=i>=4 && i<=6;
          const window=cabin && (k===4 || k>4 && i!==5);
          let color=k===0?carbon:window?glass:k===7?stripe:paint;
          if(k===1 && (i===2 || i===3 || i===7 || i===8)) color=carbon;
          quad(a[k],a[k+1],b[k+1],b[k],color,window?2:1);
        }
        if(!lod && i>=4 && i<=6) {
          tube(a[4],b[4],.024,carbon,1,5);
          tube(a[5],b[5],.034,paint,1,5);
          tube(a[4],a[5],i===4?.096:.034,i===4?paint:carbon,1,5);
        }
      }
      // Skirts, brake ducts, mirrors and armoured wheel arches.
      box(sign*1.075,.247,.01,.135,.145,1.85,carbon,1);
      box(sign*1.129,.285,.01,.036,.04,1.82,paint,1);
      if(!lod) {
        const side=(x,y,z)=>[sign*x,y,z];
        quad(side(1.12,.39,-.98),side(1.12,.749,-.98),side(1.09,.735,-.31),side(1.083,.46,-.68),carbon,1);
        for(let i=0;i<3;i++) {
          const z=.1+i*.127;
          quad(side(1.074,.36,z),side(1.07,.36,z+.072),side(1.085,.82,z+.25),side(1.08,.82,z+.17),stripe,1);
        }
        tube(side(.91,.945,.69),side(1.176,1.047,.655),.035,carbon,1);
        box(sign*1.186,1.057,.66,.231,.106,.15,carbon,1);
        box(sign*1.186,1.066,.699,.236,.082,.094,paint,1);
        box(sign*1.185,1.064,.58,.17,.07,.014,glass,2);
        for(const z of [-1.46,1.46]) {
          for(let i=0;i<14;i++) {
            function arch(k,r) {
              const a=-.22+k*(Math.PI+.44)/14;
              return side(1.166,.422+r*Math.sin(a),z+r*Math.cos(a));
            }
            quad(arch(i,.445),arch(i,.514),arch(i+1,.514),arch(i+1,.445),carbon,1);
            if(i%3===1)tube(arch(i,.48),arch(i,.48).map((v,j)=>j?v:v+sign*.018),.021,alloy,10,5);
          }
        }
        // Flared side pod with inset intake blades and a two-tone sill.
        quad(side(1.168,.32,-1),side(1.168,.78,-1),side(1.1,.61,-.45),side(1.1,.34,-.57),black);
        for(let i=0;i<4;i++)tube(side(1.178,.39+i*.093,-.98),side(1.118,.38+i*.067,-.55),.017,steel,10,4);
        box(sign*1.157,.237,.03,.02,.023,1.81,edge,3);
        if(heavy){
          tube(side(1.225,.304,-.934),side(1.225,.304,.93),.082,steel,10,8);
          tube(side(.87,1.107,-1.87),side(.839,1.727,-.77),.06,carbon,12);
          tube(side(.839,1.727,-.77),side(.839,1.727,.24),.06,carbon,12);
          for(let j=0;j<3;j++)box(sign*(.47+j*.22),.93,-2.322,.13,.07,.057,red,3);
        }else{
          tube(side(.79,1.04,-1.79),side(.64,low?1.34:1.43,-.54),.049,paint,1,6);
          for(let j=0;j<2;j++){
            const z=1.93+j*.26;
            quad(side(.99,.3,z),side(1.24,.44,z),side(1.19,.47,z-.33),side(1.06,.405,z-.28),carbon,12);
          }
        }
      }
      // Light pockets, layered running lights and front splitter.
      box(sign*.65,.7,-2.346,.8,.202,.083,black);
      if(heavy) {
        for(let i=0;i<3;i++){
          const x=sign*(.413+i*.227);
          box(x,.714,-2.395,.145,.171,.016,red,3);
          box(x,.74,-2.409,.075,.112,.008,0xffaf69,3);
        }
      }else if(low){
        for(const y of [.665,.736]){
          const a=[sign*.14,y,-2.403],b=[sign*.91,y+.068,-2.403];
          tube(a,b,.024,edge,3,5);
          tube(b,[sign*1.06,y+.138,-2.31],.024,edge,3,5);
        }
      }else{
        for(const x of [sign*.533,sign*.824]){
          const disc=(z,r,col,m)=>tube([x,.709,z],[x,.709,z-.021],r,col,m,lod?7:16);
          disc(-2.386,.141,black,12);disc(-2.408,.115,red,3);
          disc(-2.43,.077,0x4a1013,1);disc(-2.452,.043,0xffac69,3);
        }
      }
      box(sign*.737,heavy?.76:low?.486:.577,2.387,.478,.064,.041,0xf4fbff,3);
      box(sign*1.066,.716,-2.16,.041,.056,.287,red,3);
      // Exhaust and carbon surrounds.
      for(const offset of [-.113,.113]) {
        const x=sign*(.72+offset);
        tube([x,.33,-2.254],[x,.33,-2.48],.099,steel,10,lod?6:14);
        tube([x,.33,-2.482],[x,.33,-2.491],.076,black,0,lod?6:14);
        tube([x,.33,-2.492],[x,.33,-2.494],.05,0x8c2a0e,3,lod?6:14);
      }
      if(!lod) {
        for(let k=0;k<5;k++) box(sign*.741,.495+k*.021,-2.377,.477,.009,.024,steel);
        for(let k=0;k<3;k++) box(sign*(.11+.154*k),.198,-2.317,.027,.158,.307,carbon,1);
        box(sign*.491,.396,-2.391,.036,.226,.016,alloy);
        for(const z of [1.345,1.51,1.673]) box(sign*.506,1.018-(z-1.31)*.179,z,.244,.034,.081,carbon,1);
      }
      if(trim==='race'){
        // Paired forward cannons on the rear haunches.
        const x=sign*.985, y=heavy?1.42:1.33;
        box(x,1.034,-.921,.295,.15,.72,black);
        box(x,1.162,-.82,.212,heavy?.38:.26,.419,steel,10);
        box(x,y,-.75,.294,.273,.817,carbon,1);
        box(x,y+.085,-.767,.302,.047,.703,paint,1);
        box(x,y,-1.173,.214,.185,.057,black);
        box(x,y,-1.204,.11,.035,.012,0xffb23c,3);
        tube([x,y,-.46],[x,y,.795],.093,carbon,10,8);
        if(!lod) for(let i=0;i<7;i++) {
          const z=-.334+i*.079;
          tube([x,y,z],[x,y,z+.037],.117,steel,10,8);
        }
        tube([x,y,.755],[x,y,1.058],.12,carbon,1,10);
        tube([x,y,.899],[x,y,.947],.123,paint,1);
        tube([x,y,1.054],[x,y,1.074],.076,black);
        if(!lod){
          for(let j=0;j<4;j++)box(x+sign*.151,y-.008,-1.03+j*.127,.019,.086,.048,alloy,10);
          for(const d of [-1,1])tube([x+d*.103,y+.137,-1.083],[x+d*.103,y+.137,-.46],.019,steel,10,5);
        }
      }
      if(trim==='patrol')continue;
      if(heavy){
        const X=sign*1.1;
        tube([X,.27,-2.48],[X,.89,-2.48],.077,steel,12,6);
        tube([X,.37,-2.48],[X,.37,-1.95],.074,steel,12,6);
        box(X,.49,-2.56,.091,.132,.042,edge,3);
      }else{
        const outer=low?1.228:1.146;
        const tip=low?wing+.29:wing;
        tube([sign*.663,1,-1.825],[sign*.74,wing,-2.106],.047,carbon,1,5);
        if(!lod)tube([sign*.67,wing,-2.125],[sign*.39,1.02,-1.78],.03,alloy,10,5);
        box(sign*outer,tip,-2.17,.047,low?.324:.242,.491,carbon,1);
        box(sign*(outer+.025),tip+.033,-2.183,.014,.052,.309,paint,1);
        for(const z of [-2.287,-2.066]){
          const a=[sign*(low?.32:0),wing,z],b=[sign*outer,tip,z];
          quad(a,b,[b[0],tip+.045,z+.185],[a[0],wing+.045,z+.185],carbon,12);
          tube(a,b,.022,z<-2.1?paint:carbon,1,5);
        }
        if(low)tube([sign*.77,.909,-2.23],[sign*1.228,tip,-2.17],.046,paint,1,6);
      }
    }
    if(heavy){
      box(0,.24,-2.505,2.33,.131,.143,steel,12);
      box(0,1.143,-2.136,2.18,.128,.326,carbon,12);
      box(0,1.153,-2.305,1.6,.041,.02,red,3);
    }
    box(0,.62,-2.247,2.083,.48,.191,paint,1);
    box(0,.729,-2.344,2.07,.198,.062,carbon,1);
    box(0,.702,-2.386,.26,.058,.019,0xff350d,3);
    box(0,.296,-2.25,2.135,.236,.268,carbon,1);
    box(0,.495,-2.354,.683,.227,.088,black);
    box(0,.5,-2.403,.478,.135,.015,0xdeb040,1);
    box(0,.499,-2.416,.423,.1,.017,0x171b1f);
    for(let i=-2;i<=2;i++) box(.063*i,.5,-2.428,.032,.056,.008,0xffda82,3);
    box(0,.447,2.304,1.978,.349,.196,paint,1);
    box(0,.407,2.412,1.36,.186,.025,black);
    box(0,.184,2.21,2.178,.122,.639,carbon,1);
    if(!lod)for(let i=0;i<4;i++){
      const z=heavy?-1.136+i*.085:low?-1.2+i*.17:-1.1+i*.142;
      box(0,(heavy?1.17:1.124)+i*(heavy?.124:low?.058:.081),z,1.68-i*.072,.043,.105,carbon,12);
    }
    return finish();
  }
  // Interchangeable centreline module. Its rear silhouette identifies the active special.
  function mount(slot,heavy) {
    const {tube,box,finish}=mesh();
    const y=heavy?1.311:1.194;
    const ring=(x,z,r,l,col,m)=>tube([x,y,z],[x,y,z+l],r,col,m,10);
    box(0,y-.138,-1.547,.91,.115,.592,black,12);
    for(const d of [-1,1]){
      const x=d*.21;
      if(slot===0){
        ring(x,-1.96,.158,.76,carbon,12);
        ring(x,-1.989,.148,.059,steel,10);
        ring(x,-1.994,.113,.017,black,0);
        ring(x,-2,.063,.009,0x32ddff,3);
        ring(x,-1.51,.16,.073,alloy,10);
      }else if(slot===1){
        for(let i=0;i<5;i++){
          const z=-1.87+i*.14;
          ring(x,z,.193,.083,steel,12);ring(x,z-.05,.163,.052,0x00ffff,3);
        }
        ring(x,-1.935,.095,.035,0xbdffff,3);
      }else if(slot===2){
        if(d===1)for(let i=0;i<2;i++){
          const b=y-.106+i*.19;
          tube([0,b,-1.56],[0,b+.144,-1.56],.35,carbon,12,12);
          tube([0,b+.14,-1.56],[0,b+.176,-1.56],.338,0xff9722,3,12);
        }
        box(d*.372,y,-1.542,.067,.46,.285,steel,10);
      }else{
        for(let i=0;i<3;i++){
          box(x,y-.099+i*.117,-1.47,.118,.069,1.04,steel,12);
          box(x,y-.049+i*.117,-1.477,.101,.026,1.047,0xe258ff,3);
        }
        ring(d*.072,-1.92,.062,.84,0xbf32ff,3);
      }
    }
    return finish();
  }
  function wheel(lod=false) {
    const {tube,quad,finish}=mesh();
    const n=lod?10:24;
    const disc=(x,l,r,col,mat=1,r2=r)=>tube([x,0,0],[x+l,0,0],r,col,mat,n,r2);
    disc(-.19,.317,.424,0x15161a,9);
    disc(.126,.056,.424,0x25262b,9,.384);
    disc(.183,.015,.33,0x444652,10);
    disc(.199,.007,.304,0x101016);
    if(!lod) {
      disc(.208,.01,.251,0x454851);
      disc(.219,.01,.184,0x1c2229);
      for(let j=0;j<10;j++) {
        const p=(r,a,x)=>[x,r*Math.sin(j*Math.PI/5+a),r*Math.cos(j*Math.PI/5+a)];
        quad(p(.065,0,.26),p(.304,.18,.21),p(.304,.352,.21),p(.065,.47,.26),0x757782,10);
        quad(p(.065,0,.26),p(.304,.18,.21),p(.304,.11,.21),p(.065,-.06,.26),carbon,1);
      }
      for(let j=0;j<24;j++){
        const p=(x,a,r=.426)=>[x,r*Math.sin(j*Math.PI/12+a),r*Math.cos(j*Math.PI/12+a)];
        quad(p(-.16,0),p(.125,.117),p(.125,.151),p(-.16,.034),black,9);
        if(j%4===0) tube(p(.258,0,.109),p(.273,0,.109),.015,alloy,10,5);
      }
      disc(.233,.036,.086,alloy,10);
      disc(.27,.002,.055,black);
    }
    return finish();
  }
  function contact(night=false) {
    const {quad,finish}=mesh();
    for(let i=0;i<6;i++) {
      const w=1.02+i*.091,l=2.23+i*.096,x=night?0:-.047*i,z=night?0:-.074*i;
      const alpha=night?(i?.19-.032*i:.53):(i?.125:.64);
      quad([x-w,0,z-l],[x+w,0,z-l],[x+w,0,z+l],[x-w,0,z+l],[alpha,0,0],6);
    }
    if(night)for(const side of [-1,1])for(const end of [-1,1]){
      const x=1.014*side,z=1.46*end;
      quad([x-.27,0,z],[x,0,z+.54],[x+.27,0,z],[x,0,z-.54],[.64,0,0],6);
    }
    return finish();
  }
  // A pair of reflection lobes. Approximate the shader's falloff with
  // nested patches on the flat-shaded CPU path.
  function rearPool(cool,brake,van,signal,low){
    const {tri,quad,finish}=mesh();
    for(const d of [-1,1]){
      const hue=d===signal?[1,.48,.03]:cool?[.01,.66,1]:[1,.046,.014];
      if(!low){
        quad([0,0,-1],[2*d,0,-1],[2*d,0,-6],[0,0,-6],Ruin.mul(hue,brake?.92:.59),21);
        continue;
      }
      for(let i=0;i<5;i++){
        const w=.18+i*.139,h=.48+i*(brake?.63:.43);
        const x=d*(van?.85:.72),z=van?-2.64:-2.43;
        const point=j=>{
          const a=j*Math.PI/4;
          return [x+w*Math.cos(a),0,z+h*(Math.sin(a)-.44)];
        };
        const tint=Ruin.mul(hue,(brake?.26:.165)*(1-.21*i));
        for(let j=0;j<8;j++)tri([x,0,z],point(j),point(j+1),tint,21);
      }
    }
    return finish();
  }
  Object.assign(Ruin,{body,mount,wheel,contact,rearPool});
})();
