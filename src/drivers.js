// Rigid articulated riders. All mesh parts are built once, in metres.
(() => {
  'use strict';
  const {forge,point,compose,axes,add,mul,limb,joint,clamp,depot}=Ruin;
  const black=0x111723,seal=0x20293a,steel=0x5c7185,chrome=0xc9deec;
  const paints=[0xff6419,0x099997,0xbc2236],lights=[0xffdd4f,0x55ffff,0xff4734];
  function suit(role){
    const paint=paints[role],neon=lights[role],heavy=role===2,scout=role===1;
    const width=heavy?.57:scout?.415:.465;
    const torso=forge(({loft,plate,box,tube})=>{
      loft(0,0,0,[[-.07,.31,.225],[.16,.29,.2],[.38,width,.29],[.55,width,.23],[.63,.25,.21]],black);
      plate(0,.035,0,.392,.091,.272,seal);
      plate(0,.037,.147,.115,.067,.03,steel);
      for(let i=0;i<3;i++)plate(0,.128+i*.066,.095,.246+i*.033,.063,.103,i===1?steel:seal);
      loft(0,0,0,[[.28,width*.7,.285],[.39,width,.36],[.51,width+.028,.319],[.576,width*.82,.271]],paint);
      plate(0,.43,.174,.124,.149,.05,black);
      plate(0,.46,.201,.08,.02,.012,neon,3);
      for(const s of [-1,1]){
        plate(s*width*.32,.437,.174,width*.298,.129,.046,heavy?steel:paint);
        box(s*width*.327,.48,.199,.098,.016,.012,neon,3);
        plate(s*.178,.029,.11,.077,.164,.122,black);
        box(s*.178,.059,.174,.062,.017,.014,paint);
        tube([s*.155,.526,.14],[s*.18,.582,-.135],.035,seal,12,6);
        plate(s*.129,.334,-.174,.13,.344,.159,steel);
        for(let i=0;i<3;i++)box(s*.13,.35+i*.039,-.256,.072,.018,.008,neon,3);
        if(heavy) tube([s*.20,.142,-.18],[s*.20,.651,-.18],.074,paint,12,8);
      }
      if(scout){
        tube([.156,.44,-.17],[.168,.852,-.183],.011,steel);
        plate(0,.583,0,.424,.112,.358,seal);
        plate(0,.61,0,.418,.018,.36,neon,3);
      }
      tube([0,.54,0],[0,.705,0],.109,seal,12,8);
    });
    const helmet=forge(({loft,plate,box,tube})=>{
      loft(0,0,0,[[-.15,.17,.205],[-.09,.292,.312],[.063,.315,.32],[.135,.254,.273],[.161,.156,.196]],paint,12,false,.55);
      loft(0,0,0,[[-.054,.302,.344,.022],[.041,.335,.368,.014],[.085,.29,.327,.012]],0x07142c,2,false,.6);
      loft(0,0,0,[[-.009,.332,.374,.016],[.018,.339,.369,.018]],neon,3,false,.55);
      plate(0,.092,.121,.317,.036,.162,black);
      plate(0,.113,.105,.267,.024,.132,paint);
      plate(0,-.108,.13,.196,.105,.105,seal);
      for(let j=-2;j<=2;j++)box(j*.028,-.109,.185,.015,.065,.013,black);
      for(const s of [-1,1]){
        tube([s*.137,-.025,0],[s*.181,-.025,0],.071,seal,12,9);
        tube([s*.183,-.025,0],[s*.19,-.025,0],.043,neon,3,8);
        tube([s*.138,-.049,.061],[s*.099,-.133,.146],.033,paint,12,6);
      }
      if(scout){
        tube([.081,.026,.152],[.081,.026,.25],.062,black,12,10);
        tube([.081,.026,.25],[.081,.026,.26],.044,neon,3);
      }else if(heavy){
        plate(0,.144,-.02,.272,.082,.238,steel);
        plate(0,-.14,.16,.254,.073,.115,paint);
      }else{
        loft(0,0,0,[[.13,.088,.238],[.205,.052,.094,-.065]],black);
        plate(0,.197,-.056,.023,.029,.123,neon,3);
      }
    });
    const shoulder=forge(({plate,box})=>{
      const w=heavy?.266:.198;
      plate(0,0,0,w,.207,.261,black);
      plate(0,.044,.01,w+.035,heavy?.244:.161,.283,paint);
      plate(0,.066,.156,w*.71,.057,.019,seal);
      box(0,.066,.17,w*.53,.015,.012,neon,3);
      if(heavy)plate(0,.16,0,w+.066,.095,.253,steel);
    });
    const upper=forge(({tube,plate})=>{
      tube([0,0,0],[0,.31,0],.08,black,12,7,.068);
      plate(0,.151,0,.167,.14,.163,seal);
    });
    const fore=forge(({loft,plate})=>{
      loft(0,0,0,[[-.04,.14,.155],[.061,.199,.176],[.229,.134,.148],[.3,.108,.105]],steel);
      plate(0,.139,.037,.15,.194,.141,paint);
      plate(0,.229,0,.164,.054,.154,black);
    });
    const glove=forge(({plate})=>plate(0,0,0,.129,.148,.126,seal));
    const leg=forge(({loft,plate,box})=>{
      loft(0,0,0,[[-.034,.144,.134],[.215,.19,.205],[.402,.17,.184]],black);
      plate(0,.203,.074,.16,.235,.1,steel);
      box(0,.218,.128,.11,.055,.017,paint);
      plate(0,.318,0,.202,.057,.201,seal);
    });
    const shin=forge(({loft,plate,box})=>{
      loft(0,0,0,[[0,.114,.15],[.28,.176,.206],[.414,.14,.145]],seal);
      plate(0,.178,.069,.149,.284,.097,paint);
      box(0,.18,.123,.024,.186,.01,neon,3);
      plate(0,.379,.068,.187,.181,.167,steel);
      plate(0,.385,.145,.143,.123,.046,black);
    });
    const boot=forge(({plate})=>{
      plate(0,.046,.048,.175,.083,.34,black);
      plate(0,.116,.055,.168,.102,.307,steel);
      plate(0,.163,-.005,.175,.096,.184,seal);
      plate(0,.089,.178,.165,.045,.088,paint);
    });
    const barrel=scout?.817:heavy?.654:.56;
    const gun=forge(({plate,box,tube})=>{
      plate(0,0,.16,.113,.142,.505,black);
      plate(0,.024,.206,.128,.086,.364,steel);
      plate(0,-.091,.16,.083,.203,.104,black);
      tube([0,0,.314],[0,0,barrel],heavy?.068:.036,steel,12,8);
      tube([0,0,barrel-.129],[0,0,barrel],heavy?.086:.05,black,12,8);
      tube([0,0,barrel],[0,0,barrel+.006],.029,neon,3,8);
      box(0,.086,.22,.054,.043,.168,neon,3);
      if(scout)tube([0,.101,0],[0,.101,.24],.053,black,12,8);
      if(heavy)for(const s of [-1,1])plate(s*.086,0,.26,.105,.173,.366,paint);
    });
    return {torso,helmet,shoulder,upper,fore,glove,leg,shin,boot,gun,barrel,width};
  }

  // Keep the original joints and depth test. Break individual armour bands
  // out of sync, then shed triangles as the voice tails off.
  function desync(part,frame){
    const out=new Float32Array(part.length),age=frame/12;
    const roll=Ruin.random(713+part.length);
    let count=0;
    for(let i=0;i<part.length;i+=30){
      const seed=roll();
      if(seed<age*age*.99)continue;
      const band=Math.floor((part[i+1]+part[i+11]+part[i+21])*7);
      const wave=Math.sin(band*37+frame*13);
      const broken=Math.abs(wave)>.87-age*.48;
      const side=wave<0?-1:1;
      const dx=broken?wave*(.064+.159*age):0;
      const spread=Math.max(0,age-.32)**2;
      for(let j=i;j<i+30;j+=10){
        out.set(part.subarray(j,j+10),count);
        out[count]+=dx+(seed-.5)*spread*3;
        out[count+1]+=spread*(.28+seed);
        if(broken){
          out[count+6]=side<0?.04:1;
          out[count+7]=side<0?.89:.08;
          out[count+8]=side<0?1:.5;
          out[count+9]=3;
        }
        count+=10;
      }
    }
    return out.subarray(0,count);
  }

  function riders(renderer){
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const fragments=new WeakMap();
    function split(part,frame){
      if(!fragments.has(part))fragments.set(part,[]);
      const cache=fragments.get(part);
      return cache[frame]??=desync(part,frame);
    }
    const suits=[0,1,2].map(suit);
    // Solve in rider space. Transform to world once per part, independent of the camera.
    return function pose(e,time) {
      const m=suits[e.role],size=depot.stature(e)/1.9,base=[e.x,0,e.z];
      const root=axes(e.yaw).map(a=>mul(a,size));
      const hit=e.hit/.115,fire=e.flash/.14,step=e.stride,walk=e.pace;
      const dead=e.hp?0:clamp((.9-e.fall)/.68);
      const fall=dead*dead*(3-2*dead);
      const stand=axes();
      const world=v=>point(base,root,...v);
      const glitch=!e.hp&&!reduced?.matches;
      const phase=Math.floor(clamp(1-e.fall/.9)*13);
      const local={draw:(part,pos,frame=stand)=>{
        const geo=glitch?split(part,phase):part;
        if(geo.length)renderer.draw(geo,world(pos),compose(root,frame),hit*.61);
      }};
      const breath=Math.sin(time*3.56+e.x)*.009;
      const load=e.aim?clamp(1-e.aim.left/depot.roles[e.role].wind):0;
      const pelvis=[.025*walk*Math.sin(step),.921+breath-.038*walk*Math.cos(step)**2-.04*load-.712*fall,-.25*fall];
      const twist=(e.turn||0)*hit;
      const chest=axes(.079*walk*Math.sin(step)+.34*twist,-.075+.19*hit+1.57*fall-.06*load,.06*walk*Math.sin(step)+.14*twist);
      const at=(x,y,z)=>point(pelvis,chest,x,y,z);
      local.draw(m.torso,pelvis,chest);
      local.draw(m.helmet,at(0,.797,.059),compose(chest,axes(-.06*walk*Math.sin(step),.059-.124*hit,.073*hit)));
      const grip=at(.083,.471+.044*load,.233-.072*fire);
      const gunFrame=compose(chest,axes(-.119,.065+.179*fire-.21*hit-.269*fall));
      local.draw(m.gun,grip,gunFrame);
      for(const side of [-1,1]){
        const hip=at(side*.119,.003,0);
        const advance=side*Math.sin(step)*.254*walk;
        const lift=Math.max(0,side*Math.cos(step))*.131*walk;
        const x=side*.184+advance*(e.dx*Math.cos(e.yaw)-e.dz*Math.sin(e.yaw));
        const z=-side*.085+advance*(e.dx*Math.sin(e.yaw)+e.dz*Math.cos(e.yaw))+.575*fall;
        const ankle=[x,.134+lift,z];
        const knee=joint(hip,ankle,[side*.31,0,1],.431);
        limb(local,m.leg,knee,hip,stand[2],.414);
        limb(local,m.shin,ankle,knee,stand[2],.404);
        local.draw(m.boot,[x,lift,z],axes(side*.159,.082*lift/.131+.37*fall));
        const shoulder=at(side*m.width*.542,.488,0);
        const wrist=point(grip,gunFrame,side*.022,-.064,side>0?.028:.31);
        const elbow=joint(shoulder,wrist,[side*.665,-1,-.31],.331);
        local.draw(m.shoulder,shoulder,chest);
        limb(local,m.upper,shoulder,elbow,chest[2],.31);
        limb(local,m.fore,elbow,wrist,chest[1],.30);
        local.draw(m.glove,wrist,gunFrame);
      }
      return world(point(grip,gunFrame,0,0,m.barrel));
    };
  }
  Ruin.desync=desync;
  Ruin.riders=riders;
})();
