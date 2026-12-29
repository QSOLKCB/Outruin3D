# Agent API · version 1

[JavaScript quick start](../agent/README.md) · [CLI commands](../cli/README.md) · [Experiments and evidence](O3D-R011.md)

The experiment runner imports the game's simulation modules. A session owns one game, input history and sampled outputs. It never writes to the Garage, casebook or personal bests. Save the source revision with each experiment. A format version identifies the data layout. Simulation updates can change results under the same layout.

## Repeating qualification

[The R012 audit](O3D-R012.md) uses two complementary checks. Run `bun tools/endurance.js` for 1,080 seeded recordings per path with the SDK and a second pass in a different mode order. Run `bun tools/gauntlet.js` for longer drives with the existing game constructors and reference drivers. The latter emits a JSON array of experiment summaries. Use the scenario and tape formats below for interchange. The camera and visibility tests require a browser and run separately.

## Scenario

```json
{
  "format": "outruin3d.scenario/1",
  "mode": "combat",
  "route": 0,
  "model": 1,
  "handling": "dynamic",
  "level": 2,
  "seed": 19,
  "initial": {"countdown": false, "speed": 42, "armour": 70},
  "ticks": 900,
  "commands": [
    {"tick": 1, "input": {"gas": true}},
    {"tick": 475, "input": {"brake": true, "steer": -0.2}}
  ]
}
```

Files require `format`, `mode`, `ticks` and `commands`. The JS helper `createScenario(options)` supplies the version, combat mode, 1,200 ticks, zero seed and empty schedule when omitted. `validateScenario(value)` checks the [executable schema](../agent/schema.js). `request('validate',[value])` also runs it to check the active phase and entry window. Unknown fields, types, versions and out-of-range values fail. Arguments and indexes use JSON numbers. IDs and ticks must be integers.

| Field | Values and defaults |
| --- | --- |
| ticks | 1–21,600 steps at 120 Hz, including countdown and transitions |
| route | 0–2, default 0. Selects the mode's route, course or depot. Cases and stages select their own roads. |
| model | 0 Jackal, 1 Mako, 2 Rampart. Default 0. Career uses its unit. Standalone raid has no car. |
| handling | `classic` by default or `dynamic` for any driving mode |
| level | 0 Tour, 1 Rival by default, 2 Redline. Flag Run uses its own fixed rules. |
| case | Pursuit only, 0–4 in file order. Default 0. |
| stage, unit | Career only, 0–14 and 0–5, both default 0. Each successive group of three stages runs Trace, Shadow, Arrest. Isolated trials can test any unit without changing unlocks. |
| seed | 0–4,294,967,295. Zero preserves the stock start. A nonzero seed uses the second draw of the existing generator minus 0.5 for lateral offset in metres. For standalone raids multiply that draw after centring by 0.3 radians. Authored course, traffic and opponent seeds remain intact. |
| initial | Optional road overrides include `countdown:false` to skip, `speed` 0–85 m/s and `offset` −1 to 1 m relative to the grid slot. `armour` is an integer from 1 to chassis capacity for combat or Raid & Race, unit capacity for career, or 100 for Pursuit. Standalone raids accept only `yaw` from −π to π radians. Explicit offset or yaw overrides seed jitter. |
| grip, ghost | Flag Run only. Optional 60–140 percent enables the historical Second Run probe, including Classic edge comparisons. Omit for ordinary play. Ghost must pass the game's decoder for this route, car and handling. |

## Commands

Each entry is exactly `{tick,input}`. A command at tick T is consumed by the step from T−1 to T. Use strictly increasing ticks from 1 through the budget. Input is a **complete replacement** held until changed. Omitted controls return to neutral. An empty object releases everything. Axes are finite numbers in [−1, 1]. Buttons are booleans.

| Mode | Input fields |
| --- | --- |
| All road phases | `gas`, `brake`, axis `steer` (positive right) |
| combat, raidRace on road | `boost`, `fire`, `rocket` (selected special), `ordnance` index 0–3 for seeker, EMP, mine or coil |
| pursuit, career, relay, lastCar | `boost` |
| courier | Base road controls only |
| drift | `handbrake` |
| rally | `lights` toggles once per command |
| flags | Legacy `boost` and `handbrake` are accepted for compatibility. Only the three road controls affect motion. |
| raid and any depot phase | Axes `forward`, `side`, `turn`, `tilt`. Buttons `fire`, `ads`, `reload`, `use`, `sprint`. Choose `slot` 0–3 in weapon order or `cycle` −1, 0, 1. |

The engine owns trigger edges, reloads and cooldowns. Release an edge-triggered button before pressing it again. Transitions use a command of their own. A combat car may issue `{"enter":true}` while the observation's `supplyWindow` is open, once from 35% to just before 52% distance. `raidRace` starts inside the depot. `raid` ends at the depot outcome. Use `{"abort":true}` on foot to leave early. Entry and abort consume one command tick with the road clock frozen. Settlement clears held input. The next road step resumes the existing race, including any remaining countdown. A terminal game ignores future scheduled commands and records only those consumed.

## Session operations

Import from [api.js](../agent/api.js) or [sdk.js](../agent/sdk.js). Operations are synchronous.

| Call | Contract |
| --- | --- |
| `open(s)` | Validate and copy the scenario. Construct a session at boundary zero. |
| `session.reset()` | Restore the original schedule and initial observation. |
| `session.step(input?,count=1)` | Advance up to count ticks, stopping at budget or completion. Omit input to follow the current schedule. Providing input replaces the future, including after seeking backwards. |
| `session.observe()`, `session.result()` | Detached current state and summary. Mutating either cannot steer the car. |
| `session.seek(tick)` | Reconstruct an earlier boundary from zero and advance with the current schedule. Valid range 0 through budget. A target beyond a terminal tick returns the terminal state. |
| `session.record()`, `session.exportTelemetry()` | Detached tape or sampled observations through the current tick. |
| `session.ghost()` | Completed Flag Run trace or null. The compatible trace uses seconds and centimetre coordinates. |
| `run(s)`, `runBatch(array)` | Run to finish or limit. Return a tape or ordered batch of result summaries. Limit 64 scenarios and 345,600 total ticks. |
| `verify(tape)`, `replay(tape)` | Reconstruct the recorded prefix. Return a verification report or a verified session. Invalid framing throws. Replay also throws on drift. Continuing an interrupted tape holds the last command until new input arrives. |
| `compare(left,right)` | Replay both tapes. Report equality, numeric result differences (right minus left), earliest different sampled checkpoint tick and path of the first event difference. |
| `serialize(value)`, `parse(text)` | Canonical compact JSON with sorted object keys and stable array order, or bounded JSON decoding. Parsing alone checks data shape and limits. Apply the appropriate operation for semantic validation. |

## JSON output

Root values carry `format: "outruin3d.KIND/1"` with the kind below. Nested command, initial, event and telemetry row layouts inherit their envelope's version.

- **state** includes `tick`, `done`, `route`, `level`, the current telemetry row and phase-specific observations. Road observations include model, end, bend, rivals, gates, pickups, shots, weapons and applicable mode data such as traffic, evidence gates or the next flags. On foot, use cover boxes, exit, cases, clips, aim and enemy positions. These are privileged simulation observations. A checkpoint cannot restore hidden state by assignment.
- **tape** includes `hz:120`, `through`, executed `scenario`, `inputTag`, `checkpoints`, `events` and `result`. Checkpoints capture boundary zero, every 300th tick and the final boundary once. The tag is a 32-bit rolling checksum of the canonical executed scenario for detecting accidental edits. It provides no authentication.
- **telemetry** includes `hz:120`, `rows`, `events` and `result`. Rows sample zero, every sixth tick (20 Hz) and the last boundary. The row `time` is the active phase clock in seconds, negative during road countdown. Use `tick/120` for total timeline seconds. Road `s` is distance along the road in metres and `x` lateral position in metres. `v` and `vx` are m/s. `steer` is normalised, `wheel` radians, `boost` a fraction and `down` seconds. `hp` counts armour points. `scars` packs four two-bit corner levels. Depot `x,z` are metres, `yaw,pitch` radians, `hp` health points, `reload` seconds, `loaded,reserve` rounds. Weapon slots and counters are zero-based IDs and integer counts respectively.
- **events** are ordered objects inside tapes and telemetry. Every event has `tick,type`. Road events add `id,s,x` for the emitting actor. Depot events use the engine's cue name. Transitions add `enter`, `settle` with depot outcome, seconds, haul, kills and health, or `finish` for road completion. Several events can share a tick.
- **result** includes `mode,tick,done,outcome,time,score,raid`. Unfinished outcomes distinguish `interrupted` from `limit`. Completed runs use the mode verdict or `finished`. The clock uses the engine's interpolated finish when available. Road summaries add distance, armour, kills, wrecks and gates. Mode fields include place, adjusted seconds, hits, crashes or failure reason where applicable. `raid` holds a settlement summary or null.
- **verification** includes `ok,mismatch,through,checkpoints,events,result`. Counts and results describe the reconstructed run. A mismatch names the first differing path or its containing object. **comparison** includes `equal,delta,firstCheckpoint,eventDifference`. **batch** holds `results`. The CLI also returns **catalogue**, **inspection** or **error**.

The verifier reruns constructors and the actual 120 Hz step functions. It compares every exported checkpoint, ordered event and result. Inputs, ticks, IDs, bitfields, scores, counts, booleans, strings and array ordering are exact. The [continuous field allowlist](../agent/api.js) permits absolute error up to 0.0000001 in each field's own unit, including metres, seconds, angles and normalised quantities. There is no relative tolerance. Keep the same input bytes across engines. Changes that cross a discrete boundary fail even if the underlying numeric drift is small.

## Trust and compatibility

Use `parse` for imported JSON. The direct object API expects plain data from trusted calling code. Commands cannot specify a module, driver function, local path or URL. Validation rejects non-finite values, accessors, unexpected prototypes, reserved prototype keys, sparse arrays and excessive nesting. Limits are 8 MiB UTF-8 per document, depth 24, 800,000 values, 65,536 entries per array, 512 UTF-16 code units per string and 80 per key. The scenario and tape validators further bound command counts and reconstruction work. No checkpoint or imported object is evaluated as code.

Legacy `outruin3d.controls.v1` recordings contain a complete initial state and controls every six ticks. The adapter compares that state against a freshly built course, then translates the controls. It holds the last input beyond recorded coverage if necessary, up to 21,600 ticks. Legacy verification reports its limited scope because the original file contains no expected checkpoints. A saved Flag Run ghost is a display trace. It cannot replace controls or verify a driving policy. The original inspector, recordings and save keys are unchanged.
