# outruin

A developer CLI for a trusted source checkout. Build with Cargo and keep Bun on PATH. Rust checks local file types, sizes, framing, versions, integer ticks and command order before starting one Bun process per invocation. Batch amortises startup across up to 64 experiments. The authoritative simulation, semantic validation and comparison remain in JavaScript.

```sh
cargo build --locked --release --manifest-path cli/Cargo.toml
runner=cli/target/release/outruin
out=$(mktemp -d)
"$runner" list
"$runner" inspect examples/agent/combat.json
"$runner" validate examples/agent/depot.json
"$runner" run examples/agent/combat.json > "$out/run.json"
"$runner" replay "$out/run.json"
"$runner" verify "$out/run.json"
"$runner" compare examples/agent/combat.json "$out/run.json"
"$runner" telemetry "$out/run.json" > "$out/samples.json"
"$runner" batch examples/agent
"$runner" replay tests/fixtures/mesa-v1.json
```

The build uses locked serde_json dependencies. Add `--offline` to Cargo commands when cached. The binary locates the trusted scripts relative to the build checkout. Rebuild after moving it. Rust forwards original JSON bytes to a fixed Bun script on stdin, preserving control floats. It never builds shell commands from inputs. Use `bun agent/cli.js` in place of the binary for the same operations without Cargo. The reserved `--pipe` transport carries a JSON array of documents between the two programs.

| Operation | Documents | Output |
| --- | --- | --- |
| list | none | Names in index order and limits |
| inspect, validate | scenario or recording | Inspection with or without initial observation. Both execute reachable commands and verify supplied tape evidence. |
| run | scenario | Replay tape through finish or budget |
| replay, telemetry | scenario or recording | Result or sampled rows plus events and result |
| verify | recording | Verification report. Legacy controls have regenerated evidence only. |
| compare | two scenarios or recordings | Verified result deltas, equality and divergence locations |
| batch | directory of scenarios | Ordered result summaries |

Use local regular files. The wrappers reject final symlinks, directories as files and devices. Batch reads only immediate lowercase `.json` names in ascending UTF-16 order. Use zero-padded names to preserve numerical order. Each document may contain at most 8 MiB, each invocation 16 MiB of input, each batch 345,600 scenario ticks. Work in a stable directory under your control. A source file contains data only. Keep output files outside the batch directory.

Exit 0 returns one compact JSON value on stdout. A well-formed tape that diverges returns exit 1 with the verification report for `verify`. Invalid input, replay refusal and operational errors return exit 2 with a JSON diagnostic on stderr. A nonzero child status propagates. A successful comparison may report unequal results.

See the [format reference](../docs/AGENT-API.md) and [qualification commands](../docs/O3D-R011.md). The executable and SDK are excluded from the offline game.
