// Native file, framing and work-budget checks. Bun owns the game semantics.
use serde_json::{json, Value};
use std::env;
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, ExitCode, Stdio};

const BYTES: u64 = 8 << 20;
const COUNT: usize = 64;
const TICKS: u64 = 21_600;
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

fn integer(value: &Value, lo: u64, hi: u64) -> Result<u64> {
    let n = value.as_f64().ok_or("expected a tick")?;
    if n.fract() != 0.0 || n < lo as f64 || n > hi as f64 {
        return Err("tick out of range".into());
    }
    Ok(n as u64)
}

fn validate(doc: &Value) -> Result<u64> {
    let (s, through) = match doc["format"].as_str() {
        Some("outruin3d.scenario/1" | "outruin3d.controls.v1") => (doc, None),
        Some("outruin3d.tape/1") if doc["scenario"]["format"] == "outruin3d.scenario/1" => {
            if doc["hz"].as_f64() != Some(120.0) {
                return Err("wrong clock".into());
            }
            (&doc["scenario"], Some(&doc["through"]))
        }
        _ => return Err("unsupported format".into()),
    };
    let budget = integer(&s["ticks"], 1, TICKS)?;
    let end = match through {
        Some(t) => integer(t, 0, budget)?,
        None => budget,
    };
    let mut prior = 0;
    for command in s["commands"].as_array().ok_or("expected commands")? {
        prior = integer(&command["tick"], prior + 1, end)?;
    }
    // Legacy ticks are control coverage. A later finish can consume the full cap.
    Ok(if doc["format"] == "outruin3d.controls.v1" {
        TICKS
    } else {
        budget
    })
}

fn batch(dir: &Path) -> Result<Vec<PathBuf>> {
    if !fs::symlink_metadata(dir)?.is_dir() {
        return Err("expected a directory".into());
    }
    let mut paths = vec![];
    for entry in fs::read_dir(dir)? {
        let path = entry?.path();
        let name = path.to_str().ok_or("expected UTF-8 path")?;
        if name.ends_with(".json") {
            if paths.len() == COUNT {
                return Err("too many scenarios".into());
            }
            paths.push(path);
        }
    }
    if paths.is_empty() {
        return Err("empty batch".into());
    }
    // Match JavaScript's default string order, including non-BMP names.
    paths.sort_by(|a, b| {
        a.to_string_lossy()
            .encode_utf16()
            .cmp(b.to_string_lossy().encode_utf16())
    });
    Ok(paths)
}

fn execute() -> Result<ExitCode> {
    let mut args = env::args_os().skip(1);
    let op = args
        .next()
        .and_then(|v| v.into_string().ok())
        .ok_or("expected command")?;
    let paths: Vec<_> = args.map(PathBuf::from).collect();
    let inputs = match (op.as_str(), paths.len()) {
        ("list",0) | ("compare",2) | ("inspect"|"run"|"validate"|"replay"|"verify"|"telemetry",1) => paths,
        ("batch",1) => batch(&paths[0])?,
        _ => return Err("expected list, inspect, validate, run, replay, verify, compare, telemetry or batch with matching paths".into()),
    };
    let mut packet = vec![b'['];
    let mut ticks = 0;
    let mut bytes = 0;
    for (i, path) in inputs.iter().enumerate() {
        let meta = fs::symlink_metadata(path)?;
        if !meta.is_file() || meta.len() > BYTES || bytes + meta.len() > 2 * BYTES {
            return Err("invalid file or input size".into());
        }
        bytes += meta.len();
        let mut raw = Vec::new();
        File::open(path)?.take(BYTES + 1).read_to_end(&mut raw)?;
        if raw.len() as u64 != meta.len() {
            return Err("file size changed".into());
        }
        ticks += validate(&serde_json::from_slice(&raw)?)?;
        if ticks > 345_600 {
            return Err("batch tick limit".into());
        }
        if i > 0 {
            packet.push(b',');
        }
        // Forward the original bytes. Rust never reprints a control float.
        packet.extend(raw);
    }
    packet.push(b']');
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap();
    let mut child = Command::new("bun")
        .current_dir(root)
        .args(["--no-install", "agent/cli.js", &op, "--pipe"])
        .stdin(Stdio::piped())
        .spawn()?;
    let sent = child.stdin.take().unwrap().write_all(&packet);
    let status = child.wait()?;
    sent?;
    Ok(ExitCode::from(status.code().unwrap_or(2) as u8))
}

fn main() -> ExitCode {
    execute().unwrap_or_else(|err| {
        eprintln!(
            "{}",
            json!({"format":"outruin3d.error/1","error":err.to_string()})
        );
        ExitCode::from(2)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn legacy_and_current_recording_budgets() {
        let mut s =
            json!({"format":"outruin3d.controls.v1","ticks":7,"commands":[{"tick":1},{"tick":7}]});
        assert_eq!(validate(&s).unwrap(), TICKS);
        s["format"] = json!("outruin3d.scenario/1");
        assert_eq!(validate(&s).unwrap(), 7);
        s["ticks"] = json!(TICKS + 1);
        assert!(validate(&s).is_err());
    }

    #[test]
    fn reject_wrong_version_ticks_and_truncated_tapes() {
        let mut s =
            json!({"format":"outruin3d.scenario/1","ticks":9,"commands":[{"tick":1},{"tick":9}]});
        assert_eq!(validate(&s).unwrap(), 9);
        for bad in [0.0, 1.0, 1.5, 10.0] {
            s["commands"][1]["tick"] = json!(bad);
            assert!(validate(&s).is_err());
        }
        s["commands"][1]["tick"] = json!(9);
        let mut t = json!({"format":"outruin3d.tape/1","scenario":s,"hz":120,"through":8});
        assert!(validate(&t).is_err());
        t["through"] = json!(9);
        assert_eq!(validate(&t).unwrap(), 9);
        t["format"] = json!("outruin3d.tape/2");
        assert!(validate(&t).is_err());
    }
}
