import gzip,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class SourceTests(unittest.TestCase):
 def test_provenance_and_row_identity(self):
    meta=json.loads((ROOT/'data/status.json').read_text())
    rows=[r for key in meta['groups'] for r in json.loads(gzip.decompress((ROOT/'data'/(key+'.json.gz')).read_bytes()))]
    self.assertEqual(len(rows),meta['count'])
    self.assertEqual(len(set(x['id'] for x in rows)),meta['count'])
    self.assertEqual(sum(bool(x['geo']) for x in rows),meta['mapped'])
    self.assertTrue(all(x['url'].startswith('https://') for x in meta['sources']))

 def test_national_coverage(self):
    meta=json.loads((ROOT/'data/status.json').read_text())
    self.assertEqual(set(meta['groups']),set('AB BC MB NB NL NS NT NU ON PE QC SK YT'.split()))
    self.assertEqual(len(meta['source_sha256']),64)
    self.assertEqual(sum(r['count'] for r in meta['regions'].values()),meta['count'])
    self.assertEqual(sum(r['mapped'] for r in meta['regions'].values()),meta['mapped'])
    for code,stats in meta['regions'].items():
        rows=json.loads(gzip.decompress((ROOT/'data'/(code+'.json.gz')).read_bytes()))
        self.assertEqual(len(rows),stats['count'])
        self.assertTrue(all(r['group']==code for r in rows))
