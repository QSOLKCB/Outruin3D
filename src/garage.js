// Player cosmetics live entirely outside race state, records and ghosts.
(() => {
  'use strict';
  const {axes,add,mul,garage}=Ruin;
  const colours=['Factory','Vermilion','Voltage','Lagoon','Cobalt','Iris','Frost','Graphite'];
  const paint=(model,index)=>[garage[model].paint,0xe52340,0xc2ee29,0x00be96,0x1660e3,0x9642df,0xe5edfc,0x323743][index];
  const key=model=>'garage.v1.'+model;
  // Four bounded indices in palette / finish / stripe / wheel order.
  function livery(model,code){
    const valid=typeof code==='string' && /^[0-7][0-2]{3}$/.test(code);
    const [colour,finish,stripe,wheel]=[...(valid?code:'000'+model)].map(Number);
    return {colour,finish,stripe,wheel,paint:paint(model,colour)};
  }
  function studio(){
    const {quad,box,tri,finish}=Ruin.mesh();
    const panel=(x,y,w,h,z,c)=>quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],c,3);
    panel(0,0,60,50,5.8,0x0a101b);
    for(let i=-9;i<=9;i++){
      const x=i*1.74;
      panel(x,2.62,.847,2.43,5.6,0x161f30);
      panel(x,2.55,.788,2.14,5.56,0x111926);
      panel(x,2.65,.731,1.98,5.52,0x1c2839);
      if(i%2){
        panel(x,2.65,.105,1.91,5.48,0x446681);
        panel(x,2.65,.047,1.88,5.45,0xc3f6ff);
      }
    }
    for(const y of [.29,3.58]){
      panel(0,y,24,.134,5.4,0x060d17);
      panel(0,y,24,.029,5.37,y>1?0x63788f:0xb8e333);
    }
    for(const d of [-1,1]){
      box(d*4.31,2.5,4.5,.51,5.1,.65,0x161e29,12);
      for(let j=0;j<7;j++){
        const x=d*4.31,y=.54+j*.224;
        quad([x-.24,y,4.16],[x+.24,y+.14,4.16],[x+.24,y+.24,4.16],[x-.24,y+.1,4.16],0xd6ff38,3);
      }
    }
    quad([-60,-.14,-60],[60,-.14,-60],[60,-.14,60],[-60,-.14,60],0x111721,3);
    const pt=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
    for(let i=0;i<96;i++){
      const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
      const ring=(r,s,y,h,col)=>quad(pt(a,r,y),pt(b,r,y),pt(b,s,h),pt(a,s,h),col,3);
      tri([0,0,0],pt(a,2.93,0),pt(b,2.93,0),0x333d4c,3);
      ring(2.93,2.95,0,0,0x728093);
      ring(2.95,3.11,0,0,i%8?0x1e2735:0x536578);
      ring(3.11,3.15,0,-.045,0x738499);
      ring(3.15,3.15,-.045,-.14,0x080e19);
      if(i%12<9)ring(3.15,3.15,-.053,-.079,0xc8f533);
      if(i%3===0)ring(3.29,i%12?3.38:3.57,-.135,-.135,0x43516b);
    }
    return finish();
  }
  function coachwork(renderer,memo){
    const styles=[],cars=[];
    let draft;
    function discard(){
      if(!draft)return;
      renderer.release?.(draft.shell);
      if(draft.cabin)renderer.release?.(draft.cabin);
      draft=null;
    }
    function apply(model,look){
      for(const data of Object.values(cars[model]||{}))renderer.release?.(data);
      cars[model]={};styles[model]=look;
    }
    function shell(model,trim){
      const look=styles[model];
      return cars[model][trim]??=Ruin.body(model,look.paint,false,trim,look);
    }
    const rim=index=>memo('rim'+index,()=>Ruin.wheel(false,index));
    function preview(aspect,{model,look,angle,open,armed}){
      const pitch=open?1.02:.272,dist=open?3.28:8.8;
      const eye=[0,(open?.98:.74)+dist*Math.sin(pitch),-dist*Math.cos(pitch)];
      const f=Math.min(aspect*(open?2.24:2.51),open?2.35:3.02);
      renderer.begin({eye,basis:axes(0,-pitch),f,aspect},1,0,true);
      renderer.draw(memo('studio',studio));
      const basis=axes(angle),at=[0,.008,0];
      renderer.draw(memo('contact/true',()=>Ruin.contact(true)),at,basis);
      // A turn of the table reuses all buffers. Retain only one draft.
      if(!draft || draft.model!==model || draft.open!==open || draft.armed!==armed ||
        draft.look.paint!==look.paint || draft.look.finish!==look.finish || draft.look.stripe!==look.stripe){
        discard();
        draft={model,look,open,armed,
          shell:Ruin.body(model,look.paint,false,armed?'race':'solo',look,open),
          cabin:open?Ruin.cabin(model,look.paint):null};
      }
      renderer.draw(draft.shell,at,basis);
      if(open)renderer.draw(draft.cabin,at,basis);
      if(armed)renderer.draw(memo('mount0'+model,()=>Ruin.mount(0,model===2)),at,basis);
      for(const d of [-1,1])for(const end of [-1,1]){
        const pos=add([0,.436,0],add(mul(basis[0],d*1.014),mul(basis[2],end*1.46)));
        renderer.draw(rim(look.wheel),pos,axes(angle+(d<0?Math.PI:0)));
      }
      renderer.end?.();
    }
    return {apply,discard,shell,rim,preview,wheel:model=>styles[model].wheel,paint:model=>styles[model].paint};
  }
  function workshop(coach,read,save,dirty){
    const $=id=>document.getElementById(id);
    const dialog=$('workshop'),orbit=$('orbit'),kit=$('kit');
    const saved=garage.map((_,model)=>livery(model,read(key(model))));
    function bind(next){
      coach=next;
      saved.forEach((look,model)=>coach.apply(model,look));
    }
    bind(coach);
    const state={},groups={
      colour:colours,
      finish:['Gloss','Satin','Pearl'],
      stripe:['Stock','Ice','Off'],
      wheel:['Split','Aero','Rally']
    };
    let drag;
    function buttons(row,labels,choose){
      labels.forEach((label,i)=>{
        const button=document.createElement('button');
        button.textContent=label;
        button.onclick=()=>choose(i);
        row.append(button);
      });
    }
    for(const [field,choices] of Object.entries(groups)){
      buttons($('parts-'+field),choices,i=>{
        const look={...state.look,[field]:i};
        look.paint=paint(state.model,look.colour);
        state.look=look;
        update();
      });
    }
    const poses=[2.36,Math.PI/2,.78,0];
    buttons($('views'),['Front','Side','Rear','Cabin'],i=>{
      state.open=i===3;
      if(state.open)state.armed=false;
      state.angle=poses[i];update();
    });
    function mark(row,index){
      Array.from(row.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    }
    function update(){
      for(const field of Object.keys(groups))mark($('parts-'+field),state.look[field]);
      $('paintName').value=colours[state.look.colour];
      mark($('views'),state.open?3:poses.slice(0,3).indexOf(state.angle));
      kit.setAttribute('aria-pressed',state.armed);
      dirty();
    }
    function open(model){
      const spec=garage[model];
      Object.assign(state,{model,look:saved[model],open:false,angle:poses[0],armed:false});
      $('garageName').textContent=spec.name;
      $('garageSpec').textContent=`${spec.type} · ${Math.round(spec.max*3.6)} km/h · ${spec.hp} armour`;
      Array.from($('parts-colour').children).forEach((b,i)=>{
        b.style.setProperty('--paint','#'+paint(model,i).toString(16).padStart(6,'0'));
        b.setAttribute('aria-label',colours[i]);
        b.title=colours[i];
      });
      $('garageNote').textContent='Cosmetics only · Patrol cars keep their colours';
      document.body.classList.add('inGarage');
      dialog.showModal();
      $('bench').scrollTop=0;
      update();
      $('parts-colour').children[state.look.colour].focus({preventScroll:true});
    }
    function close(){
      drag=null;
      coach.discard();
      document.body.classList.remove('inGarage');
      dialog.close();dirty();
    }
    dialog.oncancel=e=>{e.preventDefault();close();};
    $('cancelPaint').onclick=close;
    $('factory').onclick=()=>{state.look=livery(state.model);update();};
    $('applyPaint').onclick=()=>{
      const {model,look}=state;
      saved[model]=look;
      coach.apply(model,look);
      if(save(key(model),[look.colour,look.finish,look.stripe,look.wheel].join('')))close();
      else $('garageNote').textContent='Applied for this session. Storage unavailable. Close to return.';
    };
    kit.onclick=()=>{
      if(state.open)state.angle=poses[0];
      state.open=false;state.armed=!state.armed;update();
    };
    function turn(angle){
      state.angle=angle%(2*Math.PI);
      mark($('views'),state.open?3:-1);dirty();
    }
    orbit.onpointerdown=e=>{
      if(drag || e.button!==0)return;
      orbit.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,angle:state.angle};
    };
    orbit.onpointermove=e=>{
      if(drag?.id===e.pointerId)turn(drag.angle+(e.clientX-drag.x)*2*Math.PI/orbit.clientWidth);
    };
    orbit.onlostpointercapture=orbit.onpointercancel=orbit.onpointerup=e=>{
      if(drag?.id===e.pointerId)drag=null;
    };
    function keyboard(e){
      if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
        e.preventDefault();turn(state.angle+(e.code==='ArrowLeft'?-.15:.15));
      }
    }
    function pad(tap){
      if(tap(1))close();
      else if(tap(0))document.activeElement.click();
      else if(tap(4)||tap(5))turn(state.angle+(tap(4)?-.3:.3));
      else if(tap(12)||tap(13)||tap(14)||tap(15)){
        const actions=Array.from(dialog.querySelectorAll('button'));
        const i=actions.indexOf(document.activeElement);
        actions[(i+actions.length+(tap(12)||tap(14)?-1:1))%actions.length].focus();
      }
    }
    return {open,state,keyboard,pad,bind};
  }
  Object.assign(Ruin,{coachwork,livery,workshop});
})();
