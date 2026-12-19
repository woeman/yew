"""Offline GLES3 capture with local ANGLE libraries on a Mac.
Set ANGLE_LIB_DIR to the folder containing libEGL and libGLESv2.
YEW_DRIVER can be swift, gl or metal.
"""
import os, sys, ctypes as c
from pathlib import Path

def library_dir():
    custom=os.getenv('ANGLE_LIB_DIR')
    choices=([Path(custom)] if custom else [
        Path('/Applications')/(app+'.app')/'Contents/Frameworks/Electron Framework.framework/Versions/A/Libraries'
        for app in ('Obsidian','Discord')])
    for folder in choices:
        if all((folder/name).is_file() for name in ('libEGL.dylib','libGLESv2.dylib')):
            return folder
    raise RuntimeError('Supply a local ANGLE build using ANGLE_LIB_DIR')

folder=library_dir()
icd=folder/'vk_swiftshader_icd.json'
if icd.exists():os.environ['VK_ICD_FILENAMES']=str(icd)
P=c.c_void_p; I=c.c_int; B=c.byref
g=c.CDLL(str(folder/'libGLESv2.dylib'),mode=c.RTLD_GLOBAL)
e=c.CDLL(str(folder/'libEGL.dylib'),mode=c.RTLD_GLOBAL)
def fn(lib,name,r,*args):
    f=getattr(lib,name);f.restype=r;f.argtypes=args;return f
def arr(*vals):return (I*(len(vals)+1))(*vals,0x3038)
def ctx(device=None,width=1024,height=1024):
    device=device or os.getenv('YEW_DRIVER','swift')
    addr=fn(e,'eglGetProcAddress',P,c.c_char_p)(b'eglGetPlatformDisplayEXT')
    if not addr:return False
    get=c.CFUNCTYPE(P,I,P,P)(addr)
    attrs={'swift':[0x3450,0x3209,0x3487], 'vk':[0x3450], 'gl':[0x320D], 'metal':[0x3489]}[device]
    disp=get(0x3202,None,arr(0x3203,*attrs))
    if not disp:return False
    if not fn(e,'eglInitialize',I,P,P,P)(disp,None,None):return False
    cfg=P();n=I()
    cfgAttr=arr(0x3033,1,0x3040,64,0x3024,8,0x3023,8,0x3022,8,0x3025,24)
    if not fn(e,'eglChooseConfig',I,P,P,P,I,P)(disp,cfgAttr,B(cfg),1,B(n)) or not n.value:return False
    surface=fn(e,'eglCreatePbufferSurface',P,P,P,P)(disp,cfg,arr(0x3057,width,0x3056,height))
    context=fn(e,'eglCreateContext',P,P,P,P,P)(disp,cfg,None,arr(0x3098,3))
    if not surface or not context or not fn(e,'eglMakeCurrent',I,P,P,P,P)(disp,surface,surface,context):return False
    qs=fn(g,'glGetString',c.c_char_p,I)
    print(qs(0x1F01),qs(0x1F02),file=sys.stderr,flush=True)
    return True
if __name__=='__main__':print(ctx(*sys.argv[1:]))
