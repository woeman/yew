"""Attach the relief renderer to the existing game. Fail on an unexpected patch point."""
from prepare import *
import json,hashlib

def gpu():
    s=old('painter.js').split(' return (s,t,mode,reduced)=>')[0]
    s=edit(s,'const model=models(data);','const model=cast16(data);')
    s=edit(s,'const buffers=model.meshes.map(({v,ind})=>{','function upload({v,ind}){\n   const handles=[];')
    s=edit(s,'gl.bindBuffer(kind,gl.createBuffer());','const b=gl.createBuffer();handles.push(b);gl.bindBuffer(kind,b);')
    s=edit(s,'return {vao,length:ind.length}\n });\n model.meshes.length=0;', 'return {vao,handles,length:ind.length}\n }\n const buffers=model.meshes.map(upload);')
    s=edit(s,'256,96','256,256')
    return s+' return paint16(canvas,gl,T,loc,model,buffers,upload)\n}\n'+piece('web.js')

def integrate(s):
    s=edit(s,'cameraViews(g).find','views16(g).find')
    s=edit(s,'const views = cameraViews(g);','const views = views16(g);')
    s=edit(s,'function fieldLayout(','''function views16(g){
 const views=cameraViews(g);
 if(R?.use3D)views.splice(2,0,{id:'pursuit',name:'Pursuit',blurb:'Follow the advance. Drag to look around.'});
 return views
}
function fieldLayout(''')
    s=edit(s,'R = new Renderer(canvas, A);','''R = new Renderer(canvas, A);
  await R.init16(save.get('relief',true));
  R.onFallback=()=>{
   view.cam='field';view.pan={x:0,y:0};
   buildBattleUI();toast('3D unavailable. Continuing in the painted view.')
  };''')
    for a,r in [
        ('R.setCamera(G, cameraTarget(G, view.cam, R.ui.select, view.pan), dt);',
           "R.setCamera(G, view.cam==='pursuit'?R.chase(G,view.pan):cameraTarget(G, view.cam, R.ui.select, view.pan), dt);"),
        ('(e.clientY - down.y) / R.s','(e.clientY - down.y) / (R.sy||R.s)'),
        ('(Math.floor(i / g.W) + .5) * scale','(Math.floor(i / g.W) + .5) * (R.sy||scale)'),
        ('scale * g.W, scale * g.H','scale * g.W, (R.sy||scale) * g.H'),
        ('c.rect(r.ox, r.oy, g.W * s, g.H * s);','c.rect(r.ox, r.oy, g.W * s, g.H * (r.sy||s));'),
        ('circle(spot.x, spot.y, s * range);','c.beginPath();c.ellipse(spot.x,spot.y,s*range,(r.sy||s)*range,0,0,Math.PI*2);'),
        ('c.translate(spot.x, spot.y);','c.translate(spot.x, spot.y);c.scale(1,r.k||1);')]:
        s=edit(s,a,r)
    button='    <button class="row choice" data-a="paths"'
    s=edit(s,button,'''    <button class="row choice" data-a="relief" style="width:100%;text-align:left" @@{R.relief?'':'disabled'}><span>Battlefield · @@{R.use3D?'3D':R.relief?'Painted':'Painted (3D unavailable)'}</span></button>
'''.replace('@@','$')+button)
    paths="    root.querySelector('[data-a=paths]').onclick"
    s=edit(s,paths,'''    root.querySelector('[data-a=relief]').onclick=()=>{
     if(!R.relief)return;
     R.use3D=!R.use3D;save.set('relief',R.use3D);
     R.cam=null;view.pan={x:0,y:0};view.cam='field';
     closeSheet();buildBattleUI();showMenu()
    };
'''+paths)
    code='const relief16=(()=>{\n'+scene()+'\n'+gpu()+'\n'+piece('overlay.js')+'''
return {battlefield16,plan16,chase16,marks16}
})();
class Renderer {
  async init16(enabled){
    try{this.relief=await relief16.battlefield16();this.use3D=enabled}
    catch(e){this.relief=null;this.use3D=false;console.warn('Using painted field',e)}
  }
  chase(g,pan){return relief16.chase16(g,this.ui.select,pan,this.track??={})}
  field16(g,dt){
    if(!this.use3D)return false;
    const c=this.ctx;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);
    try{
      if(!this.atmosphere.motion.matches&&!g.paused)this.atmosphere.time+=dt;
      this.relief(this,g,dt);
      relief16.marks16(c,g,this,this.ui,this.time);
      return true
    }catch(e){
      console.warn('Returning to painted field',e);
      this.use3D=false;this.relief=null;this.cam=null;this.k=1;this.sy=0;
      this.onFallback();this.fit(g);return false
    }
  }
'''
    s=edit(s,'class Renderer {',code)
    s=edit(s,'  fit(g) {\n    const availW','''  fit(g) {
    if(this.use3D){
      this.setCamera(g,this.camGoal||{fit:true},0,!this.cam);
      return
    }
    this.sy=0;this.k=1;
    const availW''')
    s=edit(s,'    this.camGoal = target;','''    this.camGoal = target;
    if(this.use3D){
      Object.assign(this,relief16.plan16(g,target,this.w,this.h,this.pad,this.cam,dt,snap));
      return
    }
    this.k=1;this.sy=0;''')
    for a,r in [
        ('(py - this.oy) / this.s','(py - this.oy) / (this.sy||this.s)'),
        ('this.oy + y * this.s','this.oy + y * (this.sy||this.s)'),
        ('    this.time += dt;\n    const ctx = this.ctx, s = this.s, dpr = this.dpr;', '''    this.time += dt;
    const active=this.field16(g,dt);
    const ctx = this.ctx, s = this.s, dpr = this.dpr;
    if(!active){'''),
        ('    this.ensureDecals(g);','    this.ensureDecals(g);\n    }'),
        ('ctx.translate(this.ox, this.oy); ctx.scale(s, s);','ctx.translate(this.ox, this.oy); ctx.scale(s, this.sy||s);'),
        ('    this.atmosphere.ground(this, g, dt);','    if(!active)this.atmosphere.ground(this, g, dt);'),
        ('    if (this.decalN) ctx.drawImage','    if (!active && this.decalN) ctx.drawImage'),
        ('    for (const st of g.structs) if (st.def.ground) drawDitch','    if(!active)for (const st of g.structs) if (st.def.ground) drawDitch'),
        ('    // depth-sorted actors','    if(!active){\n    // depth-sorted actors'),
        ('    // selection corners','    }\n    // selection corners'),
        ('    drawVolley(ctx, g, this.atmosphere);','    if(!active)drawVolley(ctx, g, this.atmosphere);')]:
        s=edit(s,a,r)
    return s

if __name__=='__main__':
    prepare()
    page=prev.read_text()
    token='id="game">'
    start=page.index(token)+len(token)
    end=page.index('</script>',start)
    game=integrate(json.loads(page[start:end]))
    (here/'tmp'/'app.js').write_text(game.split('<script>')[1].split('</script>')[0])
    page=page[:start]+json.dumps(game,ensure_ascii=False).replace('<',r'\u003c')+page[end:]
    page=edit(page,'Yew · From Table to Field','Yew · The Bend at Crécy',2)
    out=here/'Yew-The-Bend.html'
    out.write_text(page,encoding='utf-8')
    print(out.name,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
