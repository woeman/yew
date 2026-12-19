"""Pack the offline game. Use only Python's standard library and repository files."""
from pathlib import Path
import base64
import hashlib
import json

root = Path(__file__).resolve().parent
fonts = root.parents[2] / 'game' / 'assets' / 'fonts'
if not fonts.is_dir():
    fonts = root.parent / 'game' / 'assets' / 'fonts'
scripts = 'forge battle destrier host field copse harness visor march shield light lens painter orders signal app'
media = 'sky.jpg loam.jpg quiver.gz bed.wav replay.wav wheel.wav release.wav hit.wav block.wav breach.wav victory.wav'

def b64(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

page = (root / 'template.html').read_text(encoding='utf-8')
for filename in ['cinzel-latin-600-normal.woff2', 'im-fell-english-latin-400-normal.woff2']:
    page = page.replace('{{FONT}}', 'data:font/woff2;base64,' + b64(fonts / filename), 1)
embedded = {Path(name).stem: b64(root / name) for name in media.split()}
source = '\n'.join((root / (name + '.js')).read_text(encoding='utf-8') for name in scripts.split())
script = 'const media=' + json.dumps(embedded, separators=(',', ':')) + ';\n' + source
page = page.replace('{{GAME}}', script)
assert '{{FONT}}' not in page and '{{GAME}}' not in page
target = root / 'Yew-Agincourt.html'
target.write_bytes(page.encode('utf-8'))
print(target.name, target.stat().st_size, hashlib.sha256(target.read_bytes()).hexdigest())
