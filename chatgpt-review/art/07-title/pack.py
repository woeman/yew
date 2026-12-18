"""Assemble the portable offline study using Python 3 and Pillow."""
from pathlib import Path
from base64 import b64encode
from io import BytesIO
from PIL import Image
import os,json
from gamepack import gamepack
p=Path(__file__).resolve().parent
os.chdir(p)
model=p.parent/'04-longbowman'
art=p.parent/'03-direction'
if not model.exists():model=p.parent/'b04'
if not art.exists():art=p.parent/'art'/'03-direction'
fonts=p.parent.parent.parent/'game'/'assets'/'fonts'
if not fonts.exists():fonts=p.parent/'game'/'assets'/'fonts'
def enc(content):return b64encode(content).decode()
def jpg(fn,quality):
 # Encode the approved paintings for delivery without changing the composition.
 with Image.open(fn) as im:
  with BytesIO() as buf:
   im.convert('RGB').save(buf,'JPEG',quality=quality,optimize=True,subsampling=0)
   return 'data:image/jpeg;base64,'+enc(buf.getvalue())
page=Path('menu.html').read_text().replace('data:font/ttf','data:font/woff2')
for tag,f in zip(['FONTROMAN','FONTBODY','FONTITALIC'],['cinzel-latin-600-normal','im-fell-english-latin-400-normal','im-fell-english-latin-400-italic']):
 page=page.replace(tag,enc((fonts/(f+'.woff2')).read_bytes()))
notices='\n'.join((fonts/f).read_text() for f in ['cinzel-LICENSE.txt','im-fell-english-LICENSE.txt'])
page=page.replace('</head>','<!-- Typefaces · Cinzel and IM Fell English\n'+notices.replace('--','—')+'\n-->\n</head>')
page=page.replace('TABLEIMAGE',jpg(art/'table.png',93))
weather=p.parent/'06-weather'
if not weather.exists():weather=p
scene=['ranks.js','water.js','land.js','world.js']
ui=['sound.js','gilt.js','table.js','theatre.js','menu.js']
script="\n".join((weather/f).read_text() for f in scene)+"\n"+"\n".join(Path(f).read_text() for f in ui)
script=script.replace('WATCH_DATA',enc((weather/'watch.gz').read_bytes())).replace('WATCH_SKY',jpg(model/'horizon.png',94)).replace('WATCH_POSTER',jpg(art/'title.png',91))
script=script.replace('STORM_WAV',enc((weather/'title.wav').read_bytes())).replace('PRESS_WAV',enc((weather/'press.wav').read_bytes()))
page=page.replace('<!--SCENE-->',"<script>\n(()=>{\n'use strict';\n"+script+"\n})();\n</script>")
page=page.replace('GAME_SOURCE',json.dumps(gamepack(),ensure_ascii=False).replace('<',r'\u003c'))
assert 'WATCH_' not in page and 'FONTROMAN' not in page and page.count('__YEW_MODE__')==2
Path('Yew-Before-the-Volley.html').write_text(page)
print('Page',len(page.encode()),'bytes')
