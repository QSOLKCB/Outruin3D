# Candidate assets

[ASSETS.json](ASSETS.json) is the inventory for the unpublished v2.0.0 candidate. [SHA256SUMS](SHA256SUMS) covers the offline ZIP and that inventory. The only playable asset is the ZIP. Source tools, the Rust binary, screenshots and qualification records are excluded.

From the root of the candidate checkout, choose a fresh directory. The staging command refuses an existing destination.

```sh
out=$(mktemp -d)
uv run --offline --no-project python -B tools/prepare.py "$out/rc"
cmp release/ASSETS.json "$out/rc/ASSETS.json"
cmp release/SHA256SUMS "$out/rc/SHA256SUMS"
(cd "$out/rc" && sha256sum -c SHA256SUMS)
```

Keep the downloaded or generated archive beside both metadata files for verification. Extract the entire folder before opening `Outruin3D/index.html`. A locally built ZIP can vary with the compression library. Compare game files and the build environment before approving any different hash. Nothing here creates a tag or publishes a release.
