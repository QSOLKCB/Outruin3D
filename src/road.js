// Deterministic 96 m road chunks. Only the visible neighbourhood stays resident.
(() => {
  'use strict';
  const {mesh,random,centre,height,bend,rgb,mul}=Ruin;
  function horizon(route,caseIndex=-1) {
    const {tri,quad,finish}=mesh(), rng=random(714);
    for(let j=0;j<3;j++) {
      const radius=480-j*78;
      let last;
      for(let i=0;i<=270;i++) {
        const a=i*Math.PI/135;
        const x=radius*Math.sin(a),z=radius*Math.cos(a);
        const h=radius*(.083+.046*Math.sin(a*14+j)+.036*Math.cos(a*27-6*j)+.042*rng()+.043*Math.sin(a*7+j*3));
        const p=[x,route===1 && caseIndex<8 && x>0?h*.15:h,z],q=[x,-80,z];
        if(last) {
          const tint=caseIndex>=5?0x151b3a:caseIndex===2?0x244753:caseIndex===4?0x2f455b:[0x844145,0x48677a,0x34315c][route];
          const col=mul(rgb(tint),1.12-.20*j);
          quad(last[0],p,q,last[1],col,3);
          tri(last[0],p,[x-16,-8,z-7],mul(col,.84+rng()*.24),3);
        }
        last=[p,q];
      }
    }
    return finish();
  }
  // Shared longitudinal samples give neighbouring chunks the same edge vertices.
  function verge(route,x,s){
    const d=Math.abs(x)-10.6;
    if(route===1 && x>0)return -Math.min(3.7,d*.55);
    if(route===2)return -.07*Math.min(12,d);
    const u=s*.041+x*.096;
    const ridges=.54+.24*Math.sin(u)+.19*Math.cos(.094*s-x*.18)+.12*Math.sin(u*3.4);
    return Math.min(1,d*.21)*(-.23+Math.min(38,d)*(route===1?.49:.28)*ridges);
  }
  function road(r,route,index,low=false,caseIndex=-1) {
    const {tri,quad,box,tube,finish}=mesh();
    const start=index*96, rng=random(r.seed+index*7919), night=route===2, bay=route===1;
    const rally=caseIndex>=8,forest=caseIndex===2 || (rally && route!==0),courier=caseIndex>=5 && !rally;
    const terrain=(x,s)=>forest?verge(1,-Math.abs(x),s):verge(route,x,s);
    const pt=(x,s,h=0)=>[centre(r,s)+x,height(r,s)+h,s];
    const ground=night?0x4c415e:bay?0xa39c70:0xca8553;
    const accent=night?0x01f5ff:0xffbd24;
    function strip(a,b,x1,x2,h,col,material=8,h2=h) {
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
          tube(p(d*(2-t*.098),t),p(-d*(2-f*.098),f),.071,dark,0,4);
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
    function mesa(x,s,w,h) {
      const y=height(r,s)-3;
      const count=9, radii=Array.from({length:count},()=>.77+rng()*.32);
      const levels=[[0,1.28],[.27,.77],[.36,.68],[.74,.56],[.78,.52],[.96,.48],[1,.425]];
      const shade=bay||forest?[0x4d6c67,0x778579,0x737869,0x807462,0x78765a,0x4e6545]:
        [0xa95f43,0xcd774b,0x9f4831,0x763936,0xad5435,0xe79358];
      function vert(i,k) {
        const a=i*Math.PI*2/count,rad=w*radii[i%count]*levels[k][1];
        return [x+rad*Math.cos(a),y+levels[k][0]*h+Math.sin(i%count)*.032*h,s+rad*.885*Math.sin(a)];
      }
      for(let i=0;i<count;i++) {
        for(let k=0;k<levels.length-1;k++)
          quad(vert(i,k),vert(i+1,k),vert(i+1,k+1),vert(i,k+1),mul(rgb(shade[k]),.88+.25*rng()),5);
        tri(vert(i,6),vert(i+1,6),[x,y+h,s],shade[5],5);
      }
    }
    // Intersect the local ground instead of relying on a constant roadside elevation.
    function pine(x,s,h,far) {
      const base=pt(x,s,terrain(x,s)-1.12),X=base[0],Y=base[1];
      if(!far)tube(base,[X,Y+h*.7,s],.16,0x483427,0,4,.06);
      // Distant crowns are crossed cutouts, near crowns have three tapered tiers.
      for(let j=0;j<(far?2:3);j++){
        const y=Y+h*(.17+j*.207),w=h*(.21-j*.041);
        const top=[X,y+h*.45,s],shade=[0x123a34,0x225243,0x387047][j];
        for(let k=0;k<(far?2:6);k++){
          const p=a=>[X+Math.sin(a)*w,y,s+Math.cos(a)*w];
          const angle=k*(far?Math.PI/2:Math.PI/3);
          tri(p(angle),top,p(angle+(far?Math.PI:Math.PI/3)),shade);
        }
      }
    }
    function cactus(x,s,h){
      const base=pt(x,s,terrain(x,s)-.44);
      const v=(a,b)=>[base[0]+a,base[1]+b*h,s];
      tube(base,v(0,3.7),.225,0x4d733e,0,6,.155);
      for(const d of [-1,1]){
        const a=1.4+d*.32;
        tube(v(0,a),v(.67*d,a+.23),.136,0x41593c,0,5);
        tube(v(.67*d,a+.16),v(.69*d,a+1.28),.144,0x60763e,0,5,.109);
        if(!low)tube(v(.69*d,a+1.28),v(.69*d,a+1.39),.106,0xd74926,0,5,.081);
      }
    }
    function sign(x,s,d) {
      pole(x,s,1.03,.15,2.28,.15,0x424246);
      pole(x,s,1.97,2.32,1.48,.117,0x18171d);
      const v=(a,b)=>pt(x+d*a,s-.074,1.97+b);
      for(const a of [-.84,.018]) for(const k of [-1,1])
        quad(v(a,.595*k),v(a+.438,.595*k),v(a+1,0),v(a+.561,0),accent,3);
    }
    if(rally)return Ruin.rallyView.road(r,route,start,low,{quad,finish,pt,pole,strip,terrain,pine,mesa,cactus});
    for(let a=start;a<start+96;a+=6) {
      const b=a+6;
      strip(a,b,-10.6,10.6,0,courier?0x252b40:night?0x27273c:0x414248,4);
      for(const d of [-1,1]){
        const sea=bay && d>0;
        const steps=sea?[10.6,13,18,245]:[10.6,12,15,19,25,32,46,65,96,152,245];
        const bank=(x,s)=>pt(d*x,s,terrain(d*x,s));
        for(let i=1;i<steps.length;i++){
          const l=steps[i-1],u=steps[i];
          const tint=sea?0x137b99:bay||forest?(u>19?0x537344:0x918263):ground;
          quad(bank(l,a),bank(l,b),bank(u,b),bank(u,a),tint,sea?11:7);
        }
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
        if(!r.corners && a%24===0 && Math.abs(bend(r,a+24))>.003 && bend(r,a+24)*d<0) sign(d*11.3,a,-d);
      }
    }
    if(bay) {
      for(let a=start;a<start+96;a+=48) {
        for(const d of [-1,1]) {
          pole(d*11.31,a,7.2,1.3,15.6,1.3,0x913731);
          for(let i=1;i<7;i++)
            tube(pt(d*11.31,a,14),pt(d*10.82,a+i*3.86,.28),.062,0xeee9d7,0,4);
        }
        pole(0,a,13.6,23.5,1.33,1.1,0xb24835);
        // Cast backwards from the *next* span, inside this chunk. Blending
        // across a boundary before the previous chunk draws would tint the sky.
        for(let i=0;i<3;i++)strip(a+41-i*.34,a+42.75+i*.34,-10,10,.028+i*.002,[.14,0,0],6);
        for(let i=0;i<5;i++){
          const v=(x,z)=>pt(x,a+8+i*3.33+z,.037);
          quad(v(-10,0),v(5,-6),v(5,-5.89),v(-10,.11),[.26,0,0],6);
        }
        for(const d of [-1,1]){
          pole(d*11.31,a,15.04,1.36,.12,1.36,0xffb22e,3);
          pole(d*11.31,a,15.49,.42,.28,.42,0xff1d0b,3);
        }
      }
      if(!low){
        for(let j=0;j<7;j++)mesa(centre(r,start)+49+rng()*125,start+rng()*96,3+rng()*11,4+rng()*9);
        if(index%4===0){
          const s=start+71,x=71;
          for(let i=0;i<6;i++)tube(pt(x,s,i*3-5),pt(x,s,i*3-2),2.46-i*.19,i%2?0xe93424:0xf1ebdc,0,9,2.27-i*.19);
          pole(x,s,13.4,3.72,.75,3.72,0x242d43);
          pole(x,s,14.76,2.05,1.85,2.05,0xffed98,3);
          pole(x,s,15.81,3.21,.37,3.21,0xb31917);
        }
      }
    } else if(forest){
      for(const d of [-1,1]){
        const s=start+48;
        pole(d*11.5,s,4,.174,8,.174,0x152431);
        pole(d*10.4,s,8,2.58,.193,.34,0xffce76,3);
      }
    } else if(!night) truss(18,start+22);
    if(night) {
      for(let a=start;a<start+96;a+=24) {
        for(const d of [-1,1]) {
          pole(d*10.9,a,4,.211,8,.211,0x343447);
          pole(d*9.38,a,7.95,3.26,.143,.24,0xf9d9ff,3);
          if(index%3===0) pole(d*10.4,a,4,.44,8,.45,d>0?0x00ccff:0xff5089,3);
        }
        if(index%3===0) pole(0,a,8,21,.32,.43,0xbc7bff,3);
      }
    }
    for(const d of [-1,1]) {
      if(bay && d>0) continue;
      for(let k=0;k<9;k++) {
        const s=start+rng()*96,w=6+rng()*20;
        const x=centre(r,s)+d*(21+w*1.75+rng()*84);
        if(night) {
          const h=11+rng()*61;
          box(x,h*.5-5,s,w,h,w,0x252139,15);
          box(x,h-4,s,w*.66,2.76,w*.7,0x192237);
          box(x+w*.32,h-2,s,.13,6,.13,0x0d1124);
          box(x+w*.32,h+1,s,.24,.3,.24,0xff4455,3);
          box(x,h-4.73,s,w,.39,w,0xff5876,3);
          for(let j=0;j<h-12;j+=low?3.7:19.5)
            box(x,j+4,s-w/2-.05,w*.78,.45,.13,rng()>.7?0xffb561:0x8474b5,3);
        } else {
          mesa(x,s,w,9+rng()*34);
          if(k%2===0) mesa(x+d*w,s+12,w*.66,16+rng()*36);
        }
      }
      if(night){
        for(let i=0;i<4;i++) {
          const s=start+i*24+8,h=11+32*rng(),x=d*(24+9*rng());
          const col=(index+i)%2?0x00dbff:0xf93988;
          pole(x,s,h*.5-2,14,h,15,0x24203e,15);
          pole(x,s,h-2,14.24,.18,15.24,col,3);
          pole(x-d*7,s-7.5,h*.46,.264,h*.73,.242,col,3);
          for(let j=0;j<4;j++)pole(x-d*6,s-7.58,5+j*1.11,2.21,.21,.13,col,3);
        }
        if(d===1 && index%3===1) {
          pole(0,start+49,13,76,4,7,0x181424,15);
          pole(0,start+49,11.06,76,.21,7.2,0xff4597,3);
        }
        continue;
      }
      const plants=random(r.seed+index*6029+d);
      if(bay || forest)for(let j=0;j<(low?32:92);j++){
        const s=start+plants()*96,x=d*(15+plants()*48);
        pine(x,s,6+plants()*10,low || Math.abs(x)>29);
      }
      for(let k=0;k<(low?26:67);k++) {
        const s=start+plants()*96,x=d*(12.2+plants()*15),h=.48+1.12*plants();
        const v=pt(x,s,terrain(x,s)-.38);
        if(!bay && !forest && k%7===0)cactus(x,s,h);
        else if(k%3===0){
          const peak=[v[0]-.22,v[1]+h*1.07,s+.2];
          const ring=i=>[v[0]+h*1.2*Math.cos(i*1.257),v[1]-.49,s+h*Math.sin(i*1.257)];
          for(let j=0;j<5;j++)tri(ring(j),ring(j+1),peak,bay||forest?0x766d60:0x974b33,5);
        }else for(let j=0;j<7;j++)tri([v[0]-.22,v[1],s],[v[0]+.22,v[1],s+.24],
          [v[0]+plants()*2-1,v[1]+.27+plants()*h*.92,s+plants()*2-1],bay||forest?0x455b3c:0x96613a);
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
  Object.assign(Ruin,{road,horizon,gateMesh,verge});
})();
