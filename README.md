# Outruin 3D v2.0.0 — THE RACING LINE

[![Outruin 3D · The Racing Line. Play in your browser.](docs/racing-line.svg)](https://qsolkcb.github.io/Outruin3D/)

[![Release v2.0.0](docs/release.svg)](https://github.com/QSOLKCB/Outruin3D/releases/tag/v2.0.0)
[![Outruin 3D CI on main](https://github.com/QSOLKCB/Outruin3D/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/QSOLKCB/Outruin3D/actions/workflows/test.yml?query=branch%3Amain)
[![Offline ZIP · 508.6 KiB](docs/offline.svg)](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/Outruin3D-Offline-v2.0.0.zip)
[![Simulation · 120 Hz](docs/simulation.svg)](#development)
[![Apache 2.0 licence](docs/licence.svg)](LICENSE)

**[Play in your browser](https://qsolkcb.github.io/Outruin3D/)** · **[Download v2.0.0](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/Outruin3D-Offline-v2.0.0.zip)** · [Verify the ZIP](#release-downloads) · [First drive](GETTING_STARTED.md) · [Release notes](https://github.com/QSOLKCB/Outruin3D/releases/tag/v2.0.0) · [Roadmap](ROADMAP.md)

Race five armed rivals through Cinder Pass, pull over for a supply raid or take the night shift on highway patrol. Outruin 3D is a single-player arcade racer from QSOL-IMC. Every mode runs offline.

| [Cinder Pass · Jackal GT](#first-run) | [Neon Divide · Rampart V8](#the-drivers-seat) |
| --- | --- |
| [![The orange Jackal fires its twin guns between the red cliffs of Cinder Pass](docs/v2/cinder-pass.webp)](docs/v2/cinder-pass.webp) | [![The Rampart cockpit at 188 km/h with the city ahead and rivals in the mirror](docs/v2/neon-cockpit.webp)](docs/v2/neon-cockpit.webp) |

**Try The Racing Line.** Select the **Jackal GT** and **Cinder Pass**, then press **T** for Mesa Slalom. Drive it once on Classic and again with **H → Handling → Dynamic**. How much clearance do you have at the 17th pair of flags? On the [same recorded inputs](docs/O3D-R003.md), the Jackal finished 0.096 seconds sooner on Dynamic but cleared that pair by just 11.3 cm.

| [Pursuit · Sunset Causeway](#pursuit) | [Supply raid · Grid Zero](#supply-raids) |
| --- | --- |
| [![A patrol Jackal closes on Phantom Runner with Air One above the causeway](docs/v2/sunset-causeway.webp)](docs/v2/sunset-causeway.webp) | [![The Kite 36 fires past a supply case towards the numbered steel cover in Grid Zero](docs/v2/grid-zero.webp)](docs/v2/grid-zero.webp) |

## Release downloads

| [v2.0.0 · THE RACING LINE](https://github.com/QSOLKCB/Outruin3D/releases/tag/v2.0.0) | Size | What to do |
| --- | ---: | --- |
| [Outruin3D-Offline-v2.0.0.zip](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/Outruin3D-Offline-v2.0.0.zip) | 520,784 bytes | Extract the entire folder and open `Outruin3D/index.html`. |
| [ASSETS.json](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/ASSETS.json) | 2,318 bytes | Check the build revision, archive hash and list of 54 files. |
| [SHA256SUMS](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/SHA256SUMS) | 173 bytes | Save alongside the ZIP and manifest using the original filenames. |

On Linux, run the following in the download folder. Both files should report `OK`.

```sh
sha256sum -c SHA256SUMS
```

The playable ZIP extracts to 975,783 bytes. Its SHA-256 is `6f253be233f7ad1ed82efa3a08342075387764e2919715bcbb2c962ad13544e7`. GitHub’s source archives include development files and have different hashes.

[Offline play and saves](#offline) · [What changed](RELEASE_NOTES-v2.0.0.md) · [Qualification report](docs/O3D-R012.md) · [Earlier release · v1.0.0](https://github.com/QSOLKCB/Outruin3D/releases/tag/v1.0.0)

## Choose your drive

Outruin 3D brings the armed highways of [Outruin](https://github.com/QSOLKCB/Outruin) and the six-car racing of [Circuit Overdrive](https://github.com/QSOLKCB/Circuit-Overdrive) together across Cinder Pass, Breaker Bay and Neon Divide.

- **[Combat racing](#first-run)** — First across wins. Slipstream for nitro, fire your [weapons](#vehicle-weapons) or pause the race for a [supply raid](#supply-raids) at one of three depots. After a wreck, your crew gets you moving with fresh armour and a short shield.
- **[Pursuit](#pursuit)** — Take on five highway chases or start a [police career](#police-career). Trace, shadow and arrest five suspects across 15 stages to unlock five patrol vehicles.
- **Race the clock** — Chase your ghost in [Flag Run](#flag-run), protect fragile cargo in [Midnight Courier](#midnight-courier) or follow your co-driver through fog in [Blackout Rally](#blackout-rally).
- **Convoys, elimination and drift** — Draft through a convoy in [Slipstream Relay](#slipstream-relay), survive five cuts in [Last Car Running](#last-car-running) or link slides through 30 bends in [Switchback Drift](#switchback-drift).

The game uses driving and lighting techniques from [GameTricks](https://github.com/QSOLKCB/GameTricks). [Demolab](https://github.com/QSOLKCB/Demolab) synthesises nine adaptive [scores](#signal-shift), sound effects and 41 captioned voice lines in your browser.

[Controls](#controls) · [Handling](#try-dynamic-handling) · [Camera views](#the-drivers-seat) · [Agent Test Track](#development) · [Under the bonnet](docs/ENGINEERING.md)

**New driver?** Open **Controls** with **H** and choose a mode in the guide. On larger screens, hover over a race or focus its button to see the objective in the garage. Pause with **P** or **Esc** for the current mode’s guide, camera and mixer. On a standard gamepad, use **Start** to pause, **D-pad left/right** to move between actions and **A** to confirm.

## The Garage

Choose a car with **↑ / ↓**, then press **J** or tap the **Garage** icon. Drag across the car or use **← / →** to turn it. Try **Cabin** for a roof-off look at the instruments and seats, or **Combat kit** to see the car with its weapons fitted.

![A Lagoon Mako XR with pearl finish, ice stripes, rally wheels and the combat kit in the Garage](docs/v2/mako-garage.webp)

Mix paint, finish, stripe and wheel design for 648 combinations across the three cars. **Apply** keeps the look for that car. **Reset** previews the factory setup. **Esc** or the close button discards unapplied edits. If storage is blocked, applied choices last for the session. Handling, weapons, records, ghosts and police liveries stay independent. [See all three cars and the software renderer](docs/O3D-R007.md).

On a standard gamepad, tilt the **right stick right** from centre to open the Garage. Use the **D-pad** to move between controls, **A** to select, **LB / RB** to turn the car and **B** to close.

## Last Car Running

**Press L** in the garage, select **Last Car Running** or press **View / Back** on a gamepad. Pick any route, car and class. You start sixth in a rolling field. All six cars are unarmed. You have five checkpoints to get down to one survivor.

![The Jackal GT is 7.3 metres behind Volt with 33 metres left to the first cut at Cinder Pass.](docs/last-car.webp)

**Watch the lower left.** When you’re last, the red **To safety** panel names the car to beat and shows how many metres you need to gain. A chevron marks that driver ahead. Once you pass, the green **Cushion** shows your lead over last place. The signed speed tells you whether you’re gaining or losing ground against the named driver. Check the mirror before moving across.

**Race the line.** The top right shows the distance to the next gantry. The first board reads **6 → 5**. The instant five cars cross, the remaining driver drops out. A driver who has already crossed is safe for that cut, even if someone passes them just beyond the line. The fifth gantry is a head-to-head finish.

**Save some nitro.** Start with half a tank. Accelerate in a rival’s wake to recharge faster, then pull clear and use **Shift**, **pad X** or **Boost**. Each of the first four crossings gives you another 35% on Tour, 28% on Rival or 25% on Redline, up to a full tank. Bumper contact can ruin a pass. There are no weapons, supply stops or armour repairs.

**Watch the closing speed.** A rival in your mirror can sit in the draft while the gap opens. When it starts gaining, watch for a move to either side. A blocked passing lane can make it back off or try the other side.

| Route | Distance between lines | Final duel ends at |
| --- | ---: | ---: |
| Cinder Pass | 960 m | 4.8 km |
| Breaker Bay | 1,120 m | 5.6 km |
| Neon Divide | 1,280 m | 6.4 km |

![The Rampart V8 is fourth at Neon Divide with two rivals in its rear-view mirror.](docs/elimination.webp)

The results list each elimination, the closing margin and your finishing place. **Only wins** set a fastest time. Records are separate for every route, car and class. Retry straight from the results to challenge the same field.

## Switchback Drift

**Press X** in the garage, select **Switchback Drift** or squeeze **RT** on a gamepad. Choose a car, route and class first. This is a solo score run. Each bend pays once, so you can concentrate on carrying speed and linking turns.

![Jackal GT sliding through Mesa Sweep with the fifth bend at ×5 and a live slip angle of 35 degrees.](docs/drift.webp)

**Try the first right at Mesa Sweep.** Hold W. At the pink line, hold D and Shift together for about half a second. Release D and Shift together, keep the throttle down and watch the back end come round. For a left turn, use A. Space also works as the handbrake. On a pad, steer and pull **X**. On touch, hold a steering arrow and **Drift** together while the car accelerates automatically.

| Garage route | Course | Distance | Bends |
| --- | --- | ---: | ---: |
| Cinder Pass | Mesa Sweep | 2.466 km | 8 |
| Breaker Bay | Tideway | 2.868 km | 10 |
| Neon Divide | Afterglow | 3.222 km | 12 |

- **Pink edges** mark the scoring zone. Point the nose into the bend and slide at 10–48° above roughly 65 km/h. Each metre earns more at speed and the sweet spot is **32°**. The lower-left dial shows your angle, qualifying distance and points at stake.
- **Amber bars** end the scoring zone. Release the handbrake and unwind the steering. You have 48 m to settle the car.
- **Mint strip** banks the drift. Cross near the centre with little sideways movement, the handbrake off and enough speed for a **500-point clean exit**. A wide exit inside the road still banks slide points.
- **Link meter** counts down to the next qualifying drift. The multiplier grows to **×5** and applies to both the slide and the bonus. A missed bend or expired meter breaks the chain. A spin, leaving the road or slowing below 43 km/h during a scoring drift also costs that bend. Banked points are safe.

Tour asks for 12 m of sliding and gives you 5.6 seconds to link. Rival asks for 18 m in 4.4 seconds and Redline asks for 24 m in 3.5 seconds. Each step tightens the exit. The finish board shows slide points, clean exits, longest chain, spins and medal. Best scores are separate for every course, car and class.

![Rampart V8 linking the seventh bend in Afterglow on the Neon Divide course.](docs/afterglow.webp)

## Police career

**Press K**, click **Police career** or press **L3** in the garage. A stolen toll tag leads from a freight road to a network of cloned registrations. Work five wanted files across 15 stages, from Constable to Superintendent. For the original five-case arcade shift, [Pursuit](#pursuit) still starts with **V**.

![The casebook shows Mirage, her purple Mako and the newly issued Jackal Vector](docs/career.webp)

1. **Trace.** Follow Air One’s beam. Keep your blue marker in the green window as the whole car passes through each cyan scanner. The spare count tells you how many more you can miss. At **Must scan**, you need every remaining gate.
2. **Shadow.** The gauge now shows distance. Stay in the band to record evidence. Brake before the near edge. Two seconds of exposure or an overtake blows your cover. Backing off reduces the exposure percentage. You keep the seconds already recorded during that attempt.
3. **Arrest.** Close to 150 m to start the contact clock. Bump the rear of the car, then let the gap grow past 9 m before another hit. Watch the sprint cue on Echo and King Tide. When backup gets alongside, their bursts of extra cruising speed stop.

| Trace · Neon Harbour | Shadow · Pine Ridge |
| --- | --- |
| ![The Rampart Guard approaching a cyan scanner under a helicopter searchlight](docs/career-trace.webp) | ![The Jackal tracking Switch in the safe distance band](docs/career-shadow.webp) |

| Wanted | Vehicle | Watch for | Unlock after arrest |
| --- | --- | --- | --- |
| Nia “Switch” Vale | Pink Mako XR | Late lane changes | Mako Sprint |
| Otis “Kiloton” Crane | Orange Rampart V8 | Reinforced rear | Rampart Guard |
| Iris “Echo” Kade | Green Jackal GT | Speed bursts | Jackal Vector |
| Remy “Mirage” Sol | Purple Mako XR | Rapid weaving | Mako Spectre |
| Axel “King Tide” Voss | Yellow Rampart V8 | Weaving and speed bursts | Rampart Gold |

![The Mako Spectre closes on King Tide in the rain on Stormfront](docs/career-arrest.webp)

**Choose your unit.** Start with the Jackal 01. Preview any car with the arrows. The patrol builds trade top speed, acceleration, grip, armour and turbo capacity. Try the 145-armour Rampart Guard in heavy traffic or save the Mako Spectre’s fourth burst for a breakaway. Each arrest promotes you and unlocks the next car, including the Rampart Gold for replays.

**Keep your evidence.** Each stage starts with full armour and turbo. The casebook saves completed stages and your best score on each. Your total is the sum of those best scores. A failed or abandoned stage leaves earlier evidence intact. Tour, Rival and Redline have separate careers. With browser storage disabled, progress lasts for the current page session.

| Shadow difficulty | Recording distance |
| --- | --- |
| Tour | 24–116 m |
| Rival | 28–100 m |
| Redline | 32–89 m |

## Blackout Rally

Select a route, car and difficulty in the garage. **Press B**, click **Blackout Rally** or click the right stick on a standard gamepad. You have the road to yourself. Beat the clock on a downhill night stage with no weapons, nitro or pit stops.

![The co-driver calls a hard left in fog as the Rampart approaches a chevron on Frostline](docs/v2/frostline.webp)

| Garage route | Stage | Length | Bends | Fog banks | Gold on Rival |
| --- | --- | ---: | ---: | ---: | ---: |
| Cinder Pass | Ember Gorge | 2,988 m | 9 | 2 | 1:07.00 |
| Breaker Bay | Pinefall | 3,408 m | 11 | 4 | 1:17.00 |
| Neon Divide | Frostline | 3,756 m | 13 | 5 | 1:27.00 |

**Listen for the corner.** “Fog. Hard left.” means a tight left under poor visibility. The arrow shows which way to steer. The distance counts down to the apex. Use the suggested speed as a starting point and brake early when the card turns red. Look for one, two or three bars above the advance board for easy, medium and hard bends. The smaller chevrons trace the outside edge. All calls stay captioned with sound off.

**Read the light.** Tap **Space**, gamepad **X** or **Lights** on touch. High beam picks up distant signs. When the mist gauge warns **Dip lights**, switch back to the warmer low beam to cut glare.

In **After Dark** you can see mist gathering down the road before it reaches the car. Look for the reflected arrows and the pairs of white and red posts along the rails. These views show the same approach on Ember Gorge.

| Dipped beam | High beam |
| --- | --- |
| ![Warm light across the shoulders before the right bend](docs/after-dark/webgl-dip.webp) | ![Cool light showing the bank ahead on the same approach](docs/after-dark/webgl-glare.webp) |

| Ember Gorge · high beam | Frostline · low beam |
| --- | --- |
| ![High beams illuminate the canyon road and the first right turn](docs/rally-gorge.webp) | ![The Rampart V8 approaches a hard left on the snowy ridge in fog](docs/rally-frost.webp) |

Two splits show your progress. Each rail strike adds **2 seconds** and scrubs speed. Running wide on the loose shoulder above 12 m/s adds **0.85 seconds per second**. The final time includes both penalties. Tour gives you nine seconds more than Rival and lighter fog. Redline cuts six seconds and brings the thickest fog. Finish within 12% of Gold for Silver or 27% for Bronze. Each stage, car and difficulty has its own personal best.

## Slipstream Relay

Choose a route, car and difficulty. **Press R**, select **Slipstream Relay** or squeeze **LT** on a standard gamepad. You start at speed behind a convoy with an empty boost tank. Get your rear bumper clear of the leader before the convoy reaches the finish. Your clock shows how long you have left.

![The Jackal GT charging in a slipstream after its fifth clean pass at Cinder Pass](docs/relay.webp)

1. **Follow the blue arrows.** Accelerate behind the marked car. The wake turns mint when you line up. The top display shows the gap and how much of a tank you earn per second. You charge faster close to the centre and nearer the car.
2. **Pull out before boosting.** Amber warns that you’re closing fast. Steer clear of the bumper, then hold **Shift**, gamepad **X** or the touch **Boost** button. You need at least **20%** to start. Release to save charge. Drafting is the only way to refill.
3. **Aim for the purple marker.** It shows the following car. The wake switches over as soon as you clear the current one. Complete the next clean pass before the chain bar empties to increase your bonus.

| Pull out at Breaker Bay | Chain passes on Neon Divide |
| --- | --- |
| ![The Mako XR spends earned boost beside the amber wake on the bridge](docs/relay-boost.webp) | ![The Rampart V8 builds an eight-car chain in the neon district](docs/relay-chain.webp) |

**Start on Cinder Pass with Tour** for a ten-car convoy and ten seconds between passes. Breaker Bay has 12 cars and Neon Divide has 14. Rival cuts the chain window to eight seconds and Redline to six. The faster classes also give the convoy more pace and room between cars.

Each clean pass pays 100 points more than the last, up to 500 per car. A collision with a car or guardrail breaks the chain. Touching a car forfeits its clean-pass points. Each car scores once, even if it gets back ahead of you. Clearing the convoy adds ten points per spare second and saves your best winning score for that route, car and difficulty. There are no weapons, pickups, raid stops or passive refills.

## Midnight Courier

Pick your route, car and difficulty. Press **N**, select **Midnight Courier** or press **B** on a standard gamepad. You leave the garage with three fragile cases strapped to the roof. Each customer has a separate deadline. The clock starts at GO and resets as soon as you unload.

![A Mako XR carrying wafer packs to Flux Tower under the lights of Neon Divide](docs/v2/neon-delivery.webp)

| Route | Cargo | Delivery order |
| --- | --- | --- |
| Cinder Pass | Glass optics | Ember Yard → West Quarry → Summit Lab |
| Breaker Bay | Crystal cells | Pier Seven → Beacon Row → Tide Station |
| Neon Divide | Wafer packs | Flux Tower → Switchyard → Arcade Labs |

**Make the drop.** Line up the white car with the turquoise part of the guide. Brake when the prompt turns amber. Keep the car in the glowing lane at **60 km/h or slower for 0.6 seconds** before the orange exit stripe. You can stop inside the bay. On touch, hold Brake on approach. Auto-throttle eases off while the handoff bar fills.

![The Jackal GT approaches Ember Yard in the illuminated right lane](docs/courier-bay.webp)

**Protect the remaining cases.** Give slower traffic room and turn in smoothly. Impacts, fast driving on the loose shoulder and sustained hard cornering cost cargo condition. The thin gauge shows lateral load. Ease off when it turns amber. The cases share one condition meter for the whole shift. No weapons, pickups, nitro or raids are available.

**Watch the amber tail light.** It marks the side a civilian intends to move towards. Traffic signals before moving to the centre near a delivery and again before returning to its lane. A driver may wait for you to pass. Check the gap before committing to the bay.

**Beat your score.** Each drop earns points for cargo condition and time left. Tour gives you extra time, lighter traffic and tougher packaging. Redline tightens all three. If you miss a bay, lose the load or run out of time, choose **Retry drop** to return to the previous handoff with the same damage and points. Only completed shifts set records. The garage keeps a separate best for each route, car and difficulty in browser storage, with a session fallback.

## Flag Run

Choose a route and car in the garage, then **press T, select Flag Run or press Y on a standard gamepad**. It’s just you, the clock and pairs of flags. Start with Breaker Bay for the widest openings. Flag Run uses a fixed layout and ignores the garage difficulty.

![A Mako XR chasing its translucent personal best through the first flags on the bridge](docs/flag-run.webp)

| Garage route | Solo course | Length | Flag pairs |
| --- | --- | ---: | ---: |
| Breaker Bay | Seabird Sprint | 2.16 km | 15 |
| Cinder Pass | Mesa Slalom | 2.40 km | 18 |
| Neon Divide | Night Circuit | 2.64 km | 22 |

**Steer the whole car through the flags.** The white pointer on the top bar represents your car. Fit it inside the opening, clear of the striped sections. Read the next direction before you leave the pair. Turning too soon can catch a post with your rear bumper. Each miss adds **two seconds**.

**Lift or brake before a tight change of direction.** Clipping a stack of tyres costs less speed than hitting a wall square on. You can drive away from every hit. The speed loss costs driving time without a second penalty on the clock. There are no weapons, nitro, pickups, other drivers or raid stops.

| Mesa Slalom | Night Circuit |
| --- | --- |
| ![The Jackal GT approaches a left gate between tyre stacks on Mesa Slalom](docs/v2/mesa-slalom.webp) | ![The Rampart takes the inside line past a striped wall on Neon Divide](docs/flag-wall.webp) |

**Beat your ghost.** The finish board adds penalties to your driving time. Your lowest adjusted time for that course and car saves a translucent cyan replay. Select **Run again** to chase it. It follows the original driving time, so a ghost can cross first and still lose on penalties. Gate splits compare adjusted times. A negative split means you’re ahead.

Press **G** or gamepad **X** during a trial to show or hide the ghost. You can also use the checkbox in the pause menu. The ghost has no collision and disappears when you overlap. If browser storage is unavailable, your new records last until you reload the page.

## Pursuit

**Press V, select Pursuit or press X on a standard gamepad** in the garage. The selected car becomes an unarmed patrol unit. Your chosen difficulty applies to all five cases. The shift always starts on Sunset Causeway, regardless of which race route is selected.

![The patrol Jackal closing on Phantom Runner as the sun sets over the causeway](docs/pursuit.webp)

1. **Catch the target.** Pass traffic cleanly. Each pass earns 100 points times your current multiplier, up to ×4. Hitting a civilian vehicle costs speed and armour and breaks the chain.
2. **Close to 150 m.** The clock resets once. Line up your blue marker with the amber one and bump the marked car from behind. A sideswipe earns nothing. If you overshoot, ease off and let it pass. Wait until the target is more than 9 m ahead before closing again.
3. **Save a turbo for the final approach.** Tap Shift, gamepad X or Turbo for three seconds of extra speed. You have three bursts per case. Keeping the button held spends just one.
4. **Bring it to a stop.** Each hit pays 500 points. A stop adds 2,000 plus 100 per remaining second, rounded up. Keep your points and recover up to 30 armour before the next case. A retry restores the score and armour you had on entry.

| Case | Target | Road | Starting gap | Contacts |
| --- | --- | --- | ---: | ---: |
| 01 | Phantom Runner | Sunset Causeway | 460 m | 5 |
| 02 | Ghost Freight | Red Mesa | 520 m | 6 |
| 03 | Night Courier | Pine Ridge | 560 m | 6 |
| 04 | Redline | Neon Harbour | 600 m | 7 |
| 05 | Last Transmission | Stormfront | 640 m | 8 |

| [Neon Harbour](docs/harbour.webp) | [Stormfront](docs/stormfront.webp) |
| --- | --- |
| ![Red and blue reflections behind the Jackal on Neon Harbour](docs/harbour.webp) | ![Chasing the final target through coastal rain](docs/stormfront.webp) |

### Airwatch

**Follow the cyan arrows.** Dispatch calls the open side of a roadblock 330 m ahead. The first patrol car leads you in. Civilians move to the outside of the opening, so aim for the inside lane. Thread the gap for **350 points**. A barrier strike costs eight armour, cuts speed by 42% and resets your pass chain. Watch for a second roadblock on the opposite side after the clock resets.

Look for an **amber indicator** before a civilian moves across. A van can wait for a passing patrol car or brake behind a queue. Give it room to finish the turn. The second cordon can be farther down the road if the bend would pull you away from the opening.

| Sunset Causeway · Keep left | Stormfront · Keep right |
| --- | --- |
| ![The lead unit guides the Jackal past cones and striped barricades](docs/roadblock.webp) | ![Air One illuminates the chase as Dispatch calls the next opening in the rain](docs/airwatch.webp) |

**Watch the beam.** Air One sweeps the road ahead, lights the opening and tracks the suspect at close range. After the first roadblock a second patrol car comes up in the mirror. When **Boxed in** appears, your backup has narrowed the suspect’s escape line and lowered its cruising speed. Only your own contacts count.

Dispatch, Patrol and Air One share one radio channel. Their calls are captioned even when muted. Press **P** to adjust **Radio & co-driver** separately from the siren.

The siren fades in as you close inside 150 m. The long wail changes to a quick yelp at close range. If the target gets behind you the mirror lights up amber. Ease off and follow the small arrow in the glass to line up again.

Watch for taxis, estates, saloons and delivery vans. Your patrol car loses lamps and picks up dents as armour falls. The target buckles and smokes with each round of contacts. The armour meter and contact pips still determine the result.

| Target behind | After a traffic hit |
| --- | --- |
| ![The amber marker picks out Phantom Runner in the left of the mirror](docs/mirror.webp) | ![Dented rear panels and a broken light beside a delivery van](docs/damage.webp) |

The garage saves your best completed shift for each difficulty. Armour running out or either clock expiring ends the case. There are no guns, specials, boost gates, supply crates or depot stops in Pursuit.

## First run

Select **Cinder Pass** and the **Jackal GT**, then press **Start race**. The default **Rival** class has eight gates on this route. The first opening is on the left at 460 m. Hold W through the countdown. Fire short bursts when the target brackets turn amber. Follow the green roadside crosses if you need repairs. Leave a little nitro for the final straight.

Use a short steering tap to adjust your line. Hold for a lane change, then release or briefly steer back to settle the car. The chase camera looks further ahead with speed and lifts as the pack closes in.

### The Driver’s Seat

Press **C** or **Y** on a gamepad to cycle through **Chase → Far → Close → Bonnet → Cockpit**. Pick a view directly in **Controls → Driving & accessibility** or while paused. The car remembers the camera you last chose. Hold **V**, click and hold the right stick or hold **Rear** on touch to look back. Release to face forward.

![Bridge towers and rivals ahead of the Mako XR, seen from the cockpit on Breaker Bay](docs/v2/breaker-cockpit.webp)

In the cockpit, the rev lights and gear follow the engine sound even when muted. The centre display gives your speed in km/h. In combat, check the selected special, rounds and cyan nitro bar below it. A check mark beside the gate direction means you’re lined up. The mirror appears in Pursuit, Last Car Running and the two onboard combat views. **Economy** leaves out small roadside details in the mirror. **Off** keeps the full look-back command available.

**Driving & accessibility** also has reduced motion, shake and flash levels, instrument size, contrast and optional sound captions. The system reduced-motion preference takes priority. Turn down the flashes to soften impacts and muzzle effects. Bright headlights, projectiles and signals remain visible. Police and co-driver text stays available with the sound off.

Hold **Z** while steering with the keyboard for smaller corrections. On a standard pad, try **Gentle** for finer control around the centre. Adjust the dead zone, gain and trigger threshold to suit your device. Return the sticks to centre and release held buttons after connecting during a drive.

**Experimental wheel mapping** uses the first non-standard Gamepad device the browser exposes. Assign a steering axis and two separate pedal axes, choose the pedal rest direction, then centre the wheel and release both pedals. Keep a keyboard handy for other controls. Physical wheels and pedals still need testing.

![A seeker explodes ahead of the Jackal GT as it passes a Rampart on Cinder Pass](docs/cinder.webp)

| Route | Sprint | What to watch |
| --- | ---: | --- |
| [Cinder Pass](docs/cinder.webp) | 4.8 km | Read the yellow chevrons between the mesas. The loose shoulders cost speed. |
| [Breaker Bay](docs/bay.webp) | 5.6 km | Use the long coastal bridge to draft the pack before the tighter bends. |
| [Neon Divide](docs/neon.webp) | 6.4 km | Follow the pink and blue rails through the industrial skyline. Save rockets for the climbs. |

**The Living Highway** gives each route landmarks you can use on your next run. Look right for the sandstone arch on Cinder Pass. At Breaker Bay, the first bridge begins at 384 m. Watch for the lighthouse and cottages on the far shore. On Neon Divide the freight tanks give way to streets lined with lanterns.

| Cinder Pass | Breaker Bay | Neon Divide |
| --- | --- | --- |
| ![Sandstone arch above the right shoulder](docs/living-highway/webgl-pass.webp) | ![Lighthouse and cottages beyond the bridge](docs/living-highway/webgl-haven.webp) | ![The market along a right bend](docs/living-highway/webgl-market.webp) |

| Car | Top speed without nitro | Armour | Driving style |
| --- | ---: | ---: | --- |
| Jackal GT | 238 km/h | 120 | Balanced launch and grip |
| Mako XR | 259 km/h | 94 | Fastest on a clear road, lightest armour |
| Rampart V8 | 220 km/h | 162 | Strong launch and enough armour to trade hits |

### Try Dynamic handling

Open **Controls (H) → Handling** in the garage. **Classic** is the default and keeps your existing records. **Dynamic** shifts grip as the car leans and dives. Brake before turning in, keep both sides on the tarmac and try a short countersteer after releasing the handbrake in Switchback Drift.

Each setting keeps its own bests, Flag Run ghosts and police career. Switch back to Classic to continue your original career. The garage shows **Dynamic** beside the car type while it’s selected.

## Racing classes

Press **G** or select the difficulty in the garage. **Tour** gives you an open road, a slower field and lighter enemy fire. **Rival** adds slalom gates, passing bursts and tighter gun aim. **Redline** puts narrower gates closer together and pits you against faster, more aggressive drivers. The same choice changes how hard and how often the depot guards shoot.

Watch the gate indicator from 240 m out. It turns green when your car lines up with the opening. A clean pass restores **17% nitro**. Hit a panel and you lose 22 armour, 45% of your speed and 1.15 seconds of weapons and boost. Rivals have to make the same gap. Release nitro between bursts to refill, tuck into a slipstream, or disable an opponent for a 35% refill.

| [Breaker Bay](docs/bay.webp) | [Neon Divide](docs/neon.webp) |
| --- | --- |
| ![The Mako XR on the coastal bridge](docs/bay.webp) | ![The Rampart V8 on Neon Divide](docs/neon.webp) |

## Vehicle weapons

Hold **Space** for the twin guns. Tap **E** once per special. The four specials share a cooldown, so firing a seeker can leave you without a defensive EMP when the pack catches up.

| Key | Special | Start | Cooldown | Best use |
| --- | --- | ---: | ---: | --- |
| 1 | Seeker | 4 | 1.35 s | Track a rival up to 220 m ahead for 86 damage. A failed lock keeps your round. |
| 2 | EMP | 30% nitro per pulse | 4 s | Clear incoming rounds within 38 m and interrupt nearby unshielded rivals for 1.85 s. |
| 3 | Mine | 3 | 1.5 s | Drop a charge behind you for 92 damage. Watch for a rear distance in the weapon panel. It arms after 0.1 s and lasts 8 s. |
| 4 | Coil | 3 | 1.65 s | Line up several rivals in your lane. One shot hits each for 104 damage up to 155 m ahead. |

## Supply raids

Choose **Raid & race** or press **Q** in the garage for an on-foot start. Prefer to drive first? Select **Start race** and watch for the supply raid prompt between 35% and 52% of the course. You get one visit per race. All six cars, projectiles and the race clock wait for you.

![A skirmisher lines up a shot while a marksman covers the aisle in Kiln 09](docs/depot.webp)

**Try Kiln 09 on Cinder Pass first.** Fire a burst at the skirmisher ahead. Walk to the green case on your left and press **E**. Take the aisle to the right of the centre column. You can hunt for more supplies or head for the green shutter at the top of the map. Press **E** near that shutter with at least one case to extract. A red beam shows where a driver is about to fire. Take a step sideways or get behind a column.

| Route | Depot | Floor plan | Drivers | What to watch |
| --- | --- | --- | ---: | --- |
| Cinder Pass | [Kiln 09](docs/depot.webp) | 32 × 48 m | 6 | Orange furnace grilles mark the outer aisles. Cut back to the middle for the gap between workshops. |
| Breaker Bay | [Tide Lock](docs/tide.webp) | 36 × 54 m | 8 | Follow the blue turbines to flank the central barriers. Look across the hall before leaving cover. |
| Neon Divide | [Grid Zero](docs/v2/ion-pike.webp) | 40 × 60 m | 10 | Pink server banks flank a long second hall. Watch both sides of the numbered pillars. |

Every driver is a jointed 3D character. The orange skirmisher closes the distance, the teal marksman lines up longer shots and the red enforcer wears heavy armour. The radar shows enemies in red, cases in colour and the exit in green.

The **green** case gives your car 45 armour, even above its starting value. **Amber** adds four seekers up to a total of nine. **Cyan** banks a full nitro refill that kicks in at 8% or below. If your suit fails or you choose **Forfeit raid** in the pause menu, the car continues without the haul. Killing all the drivers is optional.

### Weapons

All four weapons are available at the start of each raid. Each keeps its own magazine and reserve. Switching interrupts a reload. Empty magazines reload automatically while you have spare rounds.

Look for an **X** on a hit. Small outer ticks mark a headshot and longer bars mark a takedown. A red arc shows which way to turn towards incoming fire. Duck behind the numbered steel columns to break the line of fire.

| Key | Weapon | Loaded + spare | Use |
| --- | --- | ---: | --- |
| 1 | Vektor AR | 18 + 90 | Fire controlled bursts through the open reflex sight. |
| 2 | Breach 6 | 6 + 30 | A pump-action scattergun with nine pellets per shot. Aim to tighten the spread. |
| 3 | Kite 36 | 36 + 144 | A compact SMG for fast targets and close encounters. |
| 4 | Ion Pike | 4 + 20 | A scoped rail rifle. Line up multiple drivers for one shot. Steel columns stop it. |

| [Kite 36 at Tide Lock](docs/tide.webp) | [Ion Pike at Grid Zero](docs/v2/ion-pike.webp) |
| --- | --- |
| ![The Kite 36 and a marksman in the turbine hall](docs/tide.webp) | ![The Ion Pike and a supply case facing numbered bays 02 and 03 at Grid Zero](docs/v2/ion-pike.webp) |

### On-foot controls

| On foot | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Enter from garage or prompt | Q | LB |
| Move / sprint | WASD / Shift | Left stick / L3 |
| Look | Click once to capture, then move mouse, or use ← → and PgUp PgDn | Right stick |
| Fire / aim down sights | Left click or Space / right click or left Ctrl | RT / LT |
| Switch weapon | 1–4 or mouse wheel | RB cycles |
| Take case or extract / reload | E / R | A / X |
| Pause | P or Esc | Start |

The first mouse click captures without firing. If capture is unavailable, drag to look and use Space to fire. Adjust look sensitivity and invert vertical look in **Controls** or the raid pause menu. On touchscreens, drag on the left to move and on the right to look. Hold the on-screen buttons to aim and fire. Tap **Swap** to cycle weapons.

## Signal Shift

**Open Controls → Demolab · Soundcheck** to hear the game’s sounds from the garage. Choose a track and press **Play**. Four seconds in, listen for the extra percussion and synth line. On the road your driving brings that part in. In Pursuit, closing the last 150 metres on a suspect brings up both the disco groove and the siren.

| Mode | Track | BPM | Listen for the extra part when… |
| --- | --- | ---: | --- |
| Combat | Fuse Runner | 148 | Your guns heat up or you catch a tow |
| Pursuit & police career | Vice Detail | 124 | You close on the suspect |
| Flag Run | Thread the Needle | 158 | You string together clean gates |
| Midnight Courier | Sodium Vapour | 98 | The cargo shifts or the clock runs low |
| Slipstream Relay | Wake Vector | 166 | You draft and chain passes |
| Blackout Rally | White Lines | 132 | You enter fog |
| Switchback Drift | Countersteer | 140 | Your tyres slide and the chain grows |
| Last Car Running | Closing Teeth | 174 | A cut approaches or you fall to last |
| Supply raids | Cold Storage | 108 | You fire, take a hit or run low on health |

**Between the Revs.** Choose **Jackal GT · drive** in Soundcheck and press **Play**. In eight seconds you'll hear three upshifts, lift-off, braking and a short run on gravel. Try the same sequence with the Mako and Rampart. **Motor JSON** exports a single engine layer with the changing revs and load for Demolab DML-R001 or newer. [Compare all three drives](docs/O3D-R006.md).

On the road, listen for tyre scrub under braking, spray on wet streets and extra wind as you cross the Breaker Bay bridge. Engine reflections are shorter in Neon Divide and more distant in Cinder Pass. A standard gamepad's right trigger changes engine load with pressure once pressed. Acceleration still uses the same on/off command as before.

On foot, metal footsteps alternate with distance. Reloading has separate magazine and bolt sounds.

[Demolab](https://github.com/QSOLKCB/Demolab) synthesises the music, effects, radio calls, co-driver notes and cries locally. All 41 spoken lines share their scripts with the captions. The voices have a deliberately electronic arcade sound. Radio traffic briefly lowers the soundtrack, engine, siren and helicopter.

**Want to edit a sound?** Use **Recipe JSON** in Soundcheck. Tracks have separate **Base JSON** and **Drive JSON** buttons. Open either file in the [Demolab studio](https://qsolkcb.github.io/Demolab/) or its offline copy. [Under the bonnet](docs/ENGINEERING.md#procedural-sound-and-defeat-timing) explains how the game mixes the parts.

![A Kiln 09 skirmisher breaking into cyan and pink fragments through the carbine sight](docs/desync.webp)

A downed driver lets out a short arcade scream as their armour breaks into coloured fragments. Rivals you disable on the road glitch and re-form under the blast. The system’s reduced-motion setting keeps the physical fall and skips the breakup.

Press **M** for master mute. Open **Controls** in the garage or pause with **P** to adjust **Music**, **Engine & tyres**, **Effects**, **Police siren**, **Radio & co-driver** and **Driver cries** independently. Slide any channel to zero to silence it. The game remembers your mix when browser storage is available.

## Controls

| Action | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Pick route / car | Left and right / up and down | D-pad |
| Open The Garage | J | Tilt right stick right |
| Change difficulty in garage | G | RB |
| Start a race | Enter | A |
| Start Last Car Running | L | View / Back |
| Start Switchback Drift | X | RT |
| Pull drift handbrake | Shift or Space | X |
| Start Blackout Rally | B | R3 |
| Toggle low / high beam | Space | X |
| Start Slipstream Relay | R | LT |
| Spend earned relay boost | Hold Shift | Hold X |
| Start Midnight Courier | N | B |
| Start Flag Run | T | Y |
| Show / hide ghost during Flag Run | G | X |
| Open Police career | K | L3 |
| Browse suspects / patrol units | Left and right / up and down | D-pad |
| Choose investigation stage | 1–3 | LB / RB |
| Deploy / leave casebook | Enter / Esc | A / B |
| Start Pursuit | V | X |
| Pursuit turbo | Tap Shift | Tap X |
| Accelerate / brake | W and S or ↑ and ↓ | RT / LT |
| Steer | A and D or ← and → | Left stick or D-pad |
| Twin guns | Space or left mouse | A |
| Select special | 1–4, R or mouse wheel | RB cycles |
| Launch special | Tap E or right mouse | B |
| Nitro | Shift | X |
| Cycle camera | C | Y |
| Look back during a drive | Hold V | Hold R3 |
| Half steering | Hold Z with a direction | Partial stick travel |
| Pause / resume | Esc or P | Start |
| Sound / fullscreen | M / F | On-screen controls |

On touchscreens the throttle is automatic. Hold steering and fire together. Tap **Swap** to change the special and tap its name to launch. Brake to slow down. Landscape gives the widest view of rivals on your flanks.

**Guns** cool when you stop firing. An overheated gun has to cool before it can fire again. **Seekers** follow a forward rival up to 220 m away. Blue brackets indicate a seeker target outside the guns’ aim. A red arrow behind the car warns you to change lanes. An opponent you disable also gets back on the road.

**The Art of Destruction** adds local damage. Look for bent panels, damaged glass and dark lamps on the corner that took the hit. A broken exhaust can lose its blue jet while nitro still works. Check the armour gauge for the actual cost. Repairs reduce the damage you see, and a reboot restores the body and grants three seconds of shielding. Your Garage finish stays saved.

| Road marker | Effect |
| --- | --- |
| Green cross | Restore up to 55 armour |
| Cyan chevrons | Refill nitro |
| Amber cartridges | Add three seekers, one mine and one coil charge, and clear gun heat |
| Orange stripes | Avoid the barrier or lose speed and armour |

## Offline

1. Download the [v2.0.0 offline ZIP](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/Outruin3D-Offline-v2.0.0.zip). The [verification steps](#release-downloads) cover both the game and its inventory.
2. Extract the whole archive, keeping the folders together. Open `Outruin3D/index.html` and press **H** for the mode guides and Soundcheck.
3. Keep the same browser profile and folder for repeat visits. Classic and Dynamic keep separate records. Switch back to Classic for your original ghosts and police career.

All modes, graphics and audio run locally without an account, build step or further downloads. Sound requires Web Audio, WebAssembly and gzip decompression. The first preview may take a moment to render.

If WebGL stops mid-drive, the game pauses and the CPU renderer takes over. Resume when ready. WebGL returns automatically if the browser restores the context. Your race, depot and Garage edits survive the switch. Brief effects may disappear. Closing the page ends the run.

Browser storage keeps separate best driving times per route and difficulty for uninterrupted races and runs with a raid. Time spent in a depot is excluded. If storage is unavailable, the game warns you in Controls, pause and results. New bests and career progress stay available until you reload. File URLs and the Pages site can have separate records. For a consistent local origin, serve the project root and visit [localhost](http://127.0.0.1:8000/).

```sh
uv run --no-project python -m http.server 8000 --bind 127.0.0.1
```

## Development

The game advances at **120 Hz**. The [final qualification](docs/O3D-R012.md) compares 1,188 long runs, including losses. The [hardware checklist](docs/HARDWARE.md) covers physical controls, listening tests, mobile performance and other browser engines. The [release build](https://github.com/QSOLKCB/Outruin3D/commit/d30cb1dc4a9b6ec0a512050dd6e8f4542d062393) reproduces the [qualified game archive](release/README.md).

[The Pursuit Refinery](docs/O3D-R008.md) compares 1,080 encounters with the original controls and an adaptive driver, including failed stops and unfinished recordings.

[The Art of Destruction](docs/O3D-R009.md) compares 1,080 collision scenarios and 1,080 supply raids. See the paired WebGL and software frames, the steel cover checks and the cost of three simultaneous wrecks.

[The Driver’s Seat](docs/O3D-R010.md) pairs cockpit frames for all three cars, measures the mirror pass and checks touch cancellation, controller changes and mouse capture.

[The Agent Test Track](docs/O3D-R011.md) lets a driver steer the same 120 Hz game from code. From a source checkout, run `bun examples/experiments.js` to compare Mesa grip settings and try all 15 police stages. Or record a damaged Mako and verify the run locally.

```sh
out=$(mktemp -d)
bun agent/cli.js run examples/agent/combat.json > "$out/mako.json"
bun agent/cli.js verify "$out/mako.json"
```

See the [SDK quick start](agent/README.md), [JSON formats](docs/AGENT-API.md) and [optional Rust frontend](cli/README.md). These development tools stay outside the offline game.

**The Second Run** opened the refinement programme. [Compare the Jackal GT on Mesa Slalom](docs/O3D-R001.md) or run `bun tools/second-run.js` for the three chassis. With a local server running as above, open [the optional racing-line inspector](tools/line.html). Select **Fixed input** to hold the driver's commands constant, then **Adaptive** to let it steer again. Select **Tightest pair** or a collision to zoom in.

**The Thinking Highway** changes road traffic and race rivals. [See the matched handoff, roadblock and elimination runs](docs/O3D-R002.md), including a boost strategy that lost its final duel under the new rules.

**The Weight of Speed** adds [Dynamic handling and four-tyre telemetry](docs/O3D-R003.md). In the inspector, select **Dynamic** at 100% grip and compare pair 17 on Mesa Slalom with both drivers. Run `bun tools/weight.js` for all three cars and the discipline checks.

The inspector leaves garage settings and personal bests alone. It uses the source checkout over HTTP. The playable ZIP still opens directly from disk.

**The Living Highway** changes the scenery on both renderers. [Compare the same bends before and after](docs/O3D-R004.md). Run `bun tools/highway.js` to measure geometry across all three routes, the rally and drift courses and Pine Ridge.

**After Dark** brings moving tail-light reflections, wet-road lighting and fog ahead of the car to the night routes. [See the matched night drives and contrast measurements](docs/O3D-R005.md), including the software renderer.

For a **playable ZIP** without the development files and screenshots, run the following from the repository root. Choose a fresh output filename. Extract the whole folder and open `Outruin3D/index.html`.

```sh
uv run --no-project python tools/package.py Outruin3D.zip
```

Run `bun test` with Bun 1.3.6. See [engineering and verification](docs/ENGINEERING.md) for the fixed-step model, renderer trade-offs, browser checks and provenance.

Original vehicles, routes, graphics and sounds. Overlander, Outlander and 1990s arcade racers were creative references. The project contains no commercial game assets, ROMs, branded cars or sampled music.
