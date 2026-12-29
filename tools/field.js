// Loaded only in qualification. Keep the same order for Bun and the two views.
// Career retry constructs isolated replays, including units earned later.
globalThis.field=function*(){
  const {create,depot,career,pursuit,flagRun,DYNAMIC}=Ruin;
  const three=[0,1,2];
  function* drives(mode,route,make,models=three){
    for(const model of models)for(const level of (mode==='flags'?[0]:three)){
      for(const handling of [undefined,DYNAMIC]){
        const g=make(model,level,handling);
        if(handling)g.handling=handling;
        yield {mode,variant:route,g};
      }
    }
  }
  for(const route of three){
    for(const mode of ['combat','raidRace','courier','relay','rally','drift','lastCar','flags']){
      yield* drives(mode,route,(model,level,h)=>{
        if(mode==='flags')return flagRun.start(route,model,null,h);
        if(mode==='combat'||mode==='raidRace'){
          const g=create(route,model,level);
          if(mode==='raidRace')depot.enter(g);
          return g;
        }
        return Ruin[mode].start(route,model,level);
      });
    }
  }
  for(let i=0;i<pursuit.cases.length;i++)
    yield* drives('pursuit',i,(m,l,h)=>pursuit.start(m,l,i,0,100,h));
  for(let slot=0;slot<career.count;slot++)
    yield* drives('career',slot,(unit,level,handling)=>career.retry({casework:{slot,unit},level,handling}),
      [...career.units.keys()]);
};
