"""Stage the v2.0.0 candidate in a NEW directory. Does not publish anything."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

from package import package


def prepare(out):
    out.mkdir(parents=True, exist_ok=False)
    archive = out / 'Outruin3D-Offline-v2.0.0-rc.1.zip'
    package(archive)
    digest = sha256(archive.read_bytes()).hexdigest()
    with ZipFile(archive) as z:
        files = z.infolist()
        assert all(i.filename.startswith('Outruin3D/') for i in files)
        manifest = {
            'target': 'v2.0.0',
            'status': 'unpublished candidate 1',
            'entry': 'Outruin3D/index.html',
            'assets': [{
                'file': archive.name,
                'bytes': archive.stat().st_size,
                'sha256': digest,
                'extractedBytes': sum(i.file_size for i in files),
                'fileCount': len(files),
                'contents': [i.filename for i in files],
            }],
        }
    info = out / 'ASSETS.json'
    info.write_bytes((json.dumps(manifest, indent=2)+'\n').encode())
    sums = f'{digest}  {archive.name}\n{sha256(info.read_bytes()).hexdigest()}  {info.name}\n'
    (out / 'SHA256SUMS').write_bytes(sums.encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    prepare(parser.parse_args().output)
