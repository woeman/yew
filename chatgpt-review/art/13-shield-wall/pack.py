"""Single-file offline build of the shield wall. No runtime requests."""
from pathlib import Path
import base64,json,os
base=Path(__file__).resolve().parent
os.chdir(base)
game=Path('../../../game')
if not game.exists():game=Path('../game')
def b64(path): return base64.b64encode(Path(path).read_bytes()).decode('ascii')
fonts=''.join("@font-face{font-family:"+key+";src:url(data:font/woff2;base64,"+b64(game/'assets/fonts'/(f+'.woff2'))+") format('woff2');font-display:swap}" for key,f in [('Cinzel','cinzel-latin-600-normal'),('Fell','im-fell-english-latin-400-normal')])
media={p.split('.')[0]:b64(p) for p in 'sky.jpg loam.jpg quiver.gz bed.wav release.wav hit.wav block.wav breach.wav victory.wav'.split()}
sources='\n'.join(Path(n+'.js').read_text() for n in 'forge line field copse harness visor march shield light lens painter orders signal app'.split())
html='''<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Yew · The Shield Wall</title>
<style>
'''+fonts+'''
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
body,html{margin:0;background:#131411;overscroll-behavior:none;overflow:hidden;color:#ddc187;touch-action:none;user-select:none;-webkit-user-select:none}
body{padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
canvas,button,output{position:fixed;inset:0}canvas{width:100%;height:100%;pointer-events:none}
button{cursor:pointer;border:0;background:none;padding:0;touch-action:none}
button:focus-visible{outline:2px solid #fae8be;outline-offset:1px}
output{z-index:5;padding:20px;place-content:center;text-align:center;font:21px Fell,serif;background:#121313}
</style>
<canvas id="field" aria-hidden="true"></canvas><canvas id="ink" aria-label="Tap an open company to loose. Use four volleys to break three companies."></canvas>
<output>Mustering the archers…</output>
<script>
"use strict";
const media='''+json.dumps(media,separators=(',',':'))+';\n'+sources+'\n</script></html>'
terms='\n'.join((game/'assets/fonts'/name).read_text() for name in ('cinzel-LICENSE.txt','im-fell-english-LICENSE.txt'))
html=html.replace('</html>','<template id="font-licences">'+terms.replace('&','&amp;').replace('<','&lt;')+'</template></html>')
Path('Yew-The-Shield-Wall.html').write_text(html)
print(len(html),'characters')
