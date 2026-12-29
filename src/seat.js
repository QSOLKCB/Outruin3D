// Driver coordinates use metres, +Z forward. The world camera rides the
// chassis. A separate near pass keeps small parts clear of the road's depth.
(() => {
  'use strict';
  const {axes,tangent,centre,slope,height,clamp,mesh,forge,cabinLight}=Ruin;
  const ink=0x080d16,rubber=0x191f29,steel=0x596576;
  function position(g,aspect,camera,still,shake){
    const c=g.cars[0],r=g.r,model=c.model,inside=camera==='cockpit';
    const s=c.s+(inside?-.24:1.09);
    const seat=inside?[-.38,-.33,-.43][model]:0;
    const lift=(inside?[1.29,1.18,1.51]:[1.13,1,1.32])[model];
    const eye=[centre(r,s)+c.x+seat,height(r,s)+lift,s];
    const travel=still?0:clamp(Math.atan2(c.vx,Math.max(c.v,24)),-.23,.23);
    const angle=Math.atan(tangent(r,s)),yaw=angle+.45*travel;
    const grade=Math.atan(slope(r,s)*Math.cos(angle));
    const pitch=grade-(inside?.065:.087)+shake+(still?0:c.pitch*.18);
    const f=(inside?1.38:1.51)*clamp(aspect*.84,.52,1)/(1+(still?0:c.v*.00085));
    return {eye,basis:axes(yaw,pitch,still?0:c.lean*.18),aspect,f};
  }

  function bonnet(model,paint){
    const {box,quad,finish}=mesh(),heavy=model===2,low=model===1;
    const ridge=heavy?.08:low?.02:.048;
    for(const d of [-1,1]){
      const point=(x,z,y=0)=>[d*x,-.48-.14*z+y,1.15+z];
      for(const [a,b,u,v] of [[0,.49,0,0],[.49,.71,0,ridge],[.71,.95,ridge,ridge],[.95,1.13,ridge,-.08]]){
        quad(point(a,0,u),point(b,0,v),point(b,1.29,v),point(a,1.29,u),paint,1.125);
      }
      quad(point(.028,0,.006),point(.17,0,.006),point(.17,1.29,.006),point(.028,1.29,.006),heavy?0xb71b21:ink,1);
      for(let j=0;j<5;j++){
        const z=.58+j*.081;
        box(...point(.386,z,.013),.17,.026,.044,rubber,12);
      }
      box(...point(.833,1.23,ridge+.012),.149,.023,.031,cabinLight[model],3);
    }
    if(heavy){
      box(0,-.506,1.93,.48,.17,.53,steel,10);
      box(0,-.423,1.93,.53,.05,.59,ink,12);
      for(let i=-3;i<=3;i++)box(.061*i,-.48,1.657,.022,.057,.022,rubber,12);
    }
    return finish();
  }

  function dashboard(model){
    const led=cabinLight[model];
    return forge(({plate,box,tube,quad})=>{
      box(0,-.72,.95,3.5,.68,.6,ink,12);
      for(const d of [-1,1]){
        const v=(x,y,z)=>[x*d,y,z];
        quad(v(0,-.34,.67),v(1.7,-.345,.67),v(1.7,-.345,1.39),v(0,-.34,1.39),rubber,12);
        for(const x of [.52,.94]){
          plate(d*x,-.399,.648,.308,.11,.054,steel);
          plate(d*x,-.399,.614,.294,.091,.025,ink);
          for(let i=0;i<4;i++)box(d*x,-.43+i*.021,.597,.268,.004,.021,steel,10);
          box(d*(x-.044),-.397,.582,.037,.017,.008,led,3);
        }
        tube(v(.22,-.329,.68),v(1.31,-.329,.68),.006,led,3,5);
        for(let j=0;j<19;j++)box(d*(.32+.037*j),-.335,.72,.022,.007,.011,steel);
        // Wipers follow the base of the glass.
        tube(v(.12,-.335,1.24),v(.81,-.307,1.27),.009,ink,12,5);
        tube(v(.74,-.343,1.28),v(.25,-.325,1.24),.008,steel,12,5);
      }
      plate(0,-.42,.74,.74,.25,.27,rubber);
      plate(0,-.41,.692,.644,.239,.168,ink);
      for(let j=-1;j<=1;j++)box(j*.059,-.29,.735,.046,.007,.1,model===1?steel:ink,12);
      if(model===2){
        for(const d of [-1,1]){
          tube([.46*d,-.292,.94],[.85*d,-.292,.94],.032,steel,10);
          for(const x of [.48,.83])plate(x*d,-.319,.94,.056,.105,.076,ink);
          for(let i=0;i<5;i++)box((.56+i*.038)*d,-.291,.906,.022,.028,.009,led,3);
        }
      }else if(model===1){
        for(const d of [-1,1])for(let i=0;i<3;i++){
          tube([d*.39,-.335,.88+i*.054],[d*(.69+i*.038),-.335,.88+i*.054],.013,steel,10);
          tube([d*.39,-.322,.88+i*.054],[d*(.49+i*.038),-.322,.88+i*.054],.004,led,3);
        }
      }else for(let i=0;i<9;i++)box(.44+i*.026,-.339,.94,.014,.011,.169,ink);
    });
  }

  function frame(model){
    const {quad,finish}=mesh();
    // Stretch only the peripheral trim with the viewport.
    for(const d of [-1,1]){
      const point=(x,y,z)=>[d*x*z,y*z,z];
      const strip=(a,b,col,mat)=>{
        const tilt=model===2?.09:.21;
        quad(point(a-tilt,.66,.49),point(b-tilt,.66,.49),point(b,-.47,1.05),point(a,-.47,1.05),col,mat);
      };
      strip(.594,.611,steel,10);strip(.611,.716,rubber,12);strip(.716,.86,ink,12);
      quad(point(0,.616,.46),point(.68,.55,.46),point(.68,.7,.46),point(0,.7,.46),ink,12);
    }
    return finish();
  }
  function wheel(model){
    const led=cabinLight[model],m=mesh(),{tube,box}=m;
    Ruin.steering(m,[0,0,0],led,0);
    const p=(a,r)=>[Math.sin(a)*r,Math.cos(a)*r,0];
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      tube(p(a,.182),p(a+Math.PI/16,.182),.025,i===0||i===31?led:rubber,12,7);
    }
    for(const d of [-1,1]){
      box(d*.105,0,0,.088,.058,.044,steel,12);
      box(d*.108,0,-.025,.061,.045,.009,ink,12);
      for(let j=-1;j<=1;j++)box(d*(.107+.015*j),.007,-.032,.01,.007,.005,led,3);
      // Thumb, palm and stitched knuckle pads turn with the rim.
      const hand=(x,y,z)=>[x*d,y,z];
      tube(hand(.275,-.142,-.08),hand(.191,.025,-.031),.054,ink,12,9,.046);
      tube(hand(.234,-.062,-.062),hand(.225,-.045,-.057),.056,led,12,9);
      for(let i=0;i<4;i++)tube(hand(.192,.066-i*.022,.009),hand(.195,.066-i*.022,-.058),.016,i===0?steel:rubber,12,7);
      tube(hand(.195,.016,-.069),hand(.146,.049,-.035),.022,rubber,12,8);
    }
    return m.finish();
  }

  function cluster(ctx,g,motor,w,y,scale,contrast){
    const c=g.cars[0],accent=contrast?'#e3ff52':['#ffc341','#54faff','#ff7650'][c.model];
    const {gear,rate}=motor;
    const rev=clamp(rate/5);
    ctx.save();ctx.translate(w/2,y);ctx.scale(scale/500,scale/500);
    const rect=(x,y,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,a,b);};
    const label=(s,x,y,size,col='#fff')=>{
      ctx.fillStyle=col;ctx.font='italic 900 '+size+'px Arial,sans-serif';
      ctx.textAlign='center';ctx.fillText(s,x,y);
    };
    rect(-86,-37,172,83,'#253240');
    rect(-84,-36,168,81,'#060b12');
    for(let i=0;i<21;i++){
      const top=5+Math.floor(i*.36);
      rect(-77+i*7.4,-17-top,6,top,i<rev*21?(i>16?'#ff5428':accent):'#273041');
    }
    rect(-76,-13,40,36,accent);
    label(c.down?'–':gear,-57,16,31,'#10141c');
    label(Math.round(c.v*3.6),6,18,40);
    label('KM/H',60,13,12,accent);
    const left=Ruin.combat(g)?Ruin.weapons[c.slot].code+' '+Ruin.ammo(c):g.rally?(g.rally.high?'HIGH':'DIP'):Ruin.garage[c.model].name;
    label(left,-44,35,12,accent);
    label(c.down?'REBOOT':c.jam?'JAM':c.hot?'HOT':c.hp<(c.capacity||c.spec.hp)*.4?'ARMOUR !':c.nitro?'BOOST':'',44,35,12,'#ff945b');
    const q=g.pursuit;
    let charge=c.boost;
    if(q)charge=q.turbo?q.turbo/3:1-q.spent/q.turbos;
    else if(g.courier||g.trial||g.drift||g.rally)charge=c.s/g.end;
    rect(-76,40,152,3,'#26383e');rect(-76,40,152*clamp(charge),3,'#52edff');
    ctx.restore();
  }
  function interior(pass,ctx,g,coach,memo,inside,options){
    const c=g.cars[0],m=c.model,{width:w,height:h}=ctx.canvas;
    const aspect=w/h,paint=c.patrol?c.paint:coach.paint(m);
    const compact=aspect<1.25;
    const scale=Math.min(h,w*.86);
    const y=h*(compact?.64:(options.touch||g.pursuit)?.726:.845);
    pass.begin({eye:[0,0,0],basis:axes(),aspect,f:1.6},g.route,g.clock,true);
    pass.draw(memo('bonnet/'+m+'/'+paint,()=>bonnet(m,paint)),[inside?.29:0,inside?0:-.27,0]);
    if(!inside)return;
    pass.draw(memo('dash'+m,()=>dashboard(m)),[0,compact?.106:0,0]);
    pass.draw(memo('frame'+m,()=>frame(m)),[0,0,0],[[aspect,0,0],[0,1,0],[0,0,1]]);
    const angle=-c.steer*1.07;
    const basis=axes(0,0,angle).map(v=>Ruin.mul(v,.84*scale/h));
    const centreY=compact?.78:options.touch?.894:.937;
    pass.draw(memo('rim/seat'+m,()=>wheel(m)),[0,(.5-centreY)/1.6,.5],basis);
    ctx.clearRect(0,h*(compact?.61:.71),w,h*.4);
    const motor=options.motor??Ruin.revs.motor(Ruin.revs.create(),g,0);
    cluster(ctx,g,motor,w,y,scale*options.hudScale/100,options.contrast);
  }
  Ruin.seat={position,interior};
})();
