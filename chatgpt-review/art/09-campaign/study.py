"""Build the optional inspection tool. Shares the campaign mesh, lights and shader."""
from pathlib import Path
from base64 import b64encode
import os
p=Path(__file__).resolve().parent
os.chdir(p)
hall=p.parent/'08-pavilion'
if not hall.exists():hall=p
fonts=p.parent.parent.parent/'game'/'assets'/'fonts'
if not fonts.exists():fonts=p.parent/'game'/'assets'/'fonts'
def payload(f):return b64encode(f.read_bytes()).decode()
page=(p/'study-ui.html').read_text()
parts=[(hall,'forge pavilion lights heirlooms'),(p,'coast armies maritime towns stage camera study-camera gallery')]
scripts='\n'.join((path/(name+'.js')).read_text() for path,names in parts for name in names.split())
assert scripts.count('const u=pavilionCamera(w,h,t,move,true,trail);')==1
scripts=scripts.replace('const u=pavilionCamera(w,h,t,move,true,trail);','const u=orbit(w,h,t,now);')
page=page.replace('ROMAN',payload(fonts/'cinzel-latin-600-normal.woff2')).replace('ENGLISH',payload(fonts/'im-fell-english-latin-400-normal.woff2'))
page=page.replace('STILL','data:image/jpeg;base64,'+payload(p/'Pavilion-Wide.jpg')).replace('base64,BED','base64,'+payload(hall/'hall-mobile.wav'))
page=page.replace('// CONTENT',scripts)
copy='\n'.join((fonts/f).read_text() for f in ['cinzel-LICENSE.txt','im-fell-english-LICENSE.txt'])
page=page.replace('</head>','<!-- '+copy.replace('--','—')+' -->\n</head>')
Path('Yew-In-the-Round.html').write_text(page)
print(len(page.encode()),'bytes')
