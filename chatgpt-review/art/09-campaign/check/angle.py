import os,sys,ctypes as c
from pathlib import Path
d=os.environ['ANGLE_LIB_DIR'].rstrip('/')+'/'
os.environ['VK_ICD_FILENAMES']=d+'vk_swiftshader_icd.json'
P=c.c_void_p; I=c.c_int; B=c.byref
g=c.CDLL(d+'libGLESv2.dylib',mode=c.RTLD_GLOBAL)
e=c.CDLL(d+'libEGL.dylib',mode=c.RTLD_GLOBAL)
def fn(lib,name,r,*args):
 f=getattr(lib,name);f.restype=r;f.argtypes=args;return f
def arr(*vals):return (I*(len(vals)+1))(*vals,0x3038)
def ctx(device='swift',width=1024,height=1024):
 query=fn(e,'eglQueryString',c.c_char_p,P,I)
 if __name__=='__main__':print(query(None,0x3055))
 addr=fn(e,'eglGetProcAddress',P,c.c_char_p)(b'eglGetPlatformDisplayEXT')
 get=c.CFUNCTYPE(P,I,P,P)(addr)
 attrs={'null':[0x3202], 'swift':[0x3450,0x3209,0x3487], 'vk':[0x3450], 'gl':[0x320D], 'metal':[0x3489]}[device]
 disp=get(0x3202,None,arr(0x3203,*attrs));print('disp',disp,flush=True)
 if not disp:return False
 if not fn(e,'eglInitialize',I,P,P,P)(disp,None,None):print('init fail',hex(e.eglGetError()));return False
 cfg=P();n=I()
 cfgAttr=arr(0x3033,1,0x3040,64,0x3024,8,0x3023,8,0x3022,8,0x3025,24)
 if not fn(e,'eglChooseConfig',I,P,P,P,I,P)(disp,cfgAttr,B(cfg),1,B(n)) or not n.value:return False
 surface=fn(e,'eglCreatePbufferSurface',P,P,P,P)(disp,cfg,arr(0x3057,width,0x3056,height))
 context=fn(e,'eglCreateContext',P,P,P,P,P)(disp,cfg,None,arr(0x3098,3))
 print('surface',surface,'context',context,flush=True)
 if not surface or not context or not fn(e,'eglMakeCurrent',I,P,P,P,P)(disp,surface,surface,context):return False
 qs=fn(g,'glGetString',c.c_char_p,I);print(qs(0x1F01),qs(0x1F02),flush=True)
 return True
if __name__=='__main__':print(ctx(sys.argv[1]))
