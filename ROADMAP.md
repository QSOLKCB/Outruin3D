# Outruin 3D roadmap

[Play the current release](https://qsolkcb.github.io/Outruin3D/) · [Player guide](README.md) · [Engineering notes](docs/ENGINEERING.md)

The garage currently offers six-car combat racing, optional on-foot supply raids and five weaponless Pursuit cases. The proposals below are future modes. Each should work offline with keyboard, touch and a standard gamepad.

## Next proposal · Single Car Time Trial — Flag Run

One car, a clock and a winding course marked by pairs of flags. The challenge is to carry speed through the gates while dodging walls and obstacles. No opponents, weapons or depot stops.

- **Read the line.** See the next flag pair and a preview of the turn beyond it. Give each flag an inward-pointing pennant so the opening reads without colour. Start with broad bends and build up to tight slaloms, crests and offset chicanes.
- **Choose a risk.** A straight approach between concrete walls saves distance. A wide entry around a stack of tyres gives you a better angle into the next pair.
- **Pay in time.** A wall strike scrubs speed and nudges the car away. A glancing scrape costs less than a head-on hit. Missed gates add a visible time penalty. Keep driving after a mistake.
- **Race a better line.** Show split deltas and record raw time, penalties and adjusted time separately. Save a local best per course and chassis. Add an optional translucent best-run ghost after the solo run works.

### First playable course

Start with one short coastal sprint. Reuse the road ribbon, steering, grip model and gate projection. Place the flag pairs, tyre stacks and wall segments from a fixed course seed. Check the swept car footprint against each opening, including at top speed, and count a miss or wall strike only once per encounter. Make the flag positions and collision edges agree in both renderers.

A clean run should beat the same run with a missed gate. A wall hit should visibly reduce speed without trapping the car. Verify finish timing, pause, restart, storage denial and repeatable input playback across all three cars before adding a second course.

The arcade reference is the flag threading and obstacle avoidance in *Buggy Boy* on the C64. [Gameplay reference](https://www.youtube.com/watch?v=ha7-1aBF9I0) · [Lemon64 entry](https://www.lemon64.com/game/buggy-boy). Design original routes, graphics and scoring for Outruin.

## Other ideas for the garage

| Proposal | Driving challenge | First experiment |
| --- | --- | --- |
| **Midnight Courier** | Deliver fragile cargo before sunrise. Fast corners save time but hard impacts ruin the load. | Pair a delivery clock with a cargo meter driven by collision impulse and sustained lateral load. |
| **Slipstream Relay** | Leapfrog a convoy using only the boost earned in its wake. | Chain clean passes on one traffic seed. Show how much charge the next draft can provide. |
| **Blackout Rally** | Navigate a night stage by headlights, reflective boards and short co-driver calls. | Reuse the searchlight shading and radio captions for one foggy forest descent. |
| **Switchback Drift** | Link marked corners while balancing slip angle, entry speed and a clean exit. | Test whether the tyre-grip model rewards controlled slides and rejects stationary spins. |
| **Last Car Running** | Survive a shrinking pack as the last driver at each checkpoint drops out. | Try a weaponless six-car heat with five elimination lines and a visible distance to safety. |

Keep records separate by mode. Prototype the driving challenge on one route before committing to a full campaign.
