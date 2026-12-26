# Outruin 3D roadmap

[Play the current release](https://qsolkcb.github.io/Outruin3D/) · [Player guide](README.md) · [Engineering notes](docs/ENGINEERING.md)

The garage offers six-car combat racing, on-foot supply raids, five weaponless Pursuit cases, three solo time trials and nine night deliveries. Each mode works offline.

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

## Future ideas for the garage

| Proposal | Driving challenge | First experiment |
| --- | --- | --- |
| **Slipstream Relay** | Leapfrog a convoy using only the boost earned in its wake. | Chain clean passes on one traffic seed. Show how much charge the next draft can provide. |
| **Blackout Rally** | Navigate a night stage by headlights, reflective boards and short co-driver calls. | Reuse the searchlight shading and radio captions for one foggy forest descent. |
| **Switchback Drift** | Link marked corners while balancing slip angle, entry speed and a clean exit. | Test whether the tyre-grip model rewards controlled slides and rejects stationary spins. |
| **Last Car Running** | Survive a shrinking pack as the last driver at each checkpoint drops out. | Try a weaponless six-car heat with five elimination lines and a visible distance to safety. |

Keep records separate by mode. Prototype the driving challenge on one route before committing to a full campaign.
