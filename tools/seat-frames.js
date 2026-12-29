// Installed only by the offline Playwright probe, before any game scripts.
let scene,poses=[],cluster;
window.observeScene=s=>scene=s;
window.observePass=pass=>{
  const begin=pass.begin;
  pass.begin=(camera,...args)=>{
    poses.push(camera);
    return begin(camera,...args);
  };
};
const fill=CanvasRenderingContext2D.prototype.fillRect;
CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
  if(this.canvas.id==='effects' && this.fillStyle==='#253240'){
    const m=this.getTransform();
    cluster={left:m.e+x*m.a,right:m.e+(x+w)*m.a,top:m.f+y*m.d,bottom:m.f+(y+h)*m.d};
  }
  return fill.call(this,x,y,w,h);
};
function chooseSeat(view){
  cameraMode.value=view;cameraMode.oninput();
}
function prepare(model){
  advance(16);
  if(!home.hidden){
    for(let n=0;n<model;n++){
      document.querySelector('[data-car="1"]').click();
      document.querySelector('[data-route="1"]').click();
    }
  }
  chooseSeat('cockpit');start.click();advance(16);
  const g=current(),p=g.cars[0];
  if(p.model!==model)throw Error('Chassis selection');
  g.clock=8;
  Object.assign(p,{v:53,s:315,x:0});
  g.cars.slice(1).forEach((c,i)=>Object.assign(c,{v:52,x:[1,-3,4,-2,3][i],s:315+[24,45,51,-16,-24][i]}));
  for(let i=0;i<4;i++)advance(50);
  poses=[];advance(16);
  return {low:scene.low,poses,model,tick:g.clock,x:p.x,s:p.s,v:p.v};
}
function visibility(){
  const g=current(),p=g.cars[0],rival=g.cars[1],at=rival.s;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=world.width;canvas.height=world.height;
  function snap(s,reverse){
    scene.options.reverse=reverse;
    rival.s=p.s+s;
    scene.draw(g,'run',g.clock,0,'cockpit',1);
    ctx.drawImage(world,0,0);
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  function changed(a,b,x,y,w,h){
    let count=0;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      const k=4*(j*canvas.width+i);
      if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>32)count++;
    }
    return count;
  }
  const {width:w,height:h}=canvas,absent=snap(310,false);
  const ahead=snap(13,false),behind=snap(-13,false);
  const rear=snap(-13,true),clear=snap(310,true);
  rival.s=at;scene.options.reverse=false;
  const road=[w>>2,h>>2,w>>1,Math.floor(.35*h)];
  return {front:changed(ahead,absent,...road),leak:changed(behind,absent,...road),
    mirror:changed(behind,absent,w>>2,0,w>>1,h>>2),reverse:changed(rear,clear,...road)};
}
function paths(){
  const g=current(),p=g.cars[0],shots={};
  const state=JSON.stringify(g);
  for(const camera of [...Ruin.cameras,'reverse']){
    poses=[];
    scene.options.reverse=camera==='reverse';
    const mode=scene.options.reverse?'cockpit':camera;
    scene.draw(g,'run',g.clock,0,mode,1);
    if(JSON.stringify(g)!==state)throw Error('Camera wrote to simulation');
    shots[camera]=poses;
    const {eye,basis}=poses[0];
    const x=eye[0]-Ruin.centre(g.r,eye[2]);
    const lift=eye[1]-Ruin.height(g.r,eye[2]);
    if(Math.abs(x)>9.7||lift<.99)throw Error('Eye outside the road');
    if(scene.options.reverse?basis[2][2]>=0:basis[2][2]<=0)throw Error('Wrong direction');
    if(camera==='close'&&eye[2]<=shots.chase[0].eye[2])throw Error('Close camera too far back');
    if(camera==='far'&&eye[2]>=shots.chase[0].eye[2])throw Error('Far camera too close');
  }
  scene.options.reverse=false;
  const at={...p};
  for(const side of [-1,1]){
    Object.assign(p,{x:9.15*side,steer:side,vx:-18*side});
    for(const camera of Ruin.cameras){
      poses=[];
      scene.draw(g,'run',g.clock,1/60,camera,1);
      const {eye}=poses[0],offset=eye[0]-Ruin.centre(g.r,eye[2]);
      if(!(Math.abs(offset)<9.7))throw Error('Rail clipping');
      shots[camera+side]=poses;
    }
  }
  Object.assign(p,at);
  if(!scene.low && world.getContext('webgl').getError())throw Error('WebGL camera pass');
  return shots;
}
function costs(){
  const g=current(),samples={};
  for(const camera of ['chase','close','bonnet','cockpit','economy','mirror','reverse']){
    const view=['economy','mirror','reverse'].includes(camera)?'cockpit':camera;
    scene.options.reverse=camera==='reverse';
    scene.options.mirrorMode=camera==='economy'?2:camera==='mirror'?1:0;
    const draw=()=>scene.draw(g,'run',g.clock,0,view,1);
    for(let i=0;i<3;i++)sampleDraw(draw);
    samples[camera]=Array.from({length:15},()=>sampleDraw(draw));
  }
  return samples;
}
function inspectLayout(){
  const issues=[];
  for(const zoom of [100,115]){
    scene.options.hudScale=zoom;document.body.style.setProperty('--instruments',zoom/100);
    cluster=null;advance(16);
    if(!cluster)throw Error('Missing cluster');
    const ids='#weapons,#drive,#lookBack,#pauseGame,#touch button,#battleMirror,#centre';
    const boxes=[...document.querySelectorAll(ids)].map(e=>[e.id||e.dataset.drive,e.getBoundingClientRect()]);
    boxes.push(['cluster',cluster]);
    boxes.forEach(([name,a],i)=>{
      if(a.left<-.1||a.top<-.1||a.right>innerWidth+.1||a.bottom>innerHeight+.1)
        issues.push([zoom,name,'clipped']);
      for(const [n,b] of boxes.slice(i+1)){
        if(b.left<a.right-1 && a.left<b.right-1 && b.top<a.bottom-1 && a.top<b.bottom-1)
          issues.push([zoom,name,n]);
      }
    });
  }
  return issues;
}
Object.assign(window,{prepare,visibility,paths,costs,inspectLayout});
