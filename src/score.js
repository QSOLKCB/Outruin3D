// Nine original tracker charts. Offsets are semitones, positions are sixteenths.
// Each score has a rhythm section and a second, phase-locked pressure part.
(() => {
  'use strict';
  const songs={
    road:{title:'Fuse Runner',bpm:148,root:38,changes:[0,-2,3,5],
      kick:[0,3,8,10],bass:[0,2,3,6,8,10,14],riff:[0,7,12,15,14,7,10,3]},
    pursuit:{title:'Vice Detail',bpm:124,root:41,changes:[0,5,0,7],
      kick:[0,4,8,12],bass:[0,3,4,6,8,9,11,14],riff:[7,10,12,3,7,5,3,0]},
    trial:{title:'Thread the Needle',bpm:158,root:43,changes:[0,-5,-2,2],
      kick:[0,4,7,10,12],bass:[0,3,6,8,11,14],riff:[12,7,4,2,7,9,14,16]},
    courier:{title:'Sodium Vapour',bpm:98,root:37,changes:[0,-4,3,-2],
      kick:[0,6,10],bass:[0,6,9,14],riff:[10,7,2,3,0,7,5,2]},
    relay:{title:'Wake Vector',bpm:166,root:40,changes:[0,3,5,-2],
      kick:[0,7,10],bass:[0,1,6,7,10,12,15],riff:[0,12,10,7,14,15,12,7]},
    rally:{title:'White Lines',bpm:132,root:36,changes:[0,1,5,0],
      kick:[0,5,8,11],bass:[0,2,5,8,10,13],riff:[7,8,7,3,0,1,7,12]},
    drift:{title:'Countersteer',bpm:140,root:42,changes:[0,-5,-3,-2],
      kick:[0,3,6,10,13],bass:[0,3,5,7,10,13],riff:[12,10,7,0,3,7,5,10]},
    lastCar:{title:'Closing Teeth',bpm:174,root:39,changes:[0,0,-2,1],
      kick:[0,2,7,8,10],bass:[0,2,4,7,8,10,12,14],riff:[0,1,7,6,0,12,13,7]},
    raid:{title:'Cold Storage',bpm:108,root:35,changes:[0,3,1,-2],
      kick:[0,3,9,14],bass:[0,3,7,9,12],riff:[0,6,7,12,1,0,6,3]}
  };
  const round=[0,48,90,117,127,117,90,48,0,-48,-90,-117,-127,-117,-90,-48];
  const reed=[0,91,114,81,44,36,64,47,0,-47,-64,-36,-44,-81,-114,-91];
  const pluck=[0,116,99,54,83,40,14,21,0,-21,-14,-40,-83,-54,-99,-116];
  const edge=[0,124,94,88,87,55,15,42,0,-42,-15,-55,-87,-88,-94,-124];
  const low=[0,85,115,106,97,76,55,39,0,-39,-55,-76,-97,-106,-115,-85];
  const instrument=(id,wave,level,pan,attack_ms,decay_ms,sustain,release_ms,extra)=>
    ({id,wave,level,pan,attack_ms,decay_ms,sustain,release_ms,...extra});

  function chart(mode,pressure){
    const {bpm,root,changes,kick,bass,riff}=songs[mode];
    const disco=mode==='pursuit',wide=mode==='courier'||mode==='rally',heavy=mode==='raid'||mode==='lastCar';
    const lead=disco?reed:wide?round:heavy?edge:pluck;
    const instruments=pressure?[
      instrument('run',edge,29,-28,2,95,31,41),
      instrument('answer',reed,24,44,10,90,40,54),
      instrument('rim',round,24,17,1,38,0,22,{noise:43,sweep_pct:80,fixed_pitch:true})
    ]:[
      instrument('kick',round,45,0,1,153,0,35,{sweep_pct:335,fixed_pitch:true}),
      instrument('snare',round,27,-9,1,114,4,35,{noise:68,sweep_pct:110,fixed_pitch:true}),
      instrument('hat',round,11,30,1,disco?84:51,0,27,{noise:97,fixed_pitch:true}),
      instrument('bass',heavy?reed:low,30,0,3,129,63,26),
      instrument('lead',lead,19,-16,disco?19:5,98,44,38),
      instrument('echo',lead,9,50,9,80,33,49),
      ...['third','fifth'].map((id,i)=>instrument(id,disco?pluck:reed,disco?15:10,i?38:-38,
        disco?2:42,disco?56:168,disco?9:65,disco?18:83))
    ];
    const patterns=[];
    // Linked bars carry the groove. A rest, an answer and a fill break up each phrase.
    for(const [variant,id] of ['head','reply','space','lift','break','turn'].entries()){
      const notes=[];
      function add(row,instrument,midi,length=1,velocity=100){
        notes.push({row,instrument,midi,length:Math.min(length,16-row),velocity});
      }
      const fill=variant===5,rest=variant===2,drop=variant===4;
      if(pressure){
        for(let i=0;i<8;i++){
          const row=i*2;
          if(!drop||i>=4)add(row,'run',root+12+riff[(i+variant)%8],1,i%2?62:91);
          if(i%2===1)add(row-1,'answer',root+24+riff[(i+2*variant)%8],2,78);
        }
        for(const row of fill?[3,7,10,12,13,14,15]:[3,6,11,14])add(row,'rim',69,1,row%2?65:95);
      }else{
        for(const row of drop?[0,10]:kick)add(row,'kick',35,kick.includes(row+1)?1:2,row%4?82:100);
        for(const row of heavy||mode==='courier'?[8]:[4,12])add(row,'snare',53,fill&&row===12?1:2);
        if(fill)for(const row of [13,14,15])add(row,'snare',53,1,40+(row-13)*24);
        for(let row=0;row<16;row+=drop?4:2)add(row,'hat',83,1,row%4?95:45);
        if(!drop)bass.forEach((row,i)=>{
          const interval=disco?[0,12,0,7,0,12,10,12][i]:i===bass.length-1?riff[variant]:i%3===2?7:0;
          add(row,'bass',root+interval,(bass[i+1]??16)-row,row%4?82:100);
        });
        for(const row of disco?[2,6,10,14]:wide?[0]:[0,8]){
          const length=disco?1:wide?16:6;
          add(row,'third',root+12+(mode==='trial'?4:3),length);
          add(row,'fifth',root+19,length);
        }
        const rhythm=drop?[8,11,14]:rest?[0,6]:disco?[1,4,7,10,12]:wide?[0,5,10,14]:[0,3,6,8,11,14];
        rhythm.forEach((row,i)=>{
          const pitch=root+24+riff[(i+variant*3)%8];
          add(row,'lead',pitch,(rhythm[i+1]??16)-row,i%2?79:96);
          if(row<13)add(row+3,'echo',pitch,2,76);
        });
      }
      patterns.push({id,rows:16,notes});
    }
    // Stay below the studio's 30 second limit, even on slow scores.
    const form=[0,1,2,5,0,3,1,5,4,2,3,5,0,1,3,5].slice(0,bpm>=128?16:12);
    const order=form.map((index,i)=>({pattern:patterns[index].id,transpose:changes[i%4]}));
    return {kind:'tracker',bpm,instruments,patterns,order};
  }

  function style(g){
    if(g.raid)return 'raid';
    return Object.keys(songs).find(key=>g[key])||'road';
  }
  function intensity(g){
    const p=g.cars?.[0];
    if(g.raid)return Ruin.clamp(g.raid.damage*4+g.raid.recoil*8+(g.raid.p.hp<35?.45:0));
    if(!p)return 0;
    if(p.nitro)return 1;
    if(g.pursuit)return Ruin.synth.proximity(g);
    if(g.lastCar){
      const {distance,risk}=Ruin.lastCar.safety(g);
      return Ruin.clamp(1-distance/350+(risk?.48:0));
    }
    if(g.drift)return Ruin.clamp(p.tyreNoise+g.drift.streak*.1);
    if(g.rally)return g.rally.fog;
    if(g.relay)return Ruin.clamp((g.draft?.48:0)+g.relay.chain*.17);
    if(g.courier)return Ruin.clamp(Math.max(g.courier.stress-.25,1-g.courier.remaining/12));
    if(g.trial)return Ruin.clamp(g.trial.streak/5);
    return Ruin.clamp(p.heat+(g.draft?.4:0));
  }
  Ruin.score={songs,chart,style,intensity};
})();
