# Outruin 3D roadmap

[Play the current release](https://qsolkcb.github.io/Outruin3D/) · [Player guide](README.md) · [Engineering notes](docs/ENGINEERING.md)

The garage offers six-car combat and elimination races, on-foot supply raids, five weaponless Pursuit cases, a 15-stage police career, three solo time trials, nine night deliveries, three convoy relays, three night rally stages and three drift courses. Each mode works offline.

## The refinement phase · Beyond v1.0.0

**First drive. Take the Jackal GT through Mesa Slalom twice.** If the second run feels easier, find out whether the handling improved, the steering inputs changed or the next flag simply became easier to see. The proposals below use the current routes, garage and driving modes.

### First · Separate handling from driver adaptation

1. Record the [Flag Run driver](tests/flag-driver.js) on the 18 pairs of Mesa Slalom. It aims at the next pair using the car's current position and speed. Save its actual 20 Hz commands and the 120 Hz simulation ticks where they took effect.
2. Replay that fixed input on the original and proposed handling, changing one parameter such as lateral grip. Compare speed, lateral clearance at each pair, shoulder time, strikes and missed flags. Show driving time separately from the two-second penalties.
3. Repeat with the driver free to adjust. Report both runs. A shorter time with the adaptive driver can hide a missed gate on identical inputs. Keep the worst crossing and the approach to it.
4. Repeat the most informative section with each chassis. Ask a driver to try the same corner on keyboard and analogue stick. Record unwanted steering corrections and whether returning to centre feels predictable.

Keep the [Flag Run checks](tests/flag-run.test.js) as the control. Test a strike just before a gate, a restart during a run and a saved ghost with an older handling model. Keep existing personal bests intact and separate incompatible timing rules.

### Next · Make traffic predictable under pressure

| Situation | Proposed change | Repeatable check |
| --- | --- | --- |
| [Midnight Courier](tests/courier-driver.js) | Give a civilian approaching a handoff an earlier, visible lane choice. | Repeat a clean approach, a late brake and a retry from the previous delivery. Record minimum gap, freight damage and whether another vehicle blocks the bay. |
| [Pursuit](tests/pursuit.test.js) | Compare the current outside-lane merge with a rule that waits for a gap. | Force two vehicles to reach the merge together. Check overlap, repeated contact penalties and time to clear a lane. Keep the suspect reachable. |
| [Last Car Running](tests/last-car.test.js) | Let rivals consider closing speed before pulling out of a draft. | Replay all five cuts and a near tie. Compare pass attempts, collisions and closing margins. Confirm that each cut eliminates one driver. |

Change one mode first. Record the route, class, car, starting state and first decision that differs. A traffic improvement should leave a readable escape route without making the outcome automatic.

### Then · Improve night driving within the offline budget

- [ ] Take matching frames before a fog bank in [Blackout Rally](tests/rally.test.js). Compare high and low beam at the same tick. Measure when the next chevron becomes readable and whether glare hides a hazard. Repeat with the co-driver muted.
- [ ] Compare the [WebGL](src/render.js) and [software](src/software.js) views. Log viewport, actual render scale, median and 95th-percentile frame time, and missed simulation time after a stall. A lower resolution can explain a faster frame.
- [ ] Drive through several scenery reloads and return to the garage. Track retained buffers and memory after repeated restarts. Keep the same gate, collision and finish results with either renderer.
- [ ] Compare the new offline ZIP with the [470 KiB release](https://github.com/QSOLKCB/Outruin3D/releases/tag/v1.0.0). Report the size difference by component. Extract into a clean directory and repeat the [storage-denied and layout checks](tests/release_browser.py).

Save the before-and-after drive, source revision, device and driver feedback with each tuning decision. Keep the physical controller and listening checks in [Next playtests](#next-playtests) open until someone runs them.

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

Check co-driver intelligibility on phone speakers, the engine balance on headphones and the siren under a radio interruption. Test the five cuts on a physical gamepad and in touch landscape. Compare how often new players survive the first line and whether they can read the gap while drafting. Check that a late boost can still change the outcome in the final duel.

Keep records separate by mode. Check each change on one route first, then repeat it on the other routes before adjusting shared handling.
