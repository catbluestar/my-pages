import importlib.util
import struct
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path

spec = importlib.util.spec_from_file_location('art_import', Path(__file__).resolve().parents[1] / 'tools/import-chatgpt-art.py')
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)


def png(width=128, height=192):
    # Transparent, synthetic validation fixture; never used as game artwork.
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress((b'\0' + b'\0' * width * 4) * height)) + chunk(b'IEND', b''))


class ImportTests(unittest.TestCase):
    def test_valid_staging_and_idempotent_repeat(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, dest = Path(tmp) / 'art.zip', Path(tmp) / 'staged'
            with zipfile.ZipFile(path, 'w') as archive:
                archive.writestr('characters/farmer.png', png())
            report = art.stage(path, dest)
            self.assertEqual(report['assets'][0]['width'], 128)
            self.assertEqual((dest / 'characters/farmer.png').read_bytes(), png())
            self.assertEqual(art.stage(path, dest), report)

    def test_invalid_input_never_partially_installs(self):
        for name, data in [('../miner.png', png()), ('miner.png', png(32, 48)),
                           ('miner.png', png()[:-5]), ('unknown.png', png())]:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                path, dest = Path(tmp) / 'art.zip', Path(tmp) / 'staged'
                with zipfile.ZipFile(path, 'w') as archive:
                    archive.writestr('farmer.png', png())
                    archive.writestr(name, data)
                with self.assertRaises(ValueError):
                    art.stage(path, dest)
                self.assertFalse(dest.exists())

    def test_crc_and_existing_files_are_protected(self):
        broken = bytearray(png())
        broken[30] ^= 1
        with self.assertRaises(ValueError):
            art.inspect_png(bytes(broken), (128, 192), True)
        with tempfile.TemporaryDirectory() as tmp:
            path, dest = Path(tmp) / 'art.zip', Path(tmp) / 'staged'
            target = dest / 'characters/farmer.png'
            target.parent.mkdir(parents=True)
            target.write_bytes(b'existing')
            with zipfile.ZipFile(path, 'w') as archive:
                archive.writestr('farmer.png', png())
            with self.assertRaises(ValueError):
                art.stage(path, dest)
            self.assertEqual(target.read_bytes(), b'existing')


if __name__ == '__main__':
    unittest.main()
