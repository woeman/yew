"""Agincourt baggage, hose and ankle shoes. All dimensions in metres."""
import bpy
from mathutils import Vector as V
from math import pi,cos,sin,sqrt,exp,atan2
import random
Z=V((0,0,1)); X=V((1,0,0)); Y=V((0,1,0));TAU=2*pi
rng=random.Random(1415)
def cap(v):return min(1,max(0,v))
def mix(a,b,t):return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def dye(c,t):return tuple(max(0,min(1,a*t)) for a in c)
hide=(.105,.051,.027); sole=(.032,.018,.011); raw=(.203,.102,.047); mud=(.153,.093,.046); cord=(.264,.16,.079); brass=(.378,.226,.102); wool=(.061,.045,.033)
def _damage():
    import numpy as np
    n=256
    y,x=np.mgrid[:n,:n]/n
    r=np.random.default_rng(778)
    def pattern(a,b):
        f=r.standard_normal((a,b))
        u=x*b;v=y*a
        i=u.astype('int32');j=v.astype('int32')
        du=u-i;dv=v-j
        a0=f[j,i]*(1-du)+f[j,(i+1)%b]*du
        b0=f[(j+1)%a,i]*(1-du)+f[(j+1)%a,(i+1)%b]*du
        return a0*(1-dv)+b0*dv
    large=pattern(9,8);mid=pattern(33,47);grain=pattern(133,128);salt=r.standard_normal((n,n))
    scars=pattern(93,22)
    chips=np.clip((mid*.57+grain+.19*salt-1.26)*4.,0,1)
    cuts=np.clip((scars+.32*salt-1.73)*6.,0,1)
    val=np.clip(.835+.083*large+.075*mid+.05*grain+.036*salt+.042*scars+.345*chips-.51*cuts,.1,1.)
    h=.20*mid+.1*grain+.08*salt+.65*chips-.45*cuts+.13*scars
    dx,dy=[np.roll(h,1,axis=i)-np.roll(h,-1,axis=i) for i in (1,0)]
    normal=np.stack((dx,dy,np.ones_like(dx)),axis=-1);normal*=1/np.linalg.norm(normal,axis=2,keepdims=True)
    maps=[]
    for name,data in [('Worn hide | grease & mud',val[:,:,None]*[1,.988,.951]),('Worn hide | abrasions',normal*.5+.5)]:
        im=bpy.data.images.new(name,width=n,height=n,alpha=False,float_buffer=False)
        im.colorspace_settings.name='Non-Color' if maps else 'sRGB'
        a=np.ones((n,n,4),dtype='float32');a[:,:,:3]=np.clip(data,0,1)
        im.pixels.foreach_set(a.ravel());im.update();im.pack();maps.append(im)
    return maps

def mat(name,metallic,roughness):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;links=m.node_tree.links
    p=nodes.get('Principled BSDF')
    color=nodes.new('ShaderNodeVertexColor');color.layer_name='COLOR_0';color.location=(-400,330)
    color.location=(-715,118)
    if metallic<.5:
        worn=nodes.new('ShaderNodeTexImage');worn.location=(-740,417);worn.image=maps[0]
        mix=nodes.new('ShaderNodeMix');mix.data_type='RGBA';mix.location=(-322,322);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
        links.new(worn.outputs['Color'],mix.inputs[6]);links.new(color.outputs['Color'],mix.inputs[7]);links.new(mix.outputs[2],p.inputs['Base Color'])
        normal=nodes.new('ShaderNodeTexImage');normal.location=(-740,-89);normal.image=maps[1]
        nm=nodes.new('ShaderNodeNormalMap');nm.location=(-322,-106);nm.inputs['Strength'].default_value=.45 if roughness<.6 else .93
        links.new(normal.outputs['Color'],nm.inputs['Color']);links.new(nm.outputs['Normal'],p.inputs['Normal'])
    else:links.new(color.outputs['Color'],p.inputs['Base Color'])
    p.inputs['Metallic'].default_value=metallic
    p.inputs['Roughness'].default_value=roughness
    return m
class Cloth:
    def __init__(self):
        self.v=[];self.f=[];self.mi=[];self.groups=[];self.color=[]
    def point(self,c,col,b):
        q=V(c);self.v.append(tuple(q));self.groups.append(b(q) if callable(b) else b)
        x,y,z=q
        grain=(.99+.109*sin(86*x+123*z+63*y)*sin(116*x-102*z+66*y)+.1*sin(260*x+153*z+182*y)+rng.uniform(-.114,.114))
        self.color.extend((*dye(col,grain),1))
        return len(self.v)-1
    def face(self,f,m):
        self.f.append(f);self.mi.append(m)
    def loft(self,rows,b,m=0,seal=True,wrap=True):
        prev=None
        for row in rows:
            now=[self.point(pt,c,b) for pt,c in row];n=len(now)
            if prev is not None:
                for j in range(n if wrap else n-1):
                    k=(j+1)%n;self.face((prev[j],prev[k],now[k],now[j]),m)
            elif seal:self.face(tuple(reversed(now)),m)
            prev=now
        if seal:self.face(now,m)
    def tube(self,path,r,b,col,m=0,n=6):
        rows=[];path=list(map(V,path));u=None
        for i,c in enumerate(path):
            axis=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
            if u is None:u=axis.orthogonal()
            v=axis.cross(u).normalized();u=v.cross(axis).normalized()
            R=r if isinstance(r,(int,float)) else r[i]
            rows.append([(c+R*(cos(t)*u+sin(t)*v),col) for t in angles(n)])
        self.loft(rows,b,m)
    def finish(self,name):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update()
        o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
        for m in mats:mesh.materials.append(m)
        for i,p in enumerate(mesh.polygons):
            p.material_index=self.mi[i];p.use_smooth=len(p.vertices)<6
        cm=mesh.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
        cm.data.foreach_set('color',self.color)
        uv=mesh.uv_layers.new(name='Patina')
        data=[]
        for p in mesh.polygons:
            x,y,z=map(abs,p.normal)
            for idx in p.vertices:
                a,b,c=self.v[idx]
                if z>=x and z>=y:data.extend((a*3.1,b*3.1))
                elif x>y:data.extend((b*3.1,c*3.1))
                else:data.extend((a*3.1,c*3.1))
        uv.data.foreach_set('uv',data)
        weights={}
        for i,d in enumerate(self.groups):
            for bone,w in d.items():
                if w>.00001:weights.setdefault((bone,round(w,6)),[]).append(i)
        for (bone,w),ix in weights.items():
            vg=o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone)
            vg.add(ix,w,'REPLACE')
        return o
def angles(n):return [TAU*i/n for i in range(n)]
def interp(x,lines):
    for a,b in zip(lines,lines[1:]):
        if x<=b[0]:return mix(a[1:],b[1:],cap((x-a[0])/(b[0]-a[0])))
    return lines[-1][1:]
def legs(s):
    side='L' if s>0 else 'R'
    boot=Cloth()
    def weigh(q):
        z=q.z;up=cap((z-.436)/.111);foot=cap((.168-z)/.089)
        return {'thigh.'+side:up,'shin.'+side:1-foot-up,'foot.'+side:foot}
    def bas(z):
        x,y=interp(z,[(.094,.228,0),(.492,.161,-.034),(.90,.096,0)])
        return V((s*x,y,z))
    profile=[(.127,.043,.043),(.167,.051,.053),(.22,.05,.048),(.257,.049,.050),(.32,.052,.055),(.38,.065,.069),(.432,.058,.057),(.477,.065,.060),(.50,.063,.067),(.541,.069,.069),(.60,.074,.072),(.70,.076,.077),(.83,.079,.085),(.936,.08,.084)]
    rows=[]
    for i in range(64):
        h=.122+i*.0085 if i<=50 else .547+(i-50)*.027
        row=[]
        for a in angles(24):
            si=sin(a);co=cos(a)
            bunch=exp(-((h-.196)/.067)**2)+exp(-((h-.461)/.052)**2)
            z=h+.006*sin(a*2+h*30+s)+.009*sin(a-h*10)
            rx,ry=interp(z,profile)
            fold=sin(154*z+2*co+s)+.50*sin(235*h+si*2+s)+.21*sin(49*h+6*a)
            ew=.0033*sin(3*a+z*25)+.0016*sin(6*a-z*21)+.0018*sin(11*a+40*h)+(.0016+.0055*bunch)*fold
            pos=bas(z)+V((co*(rx+ew),si*(ry+ew)+.011*exp(-((z-.343)/.068)**2),0))
            spatter=cap((.48-z)*1.6)*rng.random()**3
            tone=dye(mix(wool,mud,spatter),cap((.64-h)*9+.25)*(.88+.23*fold))
            row.append((pos,tone))
        rows.append(row)
    boot.loft(rows,weigh,1)
    def foot(u,v,z):
        return V((s*.228+.974*u-.227*s*v,.227*s*u+.974*v,z))
    shoe=[(.001,-.072,.047,.13),(.007,-.072,.052,.138),(.015,-.072,.053,.14),(.019,-.072,.052,.139),(.021,-.072,.052,.139),(.032,-.073,.054,.14),(.046,-.070,.055,.138),(.056,-.065,.054,.131),(.062,-.058,.052,.123),(.066,-.047,.051,.109),(.071,-.030,.049,.093),(.081,-.017,.051,.079),(.095,-.009,.048,.071),(.103,-.007,.052,.066),(.110,-.005,.055,.063),(.116,-.002,.052,.060),(.123,-.002,.053,.061),(.133,.0,.052,.060),(.141,.0,.054,.059),(.154,.0,.058,.060),(.164,.0,.059,.062),(.165,.0,.054,.057),(.154,.0,.052,.056)]
    def shoept(i,a,extra=0):
        z,y,w,d=shoe[i];co=cos(a);si=sin(a)
        v=y+d*si
        toe=cap((-v-.146)/.062)
        u=co*(w+extra)*(1+.102*sin(v*-12)+.08*si**2)-s*.007*toe
        v+=si*extra
        crease=.0019*sin(4*a+z*78)+.0021*cos(a*7-z*87)
        return foot(u,v,z+.013*toe**2+(.0013*sin(v*190)+crease)*cap((z-.025)*28))
    rows=[]
    for i in range(len(shoe)):
        row=[]
        for a in angles(32):
            c=sole if i<4 else raw if i in (4,20) else hide
            row.append((shoept(i,a),dye(mix(c,mud,.42*rng.random()**2),.96+.16*cos(2*i+sin(a*3)))))
        rows.append(row)
    boot.loft(rows,weigh)
    for i in (3,20):
        boot.tube([shoept(i,a,.0005) for a in angles(32)+[TAU]],.0018,weigh,raw,0,5)
    # Strapped turnshoes and welt detail
    for phase in [0,pi]:
        rows=[]
        for a in angles(32):
            h=.123+.014*sin(a+phase)+.006*cos(a)
            rows.append([(foot(.057*cos(a),.064*sin(a)-.003,h+t),dye(hide,val)) for t,val in [(.009,1.45),(.007,1.1),(-.007,1),(-.009,1.3)]])
        rows.append(rows[0]);boot.loft(rows,weigh,seal=False,wrap=False)
    for a in angles(25):
        boot.tube([shoept(4,a,.0012),shoept(4,a+.105,.0012)],.00086,weigh,cord,0,4)
    for j in [-1,1]:
        boot.tube([shoept(i,-pi/2+j*(.11+.041*abs(i-10)),.0014) for i in range(6,16)],.0013,weigh,raw,0,5)
    for i in [8,10,12]:
        boot.tube([shoept(i,-pi/2+x,.003) for x in [-.2,0,.2]],.00195,weigh,sole,0,5)
    boot.finish('Hose and turnshoe · '+side)
gear={'hips':.21,'spine':.79}
def stud(m,p,ax,r=.004):
    ax=V(ax).normalized()
    m.tube([p-ax*.002,p+ax*.001,p+ax*.003],[r,r,r*.52],gear,brass,2,8)
def belt():
    b=Cloth()
    def band(a,z=0,e=0):
        return V(((.173+e)*sin(a),-(.124+e)*cos(a),1.075+z-.005*cos(a+.16)+.004*sin(2*a)+.002*sin(6*a)))
    rows=[]
    for z,e,col in [(-.03,-.009,sole),(-.03,.001,raw),(-.028,.0035,raw),(-.026,.004,hide),(-.021,.005,hide),(-.012,.005,hide),(.012,.005,hide),(.021,.005,hide),(.026,.004,hide),(.028,.0035,raw),(.03,.001,raw),(.03,-.009,sole),(-.03,-.009,sole)]:
        rows.append([(band(a,z,e),col) for a in angles(64)])
    b.loft(rows,gear,seal=False)
    for z in [-.022,.022]:
        for a in angles(82):
            b.tube([band(a,z,.005),band(a+.042,z,.005)],.00071,gear,cord,0,4)
    for a in angles(16):stud(b,band(a,0,.005),V((sin(a),-cos(a),0)),.0038)
    # overlapping tongue, iron eyelets, and rounded forged frame
    tongue=[]
    for i in range(21):
        a=.14-i*.049
        r=.021*sqrt(max(.003,1-cap((i-17)/3)**2))
        tongue.append([(band(a,r,.010),raw),(band(a,.84*r,.011),hide),(band(a,-.84*r,.011),hide),(band(a,-r,.010),raw)])
    b.loft(list(reversed(tongue)),gear,seal=False,wrap=False)
    for a in (-.18,-.31,-.44,-.57,-.70):
        b.tube([band(a,0,.0104),band(a,0,.012)],.0039,gear,sole,0,8)
    for a in [-.41,.32]:
        b.tube([band(a,z,e) for z,e in [(-.027,-.001),(-.03,.013),(-.022,.014),(.022,.014),(.03,.013),(.029,-.001)]],.006,gear,hide,0,6)
    corners=[]
    for x,z,angle in [(.024,.022,0),(-.024,.022,pi/2),(-.024,-.022,pi),(.024,-.022,pi*1.5)]:
        for i in range(4):
            a=angle+i*pi/6; corners.append(V((x+.011*cos(a),-.142,1.07+z+.011*sin(a))))
    b.tube(corners+[corners[0]],.0043,gear,brass,2,8)
    b.tube([(.035,-.142,1.07),(.029,-.15,1.07),(.006,-.152,1.07),(-.01,-.14,1.07),(-.036,-.148,1.07)],.0032,gear,brass,2,7)
    b.finish('Oiled hide belt · hand-forged buckle')
def loadout():
    p=Cloth();N=V((-.822,.57,0)).normalized();T=V((N.y,-N.x,0))
    def pt(u,v,h):
        d=1.035-h
        return V((-.147,.086,h))+T*(u-.05*d)+N*(v+.343*d-.245*max(0,d)-.006)
    # Closed leather gusset pouch, rounded seams
    rows=[]
    for i in range(22):
        t=i/21;h=.864+.160*t
        width=.066+.013*sin(t*3)-.047*exp(-t*26)-.017*exp((t-1)*12)
        depth=.030+.011*sin(t*4)-.020*exp(-t*21)
        row=[]
        for a in angles(32):
            scallop=(sin(8*a+sin(h*60))+.6*sin(a*14-h*25))*.003*(.55+t)
            u=cos(a)*width+.005*sin(39*h)*sin(a)
            v=.036+sin(a)*(depth+scallop)
            row.append((pt(u,v,h+.0031*sin(a*3+t*4)),dye(hide,.77+.57*scallop*225+.13*sin(16*a-4*t))))
        rows.append(row)
    p.loft(rows,gear)
    # Pouch flap, slightly rolled over leading edge
    rows=[]
    for i in range(23):
        u=(i-11)/11;w=.069*u;d=.008*sin(u*10+2)-.019*u*u
        r=[]
        for h,v in [(1.008,.038),(1.027,.042),(1.034,.052),(1.028,.057),(1.01,.057),(.992,.063),(.968,.071),(.954,.078),(.95,.079),(.95,.074)]:
            e=cap((1.00-h)/.05)
            r.append((pt(w,v+d+.005,e*(.025*abs(u)**1.7+.0019*sin(9*u))+h),dye(raw if h==.95 else hide,.88+.2*sin(15*u))))
        rows.append(r)
    p.loft(list(reversed(rows)),gear,seal=False,wrap=False)
    p.tube([r[-2][0] for r in rows],.0019,gear,raw)
    for a in (-1,1):
        p.tube([rows[a*11+11][j][0] for j in range(1,9)],.0017,gear,raw)
    p.tube([pt(0,.087,.975),pt(0,.094,.95),pt(0,.086,.924),pt(-.003,.091,.899)],[.005,.005,.004,.003],gear,hide)
    stud(p,pt(0,.089,.958),N,.0065)
    p.tube([pt(.011*cos(a),.090,.93+.009*sin(a)) for a in angles(12)+[TAU]],.002,gear,brass,2,5)
    for u in [-1,1]:
        p.tube([pt(0,.090,.93),pt(.009*u,.087,.911),pt(.012*u,.088,.867)],.0019,gear,raw,0,5)
    for k in [-1,1]:
        strap=[]
        for f,h,v in [(0,1.066,-.020),(.14,1.096,-.008),(.25,1.103,.009),(.3,1.095,.020),(.5,1.066,.025),(.71,1.037,.033),(.9,1.004,.053),(1,.989,.062)]:
            u=k*(.049+.023*(1-f))
            strap.append([(pt(u+w,v,h),raw if abs(w)>.009 else hide) for w in [-.012,-.009,.009,.012]])
        p.loft(strap,gear,seal=False,wrap=False)
        stud(p,pt(.049*k,.063,1),N)
        stud(p,pt(.060*k,.026,1.068),N)
    p.finish('Belt purse · brass toggle and thongs')
    arr=Cloth()
    # Arrow heads sheathed in the purse behind the flap.
    for i,(off,dep,dz) in enumerate([(-.031,.001,-.015),(-.011,.008,.012),(.012,.009,0),(.033,.004,.023),(.002,.026,.004),(.030,.024,-.023),(-.018,.020,-.034)]):
        bot=pt(off*.53,.0003+dep*.55,1.008)
        top=pt(.050+off*1.72,.142+dep*1.8,1.178+dz)
        d=(top-bot).normalized();u=d.cross(N).normalized();v=d.cross(u).normalized()
        arr.tube([bot,top-.012*d,top-.008*d,top],[.005,.0045,.005,.004],gear,dye((.39,.204,.073),rng.uniform(.65,1.04)),0,7)
        for z in [-.009,-.026,-.134]:
            arr.tube([top+d*z,top+d*(z+.004)],.0051,gear,cord if z<-.013 else sole,0,7)
        rot=rng.uniform(-1,1)
        for j in range(3):
            phi=j*TAU/3+rot
            out=u*cos(phi)+v*sin(phi);across=d.cross(out)
            rows=[]
            for seg in range(18):
                t=seg/17
                width=.017*min(1,.175+t*1.52)+rng.uniform(-.0006,.0006)
                if seg in (6,14) and rng.random()<.55:width*=.75
                c=top+d*(-.132+t*.103)
                tone=dye((.87,.799,.616),.92+rng.random()*.14)
                rows.append([(c+out*.0045,dye(tone,.55)),(c+out*width+d*(width*.5)+across*(.0013*sin(4*t)),tone)])
            arr.loft(rows,gear,1,False,False)
    arr.finish('Sheaf · goose feathers and turned ash nocks')
def build():
    global mats,maps
    maps=_damage()
    rng.seed(1415)
    mats=[mat('Waxed hide, oil and grain',.02,.515),mat('Worsted hose and feather',0,.81),mat('Aged brass, rubbed edges',.79,.31)]
    for s in [1,-1]:legs(s)
    belt();loadout()
