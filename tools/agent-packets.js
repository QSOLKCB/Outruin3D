// JSON Lines for the optional browser and CLI comparison.
import {exercise,sample} from './agent-check.js';
import {serialize,fromFlagRun,replay} from '../agent/sdk.js';

const fixture=await Bun.file('tests/fixtures/mesa-v1.json').json();
for(let i=0;i<=1100;i++){
  const s=i===1100?fromFlagRun(fixture):sample(i);
  const tape=exercise(s);
  const telemetry=replay(tape).exportTelemetry();
  console.log(serialize({s,tape,telemetry}));
}
