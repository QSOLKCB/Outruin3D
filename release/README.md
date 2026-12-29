# Outruin 3D v2.0.0 · Package verification

For the [v2.0.0 download](https://github.com/QSOLKCB/Outruin3D/releases/tag/v2.0.0), save the [game ZIP](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/Outruin3D-Offline-v2.0.0.zip), [inventory](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/ASSETS.json) and [checksum file](https://github.com/QSOLKCB/Outruin3D/releases/download/v2.0.0/SHA256SUMS) in one folder. Run `sha256sum -c SHA256SUMS` there. Extract the entire ZIP and open `Outruin3D/index.html`.

## Reproduce the qualification build

The checked-in [ASSETS.json](ASSETS.json) and [SHA256SUMS](SHA256SUMS) preserve **R012 candidate 1**. The release uses the same ZIP bytes with the `-rc.1` suffix removed. Its inventory records the final filename, package status and source revision. That changes the inventory hash. Use the checksum file from the same set as your downloads.

From a checkout of [`d30cb1dc4a9b6ec0a512050dd6e8f4542d062393`](https://github.com/QSOLKCB/Outruin3D/commit/d30cb1dc4a9b6ec0a512050dd6e8f4542d062393), stage the original candidate in a fresh directory. The script refuses an existing destination.

```sh
out=$(mktemp -d)
uv run --offline --no-project python -B tools/prepare.py "$out/rc"
cmp release/ASSETS.json "$out/rc/ASSETS.json"
cmp release/SHA256SUMS "$out/rc/SHA256SUMS"
(cd "$out/rc" && sha256sum -c SHA256SUMS)
```

The archive contains 54 files. Its SHA-256 under either filename is `6f253be233f7ad1ed82efa3a08342075387764e2919715bcbb2c962ad13544e7`. Compression libraries can change ZIP bytes. Compare the extracted files and build environment if the digest differs.
