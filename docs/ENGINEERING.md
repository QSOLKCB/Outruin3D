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

## Runtime

- [race.js](../src/race.js) runs at 120 Hz independently of rendering. Each race has a seeded grid, lane choices and supply layout. The browser caps catch-up at 250 ms after a stall. Severe rendering stalls can slow wall-clock play.
- Projectiles use swept longitudinal segments and lateral separation at the crossing. An enemy round commits to a trajectory when fired. Seekers can steer laterally. The cooldowns, heat, shield and recovery timers use simulation time.
- [road.js](../src/road.js) constructs only the neighbourhood around the camera. [render.js](../src/render.js) caches static vertex buffers, then evicts them after 90 unused frames. The renderer reduces pixel resolution if the race runs slowly.
- [software.js](../src/software.js) clips triangles at the near plane and rasterises them into a reciprocal-depth buffer with fewer distant chunks. It shares the same race code and geometry. The HUD and sparks use a separate transparent canvas on both paths.
- [audio.js](../src/audio.js) creates the engine, bursts and impacts with browser oscillators and filtered noise after user input. There are no audio downloads.
- [game.js](../src/game.js) handles input, pause, route selection and local records. A lost window focus pauses an active race. Gameplay uses relative source paths and classic scripts so a checkout works from disk.

## Verification

From the repository root, run `bun test` with Bun 1.3.6. The GitHub Actions workflow runs these tests. No package installation is needed.

The deterministic tests exercise the countdown, shoulder recovery, combined grip, weapon envelopes, cooling, hit and miss cases, wreck recovery, supplies, interpolated finishes, mesh data, 1,000 seeded handling cases and every vehicle on every route. Repeat runs of the Jackal GT check identical completion time, rank, disables and wrecks. The scripted racing line is in [the test file](../tests/race.test.js).

### Optional browser pass

The browser tests use Playwright 1.62.0 and Chromium. Set `CHROMIUM` to an installed executable or use the Playwright browser cache. The first command tests the file URL. The second accepts a server already serving the checkout’s parent directory.

```sh
uv run --no-project --with playwright==1.62.0 python tests/browser.py
uv run --no-project --with playwright==1.62.0 python tests/browser.py http://127.0.0.1:8000/Outruin3D/
```

On 26 December 2026, headless Chromium 151.0.7922.34 passed both paths. The checks use a controlled animation clock, Chromium’s software WebGL implementation for the keyboard pass and disabled WebGL for the touch and full-race pass. Both paths exercised route and vehicle selection, controls, pause, camera switching, restart and return to menu. The software test also exercised simultaneous touch inputs, a complete Cinder Pass race, next route and the saved best after reload.

| Browser test | Finish | Rank | Rivals disabled | Supplies | Wrecks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Local subdirectory | 1:13.38 | 1 / 6 | 3 | 9 | 0 |
| Extracted files | 1:13.38 | 1 / 6 | 3 | 9 | 0 |

These are simulation times with the test inputs. Performance on a physical phone, a hardware gamepad and a native desktop GPU remains unmeasured.

## Project lineage

- [Outruin at c9a0839](https://github.com/QSOLKCB/Outruin/tree/c9a0839fa1f8329f3eee4c7fd8637ae78cbad8c7) informed the travelling fire, roadside supplies and forgiving recovery.
- [Circuit Overdrive at d30154e](https://github.com/QSOLKCB/Circuit-Overdrive/tree/d30154efc285318a9ffa781d7dbc0e33df83d21e) informed the six-car start, chase cameras and sprint format.
- The three courses, vehicles and sound effects are original to this project. Screenshots were captured from the running game.
