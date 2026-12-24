import json
import pathlib
import struct
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


def png_dimensions(path: pathlib.Path) -> tuple[int, int]:
    data = path.read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n', f'{path} is not a PNG'
    width, height = struct.unpack('>II', data[16:24])
    return width, height


class ManifestTest(unittest.TestCase):
    def setUp(self):
        self.manifest = json.loads((ROOT / 'orca-plugin.json').read_text(encoding='utf-8'))

    def test_v2_manifest_and_multi_relay_contributions(self):
        self.assertEqual(self.manifest['manifestVersion'], 2)
        self.assertEqual(self.manifest['execution'], 'trusted-worker')
        self.assertEqual(self.manifest['pluginApi'], 1)
        self.assertEqual(self.manifest['engines']['orca'], '>=1.4.276')
        self.assertEqual(self.manifest['main'], 'src/worker.ts')

        servers = self.manifest['contributes']['mcpServers']
        self.assertGreaterEqual(len(servers), 2)
        names = [s['name'] for s in servers]
        self.assertIn('ssmcp', names)
        self.assertIn('ssmcp-api', names)
        for s in servers:
            self.assertEqual(set(s), {'name', 'url'})
            self.assertTrue(s['url'].startswith('https://'))

        panels = self.manifest['contributes']['panels']
        self.assertEqual(len(panels), 1)
        self.assertEqual(panels[0]['ui'], 'components')
        self.assertTrue((ROOT / panels[0]['entry']).is_file())

        settings = {s['key'] for s in self.manifest['contributes']['settings']}
        self.assertEqual(settings, {'activeRelayId', 'relays'})

        caps = {c['kind'] for c in self.manifest['capabilities']}
        self.assertEqual(caps, {'settings:own', 'storage:own', 'notifications:show'})

    def test_visual_assets_meet_orca_requirements(self):
        icon = ROOT / self.manifest['icon']
        self.assertTrue(icon.is_file())
        iw, ih = png_dimensions(icon)
        self.assertEqual(iw, ih)
        self.assertGreaterEqual(iw, 128)
        self.assertLessEqual(icon.stat().st_size, 256 * 1024)

        cover = ROOT / self.manifest['cover']['path']
        self.assertTrue(cover.is_file())
        cw, ch = png_dimensions(cover)
        self.assertGreaterEqual(cw, 800)
        self.assertGreaterEqual(ch, 500)
        self.assertLessEqual(cover.stat().st_size, 1024 * 1024)

        for shot in self.manifest['screenshots']:
            sp = ROOT / shot['path']
            self.assertTrue(sp.is_file())
            sw, sh = png_dimensions(sp)
            self.assertGreaterEqual(sw, 1280)
            self.assertGreaterEqual(sh, 800)
            self.assertLessEqual(sp.stat().st_size, 1536 * 1024)

    def test_source_files_exist(self):
        for rel in ('src/relays.ts', 'src/worker.ts', 'src/panel.tsx'):
            self.assertTrue((ROOT / rel).is_file(), f'missing {rel}')


if __name__ == '__main__':
    unittest.main()
