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
def display():
 data=sys.stdin.buffer.read()
 doc=json.loads(Path('scenes.json').read_text())
 assert len(data)==doc['n']+768*768*4
 assert ctx(width=960,height=1040)
 t=obj('Textures');gl('ActiveTexture',U)(0x84C0);gl('BindTexture',U,U)(0x0de1,t)
 gl('TexImage2D',U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058,768,768,0,0x1908,0x1401,data[doc['n']:])
 for tag,value in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x2901),(0x2803,0x2901)]:gl('TexParameteri',U,U,I)(0x0DE1,tag,value)
 check('texture')
 program=prog(doc['vert'],doc['frag'])
 def loc(k):return gl('GetUniformLocation',U,S,ret=I)(program,k.encode())
 gl('Uniform1i',I,I)(loc('marks'),0)
 gl('BindVertexArray',U)(obj('VertexArrays'))
 gl('BindBuffer',U,U)(0x8892,obj('Buffers'))
 gl('BufferData',U,c.c_ssize_t,P,U)(0x8892,doc['n'],data[:doc['n']],0x88e4)
 for j,(size,offset) in enumerate([(3,0),(3,12),(4,24),(4,40)]):
  gl('EnableVertexAttribArray',U)(j);gl('VertexAttribPointer',U,I,U,c.c_ubyte,I,P)(j,size,0x1406,0,56,P(offset))
 gl('Enable',U)(0x0B71);gl('DepthFunc',U)(0x0203)
 gl('ClearColor',F,F,F,F)(.08,.07,.064,1.)
 for name in sys.argv[1:]:
  start=time.monotonic();folder=Path(name);folder.mkdir(exist_ok=True)
  for j,u in enumerate(doc['sets'][name]):
   w,h=u['screen'];dest=folder/('%04d.jpg'%j)
   for k,val in u.items():
    v=(F*len(val))(*val)
    gl('Uniform'+str(len(val))+'fv',I,I,P)(loc(k),1,v)
   gl('Viewport',I,I,I,I)(0,0,w,h);gl('Clear',U)(0x4100)
   gl('DrawArrays',U,I,I)(4,0,doc['n']//56)
   buf=c.create_string_buffer(w*h*4)
   gl('ReadPixels',I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,buf)
   check('read')
   im=Image.frombytes('RGBA',(w,h),buf.raw,'raw','RGBA',0,-1)
   im.convert('RGB').save(dest,quality=95,subsampling=0)
   if not j%24 or len(doc['sets'][name])<10:print(dest,round(time.monotonic()-start,3),flush=True)
display()
