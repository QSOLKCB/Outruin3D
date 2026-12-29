// Run from the project root. Both drivers receive only observations and
// immutable course data. No saved career, display, audio or server is used.
import {createScenario,drive,fromFlagRun,parse,replay,run,verify} from '../agent/sdk.js';
import {slalom} from '../tests/flag-driver.js';
import {officer} from '../tests/career-driver.js';

const read=async path=>parse(await Bun.file(path).text());
const mesa=fromFlagRun(await read('tests/fixtures/mesa-v1.json'));
const gates=o=>slalom({cars:[o],route:o.route,r:Ruin.routes[o.route],
  trial:{flags:o.flags.next,cursor:0}});
for(const grip of [60,95,100,105,140]){
  const s={...mesa,grip};
  for(const [policy,tape] of [['fixed',run(s)],['adaptive',drive(s,gates)]]){
    const {adjusted,missed,hits}=tape.result;
    console.log(JSON.stringify({grip,policy,adjusted,missed,hits}));
  }
}

const patrol=o=>officer({casework:o.career,pursuit:{...o.pursuit,traffic:o.traffic},
  cars:[o,...o.rivals],r:Ruin.routes[o.route],level:o.level,model:o.model});
for(const handling of ['classic','dynamic']){
  const outcomes=[];
  for(let stage=0;stage<15;stage++){
    // Use the newest unit available after all previous arrests.
    const s=createScenario({mode:'career',stage,handling,unit:Math.floor(stage/3),ticks:21600});
    const tape=drive(s,patrol);
    if(!verify(tape).ok)throw Error('Career drift at '+stage);
    outcomes.push(tape.result.outcome);
  }
  console.log(JSON.stringify({handling,outcomes}));
}

const combat=run(await read('examples/agent/combat.json'));
const session=replay(combat);
const damaged=session.exportTelemetry().rows.find(r=>r.scars);
if(!damaged)throw Error('No damage');
session.seek(damaged.tick);
session.seek(combat.through);
console.log(JSON.stringify({firstDamagedSample:damaged.tick,wrecks:combat.result.wrecks,
  identical:JSON.stringify(session.record())===JSON.stringify(combat)}));
