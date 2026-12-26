# Outruin 3D · Engineering notes

## From lab to race

This build draws on [GameTricks at 297dc59b725ed71bc5f12805278798793d66ae38](https://github.com/QSOLKCB/GameTricks/tree/297dc59b725ed71bc5f12805278798793d66ae38), including the merged Labs 22–26. The port uses selected techniques and adapts their assumptions to an arcade sprint.

| Experiment | In the game | Boundary |
| --- | --- | --- |
| 01 · Level of detail | [Car meshes](../src/car.js) simplify the rims, shell detailing and weapon mounts beyond 35 m. [The view](../src/view.js) drops distant cars and streams 96 m sections. | Fixed distance thresholds can pop. No claim of a universal triangle budget. |
| 03 · Procedural textures | [The renderer](../src/render.js) creates a seeded 256² noise texture. Mipmapped samples at different scales break up the asphalt, rock and sky. | The CPU fallback uses flat materials. |
| 05 · Reflection probes | Reflect the view direction about each body panel normal and sample the sky and horizon analytically. Fresnel weighting brightens grazing angles. | The environment approximation does not contain other cars or local scenery. |
| 16 and 20 · Grip and wheel loads | [The simulation](../src/race.js) apportions normal load across the four corners and limits each share of the combined acceleration request. The shoulder reduces the available grip. | Game forces are in acceleration units. The controller uses requested acceleration for quasi-static transfer. |
| 14 and 23 · Contact cues | A stack of translucent footprints anchors each car on the road. The same terrain function controls the footprint and the wheels. | This is a cheap contact approximation. It does not perform a screen-space ray march. |

The longitudinal coordinate is distance along the authored route. It advances by speed times elapsed simulation time. The analytic centre line and elevation give each distance a 3D position. The camera, road, vehicle poses, collisions, pickups and AI share this coordinate system. The game assists heading through bends, with a reduced curvature force that the driver counters by steering. It does not simulate individual wheel rotation dynamics, hydraulic ABS, drivetrain torque control or a free rigid body.

## Steering and camera

The player has two steering states. A bounded command takes up input at 14 units/s, self-centres at 18 and reverses at 24. A separate rack moves at up to 1.55 rad/s. Its lock is the lesser of a speed-sensitive limit and the angle that produces the lateral acceleration budget at the current speed. The 2.65 m wheelbase, steering rate, 0.47 rad base angle and speed reduction of 0.048 adapt the touring-car approach in Circuit Overdrive to a road-relative simulation. Drive torque eases at high steering input. Simulated downforce increases the combined grip available at speed. Lateral damping rises as steering unwinds and is strongest during a correction. AI drivers retain their previous lane controller.

[The chase camera](../src/view.js) blends the road tangent, a speed-dependent look-ahead and the car’s direction of travel. Yaw, bank, boost field of view, camera distance and the lift near other cars use elapsed-time exponential smoothing. A new car or a jump in route position resets the filter.

### Response measurements

Use the Jackal GT at 55 m/s, full throttle, zero road curvature, no items or rivals and a centred starting position. Step at 120 Hz. The first trial holds full right for 24 ticks and then releases for 336 ticks. The second holds full right until the car crosses 4 m, then full left until lateral velocity changes sign. [The automated check](../tests/raid.test.js) also mirrors the trials to the left.

| Measurement | [Merged build](https://github.com/QSOLKCB/Outruin3D/tree/5df7780eefe5a084ef63e58b2f269edfbdd81012) | Revised |
| --- | ---: | ---: |
| Lateral speed after 200 ms | 1.098 m/s | 1.819 m/s |
| Total offset after 3 s | 1.674 m | 0.768 m |
| Time to cross 4 m | 1.342 s | 1.042 s |
| Time to reverse lateral velocity | 0.508 s | 0.292 s |

These are simulation measurements. Input latency, frame rate and the subjective feel of the steering depend on the device.

## Depot design

- [The raid simulation](../src/raid.js) owns a separate 120 Hz clock and an independent player suit. Entering marks the opportunity used. Both the browser loop and race step guard the frozen race. A completed extraction applies the selected cases exactly once, then discards the raid. Defeat or forfeit returns without rewards. The race timer excludes the stop. Records use separate storage keys for races with any raid attempt.
- [The three halls](../src/depot.js) are 32 × 48, 36 × 54 and 40 × 60 metres. Each map shares its footprint and cover data with the renderer, collision tests, weapon rays, pickups and radar. The elevated service walkways are scenery. Gameplay is on one floor. Drivers seek a local firing position when they can see the player. Breaking sight breaks pursuit.
- [The driver rigs](../src/drivers.js) use 17 rigid 3D parts per character. The helmet, torso and gun use separate transforms. Each side has a shoulder, upper arm, forearm, glove, thigh, shin and boot. [The pose helpers](../src/armour.js) solve elbows and knees from the grip and ankle targets. Stride phase follows distance moved, and the attack warning locks the firing direction. Breathing, recoil, hit reactions and the fall blend into that pose. Damage uses a standing silhouette with a narrower head region and double head damage. Individual mesh triangles do not determine hits.
- [The armoury](../src/arsenal.js) uses GameTricks Lab 11’s second camera and fresh depth buffer. The sight stays on the centre ray while aiming. Walk sway, recoil, draw time, magazine movement and the shotgun pump are procedural. Each gun keeps its own ammunition. Swapping cancels the unfinished reload and preserves any longer firing cooldown.
- A ray stops at the nearest wall, column, floor or ceiling. The carbine and SMG hit the first driver. Each of the nine scattergun rays resolves separately, with reduced spread when aiming. The rail rifle hits every driver along one ray before cover. The tracers and sparks are visual feedback for these instantaneous shots.
- [The depot renderer](../src/depot-view.js) uses the same mesh data in WebGL and software. It skips a driver behind cover only when one full-height blocker hides every corner of its footprint, with extra clearance for articulated parts. An active warning beam still renders. WebGL adds bevel highlights, procedural floor reflections and light pools. The software path simplifies architectural details. Both paths use the same movement and combat simulation.
- [On-foot input](../src/raid-input.js) supports relative mouse motion, drag fallback, touch, keyboard and a standard gamepad. Pointer capture consumes the initiating click. Leaving pointer lock pauses an active raid. Buttons held when changing modes must be released before their new actions can engage.

## Runtime

- [race.js](../src/race.js) runs at 120 Hz independently of rendering. Each race has a seeded grid, lane choices and supply layout. The browser caps catch-up at 250 ms after a stall. Severe rendering stalls can slow wall-clock play.
- Projectiles use swept longitudinal segments and lateral separation at the crossing. An enemy round commits to a trajectory when fired. Seekers can steer laterally. The cooldowns, heat, shield and recovery timers use simulation time.
- [road.js](../src/road.js) constructs only the neighbourhood around the camera. [render.js](../src/render.js) caches static vertex buffers, then evicts them after 90 unused frames. The renderer reduces pixel resolution if the race runs slowly.
- [software.js](../src/software.js) clips triangles at the near plane and rasterises them into a reciprocal-depth buffer with fewer distant chunks. It shares the same race code and geometry. The HUD and sparks use a separate transparent canvas on both paths.
- [audio.js](../src/audio.js) creates the engine, bursts and impacts with browser oscillators and filtered noise after user input. There are no audio downloads.
- [game.js](../src/game.js) handles input, pause, route selection and local records. A lost window focus pauses an active race. Gameplay uses relative source paths and classic scripts so a checkout works from disk.

## Verification

From the repository root, run `bun test` with Bun 1.3.6. The GitHub Actions workflow runs these tests. No package installation is needed.

The deterministic tests exercise the countdown, shoulder recovery, combined grip, weapon envelopes, cooling, hit and miss cases, wreck recovery, supplies, interpolated finishes, mesh data, 1,000 seeded handling cases and every vehicle on every route. Repeat runs of the Jackal GT check identical completion time, rank, disables and wrecks. The scripted racing line is in [the test file](../tests/race.test.js). The [depot suite](../tests/raid.test.js) tests steering, spawn and case access, cover, committed shots, ammunition, extraction and failure. A scripted walk uses perfect aim at visible targets and clears all three live encounters. This checks that each layout can be completed with every case and does not measure human difficulty.

The [armoury suite](../tests/armoury.test.js) checks reloads and ammunition, switching during cooldown, scatter patterns, penetration and cover, animated joint transforms, geometry in both detail levels and the gap between neighbouring obstacles.

### Optional browser pass

The browser tests use Playwright 1.62.0 and Chromium. Set `CHROMIUM` to an installed executable or use the Playwright browser cache. The first command tests the file URL. The second accepts a server already serving the checkout’s parent directory.

```sh
uv run --no-project --with playwright==1.62.0 python tests/browser.py
uv run --no-project --with playwright==1.62.0 python tests/browser.py http://127.0.0.1:8000/Outruin3D/
```

On 26 December 2026, headless Chromium 151.0.7922.34 passed both paths. The checks use a controlled animation clock, Chromium’s software WebGL implementation for the keyboard pass and disabled WebGL for the touch and full-race pass. Both paths exercised route and vehicle selection, controls, pause, camera switching, restart and return to menu. Both also exercised a pre-race forfeit and a successful extraction through the player controls, including simultaneous left Ctrl aiming, movement and fire, switching through all four weapons, reloading and transfer of armour to the grid. The WebGL pass checked that a real mouse capture click leaves the magazine full and tested wheel selection. The software pass also exercised simultaneous touch inputs, the Swap button, the mid-race stop and return, simulated gamepad buttons, a complete Cinder Pass race, next route and the saved best after reload.

| Browser test | Finish | Rank | Rivals disabled | Supplies | Wrecks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Local subdirectory | 1:15.77 | 1 / 6 | 3 | 7 | 1 |
| Extracted files | 1:15.77 | 1 / 6 | 3 | 7 | 1 |

These are simulation times with the test inputs. Performance on a physical phone, a hardware gamepad and a native desktop GPU remains unmeasured.

## Project lineage

- [Outruin at c9a0839](https://github.com/QSOLKCB/Outruin/tree/c9a0839fa1f8329f3eee4c7fd8637ae78cbad8c7) informed the travelling fire, roadside supplies, forgiving recovery and optional detours for resources.
- [Circuit Overdrive at d30154e](https://github.com/QSOLKCB/Circuit-Overdrive/tree/d30154efc285318a9ffa781d7dbc0e33df83d21e) informed the six-car start, touring steering response, speed-sensitive chase cameras and sprint format.
- [PhaseOne at 086cd79](https://github.com/QSOLKCB/PhaseOne/tree/086cd79fdd8edb4e53c0e4ebda68ce5695a30b4d) informed committed attack warnings and mouse capture.
- [BlackSector at 4914276](https://github.com/QSOLKCB/BlackSector/tree/4914276742188da1e317b0b99a84ef904a3e0461) informed the role-based encounters, supply collection and extraction loop.
- The three courses, vehicles and sound effects are original to this project. Screenshots were captured from the running game.
