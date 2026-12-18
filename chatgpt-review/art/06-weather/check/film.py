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
def capture(doc,folder):
 w,h=doc['width'],doc['height']
 folder.mkdir(exist_ok=True)
 p=prog(doc['vert'],doc['frag'])
 locations={}
 def loc(name):
  if name not in locations:locations[name]=gl('GetUniformLocation',U,S,ret=I)(p,name.encode())
  return locations[name]
 gl('Uniform1i',I,I)(loc('uSky'),0)
 batches=[]
 for d in doc['draws']:
  vv=obj('VertexArrays')
  gl('BindVertexArray',U)(vv)
  verts=Path(d['vertices']).read_bytes()
  indices=Path(d['indices']).read_bytes()
  buf(0x8892,verts);buf(0x8893,indices)
  for k,(comp,offset) in enumerate([(3,0),(3,12),(4,24),(3,40)]):
   gl('EnableVertexAttribArray',U)(k)
   gl('VertexAttribPointer',U,I,U,c.c_ubyte,I,P)(k,comp,0x1406,0,52,P(offset))
  batches.append((d['layer'],vv,len(indices)//4))
 gl('Viewport',I,I,I,I)(0,0,w,h)
 gl('ClearColor',F,F,F,F)(0.,0.,0.,1.)
 gl('ClearDepthf',F)(1.)
 gl('DepthFunc',U)(0x0203);gl('Enable',U)(0x0be2);gl('Disable',U)(0x0b44)
 gl('BlendFunc',U,U)(0x0302,0x0303)
 pixels=c.create_string_buffer(w*h*4)
 start=time.monotonic()
 for j,u in enumerate(doc['frames']):
  dest=folder/('%04d.jpg'%j)
  if dest.exists():continue
  for name,vals in u.items():
   l=loc(name)
   data=(F*len(vals))(*vals)
   if len(vals)<=4:gl('Uniform'+str(len(vals))+'fv',I,I,P)(l,1,data)
   else:gl('UniformMatrix4fv',I,I,c.c_ubyte,P)(l,len(vals)//16,0,data)
  gl('DepthMask',c.c_ubyte)(1);gl('Clear',U)(0x4100)
  for layer,vv,count in batches:
   gl('BindVertexArray',U)(vv)
   gl('Uniform1f',I,F)(loc('uLayer'),float(layer))
   gl('Enable' if layer else 'Disable',U)(0x0B71)
   gl('DepthMask',c.c_ubyte)(1 if layer in [1,2,4] else 0)
   gl('DrawElements',U,I,U,P)(4,count,0x1405,None)
  gl('ReadPixels',I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,pixels)
  check('read')
  im=Image.frombytes('RGBA',(w,h),pixels.raw,'raw','RGBA',0,-1)
  im.convert('RGB').save(dest,quality=96,subsampling=0)
  if j%24==0 or j==479: print(dest,round(time.monotonic()-start,2),flush=True)
 gl('DeleteProgram',U)(p)
if __name__=='__main__':
 assert ctx(width=960,height=1040)
 tex()
 for name in sys.argv[1:]:
  capture(json.loads(Path(name+'.json').read_text()),Path(name))
