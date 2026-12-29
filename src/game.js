(() => {
  'use strict';
  const {create,step,position,garage,routes,view,STEP,clamp,depot}=Ruin;
  const $=id=>document.getElementById(id);
  const txt=(id,text)=>{if($(id).textContent!==String(text)) $(id).textContent=text;};
  let sessionOnly=false;
  const read=key=>{
    try{return localStorage.getItem('outruin3d.'+key);}
    catch{sessionOnly=true;return null;}
  };
  function save(key,v){
    try{localStorage.setItem('outruin3d.'+key,String(v));return true;}
    catch{sessionOnly=true;return false;}
  }
  const {career,DYNAMIC,resultKey}=Ruin;
  // Keep independent session caches even if the browser denies storage.
  const profiles=[undefined,DYNAMIC].map(handling=>({handling,
    book:career.records(read,save,handling),trials:Ruin.flagRun.records(read,save,handling)}));
  let {handling,book,trials}=profiles[read('handling')===DYNAMIC?1:0];
  const bureau=Ruin.casebook({load:l=>book.load(l),launch:(...args)=>book.launch(...args)},
    session=>start(false,session),()=>audio.play('select'));
  const bests=new Map();
  function saveBest(key,value){
    const k=resultKey(key,handling);
    bests.set(k,value);save(k,value);
  }
  // Combat saves fractional seconds. Rally and elimination save integer centiseconds.
  function timeBest(key,seconds=false){
    const k=resultKey(key,handling),t=Number(read(k));
    return Math.min(bests.get(k)||Infinity,(seconds?Number.isFinite(t):Number.isSafeInteger(t))&&t>0&&t<1e9?t:Infinity);
  }
  function pointBest(key){
    const k=resultKey(key,handling),stored=Number(read(k));
    return Math.max(bests.get(k)||0,Number.isSafeInteger(stored)&&stored>0?stored:0);
  }
  const number=(key,limit)=>clamp(parseInt(read(key))||0,0,limit-1);
  function format(t) {
    const cs=Math.round(t*100);
    return Math.floor(cs/6000)+':'+((cs%6000)/100).toFixed(2).padStart(5,'0');
  }
  function fallback(){
    // A canvas that acquired WebGL cannot also acquire a 2D context.
    $('world').replaceWith($('world').cloneNode());
    return view($('world'),$('effects'),true);
  }
  function display(){
    try{return view($('world'),$('effects'));}
    catch(error){
      console.warn('Switching to CPU rendering',error);
      return fallback();
    }
  }
  let scene=display();
  const audio=Ruin.audio(read('sound')!=='off');
  for(const name of ['music','engine','effects','siren','voice','radio']){
    const slider=$(name+'Level'),stored=read(slider.id);
    if(stored!==null&&Number.isFinite(Number(stored)))slider.value=stored;
    audio.volume(name,slider.value/100);
    slider.oninput=()=>{audio.volume(name,slider.value/100);save(slider.id,slider.value);};
  }
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const prefs=Ruin.preferences(read,save,refreshView),pedals=Ruin.pedals();
  const reduced={get matches(){return media.matches||prefs.still;}};
  let captionUntil=0,padKey,wheelKey,centred=true;
  const edges=new Map();
  let route=number('route',routes.length),model=number('car',garage.length);
  const briefing=Ruin.briefing();
  Ruin.soundcheck(audio);
  let sound=read('sound')!=='off';
  let level=read('class')===null?1:number('class',Ruin.classes.length);
  const recordKey=raid=>'road4.'+level+'.'+(raid?'raid.':'time.')+route;
  let ordnance=0,launchTap=false,mouse=0,turboTap=false;
  let mode='menu',g=create(route,model,level),dirty=true,quality=1;
  const shop=Ruin.workshop(scene.coach,read,save,()=>{dirty=true;});
  $('customise').onclick=()=>shop.open(model);
  let last=0,accum=0,time=0,frames=0,sample=0;
  let keys=new Set(),touches=new Map(),buttons=[];
  let touch=matchMedia('(pointer:coarse)').matches;
  document.body.classList.toggle('touch',touch);
  const onTouch=()=>{touch=true;document.body.classList.add('touch');};
  let gamepad=false,garageReady=false;
  // A held accelerator must not become a live trigger on entry.
  const blocked=new Set(),heldTriggers=new Set();
  const foot=Ruin.raidInput({current:()=>mode==='run' && g.raid,pause,read,save,onTouch});
  function refreshSound(){
    $('sound').setAttribute('aria-pressed',sound);
    $('sound').querySelector('use').setAttribute('href',sound?'#volume':'#silent');
    txt('mute',sound?'Sound on':'Sound off');
    refreshView();
  }
  function refreshView(){
    Object.assign(scene.options,prefs);
    document.body.classList.toggle('contrast',prefs.contrast);
    document.body.style.setProperty('--instruments',prefs.hudScale/100);
    if(!prefs.captions)$('caption').hidden=true;
    const selected=$('cameraMode').selectedOptions[0];
    txt('camera',selected.text+' view');
    dirty=true;
  }
  function toggleSound(){
    txt('listening','');sound=!sound;save('sound',sound?'on':'off');audio.enable(sound);audio.play('select');refreshSound();
  }
  function toggleCamera(){
    const el=$('cameraMode');
    el.selectedIndex=(el.selectedIndex+1)%Ruin.cameras.length;el.oninput();
  }
  function fullscreen(){
    const task=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
    task?.catch(()=>{});
  }
  $('sound').onclick=$('mute').onclick=toggleSound;
  $('camera').onclick=toggleCamera;
  $('full').onclick=fullscreen;
  $('full').hidden=!document.fullscreenEnabled;
  function release(){
    scene.options.reverse=false;edges.clear();pedals.reset();
    $('caption').hidden=true;
    keys.clear();touches.clear();launchTap=false;turboTap=false;mouse=0;foot.reset();
    document.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'));
  }
  function select(course,car){
    route=(course+routes.length)%routes.length;
    model=(car+garage.length)%garage.length;
    const r=routes[route],v=garage[model];
    txt('index','0'+(route+1)+' / 0'+routes.length);
    txt('course',r.name);
    txt('distance',r.km+' km   ·   '+r.region+'   ·   6 drivers');
    txt('class',v.type+(handling?' · Dynamic':'')); txt('vehicle',v.name);
    txt('spec',Math.round(v.max*3.6)+' km/h   ·   '+v.hp+' armour');
    txt('levelName',Ruin.classes[level].name);
    const file=book.load(level);
    txt('careerBest',file.arrests+' / 5  ·  K');
    const patrol=pointBest('patrol.'+level);
    txt('patrolBest',patrol>0?'Best '+patrol.toLocaleString('en-US')+' · V':'5 cases · V');
    const points=pointBest(Ruin.courier.key(route,model,level));
    txt('courierBest',(points?points.toLocaleString('en-US')+' pts':'3 drops')+' · N');
    const drift=pointBest(Ruin.drift.key(route,model,level));
    txt('driftBest',(drift?drift.toLocaleString('en-US')+' pts':Ruin.drift.routes[route].turns.length+' bends')+' · X');
    const win=timeBest(Ruin.lastCar.key(route,model,level));
    txt('lastBest',(Number.isFinite(win)?format(win/100):'5 cuts')+' · L');
    const fastest=timeBest(Ruin.rally.key(route,model,level));
    txt('rallyBest',(Number.isFinite(fastest)?format(fastest/100):Ruin.rally.stages[route].name)+' · B');
    const relay=pointBest(Ruin.relay.key(route,model,level));
    txt('relayBest',(relay?relay.toLocaleString('en-US')+' pts':Ruin.relay.size(route)+' cars')+' · R');
    const trace=trials.best(route,model);
    txt('flagBest',(trace?'Best '+format(Ruin.flagRun.total(trace)):'Time trial')+' · T');
    const pb=timeBest(recordKey(false),true);
    const raidPB=timeBest(recordKey(true),true);
    txt('best',[Number.isFinite(pb)?'Best '+format(pb):'',Number.isFinite(raidPB)?'Raid '+format(raidPB):''].filter(Boolean).join('   ·   '));
    save('route',route);save('car',model);
    g=create(route,model,level);dirty=true;refreshSound();
  }
  function difficulty(){
    level=(level+1)%Ruin.classes.length;
    save('class',level);choose(0,0);
  }
  $('level').onclick=difficulty;
  $('handling').value=handling||'classic';
  $('handling').onchange=()=>{
    if(mode!=='menu')return;
    ({handling,book,trials}=profiles[$('handling').value===DYNAMIC?1:0]);
    save('handling',handling||'classic');
    select(route,model);
  };
  function cycle(dir=1){
    const n=Ruin.weapons.length;
    ordnance=(ordnance+dir+n)%n;
  }
  function choose(dr,dc) {audio.init();audio.play('select');select(route+dr,model+dc);}
  document.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>choose(Number(el.dataset.route),0));
  document.querySelectorAll('[data-car]').forEach(el=>el.onclick=()=>choose(0,Number(el.dataset.car)));
  function blockHeld(){
    buttons.forEach((down,i)=>{if(down)blocked.add(i);});
    for(const i of heldTriggers)blocked.add(i);
  }
  function transition(next){
    blockHeld();
    $('danger').style.opacity=0;
    mode=next;release();accum=0;last=0;dirty=true;
    $('hud').hidden=mode==='menu'||!!g.raid;
    $('raidHud').hidden=mode==='menu'||!g.raid;
    $('home').hidden=mode!=='menu';
    if($('panel').open)$('panel').close();
    audio.silence();
    document.activeElement?.blur();
  }
  function start(raid=false,session=null) {
    audio.init();scene.clear();
    g=session||create(route,model,level);
    if(handling)g.handling=handling;
    const patrol=g.pursuit;quality=1;frames=sample=0;
    ordnance=0;
    if(raid)depot.enter(g);
    transition('run');audio.play('tick');
    $('hud').classList.toggle('pursuing',!!patrol);
    $('patrolHud').hidden=!patrol;
    $('tracker').classList.remove('working','exposed');
    $('hud').classList.toggle('trial',!!g.trial);
    $('flagHud').hidden=!g.trial;
    $('hud').classList.toggle('solo',!!(g.trial||g.courier||g.rally||g.drift));
    $('hud').classList.toggle('eliminating',!!g.lastCar);
    $('lastHud').hidden=!g.lastCar;
    $('hud').classList.toggle('drifting',!!g.drift);
    $('driftHud').hidden=!g.drift;
    $('hud').classList.toggle('rallying',!!g.rally);
    $('rallyHud').hidden=!g.rally;
    $('boostIcon').setAttribute('href',g.drift?'#skid':g.rally?'#lamps':'#bolt');
    $('courierHud').hidden=!g.courier;
    $('hud').classList.toggle('relaying',!!g.relay);
    $('relayHud').hidden=!g.relay;
    $('notice').classList.remove('fault');
    $('notice').classList.remove('opening');
    if(g.lastCar){
      $('world').setAttribute('aria-label','Last Car Running · '+g.r.name);
      $('stop').hidden=$('gateGuide').hidden=true;
      txt('boostTouch','Boost');
      $('runningOrder').replaceChildren(...g.cars.map(()=>document.createElement('li')));
      lastHud();
      return;
    }
    if(g.drift){
      $('world').setAttribute('aria-label','Switchback Drift · '+g.r.name);
      $('stop').hidden=$('gateGuide').hidden=true;
      txt('boostTouch','Drift');
      txt('driftRoute',g.r.name);
      txt('driftTarget','Gold '+g.drift.goal.toLocaleString('en-US'));
      driftHud();
      return;
    }
    if(g.rally){
      $('world').setAttribute('aria-label','Blackout Rally · '+g.r.name);
      $('stop').hidden=$('gateGuide').hidden=true;
      txt('boostTouch','Lights');
      txt('stageName',g.r.name);
      txt('stageGold','Gold  '+format(g.rally.target));
      rallyHud();
      return;
    }
    if(g.relay){
      $('world').setAttribute('aria-label','Slipstream Relay convoy race');
      $('stop').hidden=$('gateGuide').hidden=true;
      txt('boostTouch','Boost');
      relayHud();
      return;
    }
    if(g.courier){
      $('world').setAttribute('aria-label','Midnight Courier timed deliveries');
      $('stop').hidden=$('gateGuide').hidden=true;
      courierHud();
      return;
    }
    if(g.trial){
      $('world').setAttribute('aria-label','Flag Run solo time trial');
      $('stop').hidden=$('gateGuide').hidden=true;
      trialHud();
      return;
    }
    $('world').setAttribute('aria-label',patrol?'Weaponless patrol pursuit':'3D combat race');
    txt('boostTouch',patrol?'Turbo':'Nitro');
    if(patrol){
      const q=g.pursuit;
      $('stop').hidden=$('gateGuide').hidden=true;
      const c=g.casework;
      txt('caseNum',c?'File 0'+(c.id+1)+' · '+(c.stage+1)+'/3':'Case 0'+(q.index+1)+' / 05');
      txt('callSign',q.file.name);
      const map=$('laneMap');
      map.classList.toggle('tracking',c?.stage===1);
      map.classList.toggle('scanning',c?.stage===0);
      if(c?.stage===1){
        map.style.setProperty('--near',100*c.near/150+'%');
        map.style.setProperty('--far',100*c.far/150+'%');
      }
      if(c?.stage===0)map.style.setProperty('--aperture',(c.half-1.1)*10+'%');
      const pips=c?.stage===0?career.goal(c.id):c?.stage===1?10:q.file.hits;
      $('pips').replaceChildren(...Array.from({length:pips},()=>document.createElement('i')));
      patrolHud();
      return;
    }
    txt('where',g.r.name);
    document.querySelectorAll('#routeBar span').forEach(el=>el.remove());
    for(const c of g.cars.slice().reverse()){
      const el=document.createElement('span');
      el.id='dot'+c.id;el.style.background=c.id?'#ff6849':'#d6ff38';
      $('routeBar').append(el);
    }
    hud();
    if(g.raid)raidHud();
  }
  $('showTrace').checked=read('ghost')!=='off';
  $('showTrace').onchange=()=>{
    save('ghost',$('showTrace').checked?'on':'off');
    if(g.trial){g.trial.hideGhost=!$('showTrace').checked;trialHud();dirty=true;}
  };
  function startTrial(){
    const run=Ruin.flagRun.start(route,model,trials.best(route,model),handling);
    run.trial.hideGhost=!$('showTrace').checked;
    start(false,run);
  }
  function startLast(){start(false,Ruin.lastCar.start(route,model,level));}
  function startDrift(){start(false,Ruin.drift.start(route,model,level));}
  function startRally(){start(false,Ruin.rally.start(route,model,level));}
  function startRelay(){start(false,Ruin.relay.start(route,model,level));}
  function startCourier(){start(false,Ruin.courier.start(route,model,level));}
  function openCareer(slot){
    if(mode!=='menu')menu();
    audio.init();audio.play('select');release();
    bureau.keys(gamepad,touch);bureau.show(level,slot);
  }
  function startPatrol(){start(false,Ruin.pursuit.start(model,level));}
  function stop() {
    if(mode!=='run'||!depot.available(g)||!depot.enter(g))return;
    transition('run');audio.play('select');raidHud();
  }
  function resumeRace(){
    depot.settle(g);transition('run');hud();
  }
  function menu() {
    transition('menu');scene.clear();select(route,model);briefing.restore();
    $('world').setAttribute('aria-label','3D combat race');
  }
  function panel(kind) {
    const help=kind==='help',end=kind==='end',haul=kind==='haul',r=g.raid;
    if(!help)mode=kind;
    release();
    briefing.show(g,help,kind==='paused');
    $('sessionOnly').hidden=!sessionOnly;
    $('handlingPrefs').hidden=!help;
    $('driving').open=false;
    $('results').hidden=!end&&!haul;
    $('secondary').hidden=help||haul;
    $('close').hidden=end||haul;
    $('camera').hidden=end||!!r;$('mute').hidden=end;
    $('aimPrefs').hidden=!help&&!(r && kind==='paused');
    txt('panelLabel',help?'Driver briefing':r?r.map.name:g.r.name);
    let heading=help?'Controls':r?'Raid paused':'Race paused';
    if(end)heading=g.cars[0].place===1?'Victory':'Finished '+g.cars[0].place+' / 6';
    if(haul){
      const ok=r.result==='extracted';
      heading=ok?'Extracted':'Suit offline';
      const items=r.cases.filter(c=>c.taken).map(c=>depot.loot[c.id]);
      txt('results',(ok?items.join('  ·  '):'Supplies lost. Your car is safe.')+
        '  ·  '+r.kills+' / '+r.enemies.length+' drivers down  ·  '+format(r.t));
    }
    txt('heading',heading);
    txt('action',help?'Got it':end?'Next route':haul?(g.clock<0?'Start race':'Back to race'):'Resume');
    txt('quit',end?'Main menu':'Quit race');
    txt('retry',end?'Race again':r?'Forfeit raid':'Restart');
    if(g.pursuit && !help){
      const q=g.pursuit;
      txt('panelLabel','Pursuit · '+q.file.name);
      if(end){
        txt('heading',q.phase==='won'?'Shift complete':q.phase==='lost'?q.reason:'Case closed');
        txt('action',q.phase==='won'?'New patrol':q.phase==='lost'?'Retry case':'Next case');
        $('retry').hidden=q.phase==='lost';
        txt('retry','Replay case');
      }else{
        txt('heading','Pursuit paused');
        txt('retry','Restart case');
        txt('quit','End patrol');
      }
    }
    $('tracePrefs').hidden=!help&&!(g.trial&&kind==='paused');
    if(g.trial && !help){
      txt('panelLabel','Flag Run · '+g.trial.course.name);
      txt('heading',end?(g.trial.improved?'Personal best':'Time trial complete'):'Flag Run paused');
      txt('action',end?'Run again':'Resume');
      txt('quit',end?'Garage':'End trial');
      txt('retry','Restart trial');
    }
    if(!end || !g.pursuit)$('retry').hidden=!!(end&&g.trial);
    if(g.casework && !help){
      const c=g.casework,q=g.pursuit,lost=q.phase==='lost';
      txt('panelLabel',q.file.name+' · '+career.stages[c.stage]+' · '+q.file.road);
      txt('heading',!end?'Duty paused':lost?q.reason:c.stage<2?'Evidence secured':
        c.id===career.suspects.length-1?'Ring dismantled':'Suspect arrested');
      txt('action',!end?'Resume':lost?'Retry stage':c.stage===2?'Case files':'Next stage');
      txt('retry',end?'Replay stage':'Restart stage');$('retry').hidden=end&&lost;
      txt('quit',end?'Garage':'Case files');
    }
    if(g.lastCar && !help){
      const won=g.lastCar.phase==='won';
      txt('panelLabel','Last Car Running · '+g.r.name);
      txt('heading',end?(won?'Last car running':'Eliminated'):'Race paused');
      txt('action',end?(won?'Race again':'Retry race'):'Resume');
      txt('retry','Restart race');$('retry').hidden=end;
      txt('quit',end?'Garage':'End race');
    }
    if(g.drift && !help){
      txt('panelLabel','Switchback Drift · '+g.r.name);
      txt('heading',end?Ruin.drift.grade(g.drift):'Drift paused');
      txt('action',end?'Run again':'Resume');
      txt('retry','Restart run');$('retry').hidden=end;
      txt('quit',end?'Garage':'End run');
    }
    if(g.rally && !help){
      txt('panelLabel','Blackout Rally · '+g.r.name);
      txt('heading',end?Ruin.rally.medal(g.rally):'Stage paused');
      txt('action',end?'Run again':'Resume');
      txt('retry','Restart stage');$('retry').hidden=end;
      txt('quit',end?'Garage':'End stage');
    }
    if(g.relay && !help){
      txt('panelLabel','Slipstream Relay · '+g.r.name);
      txt('heading',end?(g.relay.phase==='won'?'Convoy clear':'Convoy escaped'):'Relay paused');
      txt('action',end?'Race again':'Resume');
      txt('retry','Restart relay');$('retry').hidden=end;
      txt('quit',end?'Garage':'End relay');
    }
    if(g.courier && !help){
      const q=g.courier,won=q.phase==='delivered';
      txt('panelLabel','Midnight Courier · '+g.r.name);
      txt('heading',end?(won?'Manifest complete':q.reason):'Courier paused');
      txt('action',end?(won?'New shift':'Retry drop'):'Resume');
      txt('retry',end?'Restart shift':'Restart drop');
      txt('quit',end?'Garage':'End shift');
      $('retry').hidden=end&&(won||!q.checkpoint);
    }
    audio.silence();txt('listening','');
    // Results replace the running mix on the crossing frame, including its last cue.
    if(end||haul){
      const failed=haul?r.result!=='extracted':g.pursuit?.phase==='lost'||g.lastCar?.phase==='out'||
        g.courier?.phase==='failed'||g.relay?.phase==='lost';
      audio.play(failed?'escape':'clear');
    }
    if(handling && !help)$('panelLabel').textContent+=' · Dynamic';
    $('comfort').hidden=$('audioPrefs').hidden=!help&&kind!=='paused';
    $('panel').showModal();$('action').focus({preventScroll:true});
    $('panelBody').scrollTop=0;
  }
  function pause(){if(mode==='run') panel('paused');}
  function close(){
    if(mode==='haul')resumeRace();
    else if(mode==='end') menu();
    else if(mode==='menu') {audio.silence();$('panel').close();$('start').focus();}
    else transition('run');
  }
  function careerResults(){
    const c=g.casework,q=g.pursuit,who=career.suspects[c.id];
    const award=book.submit(g),file=award?.file||book.load(g.level);
    const rows=[
      [g.rules.name+' · '+career.units[c.unit].name,g.cars[0].hp+' armour'],
      [c.stage===0?'Scanner hits':c.stage===1?'Recorded':'Contacts',
        c.stage===0?c.scans+' / '+career.goal(c.id):c.stage===1?c.tracked.toFixed(1)+' s':q.hits+' / '+q.file.hits],
      ['Clean passes',q.passed+'  ·  '+q.crashes+' crashes'],
      [!award?'Attempt · unsaved':award.improved?'Stage best':'Stage score',q.score.toLocaleString('en-US')+' pts'],
      [file.rank,file.arrests+' / 5 arrests']
    ];
    if(award?.promoted)rows.push(['Unit unlocked',career.units[file.arrests].name]);
    const list=scoreRows(rows),tip=document.createElement('p');
    tip.textContent=award?(c.stage===2?who.close:who.intel[c.stage+1]+' '+career.instructions(c.slot+1,g.level)):
      (q.reason==='Cover blown'?'Brake before the near edge. ':q.reason==='Signal lost'?
        'Watch the spare scans. ':'')+career.instructions(c.slot,g.level)+' Filed evidence is safe.';
    list.append(tip);panel('end');
  }
  function patrolResults(){
    const q=g.pursuit,key='patrol.'+level;
    const record=q.phase==='won' && q.score>pointBest(key);
    if(record)saveBest(key,q.score);
    const list=$('results');
    list.replaceChildren();
    for(const line of [
      g.rules.name+' · '+q.file.road+' · Case '+(q.index+1)+' of 5',
      (record?'New best · ':'')+q.score.toLocaleString('en-US')+' points · '+q.hits+' / '+q.file.hits+' contacts',
      q.passed+' clean passes · '+q.crashes+' traffic hits · '+g.cars[0].hp+' armour',
      q.blocks.filter(b=>b.result==='clear').length+' roadblocks cleared · '+q.blocks.filter(b=>b.result==='hit').length+' barriers hit',
      q.phase==='cleared'?'Next · '+Ruin.pursuit.cases[q.index+1].name+' · +30 armour (max 100)':
        q.phase==='lost'?'Retry restores the score and armour you started this case with.':'All five targets stopped.'
    ]){
      const row=document.createElement('p');row.textContent=line;list.append(row);
    }
    panel('end');
  }
  const signed=t=>(t<-.005?'−':t>.005?'+':'')+Math.abs(t).toFixed(2)+' s';
  function trialResults(){
    const f=g.trial,run=f.record,adjusted=Ruin.flagRun.total(run);
    f.improved=trials.submit(g);
    const list=$('results');
    list.replaceChildren();
    for(const [label,value] of [
      [routes[route].name,garage[model].name],
      ['Gates',g.cleared+' / '+f.flags.length+' clean'],
      ['Obstacles',f.hits+' hit'],
      ['Driving time',format(run.raw)],
      ['Misses × '+Ruin.flagRun.missCost+' s','+'+(run.misses*Ruin.flagRun.missCost).toFixed(2)+' s'],
      ['Adjusted time',format(adjusted)],
      f.best?['vs previous best',signed(adjusted-Ruin.flagRun.total(f.best))]:['First finish','Ghost ready']
    ]){
      const row=document.createElement('div');
      row.className='split'+(label==='Adjusted time'?' green':'');
      const field=document.createElement('span');
      field.textContent=value;row.append(label,field);list.append(row);
    }
    panel('end');
  }
  function scoreRows(rows){
    const list=$('results');
    list.replaceChildren();
    for(const [label,value] of rows){
      const row=document.createElement('div'),field=document.createElement('span');
      row.className='split'+(label==='Personal best'?' green':'');
      field.textContent=value;row.append(label,field);list.append(row);
    }
    return list;
  }
  function lastResults(){
    const q=g.lastCar,key=Ruin.lastCar.key(g.route,g.model,g.level);
    const won=q.phase==='won',time=Math.round(100*q.time),record=won && time<timeBest(key);
    if(record)saveBest(key,time);
    const cut=q.cuts.at(-1);
    scoreRows([
      [g.rules.name+' · '+garage[g.model].name,'Place '+g.cars[0].place+' / 6'],
      ...q.cuts.map((c,i)=>['Line '+(i+1)+' · '+c.name+' out',format(c.time)]),
      [won?'Winning margin':'Missed safety by',cut.margin.toFixed(1)+' m'],
      [record?'Personal best':won?'Winning time':'Time survived',format(time/100)]
    ]);
    panel('end');
  }
  function driftResults(){
    const q=g.drift,key=Ruin.drift.key(g.route,g.model,g.level);
    const record=q.score>pointBest(key);
    if(record)saveBest(key,q.score);
    const pts=n=>n.toLocaleString('en-US')+' pts';
    scoreRows([
      [g.rules.name+' · '+garage[g.model].name,'Gold '+pts(q.goal)],
      ['Drifts',q.drifts+' / '+g.r.corners.length+'  ·  '+Math.round(q.metres)+' m'],
      ['Longest chain',q.best+'  ·  '+q.spins+' spins'],
      ['Peak scoring angle',Math.round(q.peak)+'°'],
      ['Slide points',pts(q.score-q.bonus)],
      ['Clean exits × '+q.clean,'+'+pts(q.bonus)],
      [record?'Personal best':'Total score',pts(q.score)]
    ]);
    panel('end');
  }
  function rallyResults(){
    const q=g.rally,key=Ruin.rally.key(g.route,g.model,g.level);
    const time=Math.round(100*Ruin.rally.total(q)),record=time<timeBest(key);
    if(record)saveBest(key,time);
    scoreRows([
      [g.rules.name+' · '+garage[g.model].name,'Gold  '+format(q.target)],
      ['Split 1',format(q.splits[0])],['Split 2',format(q.splits[1])],
      ['Driving time',format(q.raw)],['Rail strikes',q.hits+'  ·  +'+(2*q.hits)+' s'],
      ['Rough shoulder','+'+(q.penalty-q.hits*2).toFixed(2)+' s'],
      [record?'Personal best':'Stage time',format(time/100)]
    ]);
    panel('end');
  }
  function relayResults(){
    const q=g.relay,key=Ruin.relay.key(g.route,g.model,g.level);
    const won=q.phase==='won',record=won && q.score>pointBest(key);
    if(record)saveBest(key,q.score);
    const list=scoreRows([
      [g.rules.name+' · '+garage[g.model].name,q.passes+' / '+q.count+' passed'],
      ['Clean passes',q.clean],['Longest chain',q.longest],['Contacts',q.hits],
      ['Boost earned',q.earned.toFixed(2)+' tanks'],
      ['Time bonus',Math.floor(q.remaining*10)+' pts'],
      [record?'Personal best':'Relay score',q.score.toLocaleString('en-US')+' pts']
    ]);
    if(!won){
      const tip=document.createElement('p');
      tip.textContent='Accelerate in the wake to charge, then steer clear and boost towards the purple marker.';
      list.append(tip);
    }
    panel('end');
  }
  function courierResults(){
    const q=g.courier,key=Ruin.courier.key(g.route,g.model,g.level);
    const record=q.phase==='delivered'&&q.score>pointBest(key);
    if(record)saveBest(key,q.score);
    const list=scoreRows([
      [g.rules.name+' · '+garage[g.model].name,q.receipts.length+' / 3 delivered'],
      ...q.receipts.map(r=>[r.name,r.time.toFixed(2)+' s · '+Math.ceil(r.health)+'% · '+r.points+' pts']),
      ['Cargo condition',Math.ceil(q.health)+'%'],
      ['Impacts',q.crashes],
      [record?'Personal best':'Shift score',q.score.toLocaleString('en-US')+' pts']
    ]);
    if(q.phase==='failed'){
      const tip=document.createElement('p');
      tip.textContent=q.reason==='Missed delivery'?'Stay in the turquoise lane at 60 km/h or less for 0.6 seconds.':
        q.reason==='Time expired'?'Watch the clock for each drop. Start braking when the guide turns amber.':
        'Give traffic space and ease off before hard turns.';
      list.append(tip);
    }
    panel('end');
  }
  function results() {
    if(g.lastCar)return lastResults();
    if(g.drift)return driftResults();
    if(g.rally)return rallyResults();
    if(g.relay)return relayResults();
    if(g.courier)return courierResults();
    if(g.trial)return trialResults();
    if(g.casework)return careerResults();
    if(g.pursuit)return patrolResults();
    const p=g.cars[0],key=recordKey(g.raidUsed),best=timeBest(key,true);
    const record=p.finished<best;
    if(record)saveBest(key,p.finished);
    const list=$('results');list.replaceChildren();
    const summary=document.createElement('p');
    summary.textContent=g.rules.name+' · '+(g.raidUsed?'Raid run · ':'')+(record?'Personal best · ':'')+format(p.finished)+'  ·  '+g.kills+' disabled  ·  '+g.supplies+' supplies  ·  '+g.wrecks+(g.wrecks===1?' wreck':' wrecks');
    if(g.gates.length)summary.textContent+='  ·  '+g.cleared+'/'+g.gates.length+' clean gates';
    list.append(summary);
    for(const c of g.cars.slice().sort((a,b)=>position(g,a)-position(g,b))){
      const row=document.createElement('div');
      row.className='split'+(c.id?'':' green');
      for(const text of [position(g,c)+'   '+c.name,c.place?format(c.finished):Math.ceil(g.end-c.s)+' m left']){
        const field=document.createElement('span');field.textContent=text;row.append(field);
      }
      list.append(row);
    }
    panel('end');
  }
  $('action').onclick=()=>{
    if(mode!=='end')return close();
    if(g.casework){
      const {slot,stage,unit}=g.casework;
      if(g.pursuit.phase==='lost')return start(false,Ruin.pursuit.retry(g));
      if(stage===2)return openCareer();
      return start(false,book.launch(g.level,slot+1,unit));
    }
    if(g.lastCar)return startLast();
    if(g.drift)return startDrift();
    if(g.rally)return startRally();
    if(g.relay)return startRelay();
    if(g.courier)return g.courier.phase==='delivered'?startCourier():start(false,Ruin.courier.retry(g));
    if(g.trial)return startTrial();
    if(!g.pursuit){select(route+1,model);start();return;}
    if(g.pursuit.phase==='won')return startPatrol();
    start(false,Ruin.pursuit.next(g) || Ruin.pursuit.retry(g));
  };
  $('panel').oncancel=e=>{e.preventDefault();close();};
  $('start').onclick=()=>start();
  $('flagStart').onclick=startTrial;
  $('courierStart').onclick=startCourier;
  $('relayStart').onclick=startRelay;
  $('lastStart').onclick=startLast;
  $('driftStart').onclick=startDrift;
  $('rallyStart').onclick=startRally;
  $('pursuitStart').onclick=startPatrol;
  $('careerStart').onclick=()=>openCareer();
  $('raidStart').onclick=()=>start(true);
  $('stop').onclick=stop;$('pauseRaid').onclick=pause;
  $('retry').onclick=()=>{
    if(g.lastCar)return startLast();
    if(g.drift)return startDrift();
    if(g.rally)return startRally();
    if(g.relay)return startRelay();
    if(g.courier)return mode==='end'?startCourier():start(false,Ruin.courier.retry(g));
    if(g.trial)return startTrial();
    if(g.pursuit)return start(false,Ruin.pursuit.retry(g));
    if(g.raid){g.raid.result='abort';resumeRace();}
    else start();
  };
  $('quit').onclick=()=>g.casework && mode==='paused'?openCareer(g.casework.slot):menu();$('help').onclick=()=>panel('help');
  $('pauseGame').onclick=pause;$('close').onclick=close;
  addEventListener('blur',()=>{pause();audio.silence();release();});
  addEventListener('gamepaddisconnected',e=>{
    const id=e.gamepad && deviceId(e.gamepad);
    if(id && id!==padKey && id!==wheelKey)return;
    if(gamepad||wheelKey)pause();
    if(!id||id===padKey)padKey=null;
    if(!id||id===wheelKey)wheelKey=null;
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio.silence();}});
  addEventListener('resize',()=>{dirty=true;});
  // Only claim gameplay chords after left Ctrl starts aiming in a live raid.
  const aimChords=new Set([
    'KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
    'PageUp','PageDown','ShiftLeft','ShiftRight','Space','KeyE','KeyR','Escape','KeyP','Digit1','Digit2','Digit3','Digit4'
  ]);
  addEventListener('keydown',e=>{
    const k=e.code;
    if(e.metaKey||e.altKey)return;
    if($('workshop').open)return shop.keyboard(e);
    if(e.ctrlKey){
      if(mode!=='run'||!g.raid)return;
      if(k!=='ControlLeft' && !(keys.has('ControlLeft')&&aimChords.has(k)))return;
      e.preventDefault();
    }
    if(e.repeat && !keys.has(k))return;
    if(e.target.tagName==='SELECT' && $('panel').open)return;
    if(!e.repeat && k==='KeyM')toggleSound();
    if(!e.repeat && k==='KeyF')fullscreen();
    if($('casebook').open)return bureau.keyboard(e);
    if($('panel').open) {
      if(!e.repeat && k==='KeyP' && mode==='paused')close();
      if(e.target.tagName==='BUTTON' && (k==='ArrowLeft'||k==='ArrowRight')){
        e.preventDefault();if(!e.repeat)panelMove(k==='ArrowLeft'?-1:1);
      }
      return;
    }
    if(mode==='menu'){
      if(e.repeat)return;
      if(k==='Enter' && e.target.tagName!=='BUTTON') start();
      if(k==='KeyG')difficulty();
      if(k==='KeyJ')shop.open(model);
      if(k==='KeyT')startTrial();
      if(k==='KeyN')startCourier();
      if(k==='KeyR')startRelay();
      if(k==='KeyB')startRally();
      if(k==='KeyX')startDrift();
      if(k==='KeyL')startLast();
      if(k==='KeyV')startPatrol();
      if(k==='KeyK')openCareer();
      if(k==='KeyQ')start(true);
      if(k==='KeyH')panel('help');
      if(k==='ArrowLeft'||k==='KeyA')choose(-1,0);
      if(k==='ArrowRight'||k==='KeyD')choose(1,0);
      if(k==='ArrowUp'||k==='KeyW')choose(0,-1);
      if(k==='ArrowDown'||k==='KeyS')choose(0,1);
    } else if(mode==='run') {
      if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();return;}
      if(!g.raid && k==='KeyQ'&&!e.repeat){stop();return;}
      if(g.pursuit && !e.repeat && (k==='ShiftLeft'||k==='ShiftRight'))turboTap=true;
      if(g.rally && k==='Space' && !e.repeat)Ruin.rally.lights(g);
      if(g.trial && k==='KeyG' && !e.repeat)$('showTrace').click();
      if(!g.raid && Ruin.combat(g) && !e.repeat){
        if(/^Digit[1-4]$/.test(k))ordnance=Number(k[5])-1;
        if(k==='KeyR')cycle();
        if(k==='KeyE')launchTap=true;
      }
      if(!g.raid && k==='KeyC'&&!e.repeat)toggleCamera();
      if(g.raid && !e.repeat)foot.press(k);
      if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
      keys.add(k);
    }
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  $('hud').oncontextmenu=e=>e.preventDefault();
  $('hud').addEventListener('wheel',e=>{
    if(mode!=='run'||g.raid||!Ruin.combat(g)||e.ctrlKey||!e.deltaY)return;
    e.preventDefault();cycle(Math.sign(e.deltaY));
  },{passive:false});
  // Mouse button chords emit one pointerdown. Listen to each mouse button
  // separately so a special can launch during a sustained gun burst.
  $('hud').onmousedown=e=>{
    if(mode!=='run'||e.target.closest('button')||g.raid||!Ruin.combat(g))return;
    mouse=e.buttons;
    if(e.button===2)launchTap=true;
  };
  addEventListener('mouseup',e=>{mouse&=e.buttons;});
  $('hud').onpointerdown=e=>{
    if(mode!=='run'||e.target.closest('#pauseGame,#stop'))return;
    const b=e.target.closest('[data-drive]');
    if(e.pointerType==='touch' && !touch)onTouch();
    const action=b?.dataset.drive;
    if(!action)return;
    edges.set(e.pointerId,action);
    e.preventDefault();
    $('hud').setPointerCapture(e.pointerId);
    touches.set(e.pointerId,action);b?.classList.add('pressed');
  };
  $('hud').onlostpointercapture=$('hud').onpointerup=$('hud').onpointercancel=e=>{
    const action=touches.get(e.pointerId);touches.delete(e.pointerId);
    if(action && e.type!=='pointerup')edges.delete(e.pointerId);
    if(action && ![...touches.values()].includes(action))
      document.querySelector('[data-drive="'+action+'"]')?.classList.remove('pressed');
  };
  function panelMove(direction){
    const actions=[$('action'),...$('secondary').querySelectorAll('button')].filter(b=>b.offsetWidth);
    const at=actions.indexOf(document.activeElement);
    actions[at<0?0:(at+direction+actions.length)%actions.length]?.focus({preventScroll:true});
  }
  const deviceId=p=>p?p.index+'/'+p.id:null;
  function controls(){
    let pads=[];
    try {pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected);}
    catch { /* Gamepad permission may be disabled in an embedded browser. */ }
    const pad=pads.find(p=>p.mapping==='standard');
    const raw=prefs.rawWheel && pads.find(p=>!p.mapping);
    const changed=padKey!==deviceId(pad);
    if((padKey && changed)||(wheelKey && wheelKey!==deviceId(raw)))pause();
    padKey=deviceId(pad);wheelKey=deviceId(raw);
    gamepad=!!pad;
    const previous=buttons;
    buttons=pad?pad.buttons.map((b,i)=>prefs.trigger && !g.raid && mode!=='menu' && (i===6||i===7)
      ?b.value>=prefs.trigger/100:b.pressed):[];
    // A mode change can switch thresholds. Re-arm at physical rest.
    heldTriggers.clear();
    for(const i of [6,7]){
      const b=pad?.buttons[i];
      if(b?.pressed || b?.value>.1)heldTriggers.add(i);
    }
    if(changed && pad && mode!=='menu'){
      centred=false;
      blockHeld();
    }
    if(!centred && (!pad || pad.axes.slice(0,4).every(v=>Math.abs(v)<=.13)))centred=true;
    for(const i of blocked)if(!buttons[i]&&!heldTriggers.has(i))blocked.delete(i);
    const tap=i=>buttons[i]&&!previous[i]&&!blocked.has(i);
    // A stick already tilted on connection or return from a drive can't open the garage.
    const stickX=pad?.axes[2]??0;
    const enterGarage=garageReady && stickX>.8;
    if(!pad || Math.abs(stickX)>.8)garageReady=false;
    else if(Math.abs(stickX)<.3)garageReady=true;
    if($('workshop').open){shop.pad(tap);return {};}
    if($('casebook').open){
      bureau.pad(tap);
    }else if($('panel').open){
      if(tap(9))$('action').click();
      else if(tap(1))close();
      else if(tap(14)||tap(15))panelMove(tap(14)?-1:1);
      else if(tap(0)){
        const focused=document.activeElement;
        (focused.closest('#secondary')?focused:$('action')).click();
      }
    }else if(mode==='menu'){
      if(tap(5))difficulty();
      else if(tap(4))start(true);
      else if(tap(3))startTrial();
      else if(tap(1))startCourier();
      else if(tap(6))startRelay();
      else if(tap(11))startRally();
      else if(tap(8))startLast();
      else if(tap(10))openCareer();
      else if(tap(2))startPatrol();
      else if(tap(0)||tap(9))start();
      // RT doubles as the throttle. Let a continuous pull launch the car.
      else if(tap(7)){startDrift();blocked.delete(7);}
      else if(tap(14)||tap(15))choose(tap(14)?-1:1,0);
      else if(tap(12)||tap(13))choose(0,tap(12)?-1:1);
      else if(enterGarage)shop.open(model);
    } else {
      if(tap(9)) pause();
      else if(g.rally && tap(2))Ruin.rally.lights(g);
      else if(g.trial && tap(2))$('showTrace').click();
      else if(!g.raid && Ruin.combat(g) && tap(5))cycle();
      else if(!g.raid && tap(4))stop();
      else if(!g.raid && tap(3))toggleCamera();
    }
    const pressed=buttons.map((down,i)=>down&&!blocked.has(i));
    if(mode!=='run')return {};
    if(g.raid)return foot.sample(keys,centred?pad:null,pressed);
    const mapped=pedals.sample(raw,prefs);
    const taps=[...edges.values()];
    const down=(...list)=>list.some(k=>keys.has(k)||[...touches.values()].includes(k));
    scene.options.reverse=!!(down('KeyV','rear')||pressed[11]);
    const stick=mapped?.wheel??(centred?pad?.axes[0]:0);
    const analog=Ruin.steer(stick,prefs.dead,prefs.gain,prefs.curve);
    const steer=Number(down('KeyD','ArrowRight','right')||!!pressed[15])-Number(down('KeyA','ArrowLeft','left')||!!pressed[14]);
    // Preserve the digital drive command. Use trigger travel only for sound,
    // honouring the same pressed and resume interlocks as the throttle.
    const full=(touch && !raw)||down('KeyW','ArrowUp');
    const pedal=full?1:pressed[7]?pad.buttons[7].value||1:mapped?.gas||0;
    const threshold=(prefs.trigger||15)/100;
    return {steer:steer?(keys.has('KeyZ')?.5:1)*steer:analog,gas:full||pressed[7]||mapped?.gas>=threshold,pedal,
      brake:down('KeyS','ArrowDown','brake')||pressed[6]||mapped?.brake>=threshold,
      fire:taps.includes('fire')||down('Space','fire')||!!(mouse&1)||pressed[0],
      handbrake:down('ShiftLeft','ShiftRight','Space','boost')||pressed[2],
      ordnance,rocket:launchTap||taps.includes('rocket')||down('KeyE','rocket')||!!(mouse&2)||pressed[1],boost:turboTap||taps.includes('boost')||down('ShiftLeft','ShiftRight','boost')||pressed[2]};
  }
  const meter=(id,n)=>$(id).style.transform='scaleX('+clamp(n)+')';
  function patrolHud(){
    const q=g.pursuit,c=g.casework,p=g.cars[0];
    const trace=c?.stage===0,tail=c?.stage===1;
    const t=trace?c.gates[Math.min(c.cursor,c.gates.length-1)]:g.cars[1],delta=t.s-p.s;
    const approaching=q.phase==='catch';
    txt('timeLeft',Math.ceil(q.remaining)+'s');
    $('patrolClock').classList.toggle('urgent',q.remaining<=10);
    txt('phase',trace?'Trace':tail?'Shadow':approaching?'Catch':q.phase==='contact'?'Stop':'Clear');
    txt('gap',Math.round(Math.abs(delta))+' m'+(delta<0?' rear':''));
    $('laneUnit').style.left=clamp(.5+p.x/20)*100+'%';
    $('laneMark').style.left=clamp(tail?delta/150:.5+t.x/20)*100+'%';
    const progress=trace?c.scans:tail?Math.floor(c.tracked/career.seconds(c.id)*10):q.hits;
    txt('hits',trace?c.scans+' / '+career.goal(c.id)+' scans':
      tail?c.tracked.toFixed(1)+' / '+career.seconds(c.id)+' s':q.hits+' / '+q.file.hits+' hits');
    for(const [i,pip] of [...$('pips').children].entries())pip.classList.toggle('lit',i<progress);
    $('tracker').classList.toggle('working',trace||!!c?.lock);
    $('tracker').classList.toggle('exposed',tail && delta<c.near);
    txt('points',q.score.toLocaleString('en-US')+' pts');
    const margin=trace?c.scans+c.gates.length-c.cursor-career.goal(c.id):0;
    txt('chain',trace?(margin>0?margin+' spare':'Must scan'):q.boxed?'Boxed in':q.chain?'Pass ×'+q.chain:'Patrol');
    txt('unitHp',p.hp);meter('unitBar',p.hp/(p.capacity||100));
    txt('speed',Math.round(p.v*3.6));
    txt('boostName','Turbo ×'+(q.turbos-q.spent));
    txt('boostValue',q.turbo?q.turbo.toFixed(1)+' s':q.spent===q.turbos?'Empty':touch?'Ready':gamepad?'Tap X':'Tap Shift');
    meter('boost',q.turbo?q.turbo/3:1-q.spent/q.turbos);
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    const block=Ruin.pursuit.nextBlock(q);
    const warning=block?.warned&&q.phase!=='stopping';
    $('notice').classList.toggle('opening',!!warning);
    txt('notice',warning?(block.side<0?'◀ Keep left':'Keep right ▶')+'  ·  '+Math.ceil(block.s-p.s)+' m':
      g.noticeTime?g.notice:Math.abs(p.x)>8.1?'Loose shoulder':'');
    $('comms').hidden=!q.call;
    if(q.call){
      const [speaker,line]=Ruin.radioLines[q.call.key];
      txt('speaker',speaker);txt('message',line);
    }
    if((trace||tail)&&g.done){$('dispatch').hidden=true;return;}
    if(trace||tail){
      $('dispatch').hidden=false;
      if(trace){
        const offset=t.x-p.x;
        const move=Math.abs(offset)<=c.half-1.1?'On line':offset<0?'◀ Left':'Right ▶';
        txt('dispatch',move+' · Scan '+(c.cursor+1)+' of '+c.gates.length+' · '+Math.max(0,Math.ceil(delta))+' m');
      }else{
        // Reserve braking room for excess closing speed and reaction time.
        const closing=Math.max(0,p.v-t.v);
        const brake=closing>3 && delta-c.near<closing*closing/30+closing*.6;
        const status=delta<c.near?'Brake!  '+Math.ceil(c.exposure*50)+'% exposed':
          brake?'Brake now':c.exposure>0?'Recovering · '+Math.ceil(c.exposure*50)+'% exposed':
          c.lock?'Recording':'Close gap';
        txt('dispatch',status+' · Hold '+c.near+'–'+c.far+' m');
      }
      return;
    }
    const cue=delta<0?'Target behind · Ease off':q.recover || q.latched?'Leave a gap · Wait for 9 m':
      t.surge?'Target sprint · Close the gap':q.hits===0?'Match the amber marker · Bump from behind':'';
    $('dispatch').hidden=approaching?g.clock>=5:q.phase!=='contact'||!cue;
    txt('dispatch',approaching?q.file.road+' · Close the gap · Avoid traffic':cue);
  }
  const hazards=document.querySelectorAll('#flagRoad .hazard');
  function trialHud(){
    const p=g.cars[0],f=g.trial,gate=f.flags[f.cursor],next=f.flags[f.cursor+1];
    const elapsed=Math.max(0,g.clock),cost=g.missed*Ruin.flagRun.missCost;
    const lane=x=>x<0?'Left':x>0?'Right':'Centre';
    const ratio=x=>clamp(.5+x/20)*100+'%';
    const half=gate?gate.half:10,centre=gate?gate.x:0;
    let aligned=Math.abs(p.x-centre)<=half-Ruin.flagRun.halfWidth;
    let index=0;
    for(const o of f.obstacles){
      if(o.gate!==f.cursor || o.s<p.s || o.hit!==undefined)continue;
      const mark=hazards[index++];
      mark.hidden=false;
      mark.style.left=ratio(o.x-o.half);
      mark.style.width=o.half*10+'%';
      if(Math.abs(p.x-o.x)<o.half+Ruin.flagRun.halfWidth)aligned=false;
    }
    while(index<hazards.length)hazards[index++].hidden=true;
    $('flagGuide').classList.toggle('aligned',aligned);
    txt('trialTime',format(elapsed+cost));
    txt('penalty',cost?'+'+cost.toFixed(2)+' s penalties':'No penalties');
    $('penalty').classList.toggle('gold',!!cost);
    txt('flagIndex',gate?'Gate '+(f.cursor+1)+' / '+f.flags.length:'Finish');
    txt('flagDirection',gate?lane(centre):'Straight');
    txt('flagRange',Math.max(0,Math.ceil((gate?.s??g.end)-p.s))+' m');
    $('trialCar').style.left=ratio(p.x);
    $('windowMark').style.left=ratio(centre-half);
    $('windowMark').style.width=half*10+'%';
    txt('passed',g.cleared+' clean');
    txt('preview',next?'Then '+lane(next.x):gate?'Then finish':f.course.name);
    txt('traceStatus',f.best?(f.hideGhost?'Ghost off':'PB ghost'):'Target');
    txt('pbTime',f.best?format(Ruin.flagRun.total(f.best)):'Set a best');
    txt('trialSplit',f.delta!==null?'Split '+signed(f.delta):f.splits.length?'Split '+format(f.splits.at(-1)):f.course.name);
    $('trialSplit').className=f.delta===null?'':f.delta>0?'gold':'green';
    txt('speed',Math.round(p.v*3.6));meter('boost',p.s/g.end);
    txt('boostName','To finish');txt('boostValue',Math.ceil(g.end-p.s)+' m');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    txt('notice',g.noticeTime?g.notice:Math.abs(p.x)>8.1?'Loose shoulder':'');
    $('notice').classList.toggle('fault',!!g.noticeTime&&!!f.fault);
  }
  function lastHud(){
    const p=g.cars[0],q=g.lastCar;
    if(g.done){
      $('lastHud').hidden=true;
      txt('notice','');
      return;
    }
    const {rank,field,index,distance,locked,risk,rival,gap}=Ruin.lastCar.safety(g);
    txt('cutRank',rank);txt('cutField',' / '+field.length);
    const order=$('runningOrder').children;
    for(let i=0;i<order.length;i++){
      const c=field[i],row=order[i];
      row.hidden=!c;
      if(!c || row.dataset.driver===String(c.id))continue;
      row.dataset.driver=c.id;row.textContent=c.name;
      row.style.setProperty('--paint','#'+c.paint.toString(16).padStart(6,'0'));
    }
    txt('cutNumber',index>=4?'Final duel':'Line '+(index+1)+' / 5');
    txt('cutRange',locked?'Clear':Math.ceil(distance)+' m');
    txt('cutTime',format(Math.max(0,g.clock)));
    for(const [i,bar] of Array.from($('cutSteps').children).entries()){
      bar.className=i<p.passed?'passed':i===index?'active':'';
    }
    const trend=Math.round((p.v-rival.v)*3.6);
    $('safetyPanel').classList.toggle('risk',risk);
    txt('gapLabel',locked?'Qualified':risk?'To safety':'Cushion');
    txt('gapTrend',locked?'':(trend>0?'+':'')+trend+' km/h');
    txt('safetyGap',locked?format(q.splits.at(-1)):gap<.05?'Level':gap.toFixed(gap<10?1:0)+' m');
    txt('safetyCue',locked?'Waiting for cut':(risk?'Pass ':'Ahead of ')+rival.name);
    $('safetyScale').style.setProperty('--gap',locked?'100%':50+(risk?-1:1)*50*clamp(gap/45)+'%');
    txt('speed',Math.round(p.v*3.6));meter('boost',p.boost);
    txt('boostName',p.nitro?'Boosting':g.draft?'Drafting':'Nitro');
    txt('boostValue',Math.floor(p.boost*100)+'%');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    const hint=touch?'Boost':gamepad?'X':'Shift';
    txt('notice',g.noticeTime?g.notice:g.clock<0?'Last at each line is out':
      g.clock<2.6?hint+' · Nitro':risk && distance<160?'Pass '+rival.name+' now':'');
    $('notice').classList.toggle('fault',risk && distance<160 && !g.noticeTime);
  }
  function driftHud(){
    const q=g.drift,p=g.cars[0],n=q.corner,angle=Math.abs(q.angle),factor=Ruin.drift.multiplier(q);
    const before=n && p.s<n.a,out=n && p.s>=n.b;
    const metres=n?Math.ceil((before?n.a:out?n.exit:n.b)-p.s):0;
    const side=n?.side>0?'Right':'Left',lever=touch?'Drift':gamepad?'X':'Shift';
    const fault=q.spin || q.spoiled || angle>48;
    const colour=fault?'#ff835c':out?'#54ffd8':q.valid?'#ffcb66':'#ff669c';
    const cue=!n?'Finish':q.spin?'Spin out':q.spoiled?'Regain control':out?'Centre car':
      !before && p.v<18?'Speed up':angle>40?'Countersteer':
      !before && q.pull && angle>19?'Release '+lever:
      q.qualified && (metres<44 || !q.valid)?'Straighten':
      q.valid && !q.pull?'Slide':side+' + '+lever;
    txt('bendNumber',n?side+' '+(q.index+1)+' / '+g.r.corners.length:'All bends');
    txt('bendRange',n?(before?'In ':out?'Exit ':'Zone ')+metres+' m':'');
    txt('bendPrompt',cue);
    $('bendCard').style.setProperty('--cue',colour);
    $('bendArrow').style.transform=n?.side<0?'scaleX(-1)':'';
    $('bendArrow').style.visibility=n?'visible':'hidden';
    meter('bendBar',!n?1:before?1-metres/216:out?metres/(n.exit-n.b):metres/(n.b-n.a));
    txt('driftScore',q.score.toLocaleString('en-US'));
    txt('driftChain',q.streak+' linked');txt('driftFactor','×'+factor);
    meter('driftBar',q.qualified?1:q.chainTime/q.rule.window);
    txt('slipAngle',q.spin?'—':Math.round(angle)+'°');
    txt('slipStatus',fault?'Recover':q.valid && angle>=28 && angle<=36?'Peak':'Aim 32°');
    $('slipDial').style.setProperty('--angle',100*clamp(angle/54)+'%');
    $('slipDial').style.setProperty('--ink',fault?'#ff835c':q.valid?'#54ffd8':'#ff81ac');
    txt('driftPocket','+'+Math.round(q.pending*factor).toLocaleString('en-US'));
    txt('driftLength',Math.floor(q.distance)+(q.qualified?' m':' / '+q.rule.minimum+' m'));
    txt('driftClean',q.clean+' clean');
    txt('speed',Math.round(p.v*3.6));meter('boost',p.s/g.end);
    txt('boostName','Finish');txt('boostValue',Math.ceil(g.end-p.s)+' m');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    txt('notice',g.noticeTime?g.notice:g.clock<3?'Pink line · Turn + '+lever:
      n && !before && !out && !q.spoiled && q.angle*n.side< -10?'Wrong way':'');
    $('notice').classList.toggle('fault',!!g.noticeTime && q.fault);
  }
  function rallyHud(){
    const p=g.cars[0],q=g.rally,n=q.note;
    const distance=n?Math.max(0,Math.ceil(n.s-p.s)):0,limit=n?.speed/3.6;
    const brake=limit && p.v>limit && distance<32+(p.v*p.v-limit*limit)/30;
    txt('stageTime',format(Ruin.rally.total(q)));
    txt('paceCaption',n?Ruin.radioLines[n.key][1]:g.clock<0?'Stand by':'Straight');
    txt('paceRange',n?(distance?distance+' m':'Now'):'');
    txt('paceSpeed',n?.speed?n.speed+' km/h':'');
    txt('paceBrake',brake?'Brake':n?.side?(distance?'Target':'Apex'):'');
    $('paceCard').style.setProperty('--pace',brake?'#ff7754':n?.severity===3?'#ffac45':n?.severity===2?'#ffdb64':'#71fbd6');
    $('turnIcon').style.transform=n?.side<0?'scaleX(-1)':'';
    $('turnPath').setAttribute('d',['M24 42V6 M10 20L24 6L38 20','M10 42Q10 26 38 8 M20 8H38V26',
      'M10 42V26Q10 14 23 14H40 M30 4L40 14L30 24','M9 42V16H40 M29 5L40 16L29 27'][n?.severity||0]);
    txt('beamState',q.high?'High beam':'Low beam');
    txt('fogState',q.fog>.48?(q.high?'Dip lights':'Fog'):q.fog>.1?'Mist':'Clear');
    $('stageInfo').classList.toggle('glare',q.high && q.fog>.48);
    meter('mistBar',q.fog);
    txt('sector','Sector '+Math.min(3,q.splits.length+1)+' / 3');
    txt('stageCost','+'+q.penalty.toFixed(2)+' s');
    txt('speed',Math.round(p.v*3.6));meter('boost',p.s/g.end);
    txt('boostName','Finish');txt('boostValue',Math.ceil(g.end-p.s)+' m');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    const hint=touch?'Lights':gamepad?'X':'Space';
    const split=q.splits.at(-1);
    const rough=Math.abs(p.x)>g.r.shoulder && p.v>12;
    txt('notice',g.noticeTime?g.notice:rough?'Loose shoulder':g.clock<2?hint+' · Switch beams':
      split && Ruin.rally.total(q)-split<2?'Split '+q.splits.length+' · '+format(split):'');
    $('notice').classList.toggle('fault',rough||!!g.noticeTime);
  }
  function relayHud(){
    const q=g.relay,p=g.cars[0],target=q.target;
    const gap=target?target.s-p.s:0,following=target && g.cars[target.id+1];
    const colour=['#88d5ff','#46ffcc','#ffb64c'][Ruin.relay.signal(g)];
    $('tow').style.setProperty('--flow',colour);
    txt('relayRank',position(g));txt('fieldSize',' / '+(q.count+1));
    txt('relayTime',q.remaining.toFixed(1)+'s');
    $('relayClock').classList.toggle('urgent',q.remaining<10);
    txt('towCue',Ruin.relay.advice(g));
    txt('towGap',gap>0?Math.ceil(gap)+' m':target?'Alongside':'Clear');
    txt('towRate',q.rate?'+'+Math.round(100*q.rate)+'% / s':p.nitro?'Boost active':
      p.boost>=1?'Fully charged':g.draft?'In wake':'Slipstream');
    txt('towNext',following?'Next '+(following.x>target.x?'right ›':'‹ left'):'Leader');
    $('towZone').style.left=50+5*(target?.x||0)+'%';
    $('towZone').style.width=10*Ruin.relay.width(clamp(gap,0,Ruin.relay.range))+'%';
    $('towCar').style.left=50+5*p.x+'%';
    txt('links','×'+q.chain);
    txt('linkTime',q.chain?q.left.toFixed(1)+'s':'—');
    meter('linkBar',q.left/q.window);
    txt('cleans',q.clean+' clean');txt('relayScore',q.score.toLocaleString('en-US')+' pts');
    txt('speed',Math.round(p.v*3.6));meter('boost',p.boost);
    txt('boostName',p.nitro?'Boosting':p.boost>=Ruin.relay.minimum?'Boost ready':'Charge');
    txt('boostValue',Math.floor(p.boost*100)+'%');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    const button=touch?'Boost':gamepad?'X':'Shift';
    txt('notice',g.noticeTime?g.notice:g.clock<0?'Pass the convoy':g.clock<3 && !p.nitro?'Pull out · Hold '+button:'');
    $('notice').classList.toggle('fault',!!g.noticeTime&&g.damage>0);
  }
  function courierHud(){
    const q=g.courier,p=g.cars[0],bay=Ruin.courier.destination(q)||q.stops.at(-1);
    const remaining=bay.s-p.s,health=Math.ceil(q.health),colour=health<=30?'#ff6045':health<=60?'#ffbd55':'#52ffcf';
    const count=q.receipts.length,guide=Ruin.courier.guide(g);
    txt('due',q.remaining.toFixed(1)+'s');
    txt('dropNumber','Drop 0'+Math.min(3,count+1)+' / 03');
    $('deliveryClock').classList.toggle('critical',q.remaining<6);
    txt('address',bay.name);
    txt('toBay',remaining>0?Math.ceil(remaining)+' m':Math.max(0,Math.ceil(bay.end-p.s))+' m left');
    txt('approach',guide);
    txt('pay',q.score.toLocaleString('en-US')+' pts');
    $('waybill').classList.toggle('brake',guide.startsWith('Brake')||guide.startsWith('Move'));
    $('bayMark').style.left=50+5*bay.x+'%';
    $('bayMark').style.width=(Ruin.courier.tolerance+1.15)*10+'%';
    $('vanMark').style.left=50+5*p.x+'%';
    meter('handoff',q.handoff/Ruin.courier.dwell);
    txt('parcelName',q.load);txt('condition',health+'%');
    $('cargo').style.setProperty('--health',colour);
    $('conditionMeter').setAttribute('aria-valuenow',health);
    meter('integrity',q.health/100);
    const high=q.stress>.82;
    txt('cargoNote',high?'Ease off':'Cargo condition');
    txt('stress',q.stress.toFixed(2)+' g');
    $('cargo').classList.toggle('strained',high);
    meter('loadG',q.stress/1.64);
    txt('speed',Math.round(p.v*3.6));
    meter('boost',(p.s-q.legStart)/(bay.s-q.legStart));
    txt('boostName','Delivered');txt('boostValue',count+' / 3');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    txt('notice',g.noticeTime?g.notice:Math.abs(p.x)>8.1?'Loose shoulder':
      g.clock<4?'Hold in bay · 60 km/h or less':'');
    $('notice').classList.toggle('fault',!!g.noticeTime&&g.damage>0);
  }
  function hud(){
    $('danger').style.opacity=g.damage*1.7*prefs.flash/100;
    if(g.lastCar)return lastHud();
    if(g.drift)return driftHud();
    if(g.rally)return rallyHud();
    if(g.relay)return relayHud();
    if(g.courier)return courierHud();
    if(g.trial)return trialHud();
    if(g.pursuit)return patrolHud();
    const p=g.cars[0];
    txt('rank',position(g));txt('lap',format(Math.max(0,g.clock)));
    txt('remain',(Math.max(0,g.end-p.s)/1000).toFixed(2)+' km left');
    txt('score',g.kills+' disabled');
    txt('speed',Math.round(p.v*3.6));txt('health',p.hp);
    const weapon=Ruin.weapons[p.slot],gate=Ruin.nextGate(g);
    txt('missiles',(touch?'':gamepad?'B · ':'E · ')+Ruin.ammo(p)+(p.slot===1?'':' '+weapon.code));
    txt('cannon',p.hot?'Cooling':'Twin guns');
    txt('loadout',(p.slot+1)+' · '+weapon.name);
    txt('launchWeapon',weapon.name);
    $('special').style.color=weapon.colour;
    let state='Ready';
    if(p.slot===2){
      const rear=g.cars.filter(o=>o!==p && !o.place && !o.down && o.s<p.s && p.s-o.s<85 && Math.abs(o.x-p.x)<2.32);
      if(rear.length)state=Math.ceil(p.s-Math.max(...rear.map(o=>o.s)))+' m rear';
    }
    if(p.slot===1 && p.boost<.30)state='Need 30%';
    else if(!Ruin.ammo(p))state='Empty';
    else if(p.slot===0 && !Ruin.target(g,p,true))state='No lock';
    txt('ready',p.down?'Offline':p.jam?'Jammed':p.specialDelay?Math.max(.1,p.specialDelay).toFixed(1)+' s':state);
    $('gateGuide').hidden=!gate || gate.s-p.s>240;
    if(gate){
      txt('gateLane',gate.x<0?'◀ Left':gate.x>0?'Right ▶':'Centre');
      txt('gateRange',Math.ceil(gate.s-p.s)+' m');
      $('gateGuide').classList.toggle('aligned',Math.abs(gate.x-p.x)<=gate.half-1.1);
    }
    meter('armour',p.hp/p.spec.hp);meter('heat',p.heat);meter('boost',p.boost);
    $('stop').hidden=!depot.available(g);
    txt('boostName',p.spare?'Nitro +1':g.draft?'Drafting':'Nitro');txt('boostValue',Math.round(p.boost*100)+'%');
    txt('count',g.clock<0?Math.ceil(-g.clock):g.clock<.68?'GO':'');
    txt('notice',g.noticeTime>0?g.notice:p.down?'Rebooting':p.shield?'Shield active':Math.abs(p.x)>8.1?'Loose shoulder':'');
    $('hint').hidden=g.clock>4;
    if(g.clock<=4)txt('hint',gamepad?'RT  Drive  ·  LT  Brake  ·  A  Fire  ·  RB  Swap  ·  B  Launch  ·  X  Nitro':
      'W / ↑  Accelerate  ·  A D  Steer  ·  Space  Fire  ·  1–4  Select  ·  E  Launch  ·  Shift  Nitro');
    meter('completed',p.s/g.end);
    for(const c of g.cars) $('dot'+c.id).style.left=clamp(c.s/g.end)*100+'%';
  }
  function raidHud(){
    const r=g.raid,c=depot.nearby(r);
    txt('depotName',r.map.name+'  /  '+r.haul+' of 3');
    txt('goal',r.haul?'Reach the far exit':'Take a supply case');
    txt('suit',r.p.hp);txt('ammo',r.ammo.loaded);txt('reserve','/ '+r.ammo.reserve);
    txt('rifle',r.reload?'Reloading':!r.ammo.reserve&&!r.ammo.loaded?'Empty':r.weapon.name);
    txt('slotName',(r.slot+1)+' / 4  ·  '+r.weapon.type);
    $('rounds').style.setProperty('--weapon','#'+r.weapon.colour.toString(16).padStart(6,'0'));
    $('raidHud').style.boxShadow='inset 0 0 120px rgba(255,45,0,'+r.damage*.028*prefs.flash+')';
    const use=touch?'Use':gamepad?'A':'E';
    const hint=c===r.exit?(r.haul?use+' · Extract':'Find a case first'):c?use+' · '+depot.loot[c.id]:'';
    txt('prompt',hint||(r.note>0?r.message:''));
    const look=foot.captured()?'LMB fire · RMB aim':foot.drag()?'Drag to look · Space fire':'Click to look · Space fire';
    txt('footKeys',touch?'Drag left to move · Right to look':gamepad?'Sticks move / look · RT fire · LT aim · A use · X reload · RB swap':
      'WASD move · '+look+' · E use · R reload · 1–4 swap');
  }
  const sounds={impact:'Impact',bolt:'Incoming fire',blast:'Explosion',wreck:'Wreck',
    reload:'Reloading',rack:'Loaded',supply:'Supply',emp:'EMP',rocket:'Missile',scrape:'Contact'};
  function caption(event){
    if(!prefs.captions || !sounds[event])return;
    txt('caption','[ '+sounds[event]+' ]');$('caption').hidden=false;
    captionUntil=(g.raid?.t??g.clock)+1;
  }
  function roadFrame(input){
    if(accum>=STEP){
      for(const action of edges.values()){
        if(action==='swap'){cycle();input.ordnance=ordnance;}
        if(action==='boost' && g.rally)Ruin.rally.lights(g);
      }
      launchTap=turboTap=false;edges.clear();
    }
    while(accum>=STEP && !g.done){step(g,input);scene.trail(g);audio.tick(g,input.pedal);accum-=STEP;}
    for(const e of g.events) {
      scene.effect(e,g);
      if(e.voice)audio.play(e.voice);
      if(Math.abs(e.s-g.cars[0].s)<62)caption(e.type);
      if(e.type==='tick' || Math.abs(e.s-g.cars[0].s)<62) audio.play(e.type==='tick' && g.clock>=0?'go':e.type);
    }
    g.events.length=0;
    hud();
  }
  function raidFrame(input){
    const r=g.raid;
    if(accum>=STEP)foot.consumed();
    while(accum>=STEP && !r.result){depot.raidStep(r,input);audio.tick(g);accum-=STEP;}
    for(const event of r.events){audio.play(event);caption(event);}
    r.events.length=0;
    raidHud();
  }
  function loop(now){
    const input=controls();
    const dt=last?clamp((now-last)*.001,0,.25):0;
    last=now;
    if(mode==='run'){
      accum+=dt;
      if(g.raid)raidFrame(input);
      else {time+=dt;roadFrame(input);}
      if((g.raid?.t??g.clock)>=captionUntil)$('caption').hidden=true;
      audio.update(g);
      scene.options.motor=audio.motor(g);scene.options.touch=touch;
      scene.draw(g,mode,time,dt,prefs.cameraMode,quality);
      if(g.raid?.result)panel('haul');
      else if(g.done)results();
      if(++frames===36){
        if(sample>1.45 && quality>.6) quality=Math.max(.6,quality-.2);
        frames=sample=0;
      }
      sample+=dt;
      dirty=false;
    }else if(mode==='menu' && $('workshop').open){
      if(dirty){scene.preview(shop.state);dirty=false;}
    }else if(mode==='menu' && (dirty || (!reduced.matches && !scene.low && !$('panel').open && !$('casebook').open && now-(loop.drawn||0)>45))){
      if(!reduced.matches) time+=Math.min(.10,(now-(loop.drawn||now))/1000);
      scene.draw(g,mode,time,0,false,1);
      loop.drawn=now;dirty=false;
    }else if(dirty && mode!=='menu'){
      scene.draw(g,mode,time,0,prefs.cameraMode,quality);dirty=false;
    }
    requestAnimationFrame(loop);
  }
  // Keep the race, workshop draft and session-only saves alive across a GPU reset.
  function replaceView(next){
    Object.assign(next.options,scene.options);
    scene=next;
    shop.bind(scene.coach);
    dirty=true;last=0;
  }
  const screenCanvas=$('world');
  screenCanvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    pause();
    replaceView(fallback());
  });
  screenCanvas.addEventListener('webglcontextrestored',()=>{
    screenCanvas.setAttribute('aria-label',$('world').getAttribute('aria-label'));
    $('world').replaceWith(screenCanvas);
    replaceView(display());
  });
  select(route,model);requestAnimationFrame(loop);
})();
