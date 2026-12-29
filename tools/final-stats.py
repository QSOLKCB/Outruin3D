"""Summarise the two performance folders emitted by final-frames.py."""
import json
from math import ceil
from pathlib import Path
import sys

control, candidate = map(Path, sys.argv[1:3])


def quantiles(values):
    data = sorted(values)
    return [round(data[ceil(len(data)*q)-1], 2) for q in (.5, .95, .99, 1)]


def report(root, backend):
    runs = [json.loads((root/f'{backend}-{i}.json').read_text()) for i in range(3)]
    assert len({(run['renderer'],run['browser']) for run in runs}) == 1
    frames = [f for run in runs for group in run['samples'].values() for f in group]
    assert len(frames) == 315 and all((f['width'],f['height']) == (640,360) for f in frames)
    restarts = [f for run in runs for f in run['restarts']]
    return {
        'browser': runs[0]['browser'], 'renderer': runs[0]['renderer'],
        'startupMs': [round(r['startup'],2) for r in runs],
        'frameMs': quantiles(f['ms'] for f in frames),
        'restartDrawMs': quantiles(f['ms'] for f in restarts),
        'max': {key:max(f[key] for f in frames) for key in ('draws','triangles','active','buffers','bytes')},
        'restartBytes': [[r['restarts'][j]['bytes'] for j in (0,-1)] for r in runs],
    }


results = {}
for name in ['gpu','swift','cpu']:
    if name == 'gpu' and not (candidate/'gpu-0.json').exists():
        continue
    a,b = report(control,name),report(candidate,name)
    assert (a['browser'],a['renderer']) == (b['browser'],b['renderer'])
    results[name] = {'control':a,'candidate':b}
print(json.dumps(results,indent=2))
