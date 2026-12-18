"""Agincourt: ploughed loam, water, dead stubble and roughly hewn stakes. Camera set only."""
import bpy
from mathutils import Vector
import numpy as np
from math import cos, sin, tau, pi, exp
from random import Random

def clamp(x): return max(0.,min(1.,x))
def shade(c,k): return tuple(k*x for x in c)

def surface(name,rough,spec,noise=0,depth=.001,metal=0,glow=0):
    m=bpy.data.materials.new('Field / '+name)
    m.use_nodes=True
    # The set never needs to be sampled as a light source.
    if hasattr(m,'cycles') and hasattr(m.cycles,'emission_sampling'):
        m.cycles.emission_sampling='NONE'
    t=m.node_tree
    t.nodes.clear()
    def nd(key,x,y):
        n=t.nodes.new('ShaderNode'+key)
        n.location=(x,y)
        return n
    link=t.links.new
    p=nd('BsdfPrincipled',-80,50)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    p.inputs['Specular IOR Level'].default_value=spec
    col=nd('VertexColor',-370,20); col.layer_name='wash'
    link(col.outputs[0],p.inputs['Base Color'])
    if glow:
        link(col.outputs[0],p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value=glow
    world=nd('NewGeometry',-910,390)
    if noise:
        n=nd('TexNoise',-640,-290)
        link(world.outputs['Position'],n.inputs['Vector'])
        n.inputs['Scale'].default_value=noise
        n.inputs['Detail'].default_value=1.
        bump=nd('Bump',-365,-240)
        link(n.outputs[0],bump.inputs['Height'])
        bump.inputs['Strength'].default_value=.34
        bump.inputs['Distance'].default_value=depth
        link(bump.outputs[0],p.inputs['Normal'])
    d=nd('VectorMath',-670,510); d.operation='LENGTH'
    link(world.outputs['Position'],d.inputs[0])
    fog=nd('MapRange',-420,530)
    fog.interpolation_type='SMOOTHERSTEP'
    fog.inputs['From Min'].default_value=3.45
    fog.inputs['From Max'].default_value=10.12
    link(d.outputs[1],fog.inputs[0])
    sky=nd('BsdfTransparent',-70,390)
    sky.inputs['Color'].default_value=(1.,1.,1.,1.)
    mix=nd('MixShader',240,250)
    link(fog.outputs[0],mix.inputs[0])
    link(p.outputs[0],mix.inputs[1])
    link(sky.outputs[0],mix.inputs[2])
    out=nd('OutputMaterial',500,250)
    link(mix.outputs[0],out.inputs['Surface'])
    return m

def batch(col,name,v,f,c,mat,smooth):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],f)
    mesh.update()
    if smooth:mesh.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool))
    a=mesh.color_attributes.new(name='wash',type='FLOAT_COLOR',domain='POINT')
    colors=np.ones((len(v),4),dtype=np.float32)
    colors[:,:3]=np.asarray(c,dtype=np.float32)
    a.data.foreach_set('color',colors.ravel())
    ob=bpy.data.objects.new(name,mesh)
    col.objects.link(ob)
    mesh.materials.append(mat)
    return ob

def build():
    col=bpy.data.collections.new('Agincourt • Field')
    bpy.context.scene.collection.children.link(col)
    rng=Random(1420)
    rr=rng.uniform
    r=np.random.default_rng(1415)
    # A dense patch around the boots. Furrows become broader towards the edge of the lens.
    n=219
    a=np.linspace(-1.,1.,n)
    loc=a*3.25+a**3*6.7+a**9*15.
    x,y=np.meshgrid(loc,loc)
    x=x+r.uniform(-.009,.009,(n,n));y=y+r.uniform(-.009,.009,(n,n))
    def soil(x,y):
        u=y+x*.26+.058*np.sin(4.8*x+2*y)+.102*np.cos(x*1.5)+.015*np.sin(13*y+19*x)
        u2=x-y*.20
        ridge=np.cos(u*13.1+1.7*np.sin(.87*u2))
        loam=.012*np.sin(2.35*u2+u*1.2)*np.sin(3*u)+.011*np.cos(5.3*u+2.2*u2)
        rumple=.0049*np.sin(16*x+18*y)*np.sin(21*x-14*y)+.0042*np.cos(33*y-21*x)
        base=(.014+.008*np.cos(u*5+u2*3))*ridge+1.05*loam+rumple*1.45+.009*np.sin(4.99*u2-1.5*u)
        # Boot clearance in the firing stance.
        flat=np.clip((x/.45)**2+(y/.37)**2-.63,0,1)
        return base*flat
    h=soil(x,y)+r.uniform(-.008,.008,(n,n))*np.clip((x*x+y*y)*6.,0.,1.)
    def grid(n):
        return [(i,i+1,i+n+1,i+n) for j in range(n-1) for i in range(j*n,j*n+n-1)]
    v=np.stack([x,y,h],axis=2).reshape(-1,3)
    pigment=np.clip(.85+11*h+.29*np.sin(9*x+6*y)+r.normal(0,.33,(n,n)),.19,2.14)
    c=np.array([.057,.038,.024])[None,:]*pigment.reshape(-1,1)
    c[:,1]+=np.clip(h.ravel()-.016,0,.08)*.37
    c[:,2]+=np.clip(-h.ravel()+.014,0,.08)*.18
    batch(col,'Churned silt',v.tolist(),grid(n),c,surface('Loam',.57,.13,50,.007),True)
    # Cool sheen in recessed furrows. A low reflection floor is used if world reflections are disabled.
    m=58; q=np.linspace(-1.,1.,m);q=q*5+q**3*17.
    u,v=np.meshgrid(q,q)
    l=-.018+.00037*np.sin(v*10.4+u*2)*np.cos(u*9.8)
    pts=np.stack([u,v,l],axis=2).reshape(-1,3)
    w=np.clip(.86+.22*np.cos(u*2+v)*np.sin(v*3)+r.normal(0,.073,(m,m)),.4,1.2)
    c=np.array([.138,.153,.176])[None,:]*w.reshape(-1,1)
    batch(col,'Rainwater',pts.tolist(),grid(m),c,surface('Sky in the furrows',.205,.74,16,.0009,.38,.29),True)
    # Cut stems in small clumps; low grasses are clustered above the water line.
    vs=[];fs=[];colors=[]
    for j in range(1750):
        x0=rr(-7.2,7.2);y0=rr(-7.3,7.3)
        z=float(soil(x0,y0))
        if z<.004 or x0*x0+y0*y0<.24:continue
        h0=rr(.042,.138)
        base_col=rng.choice([(.192,.115,.039),(.116,.089,.043),(.074,.079,.035),(.187,.145,.076)])
        for i in range(rng.randint(4,10)):
            t=rr(0,tau); ux=cos(t);uy=sin(t)
            a0=rr(0,.038);x=x0+ux*a0;y=y0+uy*a0
            z0=float(soil(x,y))-.025
            hh=h0*rr(.53,1.27)
            k=hh*rr(.2,1.5);w=rr(.0018,.0043)
            X=k*ux+.022; Y=k*uy-.009
            c=shade(base_col,rr(.58,1.10))
            p=len(vs)
            vs.extend([(x-uy*w,y+ux*w,z0),(x+uy*w,y-ux*w,z0),(x+.38*X+uy*w*.46,y+.38*Y-ux*w*.46,z0+hh*.69),(x+.38*X-uy*w*.46,y+.38*Y+ux*w*.46,z0+hh*.69),(x+X,y+Y,z0+hh)])
            colors.extend([shade(c,.21),shade(c,.22),shade(c,.80),shade(c,.71),c])
            fs.extend([(p,p+1,p+2,p+3),(p+3,p+2,p+4)])
    batch(col,'Torn stubble',vs,fs,colors,surface('Old wheat',.84,.15),False)
    # Broken straw, mud clods and the occasional little dark flint.
    vs=[];fs=[];colors=[]
    for i in range(720):
        x=rr(-5.4,5.4);y=rr(-6.1,6.1)
        if x*x+y*y<.19:continue
        z=float(soil(x,y))
        for j in range(rng.randint(1,6)):
            a=rr(.012,.048);b=rr(.4,.93)*a
            h=rr(.006,.75*a)
            p=x+rr(-.11,.11);q=y+rr(-.11,.11)
            z1=float(soil(p,q))
            base=len(vs)
            c=shade(rng.choice([(.047,.029,.018),(.083,.046,.028),(.044,.039,.033),(.035,.025,.02)]),rr(.66,1.37))
            for k in range(5):
                t=.2+k*tau/5;d=rr(.84,1.4)
                vs.append((p+a*d*cos(t),q+b*d*sin(t),z1-.044))
                colors.append(shade(c,.54))
            for k in range(5):
                t=.46+k*tau/5;d=rr(.43,.91)
                vs.append((p+a*d*cos(t),q+b*d*sin(t),z1+h*rr(.5,1.)))
                colors.append(shade(c,rr(.66,1.11)))
                j0=base+k;j1=base+(k+1)%5
                fs.append((j0,j1,j1+5,j0+5))
            vs.append((p+.14*a,q-.21*b,z1+h));colors.append(shade(c,1.23))
            for k in range(5):
                fs.append((base+5+k,base+5+(k+1)%5,base+10))
        if z>-.01:
            for k in range(rng.randint(1,5)):
                base=len(vs);q=rr(-pi,pi)
                a=rr(.04,.14);b=rr(.0008,.002)
                x1=x+rr(-.065,.065);y1=y+rr(-.065,.065)
                c=shade((.195,.138,.057),rr(.52,1.26))
                for j in range(3):
                    dx=x1+cos(q)*a*j/2;dy=y1+sin(q)*a*j/2
                    z1=float(soil(dx,dy))
                    for d in (-1,1):
                        vs.append((dx+b*sin(q)*d,dy-b*cos(q)*d,z1+.027*j*(2-j)-.019))
                        colors.append(shade(c,.75+j*.13))
                fs.extend([(base,base+1,base+3,base+2),(base+2,base+3,base+5,base+4)])
    batch(col,'Crumbled earth',vs,fs,colors,surface('Sod',.72,.11),True)
    # Hand hewn bark and fresh angular facets on the points.
    vs=[];fs=[];colors=[]
    def stake(x,y,yaw=0):
        height=rr(.9,1.22); shift=rr(.65,.94)
        b=Vector((x,y,-.12)); tip=Vector((x+shift*cos(yaw),y+shift*sin(yaw)+rr(-.07,.07),height))
        u=(tip-b).normalized(); v=Vector((0.,1.,0.)).cross(u).normalized();w=u.cross(v)
        R=rr(.048,.071)
        n=16
        f=rr(0,tau)
        rad=[R*rr(.87,1.12) for i in range(n)]
        raw=[rr(.50,1.38) for i in range(n)]
        cut=[rr(.77,.87) for i in range(n)]
        base=rr(.64,1.21)
        bark=shade((.082,.046,.023),base); cutcol=shade((.268,.158,.075),base)
        bend=rr(-.023,.023)
        for j,(T,scale,lum) in enumerate([(.0,1.13,.22),(.18,1.08,.52),(.53,1,.79),(.72,1,1.04),(.81,.97,1.07),(.81,.966,.78),(.91,.49,1.01),(1,.045,1.12)]):
            for i in range(n):
                t=T
                if j in [4,5]:t=cut[i]+(j-4)*.001
                if j==6:t=.52+.48*cut[i]
                if j in (1,2,3):t+=rr(-.025,.025)
                theta=tau*i/n+f+t*.055
                a=rad[i]*scale*rr(.98,1.02)
                pt=b.lerp(tip,t)+a*(v*cos(theta)+w*sin(theta))+sin(t*pi)*bend*w
                vs.append(tuple(pt))
                colors.append(shade(bark if j<5 else cutcol,raw[i]*rr(.80,1.15)*lum))
                if j:
                    p=len(vs)-1;q=p+1 if i<n-1 else p-n+1
                    fs.append((p-n,q-n,q,p))
        fs.append(tuple(range(len(vs)-n,len(vs))))
    for i in range(-17,19):
        y=i*.55+rr(-.13,.13)
        x=2.57+rr(-.24,.32)+max(0,y-3)*.2
        # Keep open at camera right when looking toward the French.
        stake(x,y,rr(-.11,.11))
    for x in [-6.75,-6.04,-5.23,-4.58,-4.01,-3.35,-1.18,-.51,.21,1.32]:
        stake(x,4.95+rr(-.33,.42),rr(-.09,.36))
    batch(col,'Field stakes',vs,fs,colors,surface('Ash',.56,.3,32,.003),False)
    return col
