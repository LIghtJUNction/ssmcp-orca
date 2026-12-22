import json
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class ManifestTest(unittest.TestCase):
    def setUp(self):
        self.manifest = json.loads((ROOT / 'orca-plugin.json').read_text())

    def test_native_contribution(self):
        self.assertEqual(self.manifest['manifestVersion'], 2)
        self.assertEqual(self.manifest['execution'], 'declarative')
        self.assertEqual(self.manifest['engines']['orca'], '>=1.4.276')
        self.assertEqual(self.manifest['contributes'], {'mcpServers': [{
            'name': 'ssmcp', 'url': 'https://ssmcp.lmm.best/mcp'
        }]})

    def test_no_worker_or_credentials(self):
        for key in ('main', 'pluginApi', 'capabilities', 'publisher'):
            self.assertNotIn(key, self.manifest)
        self.assertEqual(set(self.manifest['contributes']['mcpServers'][0]), {'name', 'url'})


if __name__ == '__main__':
    unittest.main()
