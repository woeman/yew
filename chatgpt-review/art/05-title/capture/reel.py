"""Replay render data from Yew WebGL2 against local ANGLE ES3.1 + Vulkan SwiftShader."""
import json,sys,ctypes as c,time,struct
from pathlib import Path
from PIL import Image
from angle import g, ctx, I, B, P, fn
F=c.c_float
U=c.c_uint
S=c.c_char_p
def gl(name,*types,ret=None):return fn(g,'gl'+name,ret,*types)
def check(name):
 e=g.glGetError()
 if e:raise ValueError(f'GL error {hex(e)} at {name}')
def obj(kind):
 v=U();gl('Gen'+kind,I,P)(1,B(v));return v.value
def status(kind,id,expected):
 ok=I();gl('Get'+kind+'iv',U,U,P)(id,expected,B(ok))
 out=c.create_string_buffer(32768);gl('Get'+kind+'InfoLog',U,I,P,P)(id,32768,None,out)
 if out.value:print(kind,out.value.decode())
 if not ok.value:raise ValueError(kind+' compilation/link failure')
def prog(v,f):
 p=gl('CreateProgram',ret=U)()
 for tag,src in [(0x8B31,v),(0x8B30,f)]:
  shader=gl('CreateShader',U,ret=U)(tag)
  ptr=S(src.encode());gl('ShaderSource',U,I,P,P)(shader,1,B(ptr),None)
  gl('CompileShader',U)(shader)
  status('Shader',shader,0x8B81)
  gl('AttachShader',U,U)(p,shader)
  gl('DeleteShader',U)(shader)
 gl('LinkProgram',U)(p);status('Program',p,0x8B82)
 gl('UseProgram',U)(p)
 check('program')
 return p
def tex():
 im=Image.open(Path(__file__).resolve().parents[2]/'04-longbowman/horizon.png').convert('RGB')
 t=obj('Textures');gl('ActiveTexture',U)(0x84C0);gl('BindTexture',U,U)(0x0de1,t)
 gl('PixelStorei',U,I)(0x0CF5,1)
 gl('TexImage2D',U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8051,*im.size,0,0x1907,0x1401,im.tobytes())
 for tag,value in [(0x2801,0x2703),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:
  gl('TexParameteri',U,U,I)(0x0DE1,tag,value)
 gl('GenerateMipmap',U)(0x0DE1)
 check('texture')
def buf(target,value):
 n=obj('Buffers');gl('BindBuffer',U,U)(target,n)
 gl('BufferData',U,c.c_ssize_t,P,U)(target,len(value),value,0x88E4)
 return n
def draw(d,path,location):
 layer=d['layer']
 gl('Uniform1f',I,F)(location('uLayer'),float(layer))
 gl('Enable' if layer else 'Disable',U)(0x0B71)
 gl('DepthMask',c.c_ubyte)(1 if layer in [1,2] else 0)
 verts=(path/d['vertices']).read_bytes()
 indices=(path/d['indices']).read_bytes()
 assert len(verts)%52==len(indices)%12==0
 v=buf(0x8892,verts);i=buf(0x8893,indices)
 for loc,(comp,offset) in enumerate([(3,0),(3,12),(4,24),(3,40)]):
  gl('EnableVertexAttribArray',U)(loc)
  gl('VertexAttribPointer',U,I,U,c.c_ubyte,I,P)(loc,comp,0x1406,0,52,P(offset))
 gl('DrawElements',U,I,U,P)(4,len(indices)//4,0x1405,None)
 check('layer '+str(layer))
 gl('DeleteBuffers',I,P)(2,(U*2)(v,i))

def render(file,doc):
 start=time.monotonic()
 w,h=doc['width'],doc['height']
 p=program
 def loc(name):return gl('GetUniformLocation',U,S,ret=I)(p,name.encode())
 gl('Uniform1i',I,I)(loc('uSky'),0)
 for name,vals in doc['uniforms'].items():
  if name=='uSky':continue
  if not isinstance(vals,list):vals=[vals]
  l=loc(name)
  if l<0:print('Unused uniform',name);continue
  data=(F*len(vals))(*vals)
  if len(vals)<=4:gl('Uniform'+str(len(vals))+'fv',I,I,P)(l,1,data)
  elif len(vals)%16==0:gl('UniformMatrix4fv',I,I,c.c_ubyte,P)(l,len(vals)//16,0,data)
  else:raise ValueError((name,len(vals)))
  check('uniform '+name)
 gl('Viewport',I,I,I,I)(0,0,w,h)
 gl('ClearColor',F,F,F,F)(0.,0.,0.,1.)
 gl('DepthMask',c.c_ubyte)(1);gl('ClearDepthf',F)(1.)
 gl('Clear',U)(0x4100)
 gl('DepthFunc',U)(0x0203);gl('Enable',U)(0x0be2);gl('Disable',U)(0x0b44)
 gl('BlendFunc',U,U)(0x0302,0x0303)
 check('state')
 for d in doc['draws']: draw(d,file.parent,loc)
 pixels=c.create_string_buffer(w*h*4)
 gl('ReadPixels',I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,pixels)
 check('read')
 # EGL starts at the bottom scanline, PNG starts at the top.
 im=Image.frombytes('RGBA',(w,h),pixels.raw,'raw','RGBA',0,-1)
 im.convert('RGB').save('rushes/%04d.jpg'%frame,quality=98)

 print('Saved frame',frame,(w,h),'in',round(time.monotonic()-start,3),'seconds.')

Path('rushes').mkdir(exist_ok=True)
doc=json.loads(Path('mobile.json').read_text())
doc['width'],doc['height']=420,910
assert ctx(width=420,height=910)
tex()
gl('BindVertexArray',U)(obj('VertexArrays'))
program=prog(doc['vert'],doc['frag'])
for frame,u in enumerate(json.loads(Path('move.json').read_text()),1):
 doc['uniforms']=u
 render(Path('view.json'),doc)
