// Career equipment is shared between the road renderer and the casebook.
// Use the small CPU rasteriser for stills. No extra WebGL contexts or downloads.
(() => {
  'use strict';
  const {axes,mesh,career,patrol}=Ruin;
  const graphite=0x141f30;
  function equipment(index){
    const {model,trim}=career.units[index],h=patrol.roof(model);
    const {box,tube,finish}=mesh();
    for(const d of [-1,1]){
      box(d*1.116,.395,0,.063,.075,2.18,trim,3);
      box(d*.81,.344,-2.423,.46,.048,.056,trim,3);
      if(model===1){
        // Split aerofoil with tall end plates on the two interceptors.
        tube([d*.52,1.02,-2.08],[d*.97,1.39,-2.26],.043,graphite,12);
        box(d*.75,1.41,-2.21,.91,.074,.25,graphite,12);
        box(d*.75,1.43,-2.34,.91,.044,.036,trim,3);
        box(d*1.21,1.41,-2.21,.058,.258,.43,trim,1);
      }else if(model===2){
        // Armoured rear corners, bumper and raised work lights.
        tube([d*1.07,.22,-2.62],[d*1.07,1.12,-2.62],.09,graphite,12);
        box(d*.89,1.164,-2.56,.384,.16,.21,graphite,12);
        box(d*.89,1.164,-2.68,.325,.085,.04,trim,3);
        tube([d*1.16,.29,-1.05],[d*1.16,.29,1.05],.089,graphite,12);
      }
      if(index>=3){
        box(d*.81,h+.035,.36,.12,.13,1.01,graphite,12);
        for(let j=0;j<3;j++)box(d*(.22+j*.21),h+.15,.61,.15,.13,.28,trim,3);
      }
    }
    if(model===2)box(0,.3,-2.64,2.35,.19,.2,graphite,12);
    if(index>=3)box(0,h+.082,.56,1.72,.1,.26,graphite,12);
    return finish();
  }
  function scanner(half){
    const {box,quad,finish}=mesh(),cyan=0x39ffe3;
    for(const d of [-1,1]){
      const x=half*d;
      box(x,1.64,0,.255,3.28,.34,graphite,12);
      box(x,1.7,-.19,.121,2.88,.052,cyan,3);
      box(x,.23,0,.58,.46,.78,graphite,12);
      for(let i=0;i<3;i++)box(x,2.14+i*.34,-.24,.52,.13,.045,cyan,3);
      box(x*.73,3.35,0,half*.61,.24,.32,graphite,12);
      box(x*.73,3.35,-.183,half*.56,.12,.023,cyan,3);
      // Inward-facing bars mark the measured aperture.
      const v=(a,y)=>[x-d*a,y,-.199];
      for(const k of [-1,1])quad(v(.2,1.48+k*.5),v(.52,1.48+k*.5),v(1.06,1.48),v(.74,1.48),cyan,3);
    }
    // A luminous down arrow identifies the gate against bright terrain.
    for(const d of [-1,1]){
      const v=(x,y)=>[x*d,y,-.12];
      quad(v(.73,4.38),v(.73,4.8),v(0,4.33),v(0,3.91),cyan,3);
      quad(v(.73,3.78),v(.73,4.05),v(0,3.58),v(0,3.31),cyan,3);
    }
    return finish();
  }
  function gates(g,renderer,world,memo,glow){
    const c=g.casework,p=g.cars[0];
    for(const gate of c.gates){
      if(gate.s<p.s-5 || gate.s>p.s+245)continue;
      // The gate is planar in chainage, just like the swept collision test.
      renderer.draw(memo('scanner/'+c.half,()=>scanner(c.half)),world(gate.x,gate.s));
      if(gate.s>p.s)for(const d of [-1,1]){
        glow(world(gate.x+d*c.half,gate.s,3.33),1.32,'#1efcfe',.91);
        glow(world(gate.x+d*c.half,gate.s,.55),1.09,'#1efcfe',.76);
      }
      for(let i=0;i<6;i++){
        const s=gate.s-3-i*4;
        const yaw=Math.atan(Ruin.tangent(g.r,s)),grade=Math.atan(Ruin.slope(g.r,s)*Math.cos(yaw));
        const bars=memo('scanLane',()=>{
          const {box,finish}=mesh();
          for(const d of [-1,1])box(1.28*d,.072,0,.16,.06,2.35,0x37ffe2,3);
          return finish();
        });
        renderer.draw(bars,world(gate.x,s),axes(yaw,grade));
      }
    }
  }
  function photo(canvas,index,police){
    const key=(police?'unit':'mark')+index;
    if(canvas.dataset.render===key)return;
    const car=(police?career.units:career.suspects)[index];
    const {model,paint}=car,r=Ruin.software(canvas);
    const yaw=police?-.96:1.06;
    const eye=[-9.7*Math.sin(yaw),3.04,-9.7*Math.cos(yaw)];
    r.begin({eye,basis:axes(yaw,-.228),f:6.86},1,0);
    const {box,finish}=mesh();
    box(0,0,0,44,.018,44,0x223243,3);
    for(let z=-12;z<12;z++){
      box(0,.013,z,30,.01,.016,0x446079,3);
      box(z,.013,0,.016,.01,30,0x446079,3);
    }
    for(const d of [-1,1]){
      box(13*d,3,0,.1,6,30,0x121c2a,3);
      box(0,3,13*d,30,6,.1,0x121c2a,3);
      box(d*1.62,.022,0,.04,.012,6.5,police?0x44cbff:0xff9463,3);
    }
    r.draw(finish());r.draw(Ruin.contact(),[0,.038,0]);
    r.draw(Ruin.body(model,paint,false,police?'patrol':'suspect'));
    if(police){
      r.draw(patrol.patrolKit(model));r.draw(equipment(index));
      for(const d of [-1,1])r.draw(patrol.beacon(d),[d*.524,patrol.roof(model)+.167,-.11]);
    }
    const wheel=Ruin.wheel(false,model);
    for(const d of [-1,1])for(const end of [-1,1])r.draw(wheel,[d*1.014,.428,end*1.46],axes(d<0?Math.PI:0));
    r.end();
    canvas.dataset.render=key;
  }
  Ruin.careerView={equipment,scanner,gates,photo};
})();
