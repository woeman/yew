"""Yew / body garment and hood. All lengths are metres. Skin in neutral pose."""
import bpy, numpy as np, math, random
from math import pi, sin, cos, exp, sqrt, atan2
from mathutils import Vector

TAU=2*pi
def clamp(x):return min(1.,max(0.,x))
def smooth(x):
    f=clamp(x)
    return f*f*(3.-2.*f)
def bell(x,s):return exp(-((x/s)**2))

def _bitmap(name,rgb,linear=False):
    n=rgb.shape[0]
    im=bpy.data.images.new(name,width=n,height=n,alpha=False,float_buffer=False)
    im.colorspace_settings.name='Non-Color' if linear else 'sRGB'
    rgba=np.ones((n,n,4),dtype=np.float32)
    rgba[:,:,:3]=np.clip(rgb,0,1)
    im.pixels.foreach_set(rgba.ravel())
    im.update()
    im.pack()
    return im

def fabric(is_wool=False):
    name='Storm wool' if is_wool else 'Field linen'
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True
    tree=m.node_tree; link=tree.links.new; new=tree.nodes.new
    p=tree.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=.82 if is_wool else .71
    p.inputs['Specular IOR Level'].default_value=.25
    # Periodic fabric maps, procedural without external files.
    n=256 if is_wool else 512
    y,x=np.mgrid[:n,:n]/n
    rng=np.random.default_rng(112+int(is_wool))
    def noise(nx,ny=0):
        ny=ny or nx
        d=rng.standard_normal((ny,nx))
        ax=x*nx; ay=y*ny
        i=ax.astype('int32');j=ay.astype('int32')
        dx=ax-i;dy=ay-j
        dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy)
        l=(i+1)%nx;k=(j+1)%ny
        return ((d[j,i]*(1-dx)+d[j,l]*dx)*(1-dy)
                 +(d[k,i]*(1-dx)+d[k,l]*dx)*dy)
    big=noise(5); mid=noise(16); fuzz=noise(78,49); fiber=noise(155,17)
    fine=rng.standard_normal((n,n)); weave=np.sin(x*TAU*(n//3)+mid)*np.cos(y*TAU*(n//3)+fiber)
    # ragged mud spots, small grit and a few pale flecks
    dirt=np.clip((noise(96,86)+.28*noise(211)+.16*mid+.17*fine-1.24)*2.75,0,1)
    dots=np.clip((noise(170)+.17*fine-1.6)*3,0,1)
    grit=np.clip((noise(169,152)+.15*fine-1.55)*3,0,1)
    value=1+.068*big+.059*mid+.043*fuzz+.028*fiber+.052*fine+.038*weave
    value *= (1-.51*dirt)*(1-.63*dots)
    tint=np.array([.334,.242,.175] if is_wool else [.747,.644,.516])
    rgb=tint*value[:,:,None]+grit[:,:,None]*[.13,.115,.09]
    rgb[:,:,2]-=.024*(dirt+dots)+.01*mid
    h=.27*fiber+.29*fine+.24*weave+.55*fuzz+.38*mid+1.5*dirt+.7*dots+.5*grit
    dx,dy=[(np.roll(h,1,axis=i)-np.roll(h,-1,axis=i))*.28 for i in [1,0]]
    ns=np.stack([dx,dy,np.ones_like(dx)],axis=-1)
    ns=ns/np.linalg.norm(ns,axis=-1)[:,:,None]
    col=new('ShaderNodeTexImage');col.location=(-760,320)
    col.image=_bitmap(name+' | colour',rgb)
    vc=new('ShaderNodeVertexColor');vc.layer_name='COLOR_0';vc.location=(-740,15)
    mix=new('ShaderNodeMix');mix.data_type='RGBA';mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.;mix.location=(-355,260)
    link(col.outputs[0],mix.inputs[6]);link(vc.outputs[0],mix.inputs[7])
    link(mix.outputs[2],p.inputs['Base Color'])
    bump=new('ShaderNodeTexImage');bump.location=(-750,-205)
    bump.image=_bitmap(name+' | weave',ns*.5+.5,True)
    normal=new('ShaderNodeNormalMap');normal.location=(-355,-114);normal.inputs['Strength'].default_value=.67
    link(bump.outputs[0],normal.inputs['Color']);link(normal.outputs[0],p.inputs['Normal'])
    m.diffuse_color=(*(tint**2.2),1)
    return m
def linen():return fabric(False)
def wool():return fabric(True)
def colorize(obj,shades=None):
    me=obj.data
    layer=me.color_attributes.get('COLOR_0')
    if not layer:layer=me.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
    n=len(me.vertices)
    cols=np.ones((n,4),dtype=np.float32)
    if shades is not None:
        a=np.asarray(shades,dtype=np.float32)
        cols[:,:3]=np.clip(a.reshape((n,-1))[:,:3],.005,1.)
    layer.data.foreach_set('color',cols.ravel())
    return layer

class Cloth:
    def __init__(self):
        self.v=[];self.polys=[];self.color=[];self.uv=[]
    def add(self,p,uv,col):
        self.v.append(tuple(p));self.uv.append(uv);self.color.append(col)
        return len(self.v)-1
    def face(self,*ids):self.polys.append(tuple(ids))
    def connect(self,a,b,flip=False,close=True):
        n=len(a)
        for i in range(n if close else n-1):
            j=(i+1)%n
            if flip:self.face(a[i],b[i],b[j],a[j])
            else:self.face(a[i],a[j],b[j],b[i])
    def make(self,name,mat,hood=False):
        me=bpy.data.meshes.new(name);me.from_pydata(self.v,[],self.polys);me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
        me.materials.append(mat)
        me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),dtype=np.bool_))
        idx=np.empty(len(me.loops),dtype='int32')
        me.loops.foreach_get('vertex_index',idx)
        uv=np.asarray(self.uv,'float32')[idx]
        # Move UVs at the angular cut into the next repetition.
        for p in me.polygons:
            start=p.loop_start;end=start+p.loop_total
            if uv[start,0]>1.85:
                b=uv[start:end,0]
                b[b<.1]+=2
        layer=me.uv_layers.new(name='Cloth')
        layer.data.foreach_set('uv',uv.ravel())
        colorize(ob,self.color)
        groups={g:ob.vertex_groups.new(name=g) for g in (['chest','neck'] if hood else ['hips','spine','chest'])}
        bins={}
        for i,(x,y,z) in enumerate(self.v):
            if hood:
                t=smooth((z-1.42)/.12)*.35
                weights={'neck':t,'chest':1-t}
            else:
                a=.79*smooth((z-.96)/.079)+.21*smooth((z-1.105)/.032);b=smooth((z-1.11)/.19)
                weights={'hips':1-a,'spine':a-b,'chest':b}
            for g,w in weights.items():
                key=round(w*1000)
                if key>0:bins.setdefault((g,key),[]).append(i)
        for (g,k),ids in bins.items():groups[g].add(ids,k*.001,'REPLACE')
        me.update()
        return ob

# garment profile with a small bloused fold where the belt constricts it.
profile=[
(.55,.262,.189),(.625,.252,.182),(.72,.241,.168),(.84,.220,.157),
(.930,.208,.143),(.985,.19,.133),(1.033,.173,.121),(1.054,.164,.115),
(1.075,.164,.115),(1.096,.164,.115),(1.110,.171,.123),(1.125,.19,.138),
(1.142,.195,.139),(1.17,.188,.136),(1.23,.188,.134),(1.27,.198,.140),
(1.31,.205,.143),(1.38,.214,.144),(1.411,.215,.138),(1.434,.205,.122),
(1.455,.183,.106),(1.47,.147,.090),(1.49,.09,.076),(1.5,.045,.045)]
def shape(z,p=profile):
    for i in range(len(p)-1):
        za,xa,ya=p[i];zb,xb,yb=p[i+1]
        if z<=zb:
            t=clamp((z-za)/(zb-za));prev=p[max(0,i-1)];aft=p[min(len(p)-1,i+2)]
            def interp(a,b,k):
                return a+(b-a)*t*t*(3-2*t)+t*(1-t)*(zb-za)*((1-t)*(b-prev[k])/(zb-prev[0])-t*(aft[k]-a)/(aft[0]-za))
            return interp(xa,xb,1),interp(ya,yb,2)
    return p[-1][1:]
def body():
    g=Cloth();rng=random.Random(103);count=22;n=count*8
    thread=Cloth()
    def pt(i,z,shrink=0,raw=False):
        a=i/n*TAU;sa,ca=sin(a),cos(a)
        waist=smooth((abs(z-1.075)-.020)/.048)
        bottom=smooth((1.04-z)/.31);fray=smooth((.686-z)/.116)
        high=smooth((z-1.414)/.091)
        rx,ry=shape(z)
        q=a*count
        wander=(.013*sin(6*a-z*8)+.022*cos(a*4+z*10)+.012*cos(9*a+z*6)+.007*sin(a*12-18*z))
        theta=a+waist*(wander+bottom*(.052*sin(3*a+4*z)+.030*sin(7*a+5*z)))
        puff=(max(0,1-cos(q))/2)**.35
        crev=(.5+.5*cos(q))**7
        rb=(.0169*puff-.0109)*(.92+.12*cos(3*a+z*11))*(1-.6*high)
        fold=(.004*cos(9*a+3*z)+.003*sin(6*a+z*7)+.0025*cos(11*a-z*8)+.0011*sin(16*a+37*z))
        spill=smooth((1.3-z)/.17)*smooth((z-1.056)/.062)
        rumple=sin(z*145+4*a+2*cos(6*a+9*z)+sin(8*a-z*8))
        fold+=(.0013+.003*spill+.0014*fray)*rumple
        fold+=.0013*sin(z*187-18*a+1.3*cos(13*a+45*z))
        fold+=bottom*(.0065*sin(6*a+5*z)+.005*sin(11*a+z)+.004*sin(14*a+z*4))
        fold+=.009*bell(z-1.233-.038*sin(3*a-.3)-.018*sin(6*a),.012)*(.3+.7*sa**2)
        fold-=.0085*bell(z-1.224-.038*sin(3*a-.3)-.018*sin(6*a),.015)*(.3+.7*sa**2)
        dr=(fold+rb)*waist-shrink
        x=sin(theta)*(rx+dr);y=-cos(theta)*(ry+dr)
        if z>1.442:
            closure=min(1,(z-1.442)/.055)
            x*=1-.55*closure;y*=1-.55*closure
        dz=(.0023*sin(4*a+11*z)+.003*sin(8*a+22*z)+.0014*sin(25*a+22*z))*waist
        dz+=fray*(.006*cos(5*a)+.005*sin(17*a)+.0035*cos(49*a)+.003*cos(67*a))
        dz+=(.006*sin(2*a)+.009*sin(4*a))*high
        # Compress the cloth beneath the hand-turned belt. Allow it to blouse
        # above and below without breaking through the buckle as the spine twists.
        if 1.008 < z < 1.138:
            depth=abs(z+dz-1.075+.005*cos(theta+.16)-.004*sin(2*theta)-.002*sin(6*theta))
            buckle=bell(sin(theta),.30)*max(0,ca)
            pressure=1-smooth((depth-.034-.004*buckle)/.017)
            rr=sqrt((x/.168)**2+(y/.119)**2)
            scale=1.-pressure*max(0.,1-1./rr)
            x*=scale;y*=scale
        toe=.85+.06*sin(z*16+4*a)+.05*cos(z*26-7*a)+.04*sin(15*a+3*z)
        shade=toe*(1-.61*crev*waist)*(.95+.05*rumple*waist)
        splash=smooth((.834-z+.047*sin(7*a)+.03*cos(21*a)+.019*sin(65*a))/.28)
        soil=.29*splash+(.52+.17*cos(8*a+z*24)+.12*sin(13*a-z*18))*splash*splash
        shade*=1-.23*bell(z-1.075,.040)-.22*smooth((z-1.425)/.055)
        col=(shade*(1-soil),shade*(1-1.04*soil),shade*(1-1.05*soil))
        return (x,y,z+dz),(2*i/n,(z-.5)*2),col
    rings=[];lowest=.566
    zz=[lowest,.569,.575]+list(np.linspace(.584,1.004,38))+list(np.linspace(1.015,1.10,10))+list(np.linspace(1.108,1.27,25))+list(np.linspace(1.28,1.496,23))
    for j,z in enumerate(zz):
        r=[]
        for i in range(n):
            p,uv,col=pt(i,z,.0028 if j==0 else (.001 if j==1 else 0))
            r.append(g.add(p,uv,col))
        if j:g.connect(rings[-1],r)
        rings.append(r)
    prev=rings[0]
    for z,off in [(.565,.01),(.572,.017),(.624,.024),(.79,.037)]:
        row=[]
        for i in range(n):
            p,uv,col=pt(i,z,off)
            row.append(g.add(p,(uv[0],.13-(z-.565)*1.8),tuple(x*.36 for x in col)))
        g.connect(prev,row,True);prev=row
    g.face(*rings[-1])
    g.make('Jack | quilted linen and mud',linen())
    # Raised running-stitch yarn, irregular breaks, skipped or worn away along seams
    def stitch(p1,p2,normal,r,lum):
        u=(Vector(p2)-Vector(p1)).normalized()
        v=u.cross(normal).normalized()*r
        a=Vector(p1);b=Vector(p2);m=(a+b)*.5
        def add(p,lum):return thread.add(p,(p.x*2+.6,p.z*2),(lum,lum*.93,lum*.81))
        i=add(a,lum*.68);j=add(b,lum*.68)
        e=add(m+v,lum);f=add(m-v,lum)
        k=add(m+normal*(r*1.55),lum)
        thread.face(i,k,e);thread.face(j,e,k);thread.face(j,k,f);thread.face(i,f,k)
    for i in range(0,n,8):
        norm=Vector((sin(i/n*TAU),-cos(i/n*TAU),0))
        z=rng.uniform(.575,.592)
        while z<1.45:
            if rng.random()<.7 and abs(z-1.075)>.024:
                p1=pt(i,z,-.0036)[0];p2=pt(i,z+rng.uniform(.005,.010),-.0032)[0]
                stitch(p1,p2,norm,.00091,rng.uniform(.51,1.)*(1-.69*smooth((.8-z)/.25)))
            z+=rng.uniform(.013,.020)
    for i in range(n):
        norm=Vector((sin(i/n*TAU),-cos(i/n*TAU),0))
        a=Vector(pt(i,lowest,.003)[0])
        if rng.random()<.68:
            stitch(a,a+Vector((rng.uniform(-.005,.005),rng.uniform(-.005,.005),-rng.uniform(.003,.019))),norm,.001,rng.uniform(.13,.59))
        else:
            stitch(a,a+Vector((.002,.001,-rng.uniform(.0015,.004))),norm,.002,.27)
    thread.make('Jack | hand sewing and frayed edge',linen())

def hood():
    g=Cloth();rand=random.Random(914);n=116
    def wrap(i,t):
        # Cowl rests on a broad triangle on the back, under chin at front
        a=TAU*i/n
        front=(.5+.5*cos(a));back=(1-front)
        drop=.143*back**6+.045*front**8
        side=sin(a)**2
        z0=1.432-drop+.010*sin(4*a)+.009*sin(3*a+.71)
        z1=1.547+.023*back-.007*front+.006*cos(5*a)+.006*sin(4*a+1.2)
        z=z0+(z1-z0)*t**.83
        z+=(.019*sin(a*2-3*t+.7)+.014*cos(3*a-5*t)+.006*sin(7*a+6*t)+.0034*sin(12*a+3*t))*sin(pi*t)
        z+=.002*cos(44*a-3*t)+.002*sin(18*a+17*t)
        # Domain warp each pleat so the fabric folds bunch towards the collar.
        arg=t*21+2*sin(a*2+t*2)+sin(6*a-4*t)+1.7*sin(a*4+t)+.65*sin(9*a+1.3*t)
        furrow=(.5+.5*cos(arg))**3
        rumple=(.02*cos(arg-1.3)*(.55+.28*sin(a*3-t)-.19*cos(4*a+t*17))-.011*furrow)
        rumple+=.005*sin(a*9+8*t)+.004*sin(15*a-13*t)+.003*sin(26*a+t*7)
        rumple+=.004*cos(t*33-a*13+2*cos(4*a+3*t))
        rumple*=.65+.35*sin(pi*t)
        top=smooth((t-.895)/.105)
        rx=.207-.054*t-.043*t*t-.048*top+rumple
        ry=.178-.036*t-.03*t*t-.049*top+rumple
        ry+=back**3*(.016+.053*sin(t*pi)-.014*top)
        x=rx*sin(a)+.01*sin(t*7)*t*(1-t)
        y=-ry*cos(a)
        # Raise folded cowl over the padded doublet below the collar.
        sx,sy=shape(z)
        rad=sqrt((x/(sx+.015))**2+(y/(sy+.015))**2)
        ext=1+(1-smooth((z-1.467)/.035))*max(0.,1/rad-1)
        x*=ext;y*=ext
        c=.87-.42*furrow+.095*sin(3*a+t*4)+.045*sin(27*a+t*27)-.19*top
        return Vector((x,y,z)),c,(i/n*2,t*.72)
    rings=[]
    for j in range(37):
        row=[]
        for i in range(n):
            p,c,uv=wrap(i,j/36)
            row.append(g.add(p,uv,(c,c,c)))
        if j:g.connect(rings[-1],row)
        rings.append(row)
    prev=rings[0]
    for j in range(3):
        row=[]
        for i in range(n):
            p,c,uv=wrap(i,.0)
            p.xy*=1-.04*(j+1)
            p.z+=(-.004,0,.019)[j]
            row.append(g.add(p,(uv[0],-.035*(j+1)),(c*.5,)*3))
        g.connect(prev,row,True);prev=row
    prev=rings[-1]
    for j in range(3):
        row=[]
        for i in range(n):
            p,c,uv=wrap(i,1.)
            p.xy*=1-.08*(j+1)
            p.z+=(.003,-.002,-.026)[j]
            row.append(g.add(p,(uv[0],.75+j*.025),(c*.5,)*3))
        g.connect(prev,row);prev=row
    # Rolled binding. Thread tips and abrasions.
    prev=None;first=None
    for i in range(n):
        p,c,uv=wrap(i,.0);a=i/n*TAU;row=[]
        for j in range(6):
            s=j*TAU/6
            rr=.0013+.0034*cos(s)
            q=p+Vector((rr*sin(a),-rr*cos(a),-.0034*sin(s)))
            row.append(g.add(q,(uv[0],-.05*j/6),(c*1.17,c*1.06,c*.88)))
        if i:g.connect(prev,row)
        else:first=row
        prev=row
        if rand.random()<.48:
            r=Vector((sin(a)*.0013,-cos(a)*.0013,0));d=Vector((.0015*cos(a),.0015*sin(a),0))
            ids=[g.add(pos,(pos.x*2,pos.y*2),(cc,cc*.96,cc*.9)) for pos,cc in [(p+r,c),(p+d,c*.9),(p-d,c*.8),(p+Vector((.002,-.002,-.016*rand.random())),c)]]
            g.face(ids[0],ids[3],ids[1]);g.face(ids[1],ids[3],ids[2]);g.face(ids[2],ids[3],ids[0])
    g.connect(prev,first)
    g.make('Hood | wet woodland wool',wool(),True)

def build():
    body();hood()
