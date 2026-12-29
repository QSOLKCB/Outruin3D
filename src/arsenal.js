// The weapon pass has its own focal length, moving magazine, slide and forearm.
(() => {
  'use strict';
  const {forge,axes,point,compose,clamp,depot}=Ruin;
  const ink=0x0c121d,casework=0x233045,gunmetal=0x546177,alloy=0xaabbd1;
  function build(w,i){
    const paint=w.colour,breach=i===1,kite=i===2,rail=i===3;
    const length=[.82,.744,.545,1.04][i],span=breach?.2:kite?.137:.161;
    const led=[0x52eaff,0xff7042,0xb5ff74,0x69faff][i];
    const shell=forge(({loft,plate,tube,box,quad})=>{
      // Taper the stock into a bevelled receiver and barrel jacket.
      loft(0,0,0,[[-.113,.102,.104,-.029],[-.077,.125,.12,-.021],[.079,span,.142],[.386,span,.134],[length-.192,span*.73,.107]],casework,12,true);
      plate(0,.02,.166,span+.018,.108,.292,paint);
      if(rail){
        // Exposed superconducting coils down both sides of a central spine.
        plate(0,0,0,.103,.13,.191,ink);
        for(const s of [-1,1]){
          tube([s*.093,-.006,-.015],[s*.093,-.006,.31],.056,gunmetal,12,12);
          for(let j=0;j<6;j++)tube([s*.093,-.006,.019+j*.045],[s*.093,-.006,.036+j*.045],.062,paint,3,12);
          for(const [z,r,c] of [[-.028,.068,ink],[-.044,.052,paint],[-.048,.036,ink],[-.052,.022,led]])
            tube([s*.093,-.006,z+.016],[s*.093,-.006,z],r,c,c===led||c===paint?3:12,12);
        }
      }else if(breach){
        // Two chambers, brass collars, dark striker heads.
        plate(0,-.018,.046,.234,.151,.101,ink);
        for(const s of [-1,1]){
          const x=.058*s;
          for(const [z,r,c] of [[-.024,.059,gunmetal],[-.043,.047,0xc07b26],[-.046,.029,ink],[-.049,.012,0xff482b]])
            tube([x,.003,z+.024],[x,.003,z],r,c,c===0xff482b?3:12,12);
        }
        plate(0,.066,.093,.188,.045,.11,paint);
      }else if(kite){
        plate(0,0,.035,.132,.139,.18,ink);
        for(let j=0;j<4;j++)plate(0,.011,-.052+j*.037,.161,.132,.019,paint);
        plate(0,-.018,-.089,.105,.093,.082,gunmetal);
        plate(0,-.018,-.134,.072,.058,.018,ink);
        for(const s of [-1,1])box(s*.021,-.018,-.146,.009,.04,.008,led,3);
      }else{
        plate(0,.008,.002,span+.004,.148,.069,gunmetal);
        plate(0,-.012,-.036,span*.858,.121,.036,ink);
        plate(0,.006,-.058,span*.64,.064,.015,gunmetal);
        plate(0,.01,-.069,span*.582,.046,.011,ink);
        for(let k=0;k<6;k++)box((k-2.5)*.012,.01,-.077,.007,.025,.006,led,3);
      }
      plate(0,-.119,.142,.074,.199,.107,ink);
      plate(0,-.064,.241,span*.76,.056,.248,gunmetal);
      plate(0,.066,.197,span*.77,.022,.358,ink);
      for(let j=0;j<14;j++)plate(0,.081,.022+j*.025,.098,.015,.015,gunmetal);
      tube([0,.002,.334],[0,.002,length],.043,ink,12,12);
      tube([0,.002,length-.144],[0,.002,length-.082],.052,gunmetal,12,12);
      tube([0,.002,length-.082],[0,.002,length],.057,ink,12,12);
      for(const s of [-1,1]){
        const side=s*(span*.5+.01);
        plate(side,.005,.17,.019,.069,.194,ink);
        box(side*1.11,.029,.163,.008,.007,.136,led,3);
        for(let j=0;j<4;j++){
          const z=.092+j*.045;
          tube([side,-.009,z],[side*1.15,-.009,z],.009,gunmetal,12,6);
        }
        if(!breach&&!rail)plate(s*span*.36,.019,-.018,.024,.088,.09,ink);
        if(!breach&&!rail)for(const y of [-.007,.047])tube([s*span*.36,y,-.065],[s*span*.36,y,-.071],.007,alloy,12,6);
        if(breach){
          tube([s*.073,.011,.296],[s*.073,.011,length-.044],.053,gunmetal,12,10);
          tube([s*.073,.011,length-.17],[s*.073,.011,length],.061,ink,12,10);
          for(let j=0;j<5;j++)plate(s*.101,.049,.322+j*.038,.034,.03,.021,paint);
        }else if(rail){
          plate(s*.085,0,.586,.06,.127,.75,gunmetal);
          plate(s*.092,.051,.608,.049,.043,.69,paint);
          for(let j=0;j<11;j++){
            plate(s*.099,.029,.304+j*.048,.072,.124,.022,ink);
            box(s*.099,.095,.304+j*.048,.041,.008,.012,led,3);
          }
        }else{
          plate(s*.058,.007,kite?.354:.48,.044,.098,kite?.132:.324,gunmetal);
          for(let j=0;j<(kite?3:8);j++)plate(s*.072,.022,.313+j*.04,.026,.056,.022,ink);
        }
      }
      if(kite){
        tube([0,.085,.35],[0,.085,.47],.019,paint,12,10);
        plate(0,-.036,.313,.226,.144,.121,ink);
      }
      if(kite){
        plate(0,.095,.205,.18,.031,.057,ink);
        for(const s of [-1,1]){
          plate(s*.077,.156,.205,.018,.146,.049,gunmetal);
          box(s*.073,.17,.177,.012,.012,.008,led,3);
        }
        plate(0,.231,.205,.174,.014,.054,paint);
      }else if(!breach) {
        // Hollow reflex window or a true open scope tube, centred on the ADS ray.
        const radius=rail?.078:.058,n=rail?20:8;
        const v=(j,r,z)=>[Math.sin(j*2*Math.PI/n)*r,.172+Math.cos(j*2*Math.PI/n)*r,z];
        for(let j=0;j<n;j++){
          const a=.069,b=rail?.271:.113,R=radius+.014;
          quad(v(j,R,a),v(j+1,R,a),v(j+1,R,b),v(j,R,b),gunmetal,12);
          quad(v(j,R,a),v(j+1,R,a),v(j+1,radius,a),v(j,radius,a),ink,12);
          quad(v(j,radius,a),v(j+1,radius,a),v(j+1,radius,b),v(j,radius,b),ink,12);
          if(rail && j%5===0)quad(v(j,R,a-.001),v(j+1,R,a-.001),v(j+1,radius,a-.001),v(j,radius,a-.001),led,3);
        }
        plate(0,.096,.089,.135,.035,.08,casework);
        for(const s of [-1,1])box(.045*s,.103,.046,.02,.006,.004,led,3);
        if(rail)tube([0,.25,.148],[0,.285,.148],.033,ink,12,12);
      }else{
        for(const s of [-1,1]){
          plate(.055*s,.123,.119,.04,.09,.06,ink);
          box(.055*s,.158,.083,.019,.011,.01,led,3);
        }
        plate(0,.108,.536,.03,.1,.037,gunmetal);
        box(0,.157,.513,.016,.018,.014,paint,3);
      }
    });
    const mag=forge(({plate,box,tube})=>{
      if(breach){
        tube([-.111,-.105,.282],[.111,-.105,.282],.111,ink,12,12);
        tube([-.112,-.105,.282],[-.122,-.105,.282],.089,paint,12,12);
      }else{
        plate(0,-.148,.285,.098,.188,.118,ink);
        plate(0,-.227,.285,.111,.045,.141,paint);
        for(let j=0;j<5;j++)box(-.049,-.093-.021*j,.285,.006,.008,.085,rail?led:gunmetal,rail?3:12);
      }
    });
    const slide=forge(({plate,box})=>{
      if(breach){
        plate(0,-.044,.459,.218,.103,.207,paint);
        for(let k=0;k<6;k++)plate(0,-.066,.39+k*.028,.225,.086,.015,ink);
      }else{
        plate(-span*.49,.053,.25,.061,.038,.087,ink);
        box(-span*.69,.053,.242,.008,.019,.043,alloy,12);
      }
    });
    const arm=forge(({tube,plate,box})=>{
      tube([-.322,-.281,-.025],[-.112,-.121,.372],.094,ink,12,10,.067);
      tube([-.26,-.233,.106],[-.157,-.155,.292],.103,gunmetal,12,9,.083);
      tube([-.209,-.197,.184],[-.183,-.173,.231],.103,paint,12,9,.095);
      tube([-.163,-.161,.28],[-.15,-.15,.301],.089,ink,12,10);
      plate(-.085,-.092,.389,.144,.124,.172,casework);
      for(let j=0;j<4;j++){
        plate(-.095,-.058,.34+.034*j,.08,.092,.029,ink);
        box(-.13,-.044,.34+j*.034,.021,.028,.021,gunmetal,12);
      }
      tube([-.119,-.06,.304],[-.098,.002,.378],.036,ink,12,7);
      plate(-.203,-.128,.196,.064,.034,.099,ink);
      box(-.203,-.109,.196,.043,.008,.053,led,3);
      box(-.203,-.102,.196,.008,.008,.035,casework,12);
    });
    const cycle=forge(({tube,box})=>{
      if(rail){
        for(const s of [-1,1]){
          box(s*.093,0,-.057,.033,.079,.009,ink,12);
          for(let j=-1;j<=1;j++)box(s*.093,j*.024,-.063,.023,.009,.005,led,3);
        }
      }else{
        const rad=breach?.023:.014;
        tube([0,0,0],[0,0,.063],rad,breach?0xab2d16:0xb87822,10,8);
        tube([0,0,0],[0,0,.013],rad*1.16,0xffce74,10,8);
        tube([0,0,.063],[0,0,.065],rad*.77,ink,12,8);
      }
    });
    const flash=forge(({tri,tube})=>{
      tube([0,0,0],[0,0,.42],.064,0xfff1b4,3,6,.009);
      for(let i=0;i<7;i++){
        const a=i*6.28/7,k=i%2?.13:.22;
        tri([-.04,0,0],[.04,.042,.09],[k*Math.sin(a),k*Math.cos(a),.17],paint,3);
      }
    });
    return {shell,mag,slide,arm,length,cycle,flash};
  }
  function arsenal(renderer) {
    const models=depot.weapons.map(build);
    return function draw(r,aspect,flash=1,still=false){
      const m=models[r.slot],ads=r.ads,hip=1-ads;
      const impulse=r.recoil/.115,kick=impulse*r.weapon.kick;
      const change=r.swap/.24,phaseReload=1-r.reload/r.weapon.reload;
      const drop=Math.sin(Math.PI*phaseReload);
      const out=clamp((phaseReload-.13)*4)-clamp((phaseReload-.52)*4);
      const rack=Math.sin(Math.PI*clamp((phaseReload-.77)*5));
      const pump=r.slot===1?Math.sin(Math.PI*clamp(r.wait/r.weapon.delay))*.105:0;
      const sway=still?0:hip*r.walk,phase=r.travel*3.48;
      const gf=1.48*Math.min(1,.56+aspect*.46);
      const basis=axes((r.slot===2?-.152:-.191)*hip-.33*drop,.027*hip+.076*kick-.37*change,-.052*hip+.66*drop+.18*change);
      const hand=[hip*(r.slot===2?.171:.19)+sway*.017*Math.sin(phase),-.172-hip*(r.slot===3?.081:.055)+sway*.011*Math.sin(phase*2)+kick*.012-drop*.068-change*.29,.407-.049*kick-.04*ads+(r.slot===2?.039:0)];
      renderer.begin({eye:[0,0,0],basis:axes(),aspect,f:gf},3,r.t,true);
      const place=(x,y,z)=>point(hand,basis,x,y,z);
      renderer.draw(m.shell,hand,basis,.133*impulse*flash);
      renderer.draw(m.slide,place(0,0,-.067*(impulse+rack)-pump),basis);
      renderer.draw(m.mag,place(-out*.081,-out*.36,0),compose(basis,axes(0,out*.45)));
      renderer.draw(m.arm,place(-out*.055,-out*.201,-pump-out*.16),basis);
      if(r.slot===3)renderer.draw(m.cycle,place(0,0,-.061*impulse),basis);
      else if(impulse>0 && impulse<.96){
        const t=1-impulse;
        renderer.draw(m.cycle,place(.1+.51*t,.038+.22*t-.27*t*t,.166-.18*t),compose(basis,axes(t*11,t*6)));
      }
      if(impulse>.5 && flash){
        const size=flash*(impulse-.5)*(1.82-ads)*r.weapon.kick;
        renderer.draw(m.flash,place(0,0,m.length),basis.map(v=>Ruin.mul(v,size)));
      }
      renderer.end?.();
      const [x,y,z]=place(0,0,m.length);
      return [.5+x*gf/(2*z*aspect),.5-y*gf/(2*z)];
    };
  }
  Ruin.arsenal=arsenal;
})();
