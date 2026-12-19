"""Periodic microrelief tile for the Agincourt field. R,G encode slopes, B height, A debris."""
import numpy as np
from PIL import Image
s = 1024
r = np.random.default_rng(1415)
def noise(nx,ny):
    a=r.random((ny,nx)).astype('f')
    b=Image.fromarray(np.tile(a,(3,3))).resize((3*s,3*s),Image.Resampling.BICUBIC)
    return np.array(b)[s:s*2,s:s*2]-.5
y,x = np.mgrid[0:s,0:s]/s
long = noise(4,16)
cut = noise(13,73)
furrow = .14*np.sin(2*np.pi*(y*27+long*.5+.29*cut+noise(31,125)*.25))
grain = .39*noise(82,140)+.29*noise(224,260)+.25*noise(539,588)+.17*noise(s,s)
h = .39*noise(5,8)+.45*long+.27*noise(16,35)+furrow+.25*cut+grain
bits = np.zeros_like(h)
# Heavy hooves leave raised rims in the clay.
for j in range(15):
    g=r.random()
    for i in range(27):
        a=int(((i+r.random()*.47)/27)*s)
        b=int(((g+.025*r.random()+.008*np.sin(i*.6))%1)*s)
        I,J=np.mgrid[-17:18,-17:18]
        z=r.normal(0,.19)
        q=I*np.cos(z)-J*np.sin(z)
        p=J*np.cos(z)+I*np.sin(z)
        d=np.hypot(q/7,p/9)
        h[(I+b)%s,(J+a)%s]+= (.21*np.exp(-15*(d-1.28)**2)-.32*np.exp(-10*(d-.83)**2)-.24*(d<1))*(p<5)
for i in range(6100):
    a,b=r.integers(0,s,2)
    k=r.uniform(-1.1,1.1)
    t=np.arange(r.integers(3,17))
    bits[(b+t*np.sin(k)).astype(int)%s,(a+t*np.cos(k)).astype(int)%s]=r.random()
h += bits*.15
dx,dy = [(np.roll(h,1,i)-np.roll(h,-1,i)) for i in (1,0)]
out=np.stack([.5+dx*.91,.5+dy*.91,.48+h*.65,.37+bits*.49+grain*1.02],axis=-1)
Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).convert('RGB').save('loam.jpg',quality=87,subsampling=0)
