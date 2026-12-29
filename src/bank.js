// Outruin patches for Demolab's Noise Foundry. Layer timing is in percent.
(() => {
  'use strict';
  const patch=(patch,duration_ms,layers,extra)=>({kind:'noise',patch,duration_ms,layers,...extra});
  const bed=(id,source,hz,level,pulse_hz=0,pan=0)=>
    ({id,source,hz,level,pulse_hz,pan,attack_pct:0,release_pct:0});
  const hit=(id,source,hz,end_hz,level,start_pct=0,span_pct=100-start_pct,attack_pct=2,pan=0)=>
    ({id,source,hz,end_hz,level,start_pct,span_pct,attack_pct,release_pct:100-attack_pct,pan});
  const burst=(ms,...layers)=>patch('impact',ms,layers);
  function chime(ms,...pitches){
    return burst(ms,...pitches.map((hz,i)=>hit('key'+i,'tone',hz,hz,48,Math.floor(70*i/pitches.length))),
      hit('switch','grit',4100,920,13,0,10));
  }
  function shot(ms,crack,weight,body){
    return burst(ms,hit('muzzle','grit',crack,980,51,0,23),hit('case','noise',3200,240,32,6,74,5,24),
      hit('piston','motor',weight,42,41,0,58),hit('bore','tone',body,body-45,20,13,87,3,-26));
  }
  function arc(ms,start,end,pulse){
    return burst(ms,{...hit('field','triangle',start,end,46),pulse_hz:pulse},
      hit('spark','drops',7350,530,47,12,88,7,36),hit('cap','tone',142,49,39,0,47),
      hit('return','tone',start/2,90,22,18,82,11,-36));
  }
  function explosion(ms,low){
    return burst(ms,hit('crack','grit',9150,240,47,0,12),hit('mass','tone',low,31,43,0,59),
      hit('blast','noise',850,75,54,1,81,3,-13),hit('after','noise',435,69,42,14,86,9,48),
      hit('glass','drops',6500,380,39,8,85,3,-62));
  }
  const horn=ms=>patch('machinery',ms,[
    bed('horn','tone',834,52),bed('brass','triangle',1668,16,0,13),bed('edge','tone',2502,7,0,-17)]);
  const sounds={
    select:chime(105,823,549),tick:chime(150,440),go:chime(420,880,1320),
    clear:chime(570,523,659,784,1047),escape:chime(610,390,311,196),
    supply:chime(280,740,1109),sighted:chime(400,587,880,1175),
    mine:chime(230,208,416,208),gun:shot(158,8700,183,279),kite:shot(103,9590,281,390),
    breach:shot(560,6200,129,149),bolt:patch('blaster',245),
    rail:arc(540,3200,147,11),coil:arc(393,2030,57,21),emp:arc(880,970,64,42),
    rocket:burst(620,hit('ignition','grit',8900,410,49,0,18),hit('jet','noise',3350,280,52,0,100,11),
      hit('wake','motor',467,65,29,4),hit('tail','tone',812,265,17,15,85,7,45)),
    turbo:burst(770,hit('intake','noise',370,4110,39,0,82,43,-22),
      hit('spool','triangle',205,1260,29,0,100,23,21),hit('dump','grit',6800,1510,30,48)),
    scrape:burst(290,hit('teeth','grit',4800,1530,50),hit('panel','triangle',855,680,17),
      hit('chips','drops',7860,2550,36,13,87,33,-41)),
    impact:patch('impact',328),blast:explosion(850,155),wreck:explosion(1280,104),
    bump:burst(398,hit('frame','motor',135,44,48),hit('body','noise',2900,330,48,0,36),
      hit('ring','tone',215,145,25,9)),
    reload:burst(397,hit('spring','grit',5300,985,48,0,31),hit('slide','noise',1600,4700,37,8,48,75),
      hit('latch','motor',511,159,42,54),hit('click','grit',8100,670,53,53,34)),
    rack:burst(162,hit('snap','grit',6800,2100,49),hit('lock','motor',670,220,32,20)),
    step0:patch('footstep',220,[],{surface:'metal',variation:3}),
    step1:patch('footstep',205,[],{surface:'metal',variation:17}),
    wail:horn(3000),yelp:horn(500),
    rotor:patch('machinery',2000,[bed('blades','motor',68,42,17),bed('air','noise',731,41,17,-25),
      bed('tail','triangle',102,22,34,31),bed('wash','noise',180,34,2)]),
    tyres:patch('machinery',1500,[bed('rubber','noise',4600,32,17),bed('squeal','tone',942,24,13,-26),
      bed('rim','triangle',987,15,29,31),bed('road','grit',2610,20,7)]),
    gravel:patch('machinery',1000,[bed('stones','grit',2041,42,37,-24),bed('bed','noise',338,42,13),
      bed('chips','drops',5171,28,61,31)]),
    spray:patch('machinery',1000,[bed('wake','noise',1849,35,5,-33),bed('mist','noise',6851,27,11,38),
      bed('tread','noise',612,32,21)]),
    wind:patch('wind',2000)
  };
  // Different firing rates and intake emphasis for Jackal, Mako and Rampart.
  for(const [model,hz] of [39,48,32].entries()){
    for(const high of [false,true]){
      const layers=[
        bed('exhaust','motor',hz,model===2?55:43,0,-12),
        bed('block','triangle',hz*2,24,hz,13),
        bed('intake','noise',high?710:382,high?29:15,Math.floor(hz/2),16),
        bed('whine','tone',hz*(model===1?7:4),model===1?14:8,0,-5)
      ];
      sounds[(high?'pull':'idle')+model]=patch('engine',1000,layers,{throttle:high?75:0});
    }
    sounds['down'+model]=Ruin.radio.cry(model);
  }
  function recipe(key){
    const [group,name,part]=key.split('/');
    const sound=group==='music'?Ruin.score.chart(name,part==='drive'):
      group==='radio'?Ruin.radio.voice(name):sounds[key];
    if(!sound)throw Error('Unknown sound '+key);
    const id=key.replaceAll('/','-');
    return {format:'demolab.v1',name:id,seed:1983,cues:[{id,sound}]};
  }
  Ruin.bank={sounds,recipe};
})();
