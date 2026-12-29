// Reshape a private copy of the selected livery. +Z is the nose.
// A single deformation field keeps coincident vertices together, including
// the bumper ends, lamp bezels and exhaust tips. Wheels keep their hard points.
(() => {
  'use strict';
  const {mesh,clamp,wear}=Ruin;
  function damagedBody(base,scars,detail){
    const data=base.slice(),marks=mesh(),state={scars};
    for(let i=0;i<data.length;i+=30){
      const x=(base[i]+base[i+10]+base[i+20])/3;
      const z=(base[i+2]+base[i+12]+base[i+22])/3;
      const n=wear(state,x,z),mat=base[i+9];
      const lamp=mat===3 && n>=2 && Math.abs(z)>2 && Math.abs(x)>.26;
      for(let j=i;j<i+30;j+=10){
        const a=base[j],b=base[j+1],d=base[j+2];
        const k=wear(state,a,d)*clamp(Math.abs(a)*1.35)*clamp(Math.abs(d)-1.02);
        data[j]-=Math.sign(a)*.035*k;
        data[j+1]+=k*(b<.46?-.051:.036*Math.sin(15*a+3*d));
        data[j+2]-=Math.sign(d)*k*(.053+.041*Math.abs(a));
        if(lamp){
          data[j+6]=.061;data[j+7]=.048;data[j+8]=.055;data[j+9]=0;
        }else if(n && mat!==3){
          const soot=1-n*clamp(Math.abs(z)*.13+.036*Math.sin(x*21+z*15),.04,.24);
          for(let k=6;k<=8;k++)data[j+k]*=soot;
        }
      }
      if(!detail || !n)continue;
      const glass=mat===2 && n>=2 && Math.abs(z)>.36;
      if(!glass && !(mat>=1 && mat<1.5 && Math.abs(z)>1.36))continue;
      // Place tapered scratches and fracture branches inside a real panel,
      // using its barycentric coordinates for all three different cabins.
      const a=[0,1,2].map(j=>data[i+j]);
      const u=[0,1,2].map(j=>data[i+10+j]-a[j]);
      const v=[0,1,2].map(j=>data[i+20+j]-a[j]);
      const normal=Ruin.cross(u,v),area=Math.hypot(...normal);
      if(area<.084)continue;
      const bias=(normal[0]*x+normal[1]*(a[1]-.7)+normal[2]*z<0?-.008:.008)/area;
      const at=(s,t)=>a.map((p,j)=>p+u[j]*s+v[j]*t+normal[j]*bias);
      if(glass){
        const hub=at(.33,.37);
        marks.tri(hub,at(.16,.02),at(.21,.02),0x95bfce,10);
        marks.tri(hub,at(.84,.13),at(.75,.18),0xc9e3e8,10);
        marks.tri(hub,at(.14,.69),at(.19,.67),0x8bbacc,10);
      }else{
        marks.tri(at(.06,.12),at(.79,.16),at(.24,.32),0x1a1417);
        marks.tri(at(.07,.34),at(.58,.32),at(.16,.39),0xc9b8a1,10);
      }
    }
    const extra=marks.finish();
    if(!extra.length)return data;
    const result=new Float32Array(data.length+extra.length);
    result.set(data);result.set(extra,data.length);
    return result;
  }

  // One owned buffer per grid position. The source mesh belongs to the
  // Garage or the static cache and survives repairs and restarts.
  function damageMeshes(renderer){
    const slots=new Map();
    function get(c,base,detail){
      const scars=c.down?c.scars|170:c.scars;
      const old=slots.get(c.id);
      if(old && old.base===base && old.scars===scars)return old.data;
      if(old){renderer.release?.(old.data);slots.delete(c.id);}
      if(!scars)return base;
      const data=damagedBody(base,scars,detail);
      slots.set(c.id,{base,scars,data});
      return data;
    }
    function clear(){
      for(const {data} of slots.values())renderer.release?.(data);
      slots.clear();
    }
    return {get,clear};
  }
  Object.assign(Ruin,{damagedBody,damageMeshes});
})();
