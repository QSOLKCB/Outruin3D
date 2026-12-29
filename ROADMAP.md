# Outruin 3D roadmap

[Play in a browser](https://qsolkcb.github.io/Outruin3D/) · [Release downloads](README.md#release-downloads) · [First drive](GETTING_STARTED.md) · [Engineering notes](docs/ENGINEERING.md)

## v2.0.0 — THE RACING LINE

**All twelve refinement missions have merged.** [PR #31](https://github.com/QSOLKCB/Outruin3D/pull/31) completed automated qualification at [`d30cb1d`](https://github.com/QSOLKCB/Outruin3D/commit/d30cb1dc4a9b6ec0a512050dd6e8f4542d062393). [Main CI passed](https://github.com/QSOLKCB/Outruin3D/actions/runs/52505987560). The [v2.0.0 package](https://github.com/QSOLKCB/Outruin3D/releases/tag/v2.0.0) contains the same 54 game files as the final candidate. The [v1.0.0 release](https://github.com/QSOLKCB/Outruin3D/releases/tag/v1.0.0) remains available.

| Missions | What changed | Evidence |
| --- | --- | --- |
| R001–R003 | Recorded inputs, traffic decisions and optional Dynamic handling | [Second Run](docs/O3D-R001.md) · [Thinking Highway](docs/O3D-R002.md) · [Weight of Speed](docs/O3D-R003.md) |
| R004–R006 | Continuous terrain, night visibility and engine response | [Living Highway](docs/O3D-R004.md) · [After Dark](docs/O3D-R005.md) · [Between the Revs](docs/O3D-R006.md) |
| R007–R009 | Custom cars, police encounters, damage and depot cover | [Garage](docs/O3D-R007.md) · [Pursuit Refinery](docs/O3D-R008.md) · [Art of Destruction](docs/O3D-R009.md) |
| R010–R012 | Cockpits, accessible controls, agent replays and recovery from WebGL loss | [Driver’s Seat](docs/O3D-R010.md) · [Agent Test Track](docs/O3D-R011.md) · [Final Qualification](docs/O3D-R012.md) |

**Next up** — [physical playtests](#next-playtests). Start with steering corrections at Mesa Slalom, sign recognition in fog and the balance between the siren and dispatch. Record results on the [device checklist](docs/HARDWARE.md). The mission notes below retain the original comparisons and open questions.

## The refinement phase · The Racing Line

**Take the Jackal GT through Mesa Slalom twice.** If the second run feels easier, find out whether the handling improved, your steering inputs changed or the next flag simply became easier to see.

### First · Separate handling from driver adaptation

1. Record the [Flag Run driver](tests/flag-driver.js) on the 18 pairs of Mesa Slalom. It aims at the next pair using the car's current position and speed. Save its actual 20 Hz commands and the 120 Hz simulation ticks where they took effect.
2. Replay that fixed input on Classic and Dynamic, changing one parameter such as lateral grip. Compare speed, lateral clearance at each pair, shoulder time, strikes and missed flags. Show driving time separately from the two-second penalties.
3. Repeat with the driver free to adjust. Report both runs. A shorter time with the adaptive driver can hide a missed gate on identical inputs. Keep the worst crossing and the approach to it.
4. Repeat the most informative section with each chassis. Ask a driver to try the same corner on keyboard and analogue stick. Record unwanted steering corrections and whether returning to centre feels predictable.

Keep the [Flag Run checks](tests/flag-run.test.js) as the control. Test a strike just before a gate, a restart during a run and a saved ghost with an older handling model. Keep existing personal bests intact and separate incompatible timing rules.

### O3D-R001 · The Second Run

**Implemented.** The [engineering report](docs/O3D-R001.md) covers the archived Jackal inputs, separate fixed and adaptive sweeps, [optional inspection](tools/line.html), collision corrections, the Pursuit merge check and release of obsolete WebGL road buffers. The playable handling remains at 100%. The comparison supports Flag Run only. It uses v1.0.0 edge scoring and cannot submit results.

**Still open.** Repeat pair 16 with a person on keyboard and a physical stick. Count corrections and check self-centring. Calibrate sign recognition and glare with drivers. The current pixel differences measure contrast only. Test native GPU memory, mobile frame pacing, physical controls, speakers, headphones and mix interruptions. Browser evidence comes from headless Chromium with a software WebGL backend or the CPU renderer. Project paths were exercised locally. The proposed build has no public deployment or release. Existing saved ghosts contain positions and splits only. Recovering original steering from them is impossible.

The fixed comparison flags any driving beyond the original tape. The adaptive pilot has no visual or audio feedback. Rewind uses captured Flag Run states only. The 48 kHz event indices do not verify audible output. The original civilian bay test covered an occupied approach that cleared. R002 extends that check and tests a closing-speed rival policy. The existing Lemon64 reference below returned HTTP 403 during automated link checks and remains unverified.

### O3D-R002 · The Thinking Highway

**Implemented.** [Measurements and reproduction](docs/O3D-R002.md) compare the merged Second Run rules against the three changes below. The isolated four-van test found overlaps in 427 of 1,000 arrivals before and none after. The slowest group took 28 more ticks to clear. In 81 Last Car Running starts the automated player had fewer contacts overall, but lost the Rival Jackal duel with a 365 m boost trigger. The fixed input for that start ends before the final cut.

| Situation | Change | Repeatable check |
| --- | --- | --- |
| [Midnight Courier](tests/courier-driver.js) | Give a civilian approaching a handoff an earlier, visible lane choice. | Repeat a clean approach, a late brake and a retry from the previous delivery. Record minimum gap, freight damage and whether another vehicle blocks the bay. |
| [Pursuit](tests/pursuit.test.js) | Compare the current outside-lane merge with a rule that waits for a gap. | Force two vehicles to reach the merge together. Check overlap, repeated contact penalties and time to clear a lane. Keep the suspect reachable. |
| [Last Car Running](tests/last-car.test.js) | Let rivals consider closing speed before pulling out of a draft. | Replay all five cuts and a near tie. Compare pass attempts, collisions and closing margins. Confirm that each cut eliminates one driver. |

**Still open.** Have drivers check the amber signal on a phone and in a busy approach. Try the shorter gap on the West Quarry retry, the slower queue release and both boost strategies. A stopped civilian can restart. A permanently disabled vehicle or a forced lane closure is outside these fixtures. The gap checks are local decisions and cannot guarantee a clear path in arbitrary traffic. Keep physical hardware and human difficulty checks open. No release or deployment is part of this change.

### O3D-R003 · The Weight of Speed

**Implemented as an opt-in profile.** Choose **Controls (H) → Handling → Dynamic**. Classic keeps the existing records and driving rules. [The measurements](docs/O3D-R003.md) cover sprung load transfer, shared braking and cornering grip, split surfaces, drift catches and per-tyre inspection. On fixed Jackal inputs the tightest Mesa Slalom clearance shrank from 1.177 m to 0.113 m. The adaptive driver kept 1.173 m. Four of nine fixed runs missed a pair on the other courses.

**Still open.** Compare pair 17 on a keyboard and a physical stick, then try a split shoulder and a handbrake catch. Check Tour and Redline difficulty and the final duel with people. Keep Dynamic optional pending that feedback. Independent wheel rotation, hydraulic ABS and suspension travel remain outside this model.

### O3D-R004 · The Living Highway

**Implemented.** [Matched views and measurements](docs/O3D-R004.md) cover continuous terrain and mountain ridges, mixed forests, the Cinder Pass arch and settlement, Breaker Bay's inlets, bridges and fishing villages, and the changing districts of Neon Divide. Both cameras share the same sections. Small details drop out at distance while road markings and signs stay in the main mesh. Classic and Dynamic driving results reproduced R003. The offline ZIP grew by 4,743 bytes from R003.

**Still open.** Check the visibility of signs and traffic with drivers, including in the mirror and through the first bridge. Small props can appear abruptly, districts repeat and nearby CPU sections cost more triangles in Pinefall and Frostline. Test pacing and memory on a native GPU and a phone. Physical controls and listening tests remain open. Browser evidence covers local project paths and offline files. No new deployment or release was made.

### O3D-R005 · After Dark

**Implemented.** [Night captures and measurements](docs/O3D-R005.md) cover headlight aim, approaching fog, turn indicators and braking reflections, tyre contact shadows, lit delivery bays and wet roads. Both renderers use the actual road shape, including Afterglow. The offline ZIP grew by 3,505 bytes over R004.

**Still open.** Let drivers identify the next bend and rail marker before and inside the fog bank, with the co-driver up and muted. The tests count contrast pixels. They cannot establish recognition distance, glare comfort or a human driving improvement. Light pools approximate reflections and do not model blockers. Check frame pacing on phones, physical GPU memory, controllers and audio hardware. The browser checks cover local project paths and offline files. No release or live deployment was made.

### O3D-R006 · Between the Revs

**Implemented.** [The comparison and listening guide](docs/O3D-R006.md) covers phase-aligned motor loops, continuous throttle and load, gear changes, tyre and surface noise, early reflections and the Drive layer in all nine scores. Soundcheck includes three eight-second drives and editable single-motor traces for Demolab DML-R001 or newer. The offline ZIP grew by 3,912 bytes over R005.

**Still open.** Compare lift-off and gear changes by ear, especially with the Rampart on small speakers. Check reflections in mono, physical trigger response, phone pacing, output latency and radio intelligibility under load. Web Audio takes differed by up to one PCM16 count across browser processes. Live playback submits controls once per paint. The export approximates one engine layer. Keep the [listening checks](#next-playtests) open. Local project paths and offline checks do not qualify physical hardware or a live deployment.

### O3D-R007 · The Garage

**Implemented.** [The Garage report](docs/O3D-R007.md) compares the portrait menu before and after, shows the three chassis and records render costs. Press **J** for a rotatable preview, combat fittings and cutaway cabins. Paint, finish, stripes and wheels are saved per car. Both renderers use the revised body and wheel geometry. The offline ZIP grew by 7,963 bytes over R006.

**Still open.** Check the framing, finish contrast, touch gestures and right-stick shortcut on physical phones, controllers and GPUs. R010 shares the steering wheel and cabin lighting with the Garage cutaway. Local HTTP project paths and extracted builds cover offline compatibility. Live Pages deployment, other browser engines and human driving feedback remain unverified.

### O3D-R008 · The Pursuit Refinery

**Implemented.** [The comparison](docs/O3D-R008.md) tracks two drivers through the same 1,080 seeded starts. The adaptive driver incurred 1,136 traffic penalties, down from 1,835. Replaying the old commands incurred 2,266. Try a roadblock on Sunset Causeway, follow a van through the merge, then check the spare scans and exposure recovery on a career retry.

**Still open.** Test the amber cue and radio with a driver in traffic, especially on a phone. Repeat the Stormfront losses and check the close-range camera, brake timing and handling on physical controls. Keep human difficulty, native GPU timing and listening results separate from the automated evidence.

### O3D-R009 · The Art of Destruction

**Implemented.** [Collision tests and matched frames](docs/O3D-R009.md) cover damage on all three chassis, a pileup that collected a repair after a wreck, high-speed crossings and shots visible through cover. Try breaking a striped barrier on Neon Divide. Check the lamps on the road, then watch the body recover after a repair. All three depots have new firing and reload animations.

**Still open.** Check night combat and simultaneous wrecks on a physical GPU and phone. Ask drivers to identify the shot direction, headshot and takedown cues under fire. Listen for the reload latch and inspect the sight line at different aspect ratios.

### O3D-R010 · The Driver’s Seat

**Implemented.** [Matched frames and input checks](docs/O3D-R010.md) cover the Jackal, Mako and Rampart on both renderers. Cycle with C or Y. Try the cockpit on a busy straight, hold V to check the pack behind, then compare the standard and economy mirrors. Driving and accessibility preferences are available in Controls and pause.

**Still open.** Check driver comfort at speed, distance judgement through the pillars, controller travel and touchscreen reach. Try the experimental three-axis mapping with a real wheel and pedals. Repeat frame and latency measurements on physical GPUs and phones.

### O3D-R011 · The Agent Test Track

**Implemented.** [Replay checks](docs/O3D-R011.md) cover 1,100 seeded scenarios across 11 mode paths and the original Mesa recording. Run a [headless experiment](agent/README.md), change one input after a seek and compare the results. The optional [Rust CLI](cli/README.md) checks and batches local files. Bun runs the game.

**Still open.** Repeat across other browser engines and machines. Compare agent observations with what a human can see before drawing conclusions about difficulty.

### Then · Improve night driving within the offline budget

- [x] Take matching frames before a fog bank in [Blackout Rally](tests/rally.test.js). Compare high and low beam at the same tick. Repeat with the co-driver muted.
- [ ] Measure when drivers can read the next chevron and whether glare hides a hazard.
- [x] Compare the [WebGL](src/render.js) and [software](src/software.js) views. Log viewport, actual render scale, median and 95th-percentile frame time, and missed simulation time after a stall. A lower resolution can explain a faster frame.
- [x] Drive through several scenery reloads and return to the garage. Track retained buffers and memory after repeated restarts. Keep the same gate, collision and finish results with either renderer.
- [x] Compare the new offline ZIP with the [470 KiB release](https://github.com/QSOLKCB/Outruin3D/releases/tag/v1.0.0). Report the size difference by component. Extract into a clean directory and repeat the [storage-denied and layout checks](tests/release_browser.py).

[R003 night checks](docs/O3D-R003.md#ember-gorge) include matched beam frames with the radio up and muted. The arrows have higher contrast under dipped beams in fog. The open item still needs human sign recognition and glare checks. Timings and retained geometry bytes cover headless Chromium. Native GPU memory, mobile pacing and audible output remain unverified.

Save the before-and-after drive, source revision, device and driver feedback with each tuning decision. Keep the physical controller and listening checks in [Next playtests](#next-playtests) open until someone runs them.

### O3D-R012 · The Final Qualification

**Automated checks complete.** The [audit](docs/O3D-R012.md) records 242 passing Bun tests, two Rust tests, 1,188 long runs matching the control and 11,880 repeatable seeded recordings. It also covers 1,101 offline Chromium comparisons and 6,840 rendered views per backend. All 102 numbered depot faces read correctly on the RTX 5060 Ti, SwiftShader and CPU.

**Merged build.** Two builds of [`d30cb1d`](https://github.com/QSOLKCB/Outruin3D/commit/d30cb1dc4a9b6ec0a512050dd6e8f4542d062393) reproduced the [R012 ZIP hash](release/SHA256SUMS). The game occupies 520,784 bytes, 3,504 bytes under the 512 KiB target. Chromium launched the extracted game from disk, localhost and a project subpath. The live Pages launch also passed and all 50 runtime resources matched the build. [Package verification](release/README.md) explains the final filenames.

**Still open.** The automated drivers lost races and missed stops. Use those replays to choose cases for human testing. Keep the small roadside reflector at 80 m in dense fog on the CPU renderer as a visibility check. The existing pixel probe could no longer distinguish it at that distance.

## Implemented · Release checks and driver guide

The garage and pause screen now share a guide to every mode. The touch layout checks cover 25 viewport sizes, and a storage-denied replay checks session bests across all five Pursuit cases and a combat race. [Release checks](docs/ENGINEERING.md#release-checks) describe the compact offline ZIP, browser runs and audio engine verification.

## Implemented · Demolab audio

[Soundcheck](README.md#signal-shift) is available from Controls and pause. All nine scores have two synchronised parts. Each chassis has its own engine, depot weapons have individual patches, and the four speaking roles use the same scripts as the captions. The two extra mixer sliders separate the car from the effects. Export any part or spoken cue as an editable Demolab recipe.

## Implemented · Last Car Running

[Last Car Running](README.md#last-car-running) opens with **L**. Six unarmed cars compete across five elimination lines on Cinder Pass, Breaker Bay or Neon Divide.

- Each line closes when every driver except one has crossed. Five drivers survive the first cut. The final pair race for the win.
- The distance-to-safety indicator identifies the driver to pass, then shows the cushion over last place. Use the rear-view mirror to judge an approaching rival.
- Draft for nitro, find a passing lane and time the burst. Each class changes the rivals’ pace, burst duration and checkpoint refill.
- [Timing and verification](docs/ENGINEERING.md#last-car-running) cover close finishes, the 27 car, route and class combinations, and separate winning times.

## Implemented · Switchback Drift

[Switchback Drift](README.md#switchback-drift) opens with **X**. Link eight marked bends through Mesa Sweep, ten across Tideway or twelve through Afterglow.

- The handbrake reduces rear grip. Slip angle, speed and distance inside the marked bend determine the score.
- Settle the car across the mint strip for a clean exit. Qualify again before the link meter drains to multiply slide and exit points up to ×5.
- Tour, Rival and Redline have different qualifying distances, link windows, exit tolerances and medal targets. Each car, course and class has its own best.
- The [engineering notes](docs/ENGINEERING.md#switchback-drift) give the scoring rules, GameTricks adaptations and replay results.

## Implemented · Pursuit career

[Police career](README.md#police-career) opens with **K**. Follow a stolen tag through five linked investigations. The original Pursuit shift keeps its **V** shortcut and leaderboard.

- Trace the getaway route, shadow the suspect and execute a rolling stop. Each completed stage is a checkpoint.
- Inspect wanted vehicles and police equipment in the casebook. Arresting a suspect raises your rank and unlocks a patrol build.
- Replay completed stages for better scores. Each difficulty keeps its own progress and choice of unit.
- The [engineering notes](docs/ENGINEERING.md#police-career) cover scanner crossings, surveillance distance, saves and browser replays.

## Implemented · Blackout Rally

[Blackout Rally](README.md#blackout-rally) opens with **B**. Run Ember Gorge, Pinefall or Frostline against the clock. The garage route, vehicle and class determine the stage and personal best to chase.

- Co-driver calls and captions announce upcoming bends and fog. Reflective chevrons mark the outside of each corner.
- Switch between high beam for reach and low beam for less glare in fog.
- Two sector splits, shoulder time and rail strikes feed the medal and record at the finish.
- The [engineering notes](docs/ENGINEERING.md#blackout-rally) cover the stage profiles, lighting and repeatable driving checks.

## Implemented · Slipstream Relay

[Slipstream Relay](README.md#slipstream-relay) opens with **R** in the garage. Start at the back of a rolling convoy and clear the lead car before it reaches the finish. Cinder Pass has 10 convoy cars, Breaker Bay has 12 and Neon Divide has 14.

- Follow the moving wake to earn boost. The guide shows range, lateral alignment and charge per second. A purple marker previews the next lane.
- Pass cleanly to build a chain. Contact or timeout breaks the chain. The same car cannot pay out twice.
- Tour, Rival and Redline change the convoy pace, spacing and time between passes. Winning scores are separate by route, car and difficulty.
- [Engineering notes](docs/ENGINEERING.md#slipstream-relay) describe the drafting model, GameTricks rendering techniques and scripted checks.

## Implemented · Midnight Courier

[Midnight Courier](README.md#midnight-courier) opens with **N** in the garage. Take fragile cases through Cinder Pass, Breaker Bay or Neon Divide after dark. Each route has three named destinations, civilian traffic and timed handoffs.

- Moving headlights, reflective studs and turquoise loading lanes guide the approach.
- Impacts, sustained lateral load and rough shoulders damage the remaining freight. The lower-left display shows condition and warns when cornering too hard.
- Retry the current delivery from the previous handoff. Complete a shift to record a best score for the chosen route, car and difficulty.
- The [engineering notes](docs/ENGINEERING.md#midnight-courier) cover the lighting, damage model and scripted checks.

## Implemented · Single Car Time Trial — Flag Run

[Flag Run](README.md#flag-run) opens with **T** in the garage. Select the route and car first. Seabird Sprint introduces the flag pairs on the coast. Mesa Slalom tightens the openings through the canyon. Night Circuit packs 22 pairs into 2.64 km.

- Inward pennants, lane markings and a steering guide show the opening, obstacles and following direction.
- A missed pair adds two seconds. Wall and tyre strikes reduce speed according to the overlap. The driver can recover without a restart.
- The finish board separates driving time, penalties and adjusted time. A personal best saves the route, chassis, gate splits and a replay trace together. The translucent car is optional.
- The [verification notes](docs/ENGINEERING.md#flag-run) cover the scripted clean lines, timing and replay checks.

The arcade reference is the flag threading and obstacle avoidance in *Buggy Boy* on the C64. [Gameplay reference](https://www.youtube.com/watch?v=ha7-1aBF9I0) · [Lemon64 entry](https://www.lemon64.com/game/buggy-boy). The courses, visuals and timing rules are original to Outruin.

## Next playtests

- [ ] **Handling and difficulty.** Repeat Mesa Slalom pairs 16–17 on a keyboard and physical stick. Count corrections and missed gates. Ask new drivers to try all five cuts in Last Car Running and check whether a late boost can change the final duel.
- [ ] **Visibility and comfort.** Compare high and dipped beams in Ember Gorge with the co-driver up and muted. Record the first distance at which the driver identifies each sign. Check sightlines and camera motion from all three cockpits.
- [ ] **Physical controls and audio.** Check pedal polarity, steering return and disconnects before judging the experimental wheel mapping. Listen for the co-driver on phone speakers, the engine on headphones and dispatch over the siren.
- [ ] **Device coverage.** Play sustained sessions on a phone, tablet and integrated graphics. Measure heat, frame pacing and input delay. Repeat offline launch, recovery and depot cover checks in Firefox and Safari.

Keep records separate by mode. Check each change on one route first, then repeat it on the other routes before adjusting shared handling.
