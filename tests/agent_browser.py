"""Cross-check the source-only SDK and the Rust/Bun frontend from the repo root."""
import json
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


def cli(*args, code=0):
    run = subprocess.run(["cli/target/release/outruin", *args], capture_output=True, timeout=30)
    assert run.returncode == code, (args, run.returncode, run.stderr[:400])
    return json.loads(run.stderr if code == 2 else run.stdout)


def browser_check(root, lines):
    bundle = root / "probe.js"
    subprocess.run(["bun", "build", "tools/agent-check.js", "--target", "browser",
                    "--format", "iife", "--outfile", bundle], check=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--disable-webgl"])
        page = browser.new_page(offline=True)
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda request: requests.append(request.url))
        page.add_script_tag(content=bundle.read_text())
        assert not errors, errors
        for i in range(0, len(lines), 25):
            page.evaluate("json => window.crossCheck(json)", "[" + ",".join(lines[i:i+25]) + "]")
        assert not requests and not errors, (requests, errors)
        print(browser.version, len(lines), "browser packets, zero requests")
        browser.close()


def native_check(root, packets):
    assert len(cli("list")["modes"]) == 11
    for i in range(0, len(packets), 64):
        directory = root / str(i)
        directory.mkdir()
        group = packets[i:i+64]
        for j, packet in reversed(list(enumerate(group))):
            (directory / f"{j:02}.json").write_text(json.dumps(packet["s"]))
        assert cli("batch", directory)["results"] == [p["tape"]["result"] for p in group]
    print(len(packets), "Rust/Bun batch results")
    source, recording = root / "scenario.json", root / "recording.json"
    for packet in packets[:11] + packets[-12:]:
        scenario, tape = packet["s"], packet["tape"]
        source.write_text(json.dumps(scenario))
        recording.write_text(json.dumps(tape))
        assert cli("validate", source)["valid"]
        assert cli("inspect", source)["initial"] == tape["checkpoints"][0]
        assert cli("run", source) == tape
        assert cli("replay", recording) == tape["result"]
        assert cli("verify", recording)["ok"]
        assert cli("telemetry", recording) == packet["telemetry"]
        assert cli("compare", source, recording)["equal"]
    assert cli("replay", "tests/fixtures/mesa-v1.json") == packets[-1]["tape"]["result"]
    print("23 full Rust/Bun packets and legacy replay")
    tape["result"]["tick"] -= 1
    recording.write_text(json.dumps(tape))
    assert not cli("verify", recording, code=1)["ok"]
    for bad in [b"{", b" " * (8388608 + 1), b"\xff", b"{}", b'{"ticks":1e999}']:
        source.write_bytes(bad)
        assert "error" in cli("validate", source, code=2)
    link = root / "link.json"
    link.symlink_to(recording)
    assert "error" in cli("verify", link, code=2)
    oversized = root / "oversized"
    oversized.mkdir()
    valid = json.dumps(packets[0]["s"]).encode()
    for name in ("a", "b"):
        (oversized / f"{name}.json").write_bytes(valid.ljust(8388608))
    (oversized / "c.json").write_bytes(b" ")
    assert "size" in cli("batch", oversized, code=2)["error"]
    print("Divergence, malformed files, size and symlink checks passed")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        lines = subprocess.check_output(["bun", "tools/agent-packets.js"], text=True).splitlines()
        assert len(lines) == 1101
        browser_check(work, lines)
        native_check(work, [json.loads(line) for line in lines])
