# Outruin 3D

[![Outruin 3D. The Jackal GT at Cinder Pass.](docs/grid.webp)](https://qsolkcb.github.io/Outruin3D/)

**[Play on GitHub Pages](https://qsolkcb.github.io/Outruin3D/)** · [Controls](#controls) · [Under the bonnet](docs/ENGINEERING.md) · [Apache 2.0](LICENSE)

Five rivals are between you and the finish line. Slip into their wake to recharge nitro, knock a hole in the pack with a seeker, then decide whether to spend the boost before the next corner. **First across wins.** A wreck costs you time. Your crew gets you moving again with fresh armour and a short shield.

This is an original single-player arcade combat racer from QSOL-IMC. It brings the armed highways of [Outruin](https://github.com/QSOLKCB/Outruin) and the six-car racing of [Circuit Overdrive](https://github.com/QSOLKCB/Circuit-Overdrive) together in a new 3D game built with experiments from [GameTricks](https://github.com/QSOLKCB/GameTricks).

## First run

Select **Cinder Pass** and the **Jackal GT**, then press **Start race**. Hold W through the countdown. Fire short bursts when the target brackets turn amber. Follow the green roadside crosses if you need repairs. Leave a little nitro for the final straight.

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

Download and extract the repository ZIP, then open [index.html](index.html) with the neighbouring files intact. All racing code, procedural geometry, shaders and sound effects run locally. The screenshots in this README are documentation only. There are no runtime downloads, accounts or build steps.

Best times are saved per route in browser storage when available. The game is playable with storage denied. File URLs and the Pages site can have separate records. For a consistent local origin, serve the project root and visit [localhost](http://127.0.0.1:8000/).

```sh
uv run --no-project python -m http.server 8000 --bind 127.0.0.1
```

## Development

Run `bun test` with Bun 1.3.6. See [engineering and verification](docs/ENGINEERING.md) for the fixed-step model, renderer trade-offs, browser checks and provenance.

Original vehicles, routes, graphics and sounds. Overlander, Outlander and 1990s arcade racers were creative references. The project contains no commercial game assets, ROMs, branded cars or sampled music.
