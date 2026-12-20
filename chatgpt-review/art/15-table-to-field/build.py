"""Join the two published review builds without editing either source or live game."""
from pathlib import Path
import hashlib, json

here=Path(__file__).resolve().parent
def source(folder, name, blob):
    path=here.parent / folder / name
    if not path.is_file(): path=here / name
    raw=path.read_bytes()
    digest=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    if digest!=blob: raise ValueError(f'{path.name} changed. Check the integration points before upgrading.')
    return raw.decode()
def piece(name): return (here/name).read_text(encoding='utf8')
def edit(s,a,b,count=1):
    assert s.count(a)==count,(a[:58],s.count(a))
    return s.replace(a,b)

page=source('11-field','Yew-Take-the-Field.html','671377859b10a57c339f656d0cb4fb8776909c58')
drill=source('14-agincourt','Yew-Agincourt.html','7d1788cc0154e04ff261b7face423c0c0608c1ef')
drill=edit(drill,"}else if(phase==='intro'){","""}else if(phase==='intro'){
   control('back','',right,top,44,44,0,'War table');
   path([[right+26,top+13],[right+17,top+22],[right+26,top+31]],null,cream,2);
""")
drill=edit(drill,"(async function(){\n const field=",piece('dispatch.js')+"""
(async function(){
 const host=parent.yewSortie;
 let best=host.best(),finished=false;
 const field=""")
drill=edit(drill,"mode:'watch',mute:false","mode:'watch',mute:!host.audible()")
drill=edit(drill,"const reduced=matchMedia","const reduced=host.still()||matchMedia")
drill=edit(drill,"'restart','back','film'","'restart','back','film','continue'")
drill=edit(drill,"state.mute=!state.mute;sound.sync(state)","state.mute=!state.mute;host.audio(!state.mute);sound.sync(state)")
drill=edit(drill,"announced=false;dirty=true;prev=0","announced=false;finished=false;dirty=true;prev=0;document.getElementById('report').textContent=''")
drill=edit(drill,"}else if(id==='back'){","""}else if(id==='continue'||(id==='back'&&state.phase!=='film')){
     sound.stop();host.exit(window,id==='continue');return
   }else if(id==='back'){""")
drill=edit(drill,"if(state.phase==='pause')command('resume');else interrupt()",
 "if(state.phase==='pause')command('resume');else if(state.phase==='play')interrupt();else command('back')")
drill=edit(drill,"const hits=orders(c,w,h,state);","""const hits=state.phase==='end'?dispatch(c,w,h,state,best):orders(c,w,h,state);""")
drill=edit(drill,"if(state.t>=21.6)state.phase='end'","""if(state.t>=21.6){
             state.phase='end';
             if(!finished){
               finished=true;
               const held=outcome(state.s,state.t).held;
               if(held)best=host.record(window,state.s.shots.length);
               document.getElementById('report').textContent=(held?'Line held. ':'Line broken. ')+outcome(state.s,state.t).broken+' of 5 companies stopped. '+state.s.shots.length+' volleys used.'
             }
           }""")
drill=edit(drill," try{\n   const [paint]",""" function fail(message){
   sound.stop();status.hidden=false;status.textContent=message;
   document.getElementById('return').hidden=false;
   document.getElementById('return').onclick=()=>host.exit(window,false);
 }
 try{
   const [paint]""")
drill=edit(drill,"status.hidden=false;status.textContent='Graphics interrupted. Reload to restart.'","fail('Graphics interrupted. Return to the table and try again.')")
drill=edit(drill,"status.hidden=false;status.textContent=e.message||'Unable to open the field.';console.error(e)","fail(e.message||'Unable to open the field.');console.error(e)")
drill=edit(drill,"<output>","""<span id="report" role="status" style="position:absolute;clip-path:inset(50%)"></span>
<button id="return" hidden>War table</button><output>""")
drill=edit(drill,"</style>","""#return{z-index:10;top:63%;bottom:auto;left:50%;translate:-50%;width:148px;height:49px;color:#ffedcc;background:#461813;border:1px solid #c09957;font:19px Fell,serif}
button:focus-visible{outline:2px solid #fff1c8;outline-offset:-3px}
</style>""")
drill=edit(drill,'(async function(){\n const host','window.Yew=true;\n(async function(){\n const host')

# The page keeps the original game frame and its eight launch keys.
page=edit(page,'Yew · Take the Field','Yew · From Table to Field',2)
page=edit(page,'<button id="ride"','<button id="sortie" class="slab" hidden>Six volleys</button>\n <button id="ride"')
page=edit(page,'</style>',"""#war.descending #sortie,#war.pan #sortie,#sortie[hidden]{display:none!important}
</style>""")
page=edit(page,'function drawInsignia(',piece('plates.js')+'\nfunction drawInsignia(')
page=edit(page,"'Plant stakes and hold the gap between the woods.','England",
          "(state.best?'Best defence in '+state.best+' volleys.':'Build your line or command six volleys.'),'England",2)
page=edit(page,"agincourt:'the gap'","agincourt:state.best?'in ':'or command'",2)
page=edit(page," hits.ride=[center-W/2,rideY-H/2,W,H];",""" if(selected==='agincourt'){
  twinOrders(c,hits,center,rideY,sideW,H,scale,state);
  c.restore();return hits
 }
 hits.ride=[center-W/2,rideY-H/2,W,H];""",2)
page=edit(page,"let won={},instant=false;","let won={},instant=false;\n"+piece("bridge.js"))
page=edit(page,"const opts={safeTop:","const opts={best:personalBest,safeTop:")
page=edit(page,"$('ride').textContent=id==='march'?'Begin the march':'Begin battle';","""$('ride').textContent=id==='march'?'Begin the march':id==='agincourt'?'Tower defence':'Begin battle';
 $('sortie').hidden=id!=='agincourt';
 if(id==='agincourt')$('battle').textContent='Agincourt. Choose tower defence or six volleys.'+(personalBest?' Best defence in '+personalBest+' volleys.':'');""")
page=edit(page,"window.yewSound(sound,war.open&&!frame,!!frame);","window.yewSound(sound&&(!frame?.isSortie||!!passage),war.open&&!frame,!!frame);")
page=edit(page,'window.yewLaunch=id=>{',"""window.yewLaunch=(id,short=false)=>{
 if(short&&id!=='agincourt')return;""")
page=edit(page,"child.title=choices[id][0];child.inert=travel;","child.isSortie=short;child.title=short?'Agincourt · Six volleys':choices[id][0];child.inert=travel;")
page=edit(page," source??=JSON.parse($('game').textContent);\n child.srcdoc=source.replace('__YEW_MODE__',id);",""" if(short){
   child.srcdoc=JSON.parse($('six').textContent)
 }else{
   source??=JSON.parse($('game').textContent);
   child.srcdoc=source.replace('__YEW_MODE__',id)
 }""")
page=edit(page,"$('ride').onclick=()=>window.yewLaunch(selected);","""$('ride').onclick=()=>window.yewLaunch(selected);
 $('sortie').onclick=()=>{if(war.open&&selected==='agincourt')window.yewLaunch(selected,true)};""")
page=edit(page,'<script type="application/json" id="game">',
 '<script type="application/json" id="six">'+json.dumps(drill,ensure_ascii=False).replace('<',r'\u003c')+'</script>\n<script type="application/json" id="game">')
dest=here/'Yew-From-Table-to-Field.html'
dest.write_bytes(page.encode('utf8'))
print(dest.name,dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
