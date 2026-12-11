"""File transfer integrity checks; test copies never become formal artwork."""
import base64
import copy
import hashlib
import importlib.util
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('parts', ROOT / 'tools/receive-art-parts.py')
parts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(parts)


class TransferIntegrity(unittest.TestCase):
    def setUp(self):
        self.file = 'assets/interiors/library/rug.png'
        self.data = (ROOT / self.file).read_bytes()
        text = base64.b64encode(self.data).decode('ascii')
        self.delivery = {'file': self.file, 'bytes': len(self.data), 'width': 160, 'height': 96,
                         'sha256': hashlib.sha256(self.data).hexdigest(),
                         'blob': hashlib.sha1(b'blob ' + str(len(self.data)).encode() + b'\0' + self.data).hexdigest(),
                         'parts': [{'file': self.file, 'offset': i, 'totalChars': len(text), 'data': text[i:i + 12000]}
                                   for i in range(0, len(text), 12000)]}
        for part in self.delivery['parts']:
            part['textSha256'] = hashlib.sha256(part['data'].encode('ascii')).hexdigest()
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name).resolve()
        self.addCleanup(self.temp.cleanup)

    def test_resume_out_of_order_preserves_original_bytes(self):
        self.delivery['parts'].reverse()
        result = parts.receive(self.delivery, self.root)
        self.assertEqual((self.root / self.file).read_bytes(), self.data)
        self.assertEqual(result['state'], 'staged-original-bytes')
        parts.receive(self.delivery, self.root)  # An identical retry is safe.

    def test_missing_duplicate_and_foreign_parts_write_nothing(self):
        for mode in ('missing', 'duplicate', 'foreign'):
            d = copy.deepcopy(self.delivery)
            if mode == 'missing':
                d['parts'].pop()
            elif mode == 'duplicate':
                d['parts'].append(d['parts'][0])
            else:
                d['parts'][0]['file'] = 'assets/ui/icons.png'
            with self.subTest(mode=mode), self.assertRaises(ValueError):
                parts.receive(d, self.root)
            self.assertFalse((self.root / self.file).exists())

    def test_valid_base64_tampering_is_rejected_before_write(self):
        d = copy.deepcopy(self.delivery)
        value = d['parts'][0]['data']
        d['parts'][0]['data'] = ('A' if value[0] != 'A' else 'B') + value[1:]
        with self.assertRaisesRegex(ValueError, 'identity'):
            parts.receive(d, self.root)
        self.assertFalse((self.root / self.file).exists())

    def test_unknown_path_and_existing_different_file_are_preserved(self):
        d = copy.deepcopy(self.delivery)
        d['file'] = '../../escape.png'
        with self.assertRaises(ValueError):
            parts.receive(d, self.root)
        target = self.root / self.file
        target.parent.mkdir(parents=True)
        target.write_bytes(b'keep existing file')
        with self.assertRaisesRegex(ValueError, 'different file'):
            parts.receive(self.delivery, self.root)
        self.assertEqual(target.read_bytes(), b'keep existing file')

    def test_contract_building_keeps_whole_png_identity(self):
        file = 'assets/buildings/house-2-east.png'
        data = (ROOT / file).read_bytes()
        encoded = base64.b64encode(data).decode('ascii')
        delivery = {'file': file, 'bytes': len(data), 'width': 96, 'height': 96,
                    'sha256': hashlib.sha256(data).hexdigest(),
                    'blob': hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest(),
                    'parts': [{'file': file, 'offset': i, 'totalChars': len(encoded),
                               'data': encoded[i:i + 12000]}
                              for i in range(0, len(encoded), 12000)]}
        result = parts.receive(delivery, self.root)
        self.assertEqual((self.root / file).read_bytes(), data)
        self.assertEqual((ROOT / file).read_bytes(), data)
        self.assertEqual(result['sha256'], delivery['sha256'])
        self.assertEqual(result['state'], 'staged-original-bytes')


if __name__ == '__main__':
    unittest.main()
