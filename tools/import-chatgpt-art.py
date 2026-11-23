"""Validate a ChatGPT art ZIP into staging; never activate or redraw artwork."""
import argparse
import hashlib
import json
import struct
import zipfile
import zlib
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
CHARACTERS = ['farmer', 'woodcutter', 'miner', 'merchant', 'child', 'elder', 'adult-npc', 'adult-coat']
BUILDINGS = ['bakery', 'smith', 'market', 'tailor', 'inn', 'library', 'school', 'clinic']
SPECS = {name + '.png': ('characters', (128, 192), True) for name in CHARACTERS}
SPECS.update({name + '.png': ('terrain', (128, 32), False) for name in ['grass', 'soil', 'road']})
SPECS.update({name + '.png': ('buildings', (128, 128), True) for name in BUILDINGS})
SPECS.update({name + '-original.png': ('terrain', (64, 96), True) for name in ['tree', 'pine', 'tree-snow', 'pine-snow']})
SPECS.update({name + '-original.png': ('terrain', (columns * 32, 32), name != 'water') for name, columns in [('rock', 2), ('crops', 4), ('water', 4)]})
SPECS['hall-original.png'] = ('buildings', (128, 128), True)
for asset in json.loads((ROOT / 'assets/art-specs.json').read_text())['files']:
    path = PurePosixPath(asset['path']).relative_to('assets')
    SPECS[str(path)] = (str(path.parent), (asset['width'], asset['height']), asset['alpha'])


def inspect_png(data, size, alpha):
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('不是 PNG')
    offset, chunks, dimensions, color = 8, [], None, None
    while offset + 12 <= len(data):
        length = struct.unpack('>I', data[offset:offset + 4])[0]
        end = offset + 12 + length
        if end > len(data):
            raise ValueError('PNG chunk 截斷')
        kind, payload = data[offset + 4:offset + 8], data[offset + 8:end - 4]
        if zlib.crc32(kind + payload) & 0xffffffff != struct.unpack('>I', data[end - 4:end])[0]:
            raise ValueError('PNG CRC 不符')
        if not chunks and kind != b'IHDR':
            raise ValueError('缺少 IHDR')
        if kind == b'IHDR':
            if length != 13 or dimensions is not None:
                raise ValueError('IHDR 不符')
            width, height, depth, color, _, _, _ = struct.unpack('>IIBBBBB', payload)
            dimensions = (width, height)
            if dimensions != size or depth != 8:
                raise ValueError(f'需 {size[0]}×{size[1]}、8-bit PNG，收到 {width}×{height}、{depth}-bit')
        chunks.append(kind)
        offset = end
        if kind == b'IEND':
            break
    if dimensions is None or b'IDAT' not in chunks or not chunks or chunks[-1] != b'IEND' or offset != len(data):
        raise ValueError('PNG 資料不完整')
    if alpha and not (color in (4, 6) or color == 3 and b'tRNS' in chunks):
        raise ValueError('人物／建築缺少透明通道')
    return {'width': dimensions[0], 'height': dimensions[1], 'colorType': color}


def stage(archive, destination):
    if archive.stat().st_size > 50 * 1024 * 1024:
        raise ValueError('素材包超過 50 MB')
    pending = {}
    with zipfile.ZipFile(archive) as source:
        for entry in source.infolist():
            path = PurePosixPath(entry.filename)
            if path.is_absolute() or '..' in path.parts or '\\' in entry.filename:
                raise ValueError('ZIP 包含不安全路徑')
            if entry.is_dir() or path.suffix.lower() != '.png':
                continue
            relative = str(path.relative_to('assets')) if path.parts[0] == 'assets' else str(path)
            key = relative if relative in SPECS else path.name
            if key not in SPECS:
                raise ValueError('未預期或重複的圖檔：' + path.name)
            if entry.file_size > 2 * 1024 * 1024:
                raise ValueError('單張 PNG 超過 2 MB')
            group, size, alpha = SPECS[key]
            target = group + '/' + path.name
            if target in pending:
                raise ValueError('未預期或重複的圖檔：' + target)
            data = source.read(entry)
            pending[target] = (group, data, inspect_png(data, size, alpha))
    if not pending:
        raise ValueError('素材包沒有可接收的 PNG')
    report = {'sourceSha256': hashlib.sha256(archive.read_bytes()).hexdigest(),
              'state': 'staged-header-validated', 'assets': []}
    # Validate every file and conflict before the first write.
    for relative, (group, data, _) in pending.items():
        target = destination / relative
        if target.is_symlink() or target.exists() and target.read_bytes() != data:
            raise ValueError('暫存位置已有不同檔案：' + str(target))
        if (destination / group).is_symlink():
            raise ValueError('暫存資料夾不可為符號連結')
    for relative, (group, data, info) in pending.items():
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        report['assets'].append({'path': str(target.relative_to(destination)),
                                 'sha256': hashlib.sha256(data).hexdigest(), **info})
    destination.mkdir(parents=True, exist_ok=True)
    (destination / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='檢查 ChatGPT PNG 素材包並放入暫存；不修改正式素材或 manifest')
    parser.add_argument('archive', type=Path)
    args = parser.parse_args()
    result = stage(args.archive, ROOT.parent / 'art-inbox' / 'validated')
    print(json.dumps(result, ensure_ascii=False, indent=2))
    print('尚需實際解碼、透明邊緣、逐幀方向與畫面驗收，完成後才能啟用素材。')
