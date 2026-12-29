# The Racing Line · Hardware and human qualification

Use the [v2.0.0 offline build](../README.md#release-downloads) or record the new build revision and SHA-256. Keep results per device. Save the exact browser, OS, CPU, GPU and driver, display resolution and refresh rate, device pixel ratio, game render size, camera, handling, input mapping and audio output. Record failures with the mode, route, input, expected result and a frame or replay where practical.

## Local evidence

- [x] Headless Chromium 151.0.7922.34 on Ubuntu 26.04.1, Ryzen 9 5950X, NVIDIA GeForce RTX 5060 Ti, driver 595.112.07. ANGLE reported NVIDIA OpenGL ES 3.2 with software rasterisation disabled.
- [x] Same browser with explicit SwiftShader and with WebGL disabled. These are separate software results.
- [x] Tested context recovery through the WebGL loss extension, injected shader failure, offline file launch, local HTTP and project-relative routing. The extension simulates loss of the browser context. No hardware reset or driver crash was induced.
- [x] Completed automated keyboard, mouse, pointer, touch, simulated standard gamepad and raw-axis mapping checks. See [the detailed evidence](O3D-R012.md).

## Human checks still open

- [ ] On a physical display, drive Cinder Pass and Neon Divide in all five forward views. Look back at speed. Check pillar clipping, kerb motion, sign recognition, depth judgement, mirror handedness and unwanted camera motion. Repeat with reduced motion and flash at minimum.
- [ ] Compare Classic and Dynamic on Mesa Slalom with a keyboard and a standard controller. Check small steering corrections, trigger travel, dead zones, reversing direction, release and hot unplug. Record missed gates and comfort separately.
- [ ] On a phone and tablet, play in portrait and landscape at 100% and 115% HUD scale. Try simultaneous steering, throttle, brake and weapon taps. Rotate during a raid, background the page, resume and check for held inputs. Include a sustained run to measure heat and frame pacing.
- [ ] If evaluating a wheel, record device and browser mapping, neutral positions, axis polarity, independent pedals, disconnect and re-arm. Verify at rest before driving. Keep support labelled experimental until measured.
- [ ] On headphones and speakers check throttle sweeps, repeated shifts, pursuit dispatch under sirens, overlapping explosions, captions with sound muted and independent levels. Check for clipping, dropouts and masking.
- [ ] Repeat offline launch, checkpoint continuity and depot cover checks in Firefox and Safari where available. Include integrated graphics, storage denied, a private window and a real focus change. Compare cold startup, warm restart, frame p50/p95/p99, worst frame, process memory and input-to-display latency.

## Publication checks

- [x] [PR #31](https://github.com/QSOLKCB/Outruin3D/pull/31) merged at [`d30cb1d`](https://github.com/QSOLKCB/Outruin3D/commit/d30cb1dc4a9b6ec0a512050dd6e8f4542d062393) and [post-merge Actions passed](https://github.com/QSOLKCB/Outruin3D/actions/runs/52505987560). Two builds matched the [R012 checksums](../release/SHA256SUMS).
- [x] Headless Chromium 156.0.8078.79 launched the extracted game offline, at both localhost paths and on [GitHub Pages](https://qsolkcb.github.io/Outruin3D/). The live HTML, CSS, icon and scripts matched all 50 files checked. WebGL recovery and startup fallback passed separately on the extracted build.
- [ ] Review open limitations and decide which device claims are supported. Save the final human decision and scope with the release. Preserve v1.0.0 and all published assets.

| Date / tester | Device and build | Run and settings | Observation | Decision and open issue |
| --- | --- | --- | --- | --- |
| Pending | Physical player session | | | |
