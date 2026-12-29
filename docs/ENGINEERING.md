# Outruin 3D · Engineering notes

## The Final Qualification

[The audit and reproduction commands](O3D-R012.md) cover the merged R011 control and candidate 1. [The hardware checklist](HARDWARE.md) records what still needs people and devices. Use the [release manifest](../release/ASSETS.json) for the exact distribution contents.

The animation loop owns the simulation. A lost WebGL context pauses play, switches the world canvas to the software renderer and keeps the original canvas available for restoration. Rebind the Garage to its existing in-memory paint choices when replacing the scene. Never rebuild a career, restore a draft from local storage or attach a second animation loop during that operation. Rebuilding the view discards short-lived effects. Test both the no-WebGL startup path and loss during a live run.

Run the [pixel probes](../tools/destruction-frames.py) before accepting material or mesh changes. Check the hidden **and** exposed targets at each pose. A zero for both can mean the camera is behind another solid object. Keep the R009 depot, vehicle and obstacle controls alongside the isolated glass, reversed road submission and seam checks. Triangles alone cannot qualify visibility.

## The Agent Test Track

[R011](O3D-R011.md) compares the [headless API](AGENT-API.md), SDK and Rust frontend against the same simulation in Bun and offline Chromium. Run `bun test tests/agent.test.js` after changing constructors, input sampling, events, clocks or settlement. Keep the [Mesa controls](../tests/fixtures/mesa-v1.json) as an independent historical reference.

Use a fresh session per scenario. Store the revision, executed inputs and result. Verify before comparing. Keep a fixed recording for a controlled change and repeat with a driver that reacts to observations. The two experiments answer different questions. Keep the tools outside the runtime import graph and package.

## The Driver’s Seat

[R010](O3D-R010.md) compares camera poses, instrument layouts and mirror costs. The road renders first. [The cabin](../src/seat.js) uses the independent near pass, then the mirror draws inside its own rectangle. Looking back skips both forward passes. Keep the driver’s left on the left in both rear views. Engine controls update on fixed ticks even while muted. Drawing must leave the race, records and control history unchanged.

[Calibration](../src/controls.js) maps local device snapshots to the existing bounded commands. Keep one-shot touch actions associated with their pointer until sampled. A cancellation discards that pointer’s pending action. Normal release followed by lost capture preserves a short tap. Run [the handoff checks](../tests/seat_browser.py) and [matched frames](../tools/seat-frames.py) on the extracted ZIP.

## The Art of Destruction

[R009](O3D-R009.md) compares crossing, damage and combat outcomes on the merged control and the refinement branch. Run [the seeded harness](../tools/destruction.js) from the root of each trusted checkout. [The browser probes](../tools/destruction-frames.py) use the real world and weapon passes. They check both approaches to each bay, deliberately place a driver and live trace behind steel, and measure the exposed controls. Keep [the original depth tests](../tests/depth.test.js) alongside [the new regressions](../tests/destruction.test.js).

The simulation owns the four corner levels. The view owns at most one damaged shell per car and releases it on replacement or reset. Pass the current game to `scene.effect(event, game)` after stepping. Sample `scene.trail(game)` once per road step. Life is measured against the race clock so a pause or supply stop freezes the effects.

## The Pursuit Refinery

[R008](O3D-R008.md) compares full encounters under identical input tapes and adaptive driving. Run [the harness](../tools/refinery.js) against a trusted, separate Git archive. The [new regressions](../tests/refinery.test.js) cover missed bumper contacts, queue release, exact exposure and evidence ticks, late roadblocks, backup, radio priority and storage interruptions.

## The Garage

[O3D-R007](O3D-R007.md) covers the model changes, paint codes, matched captures, rendering costs and offline size. [The workshop](../src/garage.js) owns per-chassis preferences and a temporary draft. [The view](../src/view.js) selects personal geometry only for the player's own road car. Keep the simulation's `paint`, `spec` and replay records independent. The canvas is shared. A modal preview redraws on input or resize and releases its temporary meshes when replaced or closed.

Run `bun test tests/garage.test.js` for decode, mesh and lifetime checks. [The browser test](../tests/garage_browser.py) compares pixels, navigates by several input paths and checks both renderers with and without storage. [The frame probe](../tools/frames.py) reports rotation and repainting separately from the full-size menu and driving scenes.

## After Dark

The [O3D-R005 report](O3D-R005.md) includes matched WebGL and CPU views, beam geometry, fog samples, contrast probes, costs and commands. Run `bun test tests/after-dark.test.js` for the geometry and CPU checks. [The live browser test](../tests/night_browser.py) checks switching beams, muted runs, reflections and returning to daylight.

[Asphalt](../src/render.js) is material 4. Its three normal fields store lateral position, lateral slope and grade. This works because the cross-section is level. The shader reconstructs the normal from grade. [The CPU rasteriser](../src/software.js) reconstructs positions from reciprocal depth, shades the ends of spans up to eight pixels wide and interpolates the colour while testing depth per pixel. Other surfaces retain flat shading. Material 21 adds light to the visible surface without writing depth. Its GL pass restores standard alpha blending.

## The Living Highway

See [O3D-R004](O3D-R004.md) for paired views, terrain interpolation, buffer counts, timings and reproduction commands. [The road builder](../src/road.js) samples both ends of each 96 m section in route coordinates. [Rally](../src/rally-view.js) shares the terrain sampler with a 4 m step in place of 6 m. Keep gameplay markers in the main mesh. Pass a separate `detail` builder for optional trim and supply the active courier stops to keep the delivery side clear of nearby buildings.

[The view](../src/view.js) shares sections between the front camera and mirror. Each camera measures the distance from its own eye to the section along the route. Trim is drawn below 174 m on WebGL and 112 m on CPU. Eviction or a profile, stage or environment change releases both batches. [Bun checks](../tests/highway.test.js) exercise seams and placement. [The browser check](../tests/stream_browser.py) follows the actual draw and release calls through jumps, a return, a retry and a route change.

## The Weight of Speed

The [O3D-R003 report](O3D-R003.md) covers tyre loads, brake and throttle limits, drift recovery, fixed and adaptive replays, fog contrast and costs. The garage sets `g.handling` to `dynamic.v1` for the optional profile. An absent field keeps Classic and the original tape format. Set the profile before the first step. [The driving grid](../tools/weight.js) runs both profiles through the same drivers.

Each browser key for a Dynamic result adds `dynamic.v1.` after `outruin3d.`. The [Flag Run ledger](../src/flag-run.js) also checks the embedded key on load. Each profile has independent session caches, [career progress](../src/career.js) and ghosts. Only the garage can change the preference. Controls, audio and visibility settings remain shared.

## The Thinking Highway

See the [O3D-R002 comparison](O3D-R002.md) for the first changed decisions, fixed-input playback, adaptive runs, congestion tests and measured costs. [The comparison script](../tools/traffic.js) loads an archived checkout and this branch in order. It calls the normal 120 Hz step and has no access to browser records. The three traffic changes preserve scoring, unlocks, vehicle handling and storage keys. Rival positions and outcomes can differ on old controls.

## The Second Run

See the [O3D-R001 evidence and reproduction guide](O3D-R001.md). The [input tape](../tests/fixtures/mesa-v1.json) captures decisions from the original Mesa Slalom driver. [Inspection](../tools/line.html) runs detached from the game. It requires HTTP for ES modules. Run `bun tools/second-run.js --all` for both methods on all nine Flag Run selections. The experiment scales lateral capacity alone. No experimental timing enters player storage.

Live changes correct decimal edge comparisons, swept combat crossings and projectile hits, separate simultaneous traffic at the Pursuit taper and immediately release discarded road chunks. Existing keys and competition rules remain in use. Tables below retain the historical release evidence. Consult the [new measurements](O3D-R001.md#balance-and-traffic) for the effect on combat.

## From lab to race

This build draws on [GameTricks at 297dc59b725ed71bc5f12805278798793d66ae38](https://github.com/QSOLKCB/GameTricks/tree/297dc59b725ed71bc5f12805278798793d66ae38), including the merged Labs 22–26. The port uses selected techniques and adapts their assumptions to an arcade sprint.

| Experiment | In the game | Boundary |
| --- | --- | --- |
| 01 · Level of detail | [Car meshes](../src/car.js) simplify the rims, shell detailing and weapon mounts beyond 35 m. [The view](../src/view.js) drops distant cars and streams 96 m sections. | Fixed distance thresholds can pop. No claim of a universal triangle budget. |
| 03 · Procedural textures | [The renderer](../src/render.js) creates a seeded 256² noise texture. Mipmapped samples at different scales break up the asphalt, rock and sky. | The CPU fallback uses flat materials. |
| 04 · Suspension rig | Target pitch comes from longitudinal acceleration and roll from lateral load. A damped spring on each angle moves the shell while the axles follow the grade. | Classic uses the springs for presentation. Dynamic also feeds the previous angles into the next load estimate. |
| 05 · Reflection probes | Reflect the view direction about each body panel normal and sample the sky and horizon analytically. Fresnel weighting brightens grazing angles. | The environment approximation does not contain other cars or local scenery. |
| 08 · Window interiors | Neon Divide shifts a second plane behind each pane by the viewing angle, with a different light per room. | A two-plane approximation of the lab's deeper rooms. The CPU path uses lit trim. |
| 09 · Impostor forests | Near conifers use three tiers of facets on WebGL. Distant conifers and the CPU path use crossed silhouettes. The trunks meet the sampled hillside. | Static silhouettes save triangles without an atlas. They can look thin at some angles. |
| 13 and 15 · Lighting and soft shadows | Bands built into the bridge sections suggest shadows from the spans and cables. The 24 m lamp grid provides analytic reflection and light pools on wet asphalt. | Fixed sun and lamps. These approximations have no live shadow map or reflections of other racers. |
| 16 and 20 · Grip and wheel loads | [The simulation](../src/race.js) apportions normal load across the four corners and limits each share of the combined acceleration request. The shoulder reduces the available grip. | Classic uses quasi-static transfer. Dynamic blends immediate and sprung transfer and samples each side of the car separately. |
| 17 · Volumetric lighting | [Air One](../src/airwatch.js) uses nested transparent cones to suggest light scattering. The lamp and lit road share an aim point. | Geometry and an analytic falloff approximate the beam. There is no volumetric ray march or shadow map. |
| 14 and 23 · Contact cues | A stack of translucent footprints anchors each car on the road. The same terrain function controls the footprint and the wheels. | This is a cheap contact approximation. It does not perform a screen-space ray march. |

The longitudinal coordinate is distance along the authored route. It advances by speed times elapsed simulation time. The analytic centre line and elevation give each distance a 3D position. The camera, road, vehicle poses, collisions, pickups and AI share this coordinate system. The game assists heading through bends, with a reduced curvature force that the driver counters by steering. It does not simulate individual wheel rotation dynamics, hydraulic ABS, drivetrain torque control or a free rigid body.

## Steering and camera

The player has two steering states. A bounded command takes up input at 14 units/s, self-centres at 18 and reverses at 24. A separate rack moves at up to 1.55 rad/s. Its lock is the lesser of a speed-sensitive limit and the angle that produces the lateral acceleration budget at the current speed. The 2.65 m wheelbase, steering rate, 0.47 rad base angle and speed reduction of 0.048 adapt the touring-car approach in Circuit Overdrive to a road-relative simulation. Drive torque eases at high steering input. Simulated downforce increases the combined grip available at speed. Lateral damping rises as steering unwinds and is strongest during a correction. AI drivers blend their passing line into a gate approach and look for an opportunity to use a short boost in a slipstream or on the final straight.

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

## Road combat and difficulty

The course generator reserves a clear opening for every slalom gate. The HUD and the crossing test both allow 1.1 m on each side of a car centre. The longitudinal test only fires once as the car passes. A clean run gives the player 0.17 nitro. A missed gate applies damage and a speed penalty to unshielded racers, then interrupts firing and boost. The classes are fixed when creating the race. Opponent pace retains a gap correction bounded between −2 and +4 m/s.

| Setting | Tour | Rival | Redline |
| --- | ---: | ---: | ---: |
| Gate spacing | None | 570 m | 420 m |
| Opening | — | 7.76 m | 6.84 m |
| Rival base pace offset | −2.5 m/s | +4.2 m/s | +8.5 m/s |
| Rival round damage to player | 7 | 11 | 14 |
| Rival firing interval multiplier | 1.32 | 0.91 | 0.72 |
| Depot damage multiplier | 0.76 | 1 | 1.28 |
| Depot recovery interval multiplier | 1.24 | 1 | 0.81 |

The twin guns have their own heat and reload timer. Each special needs a new press and all four share a launcher timer, even across weapon switches. A coil follows the longitudinal lane on bends, scoring each eligible target once. An EMP checks distance in road coordinates. The mine stays at a fixed road position until expiry or its first unshielded opponent. [Combat tests](../tests/combat.test.js) check these rules and the class changes in the depots.

[Pyrotechnics](../src/pyro.js) draw tumbling shards in the depth buffer. The fire, rising smoke, trails and expanding fronts use projected positions on the effects canvas. That overlay can cover objects nearer to the camera. A pool holds up to nine bursts. WebGL picks the strongest active flash within 105 m to light surrounding geometry. The software renderer draws fewer fragments and omits the surface flash.

### Repeatable balance check

Run `bun tests/balance.js` for all 81 starts or `bun tests/balance.js 1` for Rival alone. [The script](../tests/balance.js) prints nine places per row, in course order and then garage order, along with wins, wrecks and misses. The controlled drivers use normal race inputs, skip depots and make decisions at 120 Hz using exact simulation state.

| Inputs | Tour wins | Rival wins | Redline wins |
| --- | ---: | ---: | ---: |
| Hold accelerator, guns, seeker and nitro with zero steering | 9/9 | 0/9 | 0/9 |
| Also steer towards an opening from 180 m out | 9/9 | 6/9 | 5/9 |
| Steer, dodge incoming bolts, release boost below 18%, time shots and switch specials | 9/9 | 9/9 | 7/9 |

The held-input run won all nine races on [the merged PR #3 build](https://github.com/QSOLKCB/Outruin3D/tree/a019637e80c7efda5bd2cf5d62eb932a7ab6add0). For that baseline, run each route and car with `step(g,{gas:true,fire:true,rocket:true,boost:true})` from countdown to finish. These deterministic comparisons can reveal a dominant strategy. How quickly a person can learn a route needs playtesting.

## Blackout Rally

[The stage generator](../src/rally.js) takes a sequence of signed grades. Sign selects left or right, magnitude selects difficulty. Integrating a raised cosine between two headings gives a continuous centre line with straight approaches. A double bend first unwinds the old heading. Elevation combines a downhill gradient with two slower undulations. The longest route has 13 corners. Distance is measured along the simulation axis.

**Handling and timing.** Rally keeps the shared steering response, suspension, load transfer and combined grip limits from Labs 04, 16 and 20. It removes the player's automatic lateral compensation and applies 97% of the curvature acceleration. Brake before turning to leave tyre grip available. The HUD estimates braking distance from the difference of squared speeds at 15 m/s² with a 32 m margin. Apex speeds are suggestions.

The car centre meets loose ground at 4.45 m from the centre line and the rail at 6.35 m. A rail impact above 8 m/s costs 32% of speed and two seconds, with 60 cm of clearance required before another strike. Above 12 m/s, each second on the shoulder costs another 0.85 s. Split times interpolate the crossing within a 120 Hz tick. The medal and record use the same rounded centiseconds. Keys under `outruin3d.rally.v1` include route, model and class.

**Pace notes.** The same corner data places the warning board 102 m before the apex and triggers one call at 222 m. Even at top speed the next call is more than two seconds away. The voice slot closes after two seconds. The caption and arrow persist through the apex, even if the driver stops. At closely spaced turns the next approach can replace the card before the previous bend has fully straightened. The last call marks the home straight. Thirteen original lines use the offline [radio decoder](../src/radio.js), mixer and pause behaviour shared with Pursuit.

**Visibility.** [The stage renderer](../src/rally-view.js) streams 96 m chunks with distant tree silhouettes (Labs 01 and 09). There are no street lamps. The [shader](../src/render.js) projects twin cones onto the road and scenery, using grade and lateral velocity to aim. Dipped beams fade by 76 m, high beams by 142 m. Reflective material 19 returns a stronger signal near the beam axis. The lamp geometry and analytic attenuation adapt Labs 13 and 17. They approximate scattering without marching rays or tracking occluders.

Fog begins 182 m before a marked apex, eases in over 96 m and clears by 118 m beyond it. Both renderers sample the same bank ahead, interpolating between local density and the mean densities to 40, 80 and 160 m. This increases distance haze and brightens the beam, especially on high. The dashboard, calls and music continue to use simulation state.

**Repeatability.** [The tests](../tests/rally.test.js) drive each combination twice with [20 Hz inputs](../tests/rally-driver.js) and compare splits. The driver uses road curvature and pace notes, brakes for the apex and dips the lights in fog. All 27 combinations can earn Gold. Holding the throttle without steering misses Gold in all 27. This checks feasibility with precise inputs. Human difficulty still needs playtesting.

## Slipstream Relay

[The relay simulation](../src/relay.js) starts the player and convoy at the same speed. The first car is 34 m ahead. A route seed selects spacing and small lateral movements about a repeating centre, outside, centre, opposite lane pattern. Every convoy car travels at the same fixed speed. Slower players can lose position. The formation can move aside on a return pass without pushing the player forward.

| Class | Convoy speed below selected car’s maximum | Gap between convoy cars | Chain window |
| --- | ---: | ---: | ---: |
| Tour | 4.3 m/s | 42–46 m | 10 s |
| Rival | 3.4 m/s | 44–48 m | 8 s |
| Redline | 2.65 m/s | 46–50 m | 6 s |

### Drafting and passes

The player uses the shared 120 Hz chassis, steering and combined tyre demand from GameTricks Labs 04, 16 and 20. The next car to clear supplies the only wake. Its half-width in metres is `2.18 + 0.014 × gap` for centre separations from 4.95 to 54 m. This geometric model gives a predictable arcade slipstream without simulating air flow.

Hold the accelerator at 70% of convoy speed or above to charge. The maximum is 52% of a tank per second. Charge tapers towards the edges of the wake and beyond 14 m. Braking and boosting suspend charging. Starting boost needs 20% charge. Holding it spends 54% of the tank per second and raises the speed limit by 19 m/s. No other refill path runs.

A pass requires 4.95 m of longitudinal clearance. The final simulation step is clipped to the leader’s deadline. If the player has exactly enough clearance at that instant, the convoy wins the tie. First clean clearances award `100 × min(chain, 5)`. An impact breaks the chain and a struck car cannot pay a bonus. A successful relay adds the whole points earned at ten per remaining second. Only wins update `outruin3d.relay.v1.<route>.<model>.<level>`.

### Rendering and verification

[The wake renderer](../src/relay-view.js) reuses nine short sections of a unit mesh. Their transforms follow the road centre line and elevation. WebGL shades a translucent floor with brighter edges. The software renderer uses a darker backing under the same chevrons. Depth testing keeps the markings below the cars. Only the current wake and a preview of the following car are marked. The moving highlight respects reduced motion. The convoy reuses near and far body meshes, reflection probes and contact footprints from Labs 01, 05, 14 and 23.

[The relay suite](../tests/relay.test.js) runs [a 20 Hz driver](../tests/relay-driver.js) twice for each of 27 route, vehicle and difficulty combinations. It checks identical results, boost accounting, repeat passes, collision penalties, deadline ties and both rendering paths. Separate Cinder Pass runs with boost disabled lose on all three difficulties. The driver can read exact gaps, speeds and curvature. These runs establish reachability with simulated inputs. Human difficulty and physical controller feel still need playtesting.

## Midnight Courier

[The courier simulation](../src/courier.js) uses the same 120 Hz steering, braking, grip and road coordinates as combat racing. Each route has three fixed delivery bays. Traffic starts from a route seed, cruises at 22 m/s and merges away from the drop lanes. The selected difficulty changes spacing, damage and deadlines. All timing pauses with the simulation.

The lane target also sets the indicator direction. A signal begins 264 m before entry, with the nominal lane change from 230 to 80 m before entry. A civilian checks closing speed before cutting across an overtaker. The simulation updates the queue from front to back, preserving order and limiting lateral recovery to 1.65 m/s. Both renderers draw the indicator from the same state. Reduced motion holds its brightness steady.

### Fragile cargo and delivery rules

- Labs 16 and 20 supply lateral acceleration after combined tyre demand is limited. A 0.38 s exponential filter on its absolute value rejects brief steering corrections. Condition falls by 8 points per second for each g above 0.82 g. Driving past 8.1 m from the centre at over 18 m/s adds 4 points per second.
- Civilian contact costs 6 points plus 0.46 times closing speed and 0.55 times absolute lateral speed in m/s. A struck vehicle deflects and cannot charge another hit. A rail strike above 14 m/s costs 5 points plus 1.4 times lateral speed. Moving back inside 8.7 m re-arms the rail. These are arcade damage weights. Tour, Rival and Redline multiply losses by 0.7, 1 and 1.2 respectively.
- Rival gives the ceiling of the distance between bay entrances in metres divided by 50, plus 8 seconds. The first drop starts from rest and gets 10 extra seconds instead of 8. Tour adds 7 seconds per drop and Redline removes 3. The brake cue estimates the distance to reach 60 km/h at 17 m/s², with 10 m of lead.
- Each 96 m bay requires 72 consecutive ticks at or below 60 km/h with the car centre within 2.36 m of the lane centre. Leaving the lane or overspeeding resets the handoff. A handoff at the deadline counts. Losing the cargo or passing the far stripe takes priority.
- Each receipt awards the nearest integer to ten times remaining condition in percent, plus the whole points earned at 20 per spare second. A checkpoint copies the driver, traffic, score, receipts, damage and filtered load. A retry restores that state before a fresh countdown. Only a complete manifest can update `outruin3d.courier.v1.<route>.<model>.<level>`.

### Night driving

[The courier view](../src/courier-view.js) places the entry gantry and exit stripe at the same distances the simulation tests. A short ribbon follows the grade. The rack loses a case at each delivery. Traffic uses the existing near and far meshes, contact footprints and projected tail light glows. Lab 01 keeps the active scenery local to the camera.

Both renderers project two tapered beams along the car’s grade and heading with an 84 m fade. Nested translucent shells suggest scattering near the headlights (Lab 17). The wet road uses the 24 m lamp pattern, coloured reflections and light at the active delivery gates. WebGL adds procedural grain and a projected reflection ray. Analytic body reflections and lit window interiors reuse Labs 05, 08 and 13. The software renderer uses simpler pools and samples traffic lighting at triangle centres. Both paths share the same delivery rules.

[The courier tests](../tests/courier.test.js) run [a 20 Hz input driver](../tests/courier-driver.js) twice for every route, vehicle and difficulty. They compare receipts and check deadline ties, interrupted unloading, auto-throttle, damage, checkpoint isolation and renderer placement. The driver can read exact distances and velocities. The 27 combinations establish reachability with scripted inputs. Human difficulty still needs playtesting.

## Flag Run

[The time trial](../src/flag-run.js) keeps one physical car and steps the same steering rack, tyre loads, grip limit and suspension as the combat race. Each route has its own course seed, gate count and finish distance. The first pair is centred. The following openings narrow toward the finish. Wall and tyre positions come from the same layout as the steering guide. A raised chase view helps keep the nearest obstacle visible above the spoiler.

### Gate timing and impacts

The collision footprint is a 2.30 × 4.80 m rectangle aligned with the road coordinates for all three chassis. Each tick intersects the centre’s swept path with the obstacle’s longitudinal span expanded by half the car length. The two interpolated lateral positions bound the part of the path inside that span. A flag pair remembers any overlap until the rear clears it. That instant sets the gate split and commits one result. A miss adds two seconds. The finish uses the interpolated crossing of the car centre, consistent with the combat race.

A wall or tyre stack reacts once. Lateral overlap sets the speed lost, from 12% at a scrape up to 50% for a wall or 39% for tyres. The car receives a lateral impulse away from the impact. Struck obstacles tumble aside, or disappear immediately under reduced motion. The tumble is cosmetic. The physics model does not simulate loose tyres, deformation or a second impact with the debris.

### Best runs and rendering

Each `outruin3d.flags.v1.<route>.<car>` entry holds driving time, misses, adjusted gate splits and a trace. Only a strictly lower adjusted finish replaces it. The garage difficulty never changes a trial. Storage failures fall back to the current session. The loader checks the revision, course, chassis, timing order, position bounds and finish. Local records are player-owned and provide no anti-cheat guarantees.

The trace begins at the start line and records elapsed seconds and centimetre positions at 20 Hz, plus the exact finish time. At 4,096 samples it keeps alternate points and doubles the interval. Playback interpolates around the simulation clock, including stops. A penalty affects the comparison at a gate and leaves the replay clock untouched. The ghost stays outside the physical car list. It hides when the two centres are within 1.45 m, behind the camera or beyond 142 m ahead.

[The course renderer](../src/flag-view.js) applies GameTricks Labs 01, 14 and 15 to distance-based detail, layered contact shading and road furniture. Pennants reuse eight folded shapes, with a fixed pose at distance or under reduced motion. The ghost uses one simplified shell with wheels. WebGL first draws depth with colour writes disabled so the translucent pass shades only visible surfaces. The software renderer uses alternating pixels for transparency. The flag posts, obstacles and finish share road coordinates on both paths.

[The tests](../tests/flag-run.test.js) check front and rear clips, damage scaling, repeatability, trace bounds, malformed records, placement and split timing. The [analogue test driver](../tests/flag-driver.js) samples the line at 20 Hz. It cleared all 55 pairs across the three venues with each of the three cars, for 165 clean crossings and zero impacts. It reads the exact opening position. The result establishes reachability with that input sequence.

## Last Car Running

The [elimination race](../src/last-car.js) starts six unarmed cars eight metres apart at 35 m/s. The countdown holds them on the rolling grid. They share the 120 Hz [motion integrator](../src/race.js), GameTricks Labs 16 and 20 combined grip and load transfer, and the Lab 04 suspension response. The mode bypasses the combat driver, weapons, damage, supply stops and slalom gates.

### Closing the line

The route length divided by five sets the interval. All drivers choose inputs from the same pre-tick positions. After movement, contact resolution limits the trailing bumper’s advance without pushing the leading car forward. Flank contact separates the cars sideways. For each crossed timing line, interpolate its timestamp within the tick from the fraction `(line − oldDistance) / (newDistance − oldDistance)`.

Each line records each car once, including any early arrivals while the previous line remains open. With N active drivers, N−1 crossings close the line. Order crossings by the interpolated time, breaking exact ties by lower starting ID. Remove the driver outside those slots, even when the driver has stopped. Elimination ends that car’s influence on passing decisions, collisions, drafting and both views. The first of the last two drivers across the final line wins. The results margin measures how far the other car was from the line at the deciding instant.

Before qualification, a last-place player sees the deficit to the next driver. A player ahead of last sees the distance back to the trailing driver. The speed comparison is the player’s forward speed minus that rival’s speed. After crossing, the panel shows the player’s split until the cut closes. A later pass cannot revoke that split.

### Racing and rendering

Rival speeds are based on the selected chassis’s top speed. Each rival draws a seeded lane, pace offset and boost plan for each sector before the start. Rivals steer around nearby traffic and lose pace in bends. More than 18 m behind the leader, a rival can gain up to 4.2 m/s of extra target speed. The correction never edits distance. Tour, Rival and Redline change pace and burst length. A retry uses the same plans.

Within a wake a rival compares the gap with a 12 m reserve plus two seconds of positive closing speed. It checks both passing corridors against current positions and one second of relative longitudinal travel. If boxed in, it limits its target speed and withholds nitro. Only the player earns the draft refill described below.

A driver accelerating 5 to 40 m behind another car with less than 2.55 m of lateral offset earns 17% of a tank per second. Otherwise passive recovery is 1.3% per second. Starting a burst requires 10% and consumes 42% per second. Braking releases it. The first four successful crossings add 35%, 28% or 25% according to class.

The [gantries](../src/last-car-view.js) use the same distances as the timing code. Their seven-segment boards, approach markers, lighting strips and baked shadows are part of the streamed 96 m chunks. [The mirror](../src/view.js) shares Pursuit’s reflected camera and uses simplified weaponless meshes with contact shading within 150 m, adapting GameTricks Labs 01, 14, 15 and 23. The software renderer has its own small mirror depth buffer.

Winning centiseconds are stored under `outruin3d.last.v1.<route>.<car>.<class>`. Only a strictly faster win replaces a record. Browser storage failures leave a session best available.

### Verification

[The tests](../tests/last-car.test.js) check sub-tick ordering, 1,000 seeded final duels, exact ties, a stopped player, split locking, pack removal, contact, nitro, course markings and repeat runs. An [analogue driver](../tests/last-car-driver.js) samples at 20 Hz. Across three lane and boost strategies, each of the 27 selections produced a win.

The following Rival runs used simulated controller inputs in Chromium with WebGL. The clock advanced in 50 ms steps with intermediate draws skipped between captures. Each winning time appeared again after a garage reload.

| Route | Car | Eliminated in order | Winning time | Margin |
| --- | --- | --- | ---: | ---: |
| Cinder Pass | Jackal GT | Volt, Rook, Dusk, Fuse, Razor | 1:10.78 | 22.5 m |
| Breaker Bay | Mako XR | Volt, Rook, Dusk, Razor, Fuse | 1:16.63 | 54.4 m |
| Neon Divide | Rampart V8 | Rook, Volt, Fuse, Dusk, Razor | 1:42.85 | 40.3 m |

These runs establish reachability and repeatability. Physical controller feel and human difficulty still need playtesting.

## Switchback Drift

The [drift simulation](../src/drift.js) and Blackout Rally share a road builder that smoothly changes the slope of the centre line between straights. The same bend records place the start line, outer chevrons, release bars and exit strip in [96 m scenery chunks](../src/drift-view.js). The first bend starts at 216 m. Each scoring zone spans 120, 132 or 144 m followed by a 48 m exit. Gaps between the exit and following bend range from 66 to 102 m.

### Handling and scoring

At 120 Hz the [driving model](../src/race.js) applies the GameTricks Labs 16 and 20 friction limit and load transfer to each tyre. Above 10 m/s the handbrake brings the rear force budget down towards 24%. Steering against the remaining front grip rotates the body. A damped yaw rate lets the driver catch the slide by lifting or countersteering. All other modes retain the default rear factor of one.

For longitudinal position `s`, speed `v`, lateral velocity `vx` and road tangent `t`, world velocity in the ground plane is `(t*v + vx, v)`. Slip is the signed difference between the body heading `atan(t) + yaw` and the travel heading `atan2(t*v + vx, v)`. This is an assisted arcade model. The tyre forces and yaw response approximate a sliding car without simulating wheel lock or a complete drivetrain.

Only the portion of a tick inside the pink zone pays. Multiply signed slip by turn direction and reject anything outside 10–48° or below 18 m/s. Quality rises linearly from zero at 10° to one at 32° and falls to zero at 48°. Each qualifying metre earns `(3 + 10 × quality) × clamp(v / 47, 0.4, 1.38)`. Stopping cannot earn points. Exceeding 54° triggers a one-second spin and a speed loss.

| Class | Qualify | Link time | Exit centre | Max exit slip | Gold per bend |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tour | 12 m | 5.6 s | ±5.8 m | 10° | 2,200 |
| Rival | 18 m | 4.4 s | ±4.8 m | 8° | 3,800 |
| Redline | 24 m | 3.5 s | ±3.8 m | 6° | 5,300 |

The first bend starts at ×1. Each banked drift starts a new link timer. Qualifying before it expires locks in the next multiplier, capped at ×5. If time runs out, the current slide can still earn ×1. Missing a bend breaks the chain. Spinning, crossing the ±8.1 m edge or dropping below 12 m/s with points pending voids that bend and breaks the chain.

The car centre crossing the exit line commits the score exactly once. Interpolate its lateral position and check the class limits, sideways speed at most 4 m/s, forward speed at least 18 m/s and handbrake released. Round the multiplied slide score once and add 500 times the same multiplier for a clean exit. Bronze and Silver require 38% and 68% of the course Gold target. Only a higher finished score replaces `outruin3d.drift.v1.<route>.<car>.<class>`. Denied storage falls back to a session record.

### Rendering and verification

The shell, wheels and contact shading rotate with the body while the camera anticipates the road. The [view](../src/view.js) keeps the Lab 04 suspension and Labs 14 and 23 contact cues. A 28 m trail samples both rear tyre positions at least 0.82 m apart. A shared tread mesh stretches between samples. Reduced motion skips smoke. Filtered noise follows the slide and fades on pause.

The [Bun checks](../tests/drift.test.js) cover direction, speed, partial ticks, qualification, banking, off-road and spin recovery, exit bonuses, geometry on both detail settings, repeatability and all 27 selections. The [digital driver](../tests/drift-driver.js) holds the throttle, turns into each bend and pulls the handbrake for eleven 50 ms samples from the entry. It linked every bend for Gold on each selection. A throttle-only drive scored zero on every course.

A separate Chromium WebGL replay used ordinary simulated controls at 20 Hz, skipped intermediate draws and checked the best score after reload. It ran Rival on all three courses. These are reproducible input checks, with no measurement of human difficulty or physical gamepad feel.

| Course | Car | Chain | Clean | Points |
| --- | --- | ---: | ---: | ---: |
| Mesa Sweep | Jackal GT | 8 | 8 | 49,508 |
| Tideway | Mako XR | 10 | 6 | 60,415 |
| Afterglow | Rampart V8 | 12 | 12 | 75,469 |

## Police career

The [career ledger and stage rules](../src/career.js) sit on top of the weaponless [Pursuit simulation](../src/pursuit.js). Each file chooses three road environments independently of the suspect’s identity. Stages share the 120 Hz motion, radio, roadblock, civilian and escort code. They start with a fresh unit and clock. Each successful stage earns 2,000 points plus 100 per remaining second rounded up, on top of its objective and road points.

- **Trace** removes the suspect car from the road. The next scanner becomes the helicopter’s searchlight target. When the car centre crosses its plane, interpolate lateral position within that tick and allow 1.1 m for each half of the car. Each capture adds 500 points. The stage ends once the quota is reached or the remaining scanners cannot supply it.
- **Shadow** changes the tracker to a 150 m distance scale. The driver collects 8 to 14 seconds within the class-specific band, earning 1,000 points on completion. Too close builds exposure in real time. Returning to a safe distance clears 1.5 seconds of exposure per second. Passing the suspect or accumulating two seconds of exposure ends the attempt. The brake cue estimates the distance to lose closing speed plus 0.6 seconds for reaction.
- **Arrest** runs the classic catch and contact clocks with distinct suspect tactics. Switch makes extra direction changes. Kiloton takes an extra contact. Echo accelerates for three seconds in every nine. Mirage weaves more quickly. King Tide combines both manoeuvres. Only the final pull-over files the arrest.

### Fleet and rendering

| Unit | Base chassis | Top speed before turbo | Power | Grip | Armour | Bursts |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Jackal 01 | Jackal GT | 82 m/s | 11.5 | 1.16 | 100 | 3 |
| Mako Sprint | Mako XR | 88 m/s | 11 | 1.28 | 90 | 3 |
| Rampart Guard | Rampart V8 | 81 m/s | 13.5 | 1.10 | 145 | 3 |
| Jackal Vector | Jackal GT | 85 m/s | 12 | 1.23 | 110 | 4 |
| Mako Spectre | Mako XR | 92 m/s | 12 | 1.26 | 95 | 4 |
| Rampart Gold | Rampart V8 | 87 m/s | 14 | 1.18 | 150 | 4 |

The unit overrides its local chassis spec. Combined grip and load transfer use GameTricks Labs 16 and 20. The damage stages divide remaining armour by that unit’s capacity. [The equipment meshes](../src/career-view.js) use the same deformation and distance-based drawing as their patrol shells. The [casebook](../src/casebook.js) uses the CPU depth buffer and contact shadow mesh to render a still of each selected vehicle on demand. Its canvases need no extra WebGL contexts. Air One’s tapered light and a projected pool adapt Lab 17. Scanner posts and segmented approach lights share the same road geometry on WebGL and CPU.

### Saves and replay

The local key `outruin3d.pursuit.career.v1.<difficulty>` stores the selected unit and a contiguous list of up to 15 positive stage bests. Every three entries imply one arrest, one promotion and another available unit. The ledger validates access at launch, keeps the higher score on replay and retains session progress when storage is unavailable. The classic shift still uses `outruin3d.patrol.<difficulty>`.

[Career tests](../tests/career.test.js) exercise gate clearance, exposure, case access, armour, replays and malformed records. The [20 Hz test driver](../tests/career-driver.js) reads exact distances and supplies steering, throttle, brake and turbo. It repeats the stages with the most recent unlock and also drives each with the starter on every difficulty.

With Bun on the path and Chromium available as described under [Optional browser pass](#optional-browser-pass), replay a full Rival career from disk with the following command.

```sh
uv run --no-project --with playwright==1.62.0 python tests/career-replay.py
```

The [browser replay](../tests/career-replay.py) sends controls from a fresh profile, reloads between Trace and Shadow, deploys the final vehicle and checks the saved rank after another reload. It skips intermediate draws. The software and separate WebGL walkthroughs each finished all 15 stages with 158,250 points. These are scripted results. Physical controller feel and human difficulty remain unmeasured.

## Pursuit

[The patrol simulation](../src/pursuit.js) adapts the case files and timed catch/contact loop from [VANILLAJS Pursuit Lab](https://github.com/QSOLKCB/VANILLAJS/tree/b0aac97725e16e6797a2ff85a87ab716f3684cbd/demos/pursuit-lab). The upstream case identities, starting gaps, contact quotas, base speeds, seeded traffic idea, pass multiplier and turbo budget carry over. The source notices and changes are recorded in [NOTICE](../NOTICE).

The standard race and Pursuit both use the same 120 Hz steering rack, combined grip, attitude springs and road geometry. Patrol cars have taller gearing. A separate simulation branch bypasses weapon processing, grid AI, race finishes and loot. The depot rejects entry even during the countdown. The patrol HUD shows lateral positions in road coordinates and a projected chevron marks the suspect. A successful rear contact requires a closing gap that crosses 4.75 m from behind, lateral separation below 1.9 m and patrol speed above 25 m/s. The player’s sweep ends at the bumper before traffic and barrier scoring. The suspect must pull more than 9 m clear to rearm contact. If passed, it accelerates ahead before returning to its evasive line. At the last contact, both vehicles brake to a halt before the case summary.

| Class | Catch clock | Contact clock | Target speed adjustment | Traffic collision cost |
| --- | ---: | ---: | ---: | ---: |
| Tour | 85 s | 75 s | −4 m/s | 10 armour |
| Rival | 70 s | 60 s | 0 m/s | 12 armour |
| Redline | 62 s | 52 s | +1 m/s | 16 armour |

One point of armour is lost per accumulated second above 25 m/s on the loose shoulder. Up to 24 civilian cars and vans travel along four lanes. Each civilian can incur one penalty with 0.92 s of shared immunity. A civilian already behind at the start of a tick cannot charge armour. The suspect chooses an overtake by time to catch, brakes for occupied lanes and reserves room for a merging van. For the player, impacts affect speed, steering and armour. These interactions approximate an arcade chase without a rigid-body collision solver.

[Patrol equipment](../src/patrol.js) replaces the gun mounts with a push bar, checker markings and dual roof beacons. [The renderer](../src/render.js) projects two pools of light along the local road tangent and grades each case separately. The cases reuse the three road profiles with different scenery, lighting and traffic. Pine Ridge places GameTricks-style tree silhouettes on both shoulders. Stormfront adds rain streaks over wet bridge reflections. Reduced motion keeps the lights steady and omits rain streaks. The CPU path retains the cars, lights and terrain with simpler materials.

### Airwatch

The first roadblock sits 925 m into case one and moves 43 m farther out per case. Entering contact places the next one on the other side, at least 412 m ahead of the suspect and 560 m beyond the first. Sample up to five sites at 48 m intervals for a gentler approach. Move beyond any close group that lacks merging room. A 330 m warning survives radio interruptions on the HUD. The simulation interpolates lateral position when the nose crosses the barrier plane. The centre must be 1.2 m into the opening. One result per block awards 350 points or removes eight armour, multiplies speed by 0.58 and resets the pass chain. The model leaves a visible hole on impact.

Civilian cars merge into the outside lane. Processing the leaders first limits following speed as the lanes converge. The suspect takes the inside lane. Backup units follow the shoulders and do not collide or score hits. The first brakes beyond the roadblock. The relief unit arrives from behind, then halves the suspect’s normal weave, suppresses timed surges and takes 4 m/s off its cruising pace when within 32 m longitudinally during a forward chase. The existing breakaway still re-arms each contact.

On equal chainage, the car closer to the open side takes priority. After advancing all civilians, hold lateral movement if either neighbour is closer than 6.4 m longitudinally. Also yield across the path of a patrol car or suspect within 6.4 m plus 0.7 seconds of closing speed. The amber signal starts up to 32 m before the taper. Civilian movement continues through the rolling stop with scoring and damage disabled. [The seeded arrivals](../tests/merge-driver.js) check van separation, the patrol opening and time to clear on both sides.

The helicopter follows the local terrain and road tangent. Its gimbal blends between a sweep, the approaching opening and the suspect. WebGL depth-tests six translucent shells without writing depth and projects a soft cone onto the scene. The CPU rasteriser uses three shells and concentric patches aligned to the road grade. Walls can hide the shaft from the camera but do not cast shadows from the lamp. Reduced motion holds the rotors and beacon intensity steady and removes the idle sweep.

### Rear-view mirror and damage

The mirror applies the separate-camera idea from GameTricks Lab 11 to a second view of the same road. Its optical axis follows the reverse road tangent. Flipping just the right vector keeps a car on the driver's left on the left of the glass. WebGL reuses the mesh buffers and clears depth only in a scissored viewport. The software renderer writes a smaller colour and depth pass into the same canvas. The pass uses the current and previous two road sections, the existing 50 m traffic history and a simplified target out to 150 m. The amber arrow is a tracking aid and can point beyond the visible road. The chase camera lifts near contact.

[The civilian meshes](../src/patrol.js) retain lights, tyres and silhouettes at distance. Near the camera, the extra geometry includes two-tone panels, taxi checks, roof rails, door hardware, mirrors, grille bars, lamp clusters and wheel hubs. The detail cutoffs are 48 m ahead and 19 m in the mirror or on the CPU. Variant selection uses existing paint and lane values. A struck car slides away on the impact side visually, then returns to the traffic lane in the mirror. Collision and avoidance still use its lane.

Patrol armour loss and completed suspect contacts each map to four damage stages above the intact mesh. A mesh copy bends the corners and bumper, scuffs paint and extinguishes lamps. Shadows, the light bar and axle positions stay anchored. The same damage stage renders in the mirror. A civilian takes a single damage state on impact. Repairs and retries use the existing case state, so no second damage counter can drift.

[The pursuit tests](../tests/pursuit.test.js) cover weapons and depot exclusion, turbo edges, timeouts, overtakes, repeat contacts, failure, recovery, score rollback, geometry and five sequential stops. [The test driver](../tests/patrol-driver.js) reads exact simulation state and supplies ordinary analogue inputs at 20 Hz. It takes the outside lane in the heavy car on the final Redline approach. All nine chassis/class pairings finished the shift, totalling 45 case clears. These checks establish reachability with scripted controls.

## Depot design

- [The raid simulation](../src/raid.js) owns a separate 120 Hz clock and an independent player suit. Entering marks the opportunity used. Both the browser loop and race step guard the frozen race. A completed extraction applies the selected cases exactly once, then discards the raid. Defeat or forfeit returns without rewards. The race timer excludes the stop. Records use separate storage keys for races with any raid attempt.
- [The three halls](../src/depot.js) are 32 × 48, 36 × 54 and 40 × 60 metres. Each map shares its footprint and cover data with the renderer, collision tests, weapon rays, pickups and radar. The elevated service walkways are scenery. Gameplay is on one floor. Drivers seek a local firing position when they can see the player. Breaking sight breaks pursuit.
- [The driver rigs](../src/drivers.js) use 17 rigid 3D parts per character. The helmet, torso and gun use separate transforms. Each side has a shoulder, upper arm, forearm, glove, thigh, shin and boot. [The pose helpers](../src/armour.js) solve elbows and knees from the grip and ankle targets. Stride phase follows distance moved, and the attack warning locks the firing direction. Breathing, recoil, hit reactions and the fall blend into that pose. Damage uses a standing silhouette with a narrower head region and double head damage. Individual mesh triangles do not determine hits.
- [The armoury](../src/arsenal.js) uses GameTricks Lab 11’s second camera and fresh depth buffer. The sight stays on the centre ray while aiming. Walk sway, recoil, draw time, magazine movement and the shotgun pump are procedural. Each gun keeps its own ammunition. Swapping cancels the unfinished reload and preserves any longer firing cooldown.
- A ray stops at the nearest wall, column, floor or ceiling. The carbine and SMG hit the first driver. Each of the nine scattergun rays resolves separately, with reduced spread when aiming. The rail rifle hits every driver along one ray before cover. The tracers and sparks are visual feedback for these instantaneous shots.
- [The depot renderer](../src/depot-view.js) uses the same mesh data in WebGL and software. It skips a driver behind cover only when one full-height blocker hides every corner of its footprint, with extra clearance for articulated parts. An active warning beam still renders. WebGL adds bevel highlights, procedural floor reflections and light pools. The software path simplifies architectural details. Both paths use the same movement and combat simulation.
- [On-foot input](../src/raid-input.js) supports relative mouse motion, drag fallback, touch, keyboard and a standard gamepad. Pointer capture consumes the initiating click. Leaving pointer lock pauses an active raid. Buttons held when changing modes must be released before their new actions can engage.

### Depot walls and bay numbers

| [After PR #25](https://github.com/QSOLKCB/Outruin3D/commit/234a50c8e92c96675fd3b6952d25fdf636eb1533) | With depth writes restored |
| --- | --- |
| ![Back faces and floor strips visible through the Grid Zero walls](depot/grid-zero-before.webp) | ![Solid walls with bays 03 and 02 facing the player](depot/grid-zero-after.webp) |

In **Neon Divide → Raid & Race**, face bay 03 from the entrance. The cyan strip should follow the base of the wall. Walk around the wall and check that the opposite face also reads 03. The two faces already carry correctly oriented digits. With depth writes disabled, the back panel could paint over the nearer one.

[The renderer](../src/render.js) now caches the length of the leading floor shadow when uploading a mesh. Only that range draws with depth writes disabled. The column, trim and numbers share the same buffer and draw with depth writes enabled. This adds one draw per visible mixed mesh, including Flag Run barriers and tyre stacks. Standalone contact shadows still take one draw.

Run `bun test tests/depth.test.js` to check the WebGL draw ranges and depth state, then read both faces of all 51 columns with the software rasteriser. The images above show a separate replay of the game's WebGL commands on Mesa llvmpipe, without the HUD. Both use Grid Zero at time zero, position (0, 2) in the XZ plane, yaw 0.16 radians, zero pitch, the Breach 6 (key 2) and a 1200 × 604 render target.

## Procedural sound and defeat timing

[Demolab DML-005A](https://github.com/QSOLKCB/Demolab/tree/d1db26473f953745024c49f098131c06ad2ef9f0) supplies the same Rust renderer as the offline studio. The [vendor payload](../vendor/demolab.js) contains the unmodified module as gzip and Base64 so classic scripts can open from disk. The [extractor](../tools/vendor_demolab.py) checks the uncompressed SHA-256 before writing. Run `uv run --no-project python tools/vendor_demolab.py /path/to/Demolab` with that revision checked out locally. See [upstream credits](../vendor/NOTICE).

**Soundcheck.** In Controls or pause, choose one of nine tracks, 39 effects, three falls, 41 spoken lines and three driving previews. Individual patches, voices and tracker parts export the same `demolab.v1` recipes passed into the renderer. Load a JSON file into the studio, or run `demolab check FILE`, `demolab plan FILE` and `demolab render FILE --out TAKE` with a new output directory. Each music part is a separate recipe. The game adds the live gains, playback speed and siren sweep after rendering. The three driving previews use the game mix. Their **Motor JSON** export approximates one layer for a newer Demolab studio.

**Rendering.** [The adapter](../src/synth.js) starts two local worker queues on demand, one for long tracker jobs and one for short cues. A worker receives the compressed engine once and renders one job at a time. If worker creation fails the same engine runs locally between tasks, which can stall a frame. A failed audio render leaves the simulation and captions running. The bridge copies the 48 kHz stereo output before the next command can grow or reuse WebAssembly memory. It rejects silent or clipped renders. The game retains one pair of score buffers at a time, at most 22.6 MB of Float32 PCM. The short cues use another 31.27 MB if all have been played. An eight-second drive renders 3.072 MB of stereo PCM on demand outside the cache. Those figures exclude worker memory and Web Audio overhead.

**Tracker.** [The charts](../src/score.js) define original 16-point wavetables, percussion, riffs, bass rhythms, linked patterns and order transpositions. Both parts start at the same audio clock time and offset. Sixteenths use the absolute frame boundary `floor(row × 720000 / BPM)`. Slower charts use 12 bars and faster charts use 16 to stay within the studio’s 30 second limit. Each mode derives the Drive gain from live simulation values. The Drive envelope advances each tick with 65 ms attack, an 18-tick hold and 370 ms release. The mixer smooths that gain over a 55 ms time constant. The music clock runs independently of rendering. After pause, the mixer seeks from the current road or depot clock.

**Between the Revs.** The [audio controls](../src/revs.js) advance after each 120 Hz step, including while muted. The mixer schedules the latest state once per paint. The engine beds share a start time, initial phase and 4 to 1 rate relationship. The bridge uses the same inlet function as terrain. Two delayed motor returns pass through the engine bus. [The R006 report](O3D-R006.md) covers the measured transitions, source and ZIP replay tolerance, isolated impulse probes and the optional external studio check.

**Noise Foundry.** [The bank](../src/bank.js) combines presets with custom sweeps, pulse rates and envelopes. Idle and power patches use throttle 0 and 75. The latter has four times the firing rate, so the two loops run at rates in a 4 to 1 ratio as their gains crossfade. Tyre slip and air speed control the road noise. Engine, wind, rotor and horn beds have integer cycle counts. The siren bends the read position through one full sine cycle per loop, with matching position and rate at the seam. Planar distance controls the transition from a three-second wail to a half-second yelp inside 150 m of a suspect in contact. A raid emits alternate boot strikes every 1.85 m actually travelled.

**Voice Factory.** [The cast and pronunciation table](../src/radio.js) turn the [caption script](../src/radio-lines.js) into 22 shift calls, six extra career lines and 13 rally notes. The police channel has a 2.5 s slot, including priority interruptions. The rally channel has two seconds. Only the current call can play, and it seeks past elapsed simulation time after a pause or a late render. A transmission lowers the music, engine, siren and rotor. A lethal depot hit triggers one fall per driver. Each profile’s 0.896 s cry follows the 0.9 s visual fall. The rig uses 13 deterministic breakup phases. Credited rival wrecks use the same voices by chassis and a reversible breakup during reboot. Reduced motion skips the geometry changes.

**Playback.** [The mixer](../src/audio.js) starts on user input. Six buses feed the master gain and a compressor. A session counter invalidates pending one-shots and previews when the player mutes, leaves a mode or pauses. Effects arriving over 240 ms late are dropped. The simulation never waits for a buffer or shares random state with the renderer. Browser resampling, output latency and device playback can differ.

## Runtime

- [race.js](../src/race.js) runs at 120 Hz independently of rendering. Each race has a seeded grid, lane choices and supply layout. The browser caps catch-up at 250 ms after a stall. Severe rendering stalls can slow wall-clock play.
- Projectiles use swept longitudinal segments and lateral separation at the crossing. An enemy round commits to a trajectory when fired. Seekers can steer laterally. The cooldowns, heat, shield and recovery timers use simulation time.
- [road.js](../src/road.js) constructs only the neighbourhood around the camera. [render.js](../src/render.js) releases retired road chunks on eviction and expires other static buffers after 90 unused passes. The renderer reduces pixel resolution if the race runs slowly.
- [software.js](../src/software.js) clips triangles at the near plane and rasterises them into a reciprocal-depth buffer with fewer distant chunks. It shares the same race code and geometry. The HUD and sparks use a separate transparent canvas on both paths.
- [Soundcheck](../src/soundcheck.js) uses the gameplay mixer for previews and exports local JSON files. Playback and export work offline.
- [game.js](../src/game.js) handles input, pause, route selection and local records. A lost window focus pauses an active race. Gameplay uses relative source paths and classic scripts so a checkout works from disk.

## Verification

From the repository root, run `bun test` with Bun 1.3.6. The GitHub Actions workflow runs these tests. No package installation is needed.

The deterministic tests exercise the countdown, shoulder recovery, combined grip, weapon envelopes, cooling, hit and miss cases, wreck recovery, supplies, interpolated finishes, mesh data, 1,000 seeded handling cases and every vehicle on every route. Repeat runs of the Jackal GT check identical completion time, rank, disables and wrecks. The scripted racing line is in [the test file](../tests/race.test.js). The [depot suite](../tests/raid.test.js) tests steering, spawn and case access, cover, committed shots, ammunition, extraction and failure. A scripted walk uses perfect aim at visible targets and clears all three live encounters. This checks that each layout can be completed with every case and does not measure human difficulty.

The [Signal Shift tests](../tests/signal.test.js) compare repeated stereo buffers, check levels and siren range, exercise multi-pellet and penetrating defeats, and verify mesh breakup, traffic deflection and damage stages. The browser checks also cover the mix controls and mirror layout.

The [Airwatch tests](../tests/airwatch.test.js) cover both openings, barrier damage, retry state, backup behaviour, repeated radio sequences, 1,000 searchlight poses, voice buffers and mixer pause and mute. The [browser checks](../tests/browser.py) include captions and a saved radio level.

The [armoury suite](../tests/armoury.test.js) checks reloads and ammunition, switching during cooldown, scatter patterns, penetration and cover, animated joint transforms, geometry in both detail levels and the gap between neighbouring obstacles.

The [audio browser check](../tests/audio_browser.py) exercises real Web Audio and workers with sound enabled. It checks cold preview cancellation, a speech export, both tracker exports, sample rates, synchronised starts, Pursuit radio, mute and resume.

### Release checks

[The static checks](../tests/release.test.js) fail on duplicate HUD IDs, missing local scripts, broken labels or SVG references, and a Demolab payload that differs from its pinned digest. Each scoring mode owns its meters. For example, Drift uses `driftBar` while Relay uses `linkBar`. The two timers have different qualification and reset rules.

[The release browser pass](../tests/release_browser.py) checks the garage with saved times, all nine driving and raid HUDs, and pause actions at 25 viewport sizes. It then denies browser storage, navigates the pause actions with a simulated standard controller, opens the ten guide entries, runs a complete five-case patrol and finishes a combat race. The pilot reads the current state and drives through the gamepad interface. Only drawing is skipped during the fast replay. Best times for road races retain their existing seconds format, and the newer time trials retain their own record formats.

[The package builder](../tools/package.py) follows local HTML asset references and includes the licence, both notices and a short play guide. It fixes timestamps, permissions and member order, and prints a SHA-256 checksum. Repeat with the same checkout, Python and zlib versions to compare two archives. To test the actual packaged game, extract the archive and pass the absolute file URL of its `Outruin3D/index.html` to the release, audio and main browser checks. Keep the source archive with the corresponding commit available for developers.

### Optional browser pass

The browser tests use Playwright 1.62.0 and Chromium. Set `CHROMIUM` to an installed executable or use the Playwright browser cache. The first command tests the file URL. The second accepts a server already serving the checkout’s parent directory.

```sh
uv run --no-project --with playwright==1.62.0 python tests/browser.py
uv run --no-project --with playwright==1.62.0 python tests/browser.py http://127.0.0.1:8000/Outruin3D/
uv run --no-project --with playwright==1.62.0 python tests/audio_browser.py
uv run --no-project --with playwright==1.62.0 python tests/release_browser.py
uv run --no-project --with playwright==1.62.0 python tests/garage_browser.py
```

On 26 December 2026, headless Chromium 151.0.7922.34 passed both paths. The checks use a controlled animation clock, Chromium’s software WebGL implementation for the keyboard pass and disabled WebGL for the touch and full-race pass. Both paths exercised route and vehicle selection, controls, pause, camera switching, restart and return to menu. Both also exercised a pre-race forfeit and a successful extraction through the player controls, including simultaneous left Ctrl aiming, movement and fire, switching through all four weapons, reloading and transfer of armour to the grid. The WebGL pass checked that a real mouse capture click leaves the magazine full, tested wheel selection, and launched a seeker during a held mouse burst. Both paths checked class selection and all four vehicle weapon slots. The software pass also exercised simultaneous touch inputs, the Swap button, the mid-race stop and return, simulated gamepad buttons, a complete Cinder Pass race, next route and separate best times after changing difficulty and reloading.

| Browser test | Finish | Rank | Rivals disabled | Supplies | Wrecks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Local subdirectory | 1:19.55 | 3 / 6 | 10 | 10 | 3 |
| File URL | 1:19.55 | 3 / 6 | 10 | 10 | 3 |

These software runs used touch auto-throttle and held guns, seeker and boost. They cleared two of eight Rival gates. These are simulation times with the test inputs. Performance on a physical phone, a hardware gamepad and a native desktop GPU remains unmeasured.

On 27 December 2026 the local subdirectory pass also checked Blackout Rally on WebGL and software rendering. Both exercised a muted caption, low and high beams, pause, restart and the return to the garage. A separate file-URL run replayed 20 Hz gamepad inputs on all three Rival stages, skipping intermediate renders between captures. After each finish the garage showed the saved time on reload.

| Stage | Car | Time | Rail strikes |
| --- | --- | ---: | ---: |
| Ember Gorge | Jackal GT | 0:59.98 | 0 |
| Pinefall | Mako XR | 1:09.95 | 0 |
| Frostline | Rampart V8 | 1:19.73 | 0 |

A separate WebGL walkthrough played a full Rival shift with the Jackal GT using the scripted driver's gamepad inputs. A controlled animation clock advanced the simulation at 50 ms per input. Intermediate renders were skipped between captures. All five case summaries appeared in sequence, the shift scored 80,600 points and the garage displayed the best score. The walkthrough checks input plumbing, visuals and progression. It does not benchmark frame rate.

## Project lineage

- [Outruin at c9a0839](https://github.com/QSOLKCB/Outruin/tree/c9a0839fa1f8329f3eee4c7fd8637ae78cbad8c7) informed the travelling fire, roadside supplies, forgiving recovery and optional detours for resources.
- [Circuit Overdrive at d30154e](https://github.com/QSOLKCB/Circuit-Overdrive/tree/d30154efc285318a9ffa781d7dbc0e33df83d21e) informed the six-car start, touring steering response, speed-sensitive chase cameras and sprint format.
- [PhaseOne at 086cd79](https://github.com/QSOLKCB/PhaseOne/tree/086cd79fdd8edb4e53c0e4ebda68ce5695a30b4d) informed committed attack warnings and mouse capture.
- [BlackSector at 4914276](https://github.com/QSOLKCB/BlackSector/tree/4914276742188da1e317b0b99a84ef904a3e0461) informed the role-based encounters, supply collection and extraction loop.
- The routes, time trials, vehicles and sound effects are original to this project. Screenshots were captured from the running game.
