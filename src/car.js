// Bespoke lofted body shells. +Z is the nose. The wheel centres are 2.92 m apart.
(() => {
  'use strict';
  const {mesh}=Ruin;
  const carbon=0x151720,black=0x080c12,steel=0x5a6170,alloy=0x92989c,glass=0x102942;
  const red=0xff1824;
  function body(model,paint,lod=false) {
    const {box,quad,tube,finish}=mesh();
    const heavy=model===2, low=model===1, stripe=heavy?0xb71b21:0x12171c;
    // Length, half-width, shoulder height, crown height, half cabin width.
    const sections=[
      [-2.32,1.01,.81,.92,.74],[-2.19,1.13,.93,1.0,.83],
      [-1.46,1.16,1.01,1.075,.9],[-1.13,1.13,.99,1.1,.9],
      [-.52,1.07,.94,heavy?1.54:low?1.32:1.45,.745],
      [.32,1.05,.91,heavy?1.52:low?1.29:1.42,.732],
      [1.12,1.13,.95,.968,.91],[1.49,1.14,.957,.916,.92],
      [2.12,1.09,.78,.766,.9],[2.38,.94,.61,.643,.83]
    ];
    box(0,.42,.03,1.81,.56,4.51,black);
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
          }
        }
      }
      // Light pockets, layered running lights and front splitter.
      box(sign*.65,.7,-2.346,.8,.202,.083,black);
      const lamp=low?0x85fbff:red;
      for(let i=0;i<(heavy?3:1);i++) {
        box(sign*(heavy?.414+i*.227:.639),.713,-2.395,heavy?.167:.712,.067,.016,lamp,3);
        box(sign*(heavy?.414+i*.227:.639),.73,-2.406,heavy?.167:.712,.012,.008,0xffac69,3);
      }
      box(sign*.677,.636,-2.399,.58,.016,.019,red,3);
      box(sign*.785,.577,2.387,.455,.064,.041,0xf4fbff,3);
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
      // Paired forward cannons on the rear haunches.
      const x=sign*.985, y=heavy?1.42:1.33;
      box(x,1.034,-.921,.295,.15,.72,black);
      box(x,1.162,-.82,.212,.26,.419,steel,10);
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
      const wing=heavy?1.20:low?1.49:1.375;
      tube([sign*.697,.92,-1.874],[sign*.697,wing,-2.116],.053,carbon,1,5);
      box(sign*1.123,wing,-2.133,.04,.205,.488,carbon,1);
      box(sign*1.148,wing+.029,-2.167,.011,.035,.308,paint,1);
    }
    const wing=heavy?1.20:low?1.49:1.375;
    box(0,wing,-2.14,2.25,.069,.334,carbon,1);
    box(0,wing+.032,-2.296,2.247,.052,.04,paint,1);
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
    if(!lod) for(let i=0;i<4;i++) box(0,1.124+i*(heavy?.097:low?.047:.075),-1.10+i*.142,1.68-i*.056,.047,.11,carbon,1);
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
      disc(.233,.036,.086,alloy,10);
      disc(.27,.002,.055,black);
    }
    return finish();
  }
  function contact() {
    const {quad,finish}=mesh();
    for(let i=0;i<6;i++) {
      const w=1.02+i*.091,l=2.23+i*.096,x=-.047*i,z=-.074*i;
      quad([x-w,0,z-l],[x+w,0,z-l],[x+w,0,z+l],[x-w,0,z+l],[i?.125:.64,0,0],6);
    }
    return finish();
  }
  Object.assign(Ruin,{body,wheel,contact});
})();
