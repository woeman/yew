"""Recreate Batch 14's web assets in a new folder, using only the offline HTML."""
import base64
import hashlib
import json
import re
from pathlib import Path

original = Path('Yew-Agincourt.html').read_bytes()
expected = 'dfeb7a0f4082b542ea278e9fd1db05814b551568494c1fa48b3520105068c9bf'
if hashlib.sha256(original).hexdigest() != expected:
    raise ValueError('Use the original Batch 14 HTML for this version of unpack.py')
page = original.decode('utf8')
target = Path('Yew-14')
target.mkdir()
root = target / 'chatgpt-review' / 'art' / '14-agincourt'
fonts = target / 'game' / 'assets' / 'fonts'
root.mkdir(parents=True)
fonts.mkdir(parents=True)
(root / 'Yew-Agincourt.html').write_bytes(original)
sizes = {
    'forge.js': 2967,
    'battle.js': 8149,
    'destrier.js': 20694,
    'host.js': 5536,
    'field.js': 4665,
    'copse.js': 11792,
    'harness.js': 11316,
    'visor.js': 6393,
    'march.js': 6100,
    'shield.js': 4133,
    'light.js': 6995,
    'lens.js': 5779,
    'painter.js': 3315,
    'orders.js': 8667,
    'signal.js': 1559,
    'app.js': 4983,
}
assets = 'sky.jpg loam.jpg quiver.gz bed.wav replay.wav wheel.wav release.wav hit.wav block.wav breach.wav victory.wav'.split()
start = page.index('const media=')
end = page.index(';\n', start)
media = json.loads(page[start + len('const media='):end])
for name in assets:
    data = media[Path(name).stem]
    (root / name).write_bytes(base64.b64decode(data, validate=True))
pos = end + 2
for name, size in sizes.items():
    (root / name).write_bytes(page[pos:pos+size].encode('utf8'))
    pos += size + 1
template = page[:start] + '{{GAME}}' + page[pos-1:]
pattern = r'data:font/woff2;base64,([A-Za-z0-9+/=]+)'
names = ['cinzel-latin-600-normal.woff2', 'im-fell-english-latin-400-normal.woff2']
found = re.findall(pattern, template)
assert len(found) == len(names)
for name, data in zip(names, found):
    (fonts / name).write_bytes(base64.b64decode(data, validate=True))
template = re.sub(pattern, '{{FONT}}', template)
(root / 'template.html').write_bytes(template.encode('utf8'))
print('Restored the web project in', root)