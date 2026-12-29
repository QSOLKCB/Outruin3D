// Device calibration produces the same bounded commands that the simulation
// and recordings already accept. No controller state lives in the race.
(() => {
  'use strict';
  const {clamp}=Ruin;
  const cameras=['chase','far','close','bonnet','cockpit'];
  function steer(v,dead=13,gain=100,curve=1){
    if(!Number.isFinite(v) || Math.abs(v)<=dead/100)return 0;
    // Preserve the shipping linear profile, including its exact values.
    if(dead===13 && curve===1 && gain===100)return clamp(v,-1,1);
    return Math.sign(v)*clamp(((Math.abs(v)-dead/100)/(1-dead/100))**curve*gain/100);
  }
  // Optional unstandardised USB device. Require a centred wheel and both
  // pedals at rest on every connection, remap or resume. Never guess axes.
  function pedals(){
    let key,ready=false;
    function reset(){ready=false;key=null;}
    function sample(pad,o){
      if(!pad || !o.rawWheel){reset();return;}
      const axes=pad.axes,indices=[o.turnAxis,o.gasAxis,o.brakeAxis];
      const stamp=[pad.id,pad.index,...indices,o.polarity].join('/');
      if(stamp!==key){key=stamp;ready=false;}
      if(new Set(indices).size!==3 || indices.some(i=>!Number.isFinite(axes[i]) || Math.abs(axes[i])>1)){
        ready=false;return;
      }
      const gas=(1+o.polarity*axes[o.gasAxis])/2,brake=(1+o.polarity*axes[o.brakeAxis])/2;
      const wheel=axes[o.turnAxis];
      if(Math.abs(wheel)<.12 && gas<.08 && brake<.08)ready=true;
      if(ready)return {wheel,gas,brake};
    }
    return {sample,reset};
  }
  function preferences(read,save,update){
    const options={},root=document.getElementById('comfort');
    for(const el of root.querySelectorAll('select,input')){
      if(el.id.endsWith('Axis'))for(let i=0;i<8;i++)el.add(new Option('Axis '+i,i));
      const key='seat.'+el.id,stored=read(key);
      const choice=el.tagName==='SELECT',check=el.type==='checkbox';
      if(check)el.checked=stored==='true';
      else if(choice){
        const value=stored??(el.id==='cameraMode' && read('far')==='true'?'far':el.dataset.default);
        if([...el.options].some(a=>a.value===value))el.value=value;
      }else if(stored!==null && Number.isFinite(+stored))el.value=stored;
      const apply=()=>{
        options[el.id]=check?el.checked:el.id==='cameraMode'?el.value:+el.value;
        if(el.type==='range')el.previousElementSibling.querySelector('output').textContent=el.value+'%';
      };
      apply();
      el.oninput=()=>{
        apply();save(key,options[el.id]);
        if(el.id==='cameraMode')save('far',el.value==='far');
        update();
      };
    }
    return options;
  }
  Object.assign(Ruin,{cameras,steer,pedals,preferences});
})();
