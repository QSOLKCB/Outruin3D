// Deterministic 96 m road chunks. Only the visible neighbourhood stays resident.
(() => {
  'use strict';
  const {mesh,random,centre,height,bend,rgb,mul}=Ruin;
  function horizon(route) {
    const {tri,quad,finish}=mesh(), rng=random(714);
    for(let j=0;j<3;j++) {
      const radius=480-j*78;
      let last;
      for(let i=0;i<=270;i++) {
        const a=i*Math.PI/135;
        const x=radius*Math.sin(a),z=radius*Math.cos(a);
        const h=radius*(.083+.046*Math.sin(a*14+j)+.036*Math.cos(a*27-6*j)+.042*rng()+.043*Math.sin(a*7+j*3));
        const p=[x,route===1 && x>0?h*.15:h,z],q=[x,-80,z];
        if(last) {
          const tint=[0x844145,0x48677a,0x34315c][route];
          const col=mul(rgb(tint),1.12-.20*j);
          quad(last[0],p,q,last[1],col,3);
          tri(last[0],p,[x-16,-8,z-7],mul(col,.84+rng()*.24),3);
        }
        last=[p,q];
      }
    }
    return finish();
  }
  function road(r,route,index) {
    const {tri,quad,box,tube,finish}=mesh();
    const start=index*96, rng=random(r.seed+index*7919), night=route===2, bay=route===1;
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
      const shade=bay?[0x4d6c67,0x778579,0x737869,0x807462,0x78765a,0x4e6545]:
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
    function sign(x,s,d) {
      pole(x,s,1.03,.15,2.28,.15,0x424246);
      pole(x,s,1.97,2.32,1.48,.117,0x18171d);
      const v=(a,b)=>pt(x+d*a,s-.074,1.97+b);
      for(const a of [-.84,.018]) for(const k of [-1,1])
        quad(v(a,.595*k),v(a+.438,.595*k),v(a+1,0),v(a+.561,0),accent,3);
    }
    for(let a=start;a<start+96;a+=6) {
      const b=a+6;
      strip(a,b,-10.6,10.6,0,night?0x27273c:0x414248,4);
      strip(a,b,-10.7,-240,-.08,ground,7,-8);
      strip(a,b,10.7,240,-.08,bay?0x347899:ground,bay?11:7,bay?-16:-8);
      if(a%12===0) for(const x of [-4.1,0,4.1]) strip(a,a+4.4,x-.079,x+.079,.014,0xefeadd);
      for(const d of [-1,1]) {
        strip(a,b,8*d,8.18*d,.012,0xffffff);
        strip(a,b,8.43*d,9.18*d,.015,a%12===0?night?0x993c70:0xc03621:0xeee5d0);
        strip(a,b,9.45*d,10.7*d,.011,0x524c4c,6);
        const x=10.41*d;
        strip(a,b,x,x,.334,0x5b6068,0,.762);
        strip(a,b,x-d*.115,x+d*.117,.772,0x97999b,10);
        strip(a,b,x-.04*d,x-.04*d,.55,night?(d>0?0x00daff:0xff2c94):0x90959c,night?3:10,.654);
        pole(x,a,.48,.175,1.02,.206,0x36363c);
        pole(x-d*.173,a,.847,.152,.124,.103,d>0?0xff4428:0xffeeae,3);
        if(a%24===0 && Math.abs(bend(r,a+24))>.003 && bend(r,a+24)*d<0) sign(d*11.3,a,-d);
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
        strip(a,a+2.35,-10,10,.028,[.24,0,0],6);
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
          box(x,h*.5-5,s,w,h,w,0x252139,5);
          box(x,h-4.73,s,w,.39,w,0xff5876,3);
          for(let j=0;j<h-12;j+=3.7)
            box(x,j+4,s-w/2-.05,w*.78,.45,.13,rng()>.7?0xffb561:0x8474b5,3);
        } else {
          mesa(x,s,w,9+rng()*34);
          if(k%2===0) mesa(x+d*w,s+12,w*.66,16+rng()*36);
        }
      }
      for(let k=0;k<37;k++) {
        const s=start+rng()*96,x=d*(12+rng()*19),h=.38+1.23*rng(),v=pt(x,s,-.55);
        if(!night && k%7===0) {
          if(bay) {
            tube(v,pt(x,s,6*h),.21,0x4c3b32,0,5);
            for(let j=0;j<7;j++) {
              const a=j*.898;
              tri(pt(x-.61,s,5.5*h),pt(x+.61,s,6.5*h),pt(x+Math.cos(a)*3.6,s+Math.sin(a)*3.6,h*4.46),0x244d38);
            }
          } else {
            pole(x,s,1.5*h,.33,4*h,.34,0x425336);
            for(const l of [-1,1]) {
              pole(x+l*.377,s,(l+2)*.5*h,.81,.25,.27,0x435336);
              pole(x+l*.67,s,(l+3)*.5*h,.23,h,.264,0x3c5035);
            }
          }
        } else {
          for(let j=0;j<7;j++) tri([v[0]-.22,v[1],s],[v[0]+.22,v[1],s+.24],
            [v[0]+rng()*2-1,v[1]+.27+rng()*h*1.13,s+rng()*2-1],night?0x231d37:bay?0x455b3c:0x98643a);
        }
      }
    }
    // Repeating gantries and a chequered finish gate.
    const finishAt=r.km*1000;
    const gate=finishAt>=start && finishAt<start+96 ? finishAt : index%5===0?start+68:null;
    if(gate!==null && gate<=finishAt) {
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
  Object.assign(Ruin,{road,horizon});
})();
