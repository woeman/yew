"""Rebuild the offline review from the unchanged game, 07 packer and 09 table."""
from pathlib import Path
from base64 import b64encode
from io import BytesIO
import os, sys, subprocess, json
from PIL import Image
P=Path(__file__).resolve().parent
os.chdir(P)
ART=P.parent
PRE=ART/'09-campaign'
D=ART/'10-descent'
HALL=ART/'08-pavilion'
EARLIER=ART/'07-title'
WEATHER=ART/'06-weather'
FONTS=ART.parents[1]/'game/assets/fonts'
sys.path.insert(0,str(EARLIER))
import gamepack as gp
once=gp._once
def read(p):return p.read_text(encoding='utf8')
def collection(path,names):return '\n'.join(read(path/(n+'.js')) for n in names.split())
def enc(b):return b64encode(b).decode('ascii')
def jpg(fn,q):
 with Image.open(fn) as im,BytesIO() as buf:
  im.convert('RGB').save(buf,'JPEG',quality=q,optimize=True,subsampling=2)
  return 'data:image/jpeg;base64,'+enc(buf.getvalue())
base_ui=gp._battle_ui
def ui(src):
 s=base_ui(src)
 s=once(s,'import { tileDef, idx }','import { tileDef, idx, getField, N8 }')
 s=once(s,'import { resolveDecision,','import { frenchCouncil, resolveDecision,')
 s=once(s,'\nboot();', '\n'+collection(P,'scout aim signals brass')+'\nboot();')
 s=once(s,'  bindInput();','  bindAim(); bindInput();')
 s=once(s,'  hookEvents(G);','  hookEvents(G); soundHooks(G);')
 s=once(s,'    R.draw(G, dt);',"""    R.draw(G, dt);
    R.ctx.setTransform(R.dpr,0,0,R.dpr,0,0);
    if(showTrail)drawScout(R.ctx,G,R,R.time,quietMotion.matches);
    drawAim(R.ctx,G,R);
    fieldChrome(G,R);
    fieldListen(G,R.time);""")
 s=once(s,'R.pad.bottom = orders.offsetHeight; R.fit(g);','R.pad.bottom = orders.offsetHeight; R.fit(g); fitField(g,hud,orders,bar,row);')
 s=once(s,'  const showCards = save.get(','''  fieldCue('stop');
  const showCards = save.get(''')
 s=once(s,'    <div class="row choice" data-a="cards">','''    <button class="row choice" data-a="paths" style="width:100%;text-align:left"><span>Likely routes · ${showTrail?'On':'Off'}</span></button>
    <button class="row choice" data-a="sound" style="width:100%;text-align:left"><span>Battle sound · ${window.parent.fieldSound?.()?'On':'Off'}</span></button>
    <div class="row choice" data-a="cards">''')
 s=once(s,"    root.querySelector('[data-a=cards]').onclick", """    root.querySelector('[data-a=paths]').onclick=()=>{showTrail=!showTrail;save.set('scout',showTrail);closeSheet();buildBattleUI();showMenu()};
    root.querySelector('[data-a=sound]').onclick=()=>{window.parent.fieldSound?.(true);closeSheet();showMenu()};
    root.querySelector('[data-a=cards]').onclick""")
 return s
gp._battle_ui=ui
game=gp.gamepack()
game=once(game,'</style>',read(P/'field.css')+'\n</style>')
game=once(game,'<div id="app">','<div id="safe"></div><div id="app">')
# JS edits target exact single fragments, stopping if the underlying scene changes.
def gallery():
 s=read(PRE/'gallery.js')
 s=once(s,'[forge,varnish','[shafts,forge,varnish')
 s=once(s," const u=pavilionCamera(w,h,t,move,true,trail);",""" const p=passage?Math.min(1,(now-passage.start)/(flightTime*1000)):0;
  const u=passage?approachView(w,h,t,passage.id,Math.max(0,p)):pavilionCamera(w,h,t,move,true,trail);
  u.orders??=[-1,-1];""")
 s=once(s,'gl.drawArrays(gl.TRIANGLES,0,count);','gl.drawArrays(gl.TRIANGLES,0,count);if(passage)approachFrame(now,w,h);')
 s=once(s,'skip.onclick=jump;', 'skip.onclick=()=>passage?settle():jump();')
 s=once(s,'failed=true;live=false;', 'failed=true;live=false;if(passage)settle();')
 return s
def controls():
 s=read(PRE/'menu.js')
 s=s[:s.index('let source;')]+read(D/'depart.js')+'\n'+s[s.index('for(const [id,[name,line]]'):]
 s=once(s,'room.sync(war.open&&!frame,','room.sync(war.open&&(!frame||!!passage),')
 s=once(s,'window.yewSound(sound&&!frame,war.open&&!frame);',"""window.yewSound(sound,war.open&&!frame,!!frame);
 if(passage&&(!moving||!war.open||!room.available()))settle();""")
 s=once(s,'frame.remove();frame=null;', "if(passage)settle();window.playField?.stop();frame.remove();frame=null;")
 return s
def sound():
 s=read(PRE/'sound.js')
 s=once(s,'    bus=ctx.createGain();','    bus=ctx.createGain();window.playField=makeFoley(ctx,bus);')
 s=once(s,'(on,hall=false)=>','(on,hall=false,field=false)=>')
 s=once(s,'hall?0:.71','hall?0:field?.27:.71')
 s=once(s,"document.addEventListener('visibilitychange',volume);","document.addEventListener('visibilitychange',()=>{if(document.hidden)window.playField?.stop();volume()});")
 return s
scene='\n'.join([collection(HALL,'forge pavilion lights heirlooms'),collection(PRE,'coast armies maritime towns stage camera')])
augment=read(D/'tableau.js')
# The renderer and the two films share one set of transformations.
scene=subprocess.run(['node','-e',augment+"\nprocess.stdout.write(orderBuilders(require('fs').readFileSync(0,'utf8')))"],input=scene,capture_output=True,text=True,check=True).stdout
script='\n'.join([collection(WEATHER,'ranks water land world'),augment.split('function orderBuilders')[0],scene,read(D/'approach.js'),gallery(),read(PRE/'insignia.js'),read(P/'foley.js'),sound(),collection(EARLIER,'gilt table theatre'),controls()])
for tag,source in [('WATCH_DATA',enc((WEATHER/'watch.gz').read_bytes())),('WATCH_SKY',jpg(ART/'04-longbowman/horizon.png',85)),('WATCH_POSTER',jpg(ART/'03-direction/title.png',77))]:
 script=once(script,tag,source)
sounds={'STORM':WEATHER/'title.wav','PRESS':WEATHER/'press.wav','ROOM':HALL/'hall-mobile.wav','ENTER':HALL/'enter.wav'}
sounds.update({'FOLEY_'+n.upper():P/(n+'.wav') for n in 'deploy stake bow volley impact hooves horn'.split()})
for tag,path in sounds.items():script=once(script,tag+'_WAV',enc(path.read_bytes()))
page=read(PRE/'menu.html').replace('data:font/ttf','data:font/woff2').replace('Yew · The King’s Pavilion','Yew · Take the Field')
for tag,name in zip(['FONTROMAN','FONTBODY','FONTITALIC'],['cinzel-latin-600-normal','im-fell-english-latin-400-normal','im-fell-english-latin-400-italic']):
 page=once(page,tag,enc((FONTS/(name+'.woff2')).read_bytes()))
notices='\n'.join(read(FONTS/n) for n in ['cinzel-LICENSE.txt','im-fell-english-LICENSE.txt'])
page=once(page,'</head>','<!-- '+notices.replace('--','—')+' -->\n</head>')
page=once(page,'</style>',"""#war.descending #markers,#war.descending #back,#war.descending #ride{visibility:hidden}
#war.descending #skip span{bottom:auto;top:calc(15px + var(--top))}
</style>""")
page=once(page,'TABLEIMAGE',jpg(ART/'03-direction/table.png',81))
page=once(page,'<!--SCENE-->',"<script>\n(()=>{\n'use strict';\n"+script+"\n})();\n</script>")
page=once(page,'GAME_SOURCE',json.dumps(game,ensure_ascii=False).replace('<',r'\u003c'))
assert page.count('__YEW_MODE__')==2
Path('Yew-Take-the-Field.html').write_text(page)
print('Offline game',len(page.encode()),'bytes')
