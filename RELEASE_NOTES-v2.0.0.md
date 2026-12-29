# Outruin 3D v2.0.0 · The Racing Line

**Candidate 1 · Unpublished**

[Getting started](GETTING_STARTED.md) · [Player guide](README.md) · [Qualification](docs/O3D-R012.md)

The Racing Line brings a cockpit to every chassis, a new way to feel the tyres load up in a corner, and visible damage where your car took the hit. It keeps the original courses, modes, 120 Hz simulation and offline launch.

## Try these drives

- **Cinder Pass** — Choose the Jackal GT and press C until you reach the cockpit. Watch the mirror as you brake for a gate. The gear, speed, rev lights, boost and weapons respond to the drive.
- **Mesa Slalom** — Set a time on Classic. Switch to Dynamic and try the same gates with the Mako XR. Steering, load transfer, rough surfaces and recovery change. The two handling profiles keep separate records.
- **Neon Divide** — Take the Rampart into a fight. Watch the lamps, glass, bumpers and exhaust after a side impact. Drive through a repair to recover. Damage follows the point of contact and your Garage choices.
- **Night patrol** — Follow civilian signals, roadblocks and dispatch through five files and 15 career stages. Refined traffic spacing and contact recovery give you room to make a stop.
- **Grid Zero** — Enter the depot on foot, switch weapons and use steel cover. Weapon kick, reloads, hit feedback and explosion effects have been revised.

The Garage offers 648 indexed looks across the three cars. The highway has new terrain, lighting, fog and roadside detail. The engine sound follows throttle and gear changes. Adjust individual audio levels, motion, camera shake, flash, HUD scale, contrast and captions under Controls.

## Existing players

Classic remains the default. Return to it for existing bests, ghosts and career progress. Keep using the same browser and storage location. A newly extracted folder may have a different storage area. A blocked storage write can leave progress available only until the page closes.

If WebGL is interrupted, the game pauses and switches to its CPU renderer. On restoration it rebuilds the view without reloading the page. Short-lived effects may disappear. A tab close or browser crash still ends a run.

## Developers

The [agent SDK](agent/README.md) and [optional Rust CLI](cli/README.md) let you run the same simulation headlessly, record decisions and compare a second strategy. The Rust frontend requires Bun. These tools are source-only.

## Candidate package

The staged offline ZIP contains 54 files, 520,784 bytes compressed and 975,783 bytes extracted. Extract the whole archive and open `Outruin3D/index.html`. See the [manifest](release/ASSETS.json) and [checksums](release/SHA256SUMS). The [v1.0.0 release](https://github.com/QSOLKCB/Outruin3D/releases/tag/v1.0.0) remains the published download.

## Known limitations

- The tests cover Chromium, a local RTX 5060 Ti, SwiftShader and the CPU renderer. Browser, driver and operating system combinations vary. The CPU path uses simpler scenery and lighting.
- Synthetic touch and controller checks cannot assess physical reach, steering feel, pedal polarity, comfort, glare or audibility. Wheel mapping remains experimental.
- The frame measurements exclude display presentation and physical input delay. Software WebGL can be slow. Try a smaller viewport or lower mirror detail on a constrained device.
- Real devices, other browser engines, the public Pages deployment and post-merge CI remain on the [release checklist](docs/HARDWARE.md).
