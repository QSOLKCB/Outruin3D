// Run from the checkout under test, including a clean archive of the previous version.
for(const file of ['race','render','road','rally','rally-view','courier','drift','drift-view']){
  await import(process.cwd()+'/src/'+file+'.js');
}
const {routes,road,mesh,rally,drift}=Ruin;
for(const low of [false,true]){
  for(const [route,profile] of routes.entries()){
    const scenes=[[profile,-1], [rally.profile(route),8+route], [drift.profile(route),-1]];
    if(route===0)scenes.push([profile,2]);
    for(const [r,environment] of scenes){
      const count=Math.ceil(r.km*1000/96);
      let core=0,detail=0,peak=0;
      const ms=[];
      for(let i=-1;i<count;i++){
        const begin=performance.now(),trim=mesh();
        const base=road(r,route,i,low,environment,{detail:trim}),extra=trim.finish();
        if(i<0)continue;
        ms.push(performance.now()-begin);
        core+=base.length/30;detail+=extra.length/30;
        peak=Math.max(peak,(base.length+extra.length)/30);
      }
      ms.sort((a,b)=>a-b);
      const name=environment===2?'Pine Ridge':r.name;
      console.log(low?'CPU':'WebGL',name,count,'mean core + trim triangles',Math.round(core/count),
        Math.round(detail/count),'peak',peak,'build ms p50 p95',
        ...[.5,.95].map(p=>ms[Math.ceil(count*p)-1].toFixed(2)));
    }
  }
}
