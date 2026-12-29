# Outruin agent SDK

Run from a source checkout with Bun. The [contract](../docs/AGENT-API.md) covers the wire formats, bounds, clocks and verification rules. No install step is needed for JavaScript.

```js
import {createScenario,open,serialize,parse,replay,verify,drive,compare} from './agent/sdk.js';

const s=createScenario({mode:'flags',ticks:2400,seed:7,initial:{countdown:false}});
const car=open(s);
car.step({gas:true},600);
const tape=parse(serialize(car.record()));
const copy=replay(tape);
console.log(verify(tape).ok,copy.result().outcome); // true, interrupted
copy.seek(300);
copy.step({brake:true},300);
console.log(compare(tape,copy.record()).delta);

const adaptive=drive(s,o=>({gas:o.v<40,steer:Math.max(-1,Math.min(1,-.3*o.x))}),6);
console.log(replay(adaptive).exportTelemetry().rows.at(-1));
```

Use `api.js` for sessions. [sdk.js](sdk.js) re-exports the API and adds three functions.

- `drive(scenario, policy, stride=6)` calls your local function at tick zero and every stride until completion or the budget. A returned command replaces the scheduled future. Return `undefined` to follow the schedule instead. Store the returned tape to replay decisions without invoking the function.
- `request(operation, documents=[])` takes plain JSON values and returns one result. The names match the [CLI](../cli/README.md). For batch, pass the ordered scenario array directly. The SDK never opens a file.
- `fromFlagRun(controls)` checks the original Flag Run recording and converts it to a scenario. Use `session.ghost()` after a finish for a trace compatible with the game.

Run `bun examples/experiments.js` for the [fixed and adaptive Mesa comparison, career officer and damaged car](../examples/experiments.js). The test drivers can read precise positions, including traffic and suspect motion. Human difficulty and visibility need separate studies.

In a browser, import the SDK from the source tree as a local ES module in a dedicated page, or bundle it like the [offline probe](../tools/agent-check.js). The shared engine defines global `Ruin`. Keep the probe separate from a live game page. The SDK requires no canvas, network at execution, audio device, save data or account.
