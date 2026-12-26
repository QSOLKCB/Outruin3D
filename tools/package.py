"""Build the playable offline ZIP from the files referenced by index.html."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


class Runtime(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = {'index.html', 'LICENSE', 'NOTICE', 'vendor/NOTICE'}

    def handle_starttag(self, tag, attrs):
        for attr, value in attrs:
            if attr not in ('src', 'href') or value.startswith('#'):
                continue
            path = PurePosixPath(value)
            if path.is_absolute() or '..' in path.parts or ':' in value or '\\' in value:
                raise ValueError(f'Expected a local asset, got {value}')
            self.paths.add(str(path))


def package(out):
    root = Path(__file__).resolve().parents[1]
    runtime = Runtime()
    runtime.feed((root / 'index.html').read_text(encoding='utf-8'))
    files = {name: (root / name).read_bytes() for name in runtime.paths}
    files['PLAY.txt'] = (
        'OUTRUIN 3D   /   QSOL-IMC\n\n'
        'Extract the whole folder, then open index.html in a modern browser.\n'
        'Choose Controls (H) for the mode guide and Demolab Soundcheck.\n'
        'W accelerates, S brakes, A and D steer. Touch uses auto-throttle.\n'
        'Press P to pause or M to mute. Storage is local to the browser.\n\n'
        'Source and player guide   https://github.com/QSOLKCB/Outruin3D\n'
    ).encode('utf-8')
    # Fixed paths, order, metadata and timestamps. Never include local unreferenced files.
    with ZipFile(out, 'x') as archive:
        for name, data in sorted(files.items()):
            entry = ZipInfo('Outruin3D/' + name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(out) as archive:
        if archive.testzip() is not None:
            raise ValueError('ZIP integrity check failed')
    print(sha256(out.read_bytes()).hexdigest(), out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out', type=Path, help='new .zip file to create')
    package(parser.parse_args().out)
