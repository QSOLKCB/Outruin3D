import {record,replay,compare,atDistance,sweep} from './second-run.js';

const $=id=>document.getElementById(id);
const {garage,flagRun}=Ruin,canvas=$('chart'),ctx=canvas.getContext('2d');
const mint='#56e7cb',orange='#ff8855',purple='#cbabff';
const fmt=(x,n=3)=>x==null?'—':x.toFixed(n);
const signed=x=>(x>0?'+':'')+fmt(x);
const axis=()=>$('axis').value;
let ref,run,diff,pb,windowStart=0,windowEnd,mark;
for(let i=0;i<3;i++){
  $('course').add(new Option(flagRun.layout(i).course.name,i));
  $('model').add(new Option(garage[i].name,i));
}
for(const n of sweep)$('grip').add(new Option(n+'%',n));
function inspect(row){
  if(!row)return;
  mark=row;
  const slider=$('cursor'),time=axis()==='tick';
  slider.min=time?1:0;
  slider.max=time?run.rows.length:Math.floor(run.summary.distance);
  slider.value=time?row.tick:Math.floor(row.s);
  $('position').textContent='Tick '+row.tick+' · '+fmt(row.s,1)+' m';
  const other=time?ref.rows[row.tick-1]:atDistance(ref,row.s);
  const detail=(r,colour,label)=>r?
    `<span style="color:${colour}">${label}</span> &nbsp; ${fmt(r.time)} s · ${fmt(r.s,1)} m · ${fmt(3.6*r.v,1)} km/h · x ${fmt(r.x)} m · lateral ${fmt(r.vx,2)} m/s · steer ${fmt(r.steer)} · throttle ${+r.gas} · brake ${+r.brake}`:
    'Reference finished';
  const state=[row.rail?'Rail':'',row.shoulder?'Shoulder':'',row.clearance!=null?'Gap '+fmt(row.clearance)+' m':''].filter(Boolean).join(' · ');
  $('readout').innerHTML=detail(other,mint,'100%')+'<br>'+detail(row,orange,'Test')+
    `<br>Forward / lateral a ${fmt(row.ax,2)} / ${fmt(row.ay,2)} m/s² · curve ${fmt(row.curve,5)} m⁻¹ · capacity ${fmt(row.capacity,2)} m/s² · rejected ${fmt(row.rejected*100,1)}% · grip ${fmt(row.utilisation*100,1)}% ${state}`;
  $('loads').replaceChildren();
  if(row.wheels){
    const bar=x=>`<span><i style="width:${100*x}%"></i></span>`;
    $('loads').innerHTML=row.wheels.map((w,i)=>{
      const use=w.capacity?w.force/w.capacity:0;
      const label=['Front left','Front right','Rear left','Rear right'][i];
      return '<div><small>'+label+(w.loose?' · Loose':'')+'</small><br>Load '+fmt(w.load*100,1)+'%'+bar(w.load)+
        (w.capacity?'Grip used '+fmt(100*use,0)+'%':'Unloaded')+bar(use)+'</div>';
    }).join('');
    $('readout').innerHTML+='<br>Pitch '+fmt(row.pitch*180/Math.PI,2)+'° · roll '+fmt(row.roll*180/Math.PI,2)+'° · drive or brake cut '+fmt(row.cut*100,1)+'%';
  }
  draw();
}
function jump(row,zoom=false){
  if(!row)return;
  const end=run.tape.initial.end;
  windowStart=zoom?Math.max(0,Math.min(row.s-155,end-250)):0;
  windowEnd=zoom?windowStart+250:end;
  $('zoom').textContent=zoom?'Full course':'Zoom in';
  inspect(row);
}
function pair(i){
  const gate=run.gates[i-1];
  if(gate)jump(run.rows[gate.tick-1],true);
}
function draw(){
  const w=canvas.clientWidth,h=385,d=devicePixelRatio;
  canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);
  const left=w<600?51:78,right=w-16;
  const X=s=>left+(s-windowStart)*(right-left)/(windowEnd-windowStart);
  function line(x,y,u,v,col,width=1){
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function label(text,x,y,col='#abb5c9'){
    ctx.fillStyle=col;ctx.font='12px monospace';ctx.fillText(text,x,y);
  }
  const plots=[['x','Line m',-10,10,36,148],['v','km/h',0,220,194,241],
    ['steer','Steer',-1,1,251,300],['utilisation','Grip %',0,100,310,356]];
  for(const [key,title,min,max,top,bottom] of plots){
    const y=v=>bottom-(v-min)*(bottom-top)/(max-min);
    label(title,0,(top+bottom)/2+4);
    ctx.fillStyle='#191f2a';ctx.fillRect(left,top,right-left,bottom-top);
    line(left,y(0),right,y(0),'#424958');
    if(w>600)label(max,43,top+9);
    for(const gate of run.gates){
      const x=X(gate.s);
      if(x<left||x>right)continue;
      line(x,top,x,bottom,'#303847');
      if(key!=='x')continue;
      if(w>650||windowStart>0||gate.pair%2)label(gate.pair,x-5,24,gate.missed?orange:'#bcc6d9');
      for(const side of [-1,1]){
        line(x,y(10*side),x,y(gate.x+side*gate.half),'#8493a9',3);
      }
      for(const [g,dx,col] of [[ref.gates[gate.pair-1],-3,mint],[gate,3,orange]]){
        line(x+dx,173,x+dx,173-6*g.clearance,col,4);
      }
    }
    if(key==='x'){
      label('Gap m',0,173);line(left,173,right,173,'#535d71');
      for(const o of run.tape.initial.trial.obstacles){
        const x=X(o.s);
        if(x>=left&&x<=right)line(x,y(o.x-o.half),x,y(o.x+o.half),'#f75f67',4);
      }
    }
    function trace(rows,col){
      ctx.beginPath();
      for(const r of rows){
        if(r.s<windowStart||r.time<0)continue;
        if(r.s>windowEnd)break;
        ctx.lineTo(X(r.s),y(r[key]*(key==='v'?3.6:key==='utilisation'?100:1)));
      }
      ctx.strokeStyle=col;ctx.lineWidth=col===mint?2.8:1.6;ctx.stroke();
    }
    if(pb&&key==='x')trace(pb.line,purple);
    trace(ref.rows,mint);trace(run.rows,orange);
    if(key==='x'){
      const reference=axis()==='tick'?ref.rows[mark.tick-1]:atDistance(ref,mark.s);
      for(const [r,col] of [[reference,mint],[mark,orange],[pb&&(axis()==='tick'?flagRun.playback(pb,mark.time):pb.line.find(p=>p.s>=mark.s)),purple]]){
        if(!r||X(r.s)<left||X(r.s)>right)continue;
        ctx.fillStyle=col;ctx.beginPath();ctx.arc(X(r.s),y(r.x),col===mint?6:4,0,Math.PI*2);ctx.fill();
      }
    }
  }
  for(const e of run.events)if(e.kind&&e.s>=windowStart&&e.s<=windowEnd)label('×',X(e.s)-4,15,'#ff627e');
  const divisions=w<600?4:10;
  for(let i=0;i<=divisions;i++){
    const s=windowStart+(windowEnd-windowStart)*i/divisions;
    label(Math.round(s),X(s)-14,379);
  }
  if(mark.s>=windowStart&&mark.s<=windowEnd)line(X(mark.s),30,X(mark.s),360,'#ffffffa8');
}
function table(){
  $('pairs').innerHTML=diff.pairs.map((p,i)=>{
    const g=run.gates[i];
    return `<tr class="${g.pair===diff.worst?'active':''}"><td><button>${g.pair}</button></td><td>${g.s}</td>
      <td class="ref">${fmt(ref.gates[i].clearance)}</td><td><b>${fmt(g.clearance)}</b></td><td>${g.missed?'Miss':'Clear'}</td>
      <td>${fmt(p.entry*3.6,1)} / ${p.exit==null?'—':fmt(p.exit*3.6,1)}</td><td>${signed(p.deltaRaw)}</td>
      <td>${signed(p.deltaAdjusted)}</td><td>${pb?signed(g.adjusted-pb.splits[i]):'—'}</td></tr>`;
  }).join('');
  $('pairs').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>pair(i+1));
}
function calculate(){
  const r=+$('course').value,m=+$('model').value,n=+$('grip').value;
  pb=null;$('best').textContent='';$('status').textContent='Read-only · current browser origin';
  const tape=record(r,m).tape;
  ref=replay(tape);
  const handling=$('handling').value||undefined;
  run=$('method').value==='fixed'?replay(tape,n,handling):record(r,m,n,undefined,handling);
  diff=compare(ref,run);
  const s=run.summary,w=run.gates[diff.worst-1],finished=s.adjusted!==null;
  const result=finished?fmt(s.adjusted)+' s':'Did not finish · '+fmt(s.distance,1)+' m';
  $('ref').textContent='━ Classic 100% · '+fmt(ref.summary.adjusted)+' s';
  $('exp').textContent='━ '+$('handling').selectedOptions[0].text+' · '+$('method').selectedOptions[0].text+' '+n+'% · '+result;
  $('summary').innerHTML=[['Drive',finished?fmt(s.raw)+' s':'DNF'],['Penalty','+'+s.penalty+' s'],
    ['Adjusted Δ',finished?signed(s.adjusted-ref.summary.adjusted)+' s':'—'],
    ['Clear pairs',(s.pairs-s.misses)+' / '+ref.gates.length],['Worst · '+w.pair,fmt(w.clearance)+' m'],
    ['Strikes / rails',s.hits+' / '+s.rails],['Shoulder',fmt(s.shoulderTime)+' s'],['Tail',s.heldTicks+' ticks']]
    .map(([title,v])=>`<div>${title}<strong>${v}</strong></div>`).join('');
  $('diff').textContent='Motion tick '+(diff.firstTick??'—')+' · 1 mm tick '+(diff.firstMillimetre??'—')+' · changed pair '+(diff.firstFlag??'—');
  $('miss').disabled=!s.misses;$('diverge').disabled=!diff.firstTick;
  $('events').textContent='Contacts';
  for(const e of run.events.filter(e=>e.kind||e.type==='scrape')){
    const b=document.createElement('button');
    b.textContent=(e.kind||'rail')+' · tick '+e.tick+' · '+fmt(e.s,1)+' m';
    b.onclick=()=>jump(run.rows[e.tick-1],true);$('events').append(b);
  }
  if(!$('events').children.length)$('events').append(' · none');
  table();jump(run.rows[w.tick-1]);
}
$('pb').onclick=()=>{
  const {route,model,handling}=run.tape.initial;
  try{
    pb=flagRun.decode(localStorage.getItem('outruin3d.'+flagRun.key(route,model,handling)),route,model,handling);
  }catch{pb=null;}
  $('status').textContent=pb?'Saved splits shown':'No compatible best available';
  if(pb){
    pb.line=[];
    for(let i=0;i<pb.trace.length;i+=3)pb.line.push({time:pb.trace[i],s:pb.trace[i+1]/100,x:pb.trace[i+2]/100});
    $('best').style.color=purple;$('best').textContent='━ Saved · '+fmt(flagRun.total(pb))+' s';
  }
  table();draw();
};
$('cursor').oninput=()=>{
  const v=+$('cursor').value;
  const row=axis()==='tick'?run.rows[v-1]:atDistance(run,v);
  if(row.s<windowStart||row.s>windowEnd)jump(row,true);else inspect(row);
};
$('axis').onchange=()=>inspect(mark);
$('back').onclick=()=>{$('cursor').stepDown();$('cursor').oninput();};
$('next').onclick=()=>{$('cursor').stepUp();$('cursor').oninput();};
$('worst').onclick=()=>pair(diff.worst);
$('miss').onclick=()=>pair(run.gates.find(g=>g.missed)?.pair);
$('diverge').onclick=()=>jump(run.rows[diff.firstTick-1],true);
$('zoom').onclick=()=>jump(mark,windowEnd-windowStart>251);
canvas.onclick=e=>{
  const left=canvas.clientWidth<600?51:78;
  inspect(atDistance(run,windowStart+Ruin.clamp((e.offsetX-left)/(canvas.clientWidth-left-16))*(windowEnd-windowStart)));
};
$('save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify({method:$('method').value,ref,run,diff})],{type:'application/json'}));
  link.download='racing-line.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
for(const select of document.querySelectorAll('nav select'))select.onchange=calculate;
$('handling').onchange=()=>{$('grip').value='100';calculate();};
addEventListener('resize',draw);
calculate();
