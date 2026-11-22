"""Verify connector-fetched GitHub PNG blobs into staging without editing pixels."""
import argparse
import base64
import hashlib
import importlib.util
import json
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('art_import', ROOT / 'tools/import-chatgpt-art.py')
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)


def receive(bundle, destination):
    expected = {f['path']: f for f in json.loads((ROOT / 'assets/art-specs.json').read_text())['files']}
    checked = []
    for entry in bundle:
        path = entry['path']
        if path not in expected or any(e['path'] == path for e, _ in checked):
            raise ValueError('Unknown or duplicate delivery: ' + path)
        data = base64.b64decode(''.join(entry['content'].split()), validate=True)
        blob = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
        if blob != entry['sha']:
            raise ValueError('Git blob mismatch: ' + path)
        asset = expected[path]
        info = art.inspect_png(data, (asset['width'], asset['height']), asset['alpha'])
        checked.append(({'path': path, 'blob': blob, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data), **info}, data))
    # Preflight all entries before writing any delivery files.
    for info, data in checked:
        target = destination / PurePosixPath(info['path']).relative_to('assets')
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    return [info for info, _ in checked]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bundle', type=Path)
    parser.add_argument('--destination', type=Path, default=ROOT.parent / 'art-inbox' / 'completion')
    args = parser.parse_args()
    print(json.dumps(receive(json.loads(args.bundle.read_text()), args.destination), ensure_ascii=False, indent=2))
