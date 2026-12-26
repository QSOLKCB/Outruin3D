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
  function trafficBody(col,van) {
    const {box,quad,tube,finish}=mesh(),glass=0x172936;
    const l=van?2.56:2.163,w=van?1.07:.963;
    box(0,.55,0,2*w,.61,2*l,col,1);
    box(0,.26,0,2*w,.17,2*l+.04,trim);
    if(van){
      box(0,1.32,-.424,2*w,1.54,4.27,col,1);
      box(0,1.211,1.931,2.09,.761,.57,col,1);
      box(0,1.672,1.98,2.03,.48,.62,glass,2);
      box(0,1.253,-l-.013,.036,1.62,.029,trim);
    }else{
      const sections=[[-l,w,.84],[-1.55,w,.936],[-.79,.815,1.48],[.55,.793,1.48],[1.34,w,.94],[l,w,.816]];
      for(let j=1;j<sections.length;j++){
        const [z,x,h]=sections[j-1],[b,u,v]=sections[j];
        const window=j===2 || j===4;
        quad([-x,h,z],[x,h,z],[u,v,b],[-u,v,b],window?glass:col,window?2:1);
        for(const d of [-1,1])quad([d*x,h,z],[d*u,v,b],[d*w,.847,b],[d*w,.847,z],
          j>=2&&j<=4?glass:col,2);
      }
    }
    for(const d of [-1,1]){
      box(d*(w-.218),van?.977:.637,-l-.021,van?.16:.38,van?.64:.113,.062,0xff3125,3);
      if(van)box(d*.48,1.62,-l-.03,.791,.512,.065,glass,2);
      for(const z of [-1.47,1.47]){
        tube([d*(w-.272),.383,z],[d*(w+.032),.383,z],.391,0x10131a,9,9);
        tube([d*(w+.032),.383,z],[d*(w+.049),.383,z],.227,0x778396,10,8);
      }
    }
    box(0,.539,-l-.039,.467,.142,.08,0xfab960,1);
    return finish();
  }
  Ruin.patrol={patrolKit,beacon,roof,trafficBody};
})();
