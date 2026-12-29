// Patrol equipment and low-poly civilian traffic. +Z is forward.
(() => {
  'use strict';
  const {mesh}=Ruin;
  const trim=0x101629,navy=0x103c86,white=0xf3f6fe,yellow=0xffc337;
  const roof=model=>[1.546,1.422,1.724][model];

  function patrolKit(model){
    const {box,tube,quad,finish}=mesh(),h=roof(model);
    box(0,h+.067,-.11,1.64,.122,.322,trim,12);
    box(0,h+.15,-.11,1.72,.064,.35,0x535765,10);
    box(0,h+.17,-.113,.342,.115,.36,trim,12);
    box(0,h+.166,-.295,.2,.051,.022,0xf7ffff,3);
    // Push bar, deck spoiler, whip antennas and alternating reflective checks.
    box(0,.36,2.62,2.18,.22,.15,trim,12);
    const deck=model===2?1.31:1.108;
    box(0,deck,-2.188,2.164,.095,.28,navy,1);
    box(0,deck+.045,-2.31,2.113,.018,.062,white,3);
    box(0,deck-.081,-2.208,2.038,.12,.19,trim,12);
    for(const d of [-1,1]){
      tube([d*.41,.23,2.6],[d*.41,.91,2.57],.069,trim,12);
      tube([d*.41,.84,2.57],[d*1.06,.69,2.57],.048,trim,12);
      tube([d*1.06,.69,2.57],[d*1.06,.34,2.6],.047,trim,12);
      box(d*.74,h-.034,-.11,.093,.19,.216,trim,12);
      tube([d*.88,1.026,-1.64],[d*.98,1.91+d*.131,-1.95],.016,trim,12,5,.006);
      tube([d*.88,1.016,-1.64],[d*.894,1.186,-1.69],.046,trim,12,6,.023);
      for(let i=0;i<6;i++){
        const x=.082+i*.163;
        box(d*x,deck-.076,-2.309,.155,.095,.019,i%2?white:navy,3);
        for(let j=0;j<2;j++)box(d*1.099,.575+j*.133,-.8+.296*i,.048,.13,.295,(i+j)%2?navy:white,1);
      }
      const point=(x,y)=>[x*d,y,-2.409];
      for(let i=0;i<3;i++){
        const a=.38+.214*i;
        quad(point(a,.47),point(a+.116,.47),point(a+.198,.582),point(a+.082,.582),yellow,3);
      }
    }
    // A raised, rear-facing plate remains legible at chase-camera scale.
    const y=deck+.148;
    box(0,y,-1.988,1.29,.218,.14,trim,12);
    const letters=[[7,5,7,4,4],[7,5,5,5,7],[4,4,4,4,7],[7,2,2,2,7],[7,4,4,4,7],[7,4,6,4,7]];
    letters.forEach((rows,i)=>rows.forEach((bits,j)=>{
      for(let k=0;k<3;k++)if(bits&(4>>k)){
        const x=(i*4+k-11.5)*.046,b=y+(.049-j*.033);
        quad([x,b,-2.064],[x+.046,b,-2.064],[x+.046,b+.033,-2.064],[x,b+.033,-2.064],white,3);
      }
    }));
    return finish();
  }
  function beacon(d){
    const {box,finish}=mesh();
    const lamp=d>0?0xff162a:0x007bff;
    box(0,0,0,.646,.14,.349,lamp,3);
    for(let i=-2;i<=2;i++){
      box(i*.127,0,-.18,.104,.102,.024,d>0?0xff6868:0x85f7ff,3);
      box(i*.127,0,-.198,.067,.046,.019,white,3);
    }
    return finish();
  }
  // Pick a silhouette from existing spawn data. Rendering never advances AI RNG.
  function variant(c){
    if(c.van)return 'van';
    return ['saloon','cab','estate','saloon'][(c.lane+c.paint)%4];
  }
  // Share the lenses between all paints and both detail levels. Depth
  // testing keeps a distant indicator behind the car in front of it.
  function warning(van,side,brake){
    const {box,finish}=mesh(),z=van?-2.65:-2.25;
    if(side)box(side*(van?.85:.74),van?1.18:.69,z,.4,.18,.03,0xffb51b,3);
    if(brake)box(0,van?2.01:.84,z,.84,.11,.03,0xff1808,3);
    return finish();
  }
  function trafficBody(col,van,type=van?'van':'saloon',lod=false){
    const {box,quad,tube,finish}=mesh(),glass=0x132539,steel=0xa1b2be;
    const taxi=type==='cab',wagon=type==='estate',paint=taxi?0xffb320:col;
    const l=van?2.56:2.163,w=van?1.07:.963;
    box(0,.55,0,2*w,.61,2*l,paint,1);
    box(0,.26,0,2*w,.17,2*l+.04,trim);
    if(van){
      box(0,1.32,-.424,2*w,1.54,4.27,paint,1);
      box(0,1.211,1.931,2.09,.761,.57,paint,1);
      box(0,1.672,1.98,2.03,.48,.62,glass,2);
      box(0,1.977,1.92,2.09,.145,.75,paint,1);
      box(0,1.253,-l-.013,.036,1.62,.029,trim);
    }else{
      const sections=[[-l,w,.845],wagon?[-2.13,w,1]:[-1.55,w,.936],
        [wagon?-1.93:-.79,.815,1.48],[.55,.793,1.48],[1.34,w,.94],[l,w,.816]];
      for(let j=1;j<sections.length;j++){
        const [z,x,h]=sections[j-1],[b,u,v]=sections[j];
        const window=j===2 || j===4;
        quad([-x,h,z],[x,h,z],[u,v,b],[-u,v,b],window?glass:paint,window?2:1);
        for(const d of [-1,1]){
          const side=j>=2&&j<=4;
          quad([d*x,h,z],[d*u,v,b],[d*w,.847,b],[d*w,.847,z],side?glass:paint,side?2:1);
          if(!lod&&side){
            tube([d*x,h,z],[d*u,v,b],.036,paint,1,5);
            tube([d*x,h,z],[d*w,.841,z],.049,paint,1,5);
          }
        }
      }
      if(wagon)box(0,1.49,-1.94,1.74,.075,.24,trim,12);
      if(taxi){
        box(0,1.558,-.16,.74,.16,.26,trim,12);
        box(0,1.582,-.16,.61,.098,.29,0xffd65b,3);
      }
    }
    // Silhouette, headlamps, tail lights and tyres survive the distant LOD.
    box(0,.62,l+.014,1.21,.253,.045,trim);
    for(const d of [-1,1]){
      box(d*(w-.218),van?.977:.637,-l-.021,van?.16:.38,van?.64:.133,.062,0xff2818,3);
      box(d*(w-.22),.65,l+.041,.369,.161,.068,0xeeffff,3);
      if(van)box(d*.48,1.62,-l-.03,.791,.512,.065,glass,2);
      for(const z of [-1.47,1.47]){
        tube([d*(w-.272),.383,z],[d*(w+.032),.383,z],.391,0x10131a,9,lod?6:12);
        if(lod)continue;
        const disc=(x,r,color)=>tube([d*(w+x),.383,z],[d*(w+x+.012),.383,z],r,color,10,10);
        disc(.034,.244,steel);disc(.048,.192,trim);disc(.06,.121,steel);
        box(d*(w+.006),.837,z,.046,.054,.88,trim);
      }
      if(lod)continue;
      const x=d*(w+.013);
      box(x,.413,0,.041,.087,2.03,trim,12);
      box(x,.877,0,.039,.026,van?4.1:3.13,steel,10);
      box(x,.757,.201,.041,.055,.22,steel,10);
      box(x,van?1.451:1.039,van?1.81:.875,.282,.139,.213,trim,12);
      box(x+d*.051,van?1.45:1.04,van?1.7:.767,.162,.087,.019,steel,10);
      box(d*(w-.218),van?1.194:.699,-l-.057,van?.153:.37,van?.118:.051,.024,0xff9d14,3);
      box(d*(w-.22),.65,l+.081,.039,.174,.015,trim,12);
      if(van){
        box(d*.469,1.918,-l-.041,.788,.083,.078,white,1);
        box(d*.419,1.09,-l-.036,.671,.151,.065,yellow,1);
        box(d*.116,.737,-l-.047,.162,.062,.087,trim);
        for(const y of [.646,1.897])box(d*.911,y,-l-.048,.136,.087,.072,steel,10);
        box(x,1.447,-.523,.031,.286,3.988,white,1);
        box(x+d*.015,1.228,-.523,.031,.09,3.988,yellow,1);
        box(x,1.64,1.83,.034,.459,.75,glass,2);
      }else{
        tube([d*.8,1.487,-.031],[d*w,.84,-.031],.044,trim,12,5);
        if(wagon)box(d*.71,1.543,-.688,.065,.078,2.18,steel,10);
        if(taxi)for(let j=0;j<12;j++)box(x,.653,-.935+j*.168,.03,.16,.168,j%2?trim:white);
      }
    }
    if(!lod){
      for(const d of [-1,1]){
        box(0,.361,d*(l+.035),w*2+.052,.133,.16,trim,12);
        box(0,.41,d*(l+.114),w*2,.034,.016,steel,10);
        box(0,.524,d*(l+.044),.51,.144,.086,0xffcc61,1);
        for(let j=-2;j<=2;j++)box(.064*j,.531,d*(l+.091),.036,.079,.016,trim);
      }
      for(let i=0;i<4;i++)box(0,.614+i*.037,l+.052,1.076,.014,.024,steel,10);
      box(0,van?2.012:wagon?1.41:.854,-l-.012,.44,.055,.064,0xff2613,3);
      tube([-.65,.192,-l],[-.65,.192,-l-.17],.074,steel,10,7);
    }
    return finish();
  }

  // The penalty and bounce are handled by the simulation. Slide a struck car
  // off the bumper as we pass, then blend back to its traffic lane in the mirror.
  function trafficOffset(c,p){
    if(!c.deflect)return 0;
    const gap=c.s-p.s;
    const overlap=Ruin.clamp(((c.van?5.05:4.48)-gap)/2.4)*Ruin.clamp((gap+15)/9);
    const push=Ruin.clamp(2.71-(c.x-p.x)*c.deflect,0,3.4);
    return c.deflect*push*overlap;
  }

  function damageStage(c,q){
    const loss=c.patrol?1-c.hp/(c.capacity||100):c.suspect?q.hits/q.file.hits:c.hit?.5:0;
    return Math.ceil(Ruin.clamp(loss)*4);
  }

  // Deform the existing shell in model space. Equal positions share the same
  // warp even across faceted seams. Leave wheel centres and the roof bar alone.
  function crumple(mesh,stage){
    if(!stage)return mesh;
    const out=mesh.slice(),wear=stage/4;
    for(let i=0;i<out.length;i+=30){
      const x=mesh[i],z=mesh[i+2],m=mesh[i+9];
      const end=Math.abs(z)>1.72,broken=end&&m===3&&
        (stage>=2&&x<-.18 || stage>=4&&x>.6);
      const factor=broken?.069:1-wear*(end?.39+.24*Math.sin(i*9):.083);
      for(let j=i;j<i+30;j+=10){
        const a=mesh[j],b=mesh[j+1],c=mesh[j+2];
        const crush=Ruin.clamp((Math.abs(c)-1.57)*1.1)*wear*(a<0?1:.55);
        const dent=crush*(.28+.088*Math.sin(11*a+6*b));
        out[j]-=a*dent*.42;
        out[j+1]=Math.max(.06,b+crush*(.095*Math.sin(9*a-4*b)+(b>.8?-.22:.01)));
        out[j+2]-=Math.sign(c)*dent;
        for(let k=6;k<=8;k++)out[j+k]*=factor;
        if(broken)out[j+9]=12;
      }
    }
    return out;
  }
  Ruin.patrol={patrolKit,beacon,roof,trafficBody,warning,variant,trafficOffset,damageStage,crumple};
})();
