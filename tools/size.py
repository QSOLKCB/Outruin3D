"""Classify actual ZIP members. Run with the baseline and candidate ZIP paths."""
from pathlib import Path
import sys
from zipfile import ZipFile
import zlib


def section(path):
    name = path.stem
    if name == 'demolab':
        return 'Embedded engine'
    if name == 'score':
        return 'Scores'
    if name in ('audio', 'synth', 'bank', 'soundcheck', 'radio', 'radio-lines', 'revs'):
        return 'Audio and speech'
    if name in ('road', 'car', 'patrol', 'armour', 'drivers', 'arsenal', 'depot', 'airwatch') or name.endswith('-view'):
        return 'Procedural geometry and related code'
    if name in ('render', 'software', 'view', 'pyro'):
        return 'Renderers and effects'
    return {'.html': 'HTML', '.css': 'CSS', '.svg': 'Icon', '.js': 'Remaining JS'}.get(path.suffix, 'Guide and notices')


def estimates(archive):
    totals = [0]*4
    for entry in archive.infolist():
        streams = [zlib.compressobj(level, wbits=-15) for level in range(6, 10)]
        with archive.open(entry) as member:
            while block := member.read(65536):
                for i, stream in enumerate(streams):
                    totals[i] += len(stream.compress(block))
        for i, stream in enumerate(streams):
            totals[i] += len(stream.flush())
    return totals


for filename in sys.argv[1:]:
    groups = {}
    with ZipFile(filename) as archive:
        assert archive.testzip() is None
        for entry in archive.infolist():
            pair = groups.setdefault(section(Path(entry.filename)), [0, 0])
            pair[0] += entry.file_size
            pair[1] += entry.compress_size
    before, compressed = map(sum, zip(*groups.values()))
    size = Path(filename).stat().st_size
    print(filename, 'raw / compressed bytes')
    for group, pair in sorted(groups.items()):
        print(group, *pair)
    print('ZIP headers', size-compressed)
    print('Total', before, size)
    with ZipFile(filename) as archive:
        print('Estimated bytes keeping headers at DEFLATE levels 6 through 9',
              [size-compressed+n for n in estimates(archive)])
