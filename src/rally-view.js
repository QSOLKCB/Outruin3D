// Unlit roads. Reflective paint (19) and the inset chevron film (20).
// Road chunks and the moving beam volumes share the driving ribbon.
(() => {
  'use strict';
  const {random,mesh,mul,centre}=Ruin;
  const amber=0xffbb34,white=0xe6f6ff,red=0xff4728,black=0x0b1018,steel=0x475261;
  function road(r,route,start,low,parts){
    const {quad,finish,pt,pole,strip,terrain,pine,mesa,cactus,bank,detail}=parts;
    const roll=random(r.seed+start*23),snow=route===2;
    const ground=[0x864939,0x253e38,0xbad5e5][route];
    const asphalt=[0x52434a,0x303840,0x485870][route];
    for(let s=start;s<start+96;s+=4){
      const end=s+4;
      strip(s,end,-5.55,5.55,0,asphalt,4);
      if(s%12===0)strip(s,s+3,-.064,.064,.023,0xf8da92,8);
      for(const d of [-1,1]){
        const shoulder=snow?0xbad3e8:route?0x514c40:0x936450;
        strip(s,end,5.54*d,10.6*d,0,shoulder,7);
        strip(s,end,5.23*d,5.34*d,.032,white,8);
        for(const x of [1.68,3.65])strip(s,end,d*x,d*(x+.32),.012,[.116,0,0],6);
        // Brushed steel barrier with paired reflective delineators.
        strip(s,end,d*7.5,d*7.5,.39,steel,10,.73);
        strip(s,end,d*7.37,d*7.63,.736,0x979fa9,10);
        pole(d*7.52,s,.46,.16,.91,.18,steel);
        pole(d*5.42,s,.047,.123,.07,.31,white,19);
        if(s%12===0){
          pole(d*7.32,s,.98,.24,1.17,.19,black);
          pole(d*7.32,s,1.38,.254,.32,.22,d>0?red:white,19);
          pole(d*7.32,s,1.05,.25,.092,.21,white,19);
        }
        bank(d,s,end,ground);
      }
    }
    for(const d of [-1,1]){
      if(!route){
        for(let i=0;i<6;i++){
          const s=start+i*16;
          mesa(centre(r,s)+d*(32+roll()*22),s,9+roll()*6,19+roll()*26);
          cactus(d*(12+roll()*6),s+4,1+roll()*.48);
        }
      }else{
        for(let i=0;i<76;i++){
          const x=d*(13+roll()*38),s=start+roll()*96,h=7+roll()*13;
          // Sample every tree even when omitting alternate crowns so both
          // banks and the boulders below keep the same random sequence.
          if(!low || i%2===0)pine(x,s,h,low || Math.abs(x)>27);
        }
      }
      // Stagger boulders along the cut. Frostline has pale snow caps.
      for(let i=0;i<13;i++){
        const s=start+i*7+roll()*4,x=d*(10.8+roll()*7),size=.7+roll()*1.95;
        const [X,Y]=pt(x,s,terrain(x,s)),tip=[X-.19*size,Y+.74*size,s];
        const base=[],rim=[];
        for(let j=0;j<5;j++){
          const a=s+j*2*Math.PI/5,dx=Math.cos(a)*size,dz=Math.sin(a)*size;
          base.push([X+dx*.9,Y-size*.32,s+dz*.71]);
          rim.push([X+dx*.51,Y+size*(.42+.12*Math.sin(2*a)),s+dz*.38]);
        }
        for(let j=0;j<5;j++){
          const k=(j+1)%5;
          detail.quad(base[j],base[k],rim[k],rim[j],route?0x434959:0x894534,5);
          detail.tri(rim[j],rim[k],tip,snow?0xd8f4ff:route?0x69636a:0xbc7247,5);
        }
      }
    }
    function sign(n,s,large){
      if(s<start || s>=start+96)return;
      const x=-n.side*7.98,y=large?2.59:1.95;
      const w=large?3.04:2.08,h=large?2.23:1.62;
      const colour=n.severity===3?0xff7337:amber;
      pole(x,s,1.02,.18,2.22,.22,steel);
      pole(x,s,y,w,h,.14,colour,19);
      pole(x,s-.09,y,w-.19,h-.18,.055,black);
      // An extra bar for each grade, plus the direction chevron.
      const v=(a,b)=>pt(x+n.side*a,s-.132,y+b);
      for(const k of [-1,1])for(const a of large?[-1.05,.08]:[-.63]){
        quad(v(a,.31*h*k),v(a+.46,.31*h*k),v(a+1.06,0),v(a+.6,0),colour,20);
      }
      if(large)for(let i=0;i<n.severity;i++){
        pole(x+(i-(n.severity-1)*.5)*.6,s-.1,y+h*.5+.2,.43,.19,.166,white,19);
      }
    }
    for(const n of r.notes){
      sign(n,n.s-102,true);
      for(const at of [-36,-12,12,36])sign(n,n.s+at,false);
    }
    if(r.end>=start && r.end<start+96){
      for(const d of [-1,1])pole(7.9*d,r.end,3,.46,6,.53,amber,19);
      pole(0,r.end,5.8,16.3,1.45,.45,black);
      for(let i=-12;i<12;i++){
        const x=i*.63;
        pole(x+.315,r.end-.25,5.8+(i%2?.317:-.317),.63,.63,.09,white,19);
        const s=r.end+(i%2?0:-.63);
        strip(s,s+.63,x,x+.63,.062,white,19);
      }
    }
    return finish();
  }
  function pod(model,high){
    const {box,tube,finish}=mesh(),h=Ruin.patrol.roof(model);
    for(const d of [-1,1])box(d*.59,h+.036,-.09,.12,.24,.31,steel);
    box(0,h+.174,-.09,1.69,.25,.32,black);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.258;
      tube([x,h+.19,.04],[x,h+.19,.135],.105,high?white:amber,3,8);
      box(x,h+.18,-.263,.171,.071,.03,high?0x85edff:amber,3);
    }
    return finish();
  }
  // Mean optical density from the car to 40, 80 and 160 m. Sample the
  // authored bank, including its approach, without advancing the stage.
  function densities(g){
    const levels=[g.rally.fog];
    let last=levels[0],sum=0;
    for(let i=1;i<=8;i++){
      const next=Ruin.rally.mist(g.rally,g.cars[0].s+i*20,g.level);
      sum+=(last+next)*.5;
      if(i===2 || i===4 || i===8)levels.push(sum/i);
      last=next;
    }
    return levels;
  }
  function beams(g,renderer,world,memo,pose=Ruin.lampPose(g)){
    const p=g.cars[0],high=g.rally.high;
    const volume=memo('beam/'+high,()=>Ruin.courierView.beams(high));
    const [x,y,z]=pose.frame;
    renderer.draw(volume,world(p.x,p.s),[x,y,high?mul(z,1.68):z]);
  }
  Ruin.rallyView={road,pod,beams,densities};
})();
