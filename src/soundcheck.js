// The garage and pause menu audition the very same recipes used on the road.
Ruin.soundcheck=function(audio){
  const $=id=>document.getElementById(id);
  const select=$('audition'),listen=$('listen'),status=$('listening');
  const songs=Ruin.score.songs;
  function choices(label,entries){
    const group=document.createElement('optgroup');
    group.label=label;
    for(const [key,text] of entries)group.append(new Option(text,key));
    select.append(group);
  }
  const modes={road:'Combat',pursuit:'Pursuit',trial:'Flag Run',courier:'Courier',relay:'Relay',
    rally:'Rally',drift:'Drift',lastCar:'Elimination',raid:'Raid'};
  choices('Tracker',Object.entries(songs).map(([key,s])=>[key,modes[key]+' · '+s.title]));
  choices('Between the Revs',Ruin.garage.map((car,i)=>['runup'+i,car.name+' · drive']));
  const names={...Object.fromEntries(Ruin.depot.weapons.map(w=>[w.sound,w.name])),
    wail:'Patrol wail',yelp:'Close siren',rotor:'Helicopter',turbo:'Nitro',emp:'EMP',
    step0:'Left boot',step1:'Right boot',rack:'Bolt release',bolt:'Enemy blaster'};
  for(const [i,car] of Ruin.garage.entries()){
    names['pull'+i]=car.name+' · power';names['idle'+i]=car.name+' · idle';
  }
  choices('Noise Foundry',Object.keys(Ruin.bank.sounds).filter(k=>!k.startsWith('down'))
    .map(k=>[k,names[k]||k[0].toUpperCase()+k.slice(1)]));
  choices('Voice Factory',[
    ...Ruin.depot.roles.map((role,i)=>['down'+i,role.name+' · fall']),
    ...Object.entries(Ruin.radioLines).map(([k,[speaker,line]])=>['radio/'+k,speaker+' · '+line])
  ]);
  function reset(message=''){
    listen.setAttribute('aria-pressed','false');listen.textContent='Play';
    status.textContent=message||(select.value.startsWith('runup')?
      '8 s · Accelerate, lift, brake, gravel. Motor JSON exports one layer for Demolab DML-R001 or newer.':'');
  }
  function change(){
    audio.silence();reset();
    const track=songs[select.value];
    const drive=select.value.startsWith('runup');
    $('savePatch').textContent=drive?'Motor JSON':track?'Base JSON':'Recipe JSON';
    $('saveDrive').hidden=!track;
  }
  function download(part){
    const key=select.value,recipe=key.startsWith('runup')?Ruin.revs.recipe(Number(key.at(-1))):
      Ruin.bank.recipe(songs[key]?'music/'+key+'/'+part:key);
    const link=document.createElement('a');
    link.download=recipe.name+'.json';
    link.href=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  $('savePatch').onclick=()=>download('base');
  $('saveDrive').onclick=()=>download('drive');
  select.onchange=change;
  listen.onclick=()=>{
    if(listen.getAttribute('aria-pressed')==='true'){audio.silence();return;}
    listen.setAttribute('aria-pressed','true');listen.textContent='Stop';
    const track=songs[select.value];
    status.textContent=track?track.bpm+' BPM · Drive joins after four seconds.':
      select.value.startsWith('runup')?'Listen for three upshifts, lift-off and gravel. Motor JSON exports one layer.':'';
    audio.preview(select.value,reset);
  };
  change();
};
