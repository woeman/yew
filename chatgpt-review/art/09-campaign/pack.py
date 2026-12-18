"""Build the playable title, pavilion and campaigns from the reviewed game tree."""
from pathlib import Path
from base64 import b64encode
from io import BytesIO
from PIL import Image
import os,sys,json
p=Path(__file__).resolve().parent
os.chdir(p)
a=p.parent if (p.parent/'07-title').is_dir() else p.parent/'art'
title=a/'07-title'
sys.path.insert(1,str(title))
from gamepack import gamepack
weather=a/'06-weather'
hall=a/'08-pavilion' if (a/'08-pavilion'/'forge.js').exists() else p
model=a/'04-longbowman'
art=a/'03-direction'
fonts=a.parent.parent/'game'/'assets'/'fonts'
if not fonts.exists():fonts=a.parent/'game'/'assets'/'fonts'
def enc(content):return b64encode(content).decode()
def jpg(fn,q):
 with Image.open(fn) as im,BytesIO() as buf:
  im.convert('RGB').save(buf,'JPEG',quality=q,optimize=True,subsampling=2)
  return 'data:image/jpeg;base64,'+enc(buf.getvalue())
page=(p/'menu.html').read_text().replace('data:font/ttf','data:font/woff2')
for tag,f in zip(['FONTROMAN','FONTBODY','FONTITALIC'],['cinzel-latin-600-normal','im-fell-english-latin-400-normal','im-fell-english-latin-400-italic']):
 page=page.replace(tag,enc((fonts/(f+'.woff2')).read_bytes()))
notices='\n'.join((fonts/f).read_text() for f in ['cinzel-LICENSE.txt','im-fell-english-LICENSE.txt'])
page=page.replace('</head>','<!-- Typefaces · Cinzel and IM Fell English\n'+notices.replace('--','—')+'\n-->\n</head>')
page=page.replace('TABLEIMAGE',jpg(art/'table.png',81))
parts=[(weather,'ranks water land world'),(hall,'forge pavilion lights heirlooms'),(p,'coast armies maritime towns stage camera gallery insignia sound'),(title,'gilt table theatre'),(p,'menu')]
script='\n'.join((path/(s+'.js')).read_text() for path,list_ in parts for s in list_.split())
script=script.replace('WATCH_DATA',enc((weather/'watch.gz').read_bytes())).replace('WATCH_SKY',jpg(model/'horizon.png',85)).replace('WATCH_POSTER',jpg(art/'title.png',77))
for tag,path in [('STORM_WAV',weather/'title.wav'),('PRESS_WAV',weather/'press.wav'),('ROOM_WAV',hall/'hall-mobile.wav'),('ENTER_WAV',hall/'enter.wav')]:
 assert script.count(tag)==1
 script=script.replace(tag,enc(path.read_bytes()))
page=page.replace('<!--SCENE-->',"<script>\n(()=>{\n'use strict';\n"+script+"\n})();\n</script>")
page=page.replace('GAME_SOURCE',json.dumps(gamepack(),ensure_ascii=False).replace('<',r'\u003c'))
assert 'WATCH_' not in page and 'FONTROMAN' not in page and page.count('__YEW_MODE__')==2
Path('Yew-Kings-Pavilion.html').write_text(page)
print('Page',len(page.encode()),'bytes')
