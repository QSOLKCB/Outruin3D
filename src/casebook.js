// The casebook browses locked vehicles and past evidence. The career
// ledger is authoritative for both stage access and vehicle availability.
Ruin.casebook=function(book,begin,click){
  'use strict';
  const {career,careerView,classes,garage}=Ruin;
  const $=id=>document.getElementById(id),dialog=$('casebook');
  const text=(id,value)=>$(id).textContent=value;
  const parts=[...dialog.querySelectorAll('[data-part]')];
  const fmt=n=>n.toLocaleString('en-US');
  let file,id,part,unit;
  function update(){
    const slot=3*id+part,who=career.suspects[id],car=career.units[unit];
    const completed=file.scores.length,closed=file.arrests>id;
    const open=slot<=completed,issued=unit<=file.arrests;
    text('division','Pursuit   /   '+classes[file.level].name);
    text('rankName',file.rank);
    text('serviceTotal',file.arrests+' / 5 arrests   ·   '+fmt(file.total)+' pts');
    $('serviceMeter').replaceChildren(...Array.from({length:career.count},(_,i)=>{
      const bar=document.createElement('i');bar.classList.toggle('earned',i<completed);return bar;
    }));
    text('fileNo','Wanted file   /   0'+(id+1)+' of 05');
    text('alias',who.name);text('plate',who.plate);
    text('statusStamp',closed?'Arrested':file.arrests<id?'Sealed':'Wanted');
    $('statusStamp').classList.toggle('signed',closed);
    text('wantedName',who.driver+'  ·  '+who.charge);
    text('wantedCar',garage[who.model].name+'  /  '+who.tactic);
    text('fleetNo','Patrol unit   /   0'+(unit+1)+' of 06');
    text('unitName',car.name);text('fleetStamp',issued?'Available':'Locked');
    $('fleetStamp').classList.toggle('signed',issued);
    text('unitSpecs',Math.round(car.top*3.6)+' km/h  ·  '+car.armour+' armour  ·  '+car.turbos+' turbo');
    text('nextUnit',!issued?'Arrest '+career.suspects[unit-1].name+' to unlock':
      file.arrests===5?'Fleet complete':'Next unlock  /  '+career.units[file.arrests+1].name);
    careerView.photo($('suspectPhoto'),id,false);
    careerView.photo($('unitPhoto'),unit,true);
    parts.forEach((button,i)=>{
      const at=3*id+i,score=file.scores[at];
      button.setAttribute('aria-pressed',String(part===i));
      button.querySelector('small').textContent=score?'✓ '+fmt(score):at===completed?'Next':'Locked';
    });
    text('assignment',career.stages[part]+'   /   '+career.roads(slot).road);
    text('intel',open?who.intel[part]:id>file.arrests?'First arrest '+career.suspects[id-1].name+'.':
      'Complete '+career.stages[part-1]+' to unlock this stage.');
    text('assignmentGoal',!issued?'Select an available patrol car.':career.instructions(slot,file.level));
    $('deploy').disabled=!open||!issued;
    text('deploy',!open||!issued?'Locked':completed>slot?'Replay stage':'Deploy');
  }
  function change(field,value){
    if(field==='file'){
      id=(id+value+career.suspects.length)%career.suspects.length;
      part=id===file.arrests?file.next%3:0;
    }
    if(field==='unit')unit=(unit+value+career.units.length)%career.units.length;
    if(field==='part')part=value;
    click();update();
  }
  for(const field of ['file','unit','part']){
    for(const button of dialog.querySelectorAll('[data-'+field+']')){
      button.onclick=()=>change(field,Number(button.dataset[field]));
    }
  }
  function show(level,slot){
    file=book.load(level);
    const focus=slot??file.next;
    id=Math.floor(focus/3);part=focus%3;unit=file.unit;
    update();dialog.showModal();dialog.scrollTop=0;
    $('deploy').focus({preventScroll:true});
  }
  $('leaveBook').onclick=()=>dialog.close();
  $('deploy').onclick=()=>{
    const session=book.launch(file.level,id*3+part,unit);
    if(session){dialog.close();begin(session);}
  };
  function keys(pad,touch){
    text('bookKeys',touch&&!pad?'Tap the arrows to change suspect or unit':
      pad?'D-pad  File / Unit     ·     LB / RB  Stage     ·     A  Deploy     ·     B  Garage':
      '← →   File     ·     ↑ ↓   Unit     ·     1 – 3   Stage     ·     Enter   Deploy     ·     Esc   Garage');
  }
  function keyboard(e){
    if(e.code==='Escape')return;
    const commands={ArrowLeft:['file',-1],ArrowRight:['file',1],ArrowUp:['unit',-1],ArrowDown:['unit',1]};
    const cmd=commands[e.code];
    if(cmd || /^Digit[1-3]$/.test(e.code)){
      e.preventDefault();
      if(!e.repeat)change(...(cmd||['part',Number(e.code.at(-1))-1]));
      $('deploy').focus({preventScroll:true});
    }else if(e.code==='Enter' && e.target.tagName!=='BUTTON'){
      e.preventDefault();if(!e.repeat)$('deploy').click();
    }
  }
  function pad(tap){
    if(tap(1))dialog.close();
    else if(tap(0)||tap(9))$('deploy').click();
    else if(tap(14)||tap(15))change('file',tap(14)?-1:1);
    else if(tap(12)||tap(13))change('unit',tap(12)?-1:1);
    else if(tap(4)||tap(5))change('part',(part+(tap(4)?2:1))%3);
  }
  return {show,keyboard,pad,keys};
};
