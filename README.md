# Outruin 3D

[![Outruin 3D. The Jackal GT at Cinder Pass.](docs/grid.webp)](https://qsolkcb.github.io/Outruin3D/)

**[Play on GitHub Pages](https://qsolkcb.github.io/Outruin3D/)** · [Supply raids](#supply-raids) · [Controls](#controls) · [Under the bonnet](docs/ENGINEERING.md) · [Apache 2.0](LICENSE)

Five rivals are between you and the finish line. Slip into their wake to recharge nitro, knock a hole in the pack with a seeker, then decide whether to spend the boost before the next corner. **First across wins.** A wreck costs you time. Your crew gets you moving again with fresh armour and a short shield.

This is an original single-player arcade combat racer from QSOL-IMC. It brings the armed highways of [Outruin](https://github.com/QSOLKCB/Outruin) and the six-car racing of [Circuit Overdrive](https://github.com/QSOLKCB/Circuit-Overdrive) together in a new 3D game built with experiments from [GameTricks](https://github.com/QSOLKCB/GameTricks).

## First run

Select **Cinder Pass** and the **Jackal GT**, then press **Start race**. Hold W through the countdown. Fire short bursts when the target brackets turn amber. Follow the green roadside crosses if you need repairs. Leave a little nitro for the final straight.

Use a short steering tap to adjust your line. Hold for a lane change, then release or briefly steer back to settle the car. The chase camera looks further ahead with speed and lifts as the pack closes in.

![The Jackal GT firing its twin guns while overtaking on Cinder Pass](docs/cinder.webp)

| Route | Sprint | What to watch |
| --- | ---: | --- |
| [Cinder Pass](docs/cinder.webp) | 4.8 km | Read the yellow chevrons between the mesas. The loose shoulders cost speed. |
| [Breaker Bay](docs/bay.webp) | 5.6 km | Use the long coastal bridge to draft the pack before the tighter bends. |
| [Neon Divide](docs/neon.webp) | 6.4 km | Follow the pink and blue rails through the industrial skyline. Save rockets for the climbs. |

| Car | Top speed without nitro | Armour | Driving style |
| --- | ---: | ---: | --- |
| Jackal GT | 238 km/h | 120 | Balanced launch and grip |
| Mako XR | 259 km/h | 94 | Fastest on a clear road, lightest armour |
| Rampart V8 | 220 km/h | 162 | Strong launch and enough armour to trade hits |

## Supply raids

Choose **Raid & race** or press **Q** in the garage for an on-foot start. Prefer to drive first? Select **Start race** and watch for the supply raid prompt between 35% and 52% of the course. You get one visit per race. All six cars, projectiles and the race clock wait for you.

![A skirmisher lines up a shot while a marksman covers the aisle in Kiln 09](docs/depot.webp)

**Try Kiln 09 on Cinder Pass first.** Fire a burst at the skirmisher ahead. Walk to the green case on your left and press **E**. Take the aisle to the right of the centre column. You can hunt for more supplies or head for the green shutter at the top of the map. Press **E** near that shutter with at least one case to extract. A red beam shows where a driver is about to fire. Take a step sideways or get behind a column.

| Route | Depot | Floor plan | Drivers | What to watch |
| --- | --- | --- | ---: | --- |
| Cinder Pass | [Kiln 09](docs/depot.webp) | 32 × 48 m | 6 | Orange furnace grilles mark the outer aisles. Cut back to the middle for the gap between workshops. |
| Breaker Bay | [Tide Lock](docs/tide.webp) | 36 × 54 m | 8 | Follow the blue turbines to flank the central barriers. Look across the hall before leaving cover. |
| Neon Divide | [Grid Zero](docs/grid-zero.webp) | 40 × 60 m | 10 | Pink server banks flank a long second hall. Watch both sides of the numbered pillars. |

Every driver is a jointed 3D character. The orange skirmisher closes the distance, the teal marksman lines up longer shots and the red enforcer wears heavy armour. The radar shows enemies in red, cases in colour and the exit in green.

The **green** case gives your car 45 armour, even above its starting value. **Amber** adds four seekers up to a total of nine. **Cyan** banks a full nitro refill that kicks in at 8% or below. If your suit fails or you choose **Forfeit raid** in the pause menu, the car continues without the haul. Killing all the drivers is optional.

### Weapons

All four weapons are available at the start of each raid. Each keeps its own magazine and reserve. Switching interrupts a reload. Empty magazines reload automatically while you have spare rounds.

| Key | Weapon | Loaded + spare | Use |
| --- | --- | ---: | --- |
| 1 | Vektor AR | 18 + 90 | Fire controlled bursts through the open reflex sight. |
| 2 | Breach 6 | 6 + 30 | A pump-action scattergun with nine pellets per shot. Aim to tighten the spread. |
| 3 | Kite 36 | 36 + 144 | A compact SMG for fast targets and close encounters. |
| 4 | Ion Pike | 4 + 20 | A scoped rail rifle. Line up multiple drivers for one shot. Steel columns stop it. |

| [Kite 36 at Tide Lock](docs/tide.webp) | [Ion Pike at Grid Zero](docs/grid-zero.webp) |
| --- | --- |
| ![The Kite 36 and a marksman in the turbine hall](docs/tide.webp) | ![The Ion Pike and its scope in Grid Zero](docs/grid-zero.webp) |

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

## Controls

| Action | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Pick route / car | Left and right / up and down | D-pad |
| Start | Enter | A |
| Accelerate / brake | W and S or ↑ and ↓ | RT / LT |
| Steer | A and D or ← and → | Left stick or D-pad |
| Twin guns | Space or left mouse | A |
| Seeker | E or right mouse | B |
| Nitro | Shift | X |
| Change chase camera | C | Y |
| Pause / resume | Esc or P | Start |
| Sound / fullscreen | M / F | On-screen controls |

On touchscreens the throttle is automatic. Hold the steering and weapon buttons together. Brake to slow down. Landscape gives the widest view of rivals on your flanks.

**Guns** cool when you stop firing. An overheated gun has to cool before it can fire again. **Seekers** follow a forward rival up to 220 m away. Blue brackets indicate a seeker target outside the guns’ aim. A red arrow behind the car warns you to change lanes. An opponent you disable also gets back on the road.

| Road marker | Effect |
| --- | --- |
| Green cross | Restore up to 55 armour |
| Cyan chevrons | Refill nitro |
| Amber cartridges | Reload three seekers and clear gun heat |
| Orange stripes | Avoid the barrier or lose speed and armour |

## Offline

Download and extract the repository ZIP, then open [index.html](index.html) with the neighbouring files intact. The race, depots, driver artwork, shaders and sound effects all run locally. The screenshots in this README are documentation only. There are no runtime downloads, accounts or build steps.

Browser storage keeps separate best driving times per route for uninterrupted races and runs with a raid. Time spent in a depot is excluded. The game is playable with storage denied. File URLs and the Pages site can have separate records. For a consistent local origin, serve the project root and visit [localhost](http://127.0.0.1:8000/).

```sh
uv run --no-project python -m http.server 8000 --bind 127.0.0.1
```

## Development

Run `bun test` with Bun 1.3.6. See [engineering and verification](docs/ENGINEERING.md) for the fixed-step model, renderer trade-offs, browser checks and provenance.

Original vehicles, routes, graphics and sounds. Overlander, Outlander and 1990s arcade racers were creative references. The project contains no commercial game assets, ROMs, branded cars or sampled music.
