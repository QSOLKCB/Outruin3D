// Input belongs to the active depot. A click requesting capture never fires.
(() => {
  'use strict';
  Ruin.raidInput=function({current,pause,read,save,onTouch}) {
    const hud=document.getElementById('raidHud'),pointers=new Map(),taps=new Map();
    const sensitivity=document.getElementById('sensitivity'),invert=document.getElementById('invert');
    sensitivity.value=read('look')||100;
    invert.checked=read('invert')==='true';
    sensitivity.oninput=()=>save('look',sensitivity.value);
    invert.onchange=()=>save('invert',invert.checked);
    let locked=false,drag=false,capturing=false,mouse=0,slot=null;
    const captured=()=>document.pointerLockElement===hud;
    function reset(){
      pointers.clear();taps.clear();capturing=false;mouse=0;slot=null;
      hud.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));
      if(captured())document.exitPointerLock();
    }
    document.addEventListener('pointerlockchange',()=>{
      const was=locked;
      locked=captured();
      if(locked && !current())reset();
      if(was && !locked && current())pause();
    });
    document.addEventListener('pointerlockerror',()=>{drag=true;});
    function aim(dx,dy,scale) {
      const r=current();
      if(!r)return;
      const factor=scale*(1-.57*r.ads)*sensitivity.value/100;
      Ruin.depot.look(r,dx*factor,dy*factor*(invert.checked?1:-1));
    }
    document.addEventListener('mousemove',e=>{
      if(captured())aim(e.movementX,e.movementY,.0023);
    });
    // Mouse events handle simultaneous ADS and fire (chorded buttons).
    hud.addEventListener('mousedown',e=>{
      if(current() && captured() && !capturing){
        mouse|=e.button===0?1:e.button===2?2:0;
        if(e.button===0)taps.set('mouse','fire');
      }
    });
    document.addEventListener('mouseup',e=>{mouse&=e.buttons;});
    hud.oncontextmenu=e=>e.preventDefault();
    hud.onpointerdown=e=>{
      if(!current()||e.target.closest('#pauseRaid'))return;
      let type;
      if(e.pointerType==='mouse') {
        // A new mouse pointerdown starts a new chord. A secondary button
        // pressed during capture must never arm the original click.
        capturing=!captured();
        if(!capturing)return;
        e.preventDefault(); // Suppress the corresponding mousedown on capture.
        if(hud.requestPointerLock && !drag) {
          try {hud.requestPointerLock()?.catch(()=>{drag=true;});}
          catch {drag=true;}
          return;
        }
        type='look';
      }else{
        onTouch();e.preventDefault();
        const b=e.target.closest('[data-fps]');
        type=b?.dataset.fps||(e.clientX<innerWidth/2?'move':'look');
        if(b){b.classList.add('pressed');taps.set(e.pointerId,type);}
      }
      hud.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{type,x:e.clientX,y:e.clientY,dx:0,dy:0});
    };
    hud.onpointermove=e=>{
      const p=pointers.get(e.pointerId);
      if(!p)return;
      if(p.type==='look'){
        aim(e.clientX-p.x,e.clientY-p.y,e.pointerType==='mouse'?.003:.0055);
        p.x=e.clientX;p.y=e.clientY;
      }else{
        p.dx=(e.clientX-p.x)/46;p.dy=(e.clientY-p.y)/46;
      }
    };
    hud.onpointerup=hud.onlostpointercapture=hud.onpointercancel=e=>{
      const p=pointers.get(e.pointerId);
      if(p && e.type!=='pointerup')taps.delete(e.pointerId);
      pointers.delete(e.pointerId);
      if(p && ![...pointers.values()].some(v=>v.type===p.type))
        hud.querySelector('[data-fps="'+p.type+'"]')?.classList.remove('pressed');
    };
    hud.addEventListener('wheel',e=>{
      const r=current();
      if(!r || !e.deltaY || e.ctrlKey)return;
      e.preventDefault();
      const count=Ruin.depot.weapons.length;
      slot=((slot??r.slot)+Math.sign(e.deltaY)+count)%count;
    },{passive:false});
    function press(k) {
      if(/^Digit[1-4]$/.test(k))slot=Number(k[5])-1;
      const action={KeyE:'use',KeyR:'reload',Space:'fire'}[k];
      if(action)taps.set(k,action);
    }
    function sample(keys,pad,buttons) {
      const points=[...pointers.values()],move=points.find(p=>p.type==='move');
      const presses=[...taps.values()];
      const active=key=>presses.includes(key)||points.some(p=>p.type===key);
      const key=k=>Number(keys.has(k));
      const axis=i=>{
        const v=pad?.axes[i]||0;
        return Math.sign(v)*Math.max(0,(Math.abs(v)-.15)/.85);
      };
      const limit=n=>Ruin.clamp(n,-1,1);
      return {
        slot,cycle:active('swap')||buttons[5]?1:0,
        forward:limit(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-axis(1)-(move?.dy||0)),
        side:limit(key('KeyD')-key('KeyA')+axis(0)+(move?.dx||0)),
        turn:key('ArrowRight')-key('ArrowLeft')+axis(2)*sensitivity.value/100,
        tilt:key('PageUp')-key('PageDown')+axis(3)*sensitivity.value/100*(invert.checked?1:-1),
        fire:key('Space')||active('fire')||(mouse&1)||buttons[7],
        ads:key('ControlLeft')||active('ads')||(mouse&2)||buttons[6],
        use:key('KeyE')||active('use')||buttons[0],
        reload:key('KeyR')||active('reload')||buttons[2],
        sprint:key('ShiftLeft')||key('ShiftRight')||buttons[10]
      };
    }
    return {reset,sample,press,consumed:()=>{taps.clear();slot=null;},captured,drag:()=>drag||!hud.requestPointerLock};
  };
})();
