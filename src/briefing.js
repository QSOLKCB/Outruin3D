// One set of objectives for the garage, Controls and the pause screen.
Ruin.briefing=function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const modes={
    road:['start','Combat racing','Enter','Beat five rivals to the line. Draft to recharge nitro.'],
    raid:['raidStart','Raid & race','Q','Take a supply case and reach the exit to equip your car.'],
    pursuit:['pursuitStart','Pursuit','V','Close the gap, then bump the marked car until it stops.'],
    career:['careerStart','Police career','K','Scan, tail and arrest five suspects to unlock patrol cars.'],
    trial:['flagStart','Flag Run','T','Clear the gate pairs and beat your ghost. Each miss adds 2 s.'],
    courier:['courierStart','Midnight Courier','N','Protect the cargo. Slow to 60 km/h in each delivery bay.'],
    relay:['relayStart','Slipstream Relay','R','Charge in the wake. Boost past the leader before time runs out.'],
    rally:['rallyStart','Blackout Rally','B','Follow the pace notes. Dip your beams in fog.'],
    drift:['driftStart','Switchback Drift','X','Link slides through marked bends. Aim for 32° and exit straight.'],
    lastCar:['lastStart','Last Car Running','L','Five cuts. Pass the marked rival before you get eliminated.']
  };
  const selector=$('guideMode'),guide=$('guide'),preview=$('modePreview');
  let selected='road';
  function highlight(key){
    selected=key;
    const [id,name,hotkey,tip]=modes[key];
    const icon=$(id).querySelector('svg');
    preview.style.setProperty('--accent',key==='road'?'var(--lime)':getComputedStyle(icon).color);
    $('previewName').textContent=name+'   /   '+hotkey;
    $('previewGoal').textContent=tip;
  }
  for(const [key,[id,name,hotkey]] of Object.entries(modes)){
    selector.append(new Option(name+' · '+hotkey,key));
    const button=$(id);
    button.setAttribute('aria-keyshortcuts',hotkey);
    button.addEventListener('focus',()=>highlight(key));
    button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')highlight(key);});
  }
  highlight('road');
  selector.onchange=()=>{
    for(const el of guide.querySelectorAll('[data-guide]'))el.hidden=el.dataset.guide!==selector.value;
    $('guideGoal').textContent=modes[selector.value][3];
  };
  function show(game,help,paused){
    const key=game.casework?'career':Ruin.score.style(game);
    if(!help)selected=key;
    $('instructions').hidden=!help&&!paused;
    guide.open=help;
    selector.value=selected;selector.onchange();
    $('guideSummary').textContent=help?'Mode guide':modes[key][1]+' · How to play';
  }
  return {show,restore:()=>highlight(selected)};
};
