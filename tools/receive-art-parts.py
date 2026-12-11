"""Reassemble an interrupted PNG transfer into staging; never edit or enable art."""
import argparse
import base64
import hashlib
import importlib.util
import json
import re
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('art_import', ROOT / 'tools/import-chatgpt-art.py')
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)


def receive(delivery, destination):
    files = {f['path']: f for f in json.loads((ROOT / 'assets/art-specs.json').read_text())['files']}
    originals = {}
    for path, asset in files.items():
        if (PurePosixPath(path).is_relative_to('assets/interiors') and
                any(r.get('standalone') for r in asset['regions'])):
            p = PurePosixPath(path).relative_to('assets/interiors')
            originals['art-review/' + str(p.with_name(p.stem + '-source.png'))] = asset
    path = delivery['file']
    if path not in files and path not in originals:
        raise ValueError('Unknown transfer path: ' + path)
    count, width, height = (delivery[k] for k in ('bytes', 'width', 'height'))
    if any(type(n) is not int or n <= 0 for n in (count, width, height)) or count > 2 * 1024 * 1024:
        raise ValueError('Invalid PNG size')
    if path in files and (width, height) != (files[path]['width'], files[path]['height']):
        raise ValueError('Dimensions disagree with art contract')
    if path in originals and max(width, height) > 4096:
        raise ValueError('Original exceeds review size limit')
    if not re.fullmatch(r'[a-f0-9]{64}', delivery['sha256']) or not re.fullmatch(r'[a-f0-9]{40}', delivery['blob']):
        raise ValueError('Missing expected file identity')
    total, cursor, encoded = (count + 2) // 3 * 4, 0, []
    parts = delivery['parts']
    if not parts or any(type(p.get('offset')) is not int for p in parts):
        raise ValueError('Missing or invalid parts')
    for part in sorted(parts, key=lambda p: p['offset']):
        data = part['data']
        if (part.get('file') != path or part.get('totalChars') != total or part['offset'] != cursor or
                not isinstance(data, str) or not re.fullmatch(r'[A-Za-z0-9+/=]+', data)):
            raise ValueError('Missing, overlapping or inconsistent transfer part')
        if 'textSha256' in part and hashlib.sha256(data.encode('ascii')).hexdigest() != part['textSha256']:
            raise ValueError('Transfer part identity does not match original')
        encoded.append(data)
        cursor += len(data)
    if cursor != total:
        raise ValueError('Incomplete transfer')
    data = base64.b64decode(''.join(encoded), validate=True)
    blob = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
    if len(data) != count or hashlib.sha256(data).hexdigest() != delivery['sha256'] or blob != delivery['blob']:
        raise ValueError('Transferred PNG identity does not match original')
    info = art.inspect_png(data, (width, height), files[path]['alpha'] if path in files else True)
    target = destination / PurePosixPath(path)
    if any(p.is_symlink() for p in (target, *target.parents)):
        raise ValueError('Staging path contains a symbolic link')
    if target.exists() and target.read_bytes() != data:
        raise ValueError('Staging path contains a different file')
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return {'path': path, 'bytes': count, 'blob': blob, 'sha256': delivery['sha256'],
            **info, 'state': 'staged-original-bytes', 'parts': len(parts)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('delivery', type=Path)
    parser.add_argument('--destination', type=Path, default=ROOT.parent / 'art-inbox/part-deliveries')
    args = parser.parse_args()
    print(json.dumps(receive(json.loads(args.delivery.read_text()), args.destination), ensure_ascii=False, indent=2))
