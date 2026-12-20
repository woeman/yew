"""Assemble the same meshes and shaders for WebGL 2 and the offline GLES capture."""
from pathlib import Path
here=Path(__file__).resolve().parent
def sibling(long,short):
    a=here.parent / long
    return a if a.is_dir() else here.parent / short
b=sibling('14-agincourt','b14')
prev=sibling('15-table-to-field','b15')/'Yew-From-Table-to-Field.html'
def piece(name):return (here/name).read_text()
def old(name):return (b/name).read_text()
def edit(s,a,r,n=1):
    if s.count(a)!=n:raise ValueError('Unexpected match count for '+a[:70]+' '+str(s.count(a)))
    return s.replace(a,r)

def light():
    s=old('light.js')
    s=edit(s,'}else if(group==4){','''}else if(group==9){
   p*=style.z;C*=style.w;
 }else if(group==4){''')
    s=edit(s,'p.yz*=style.z;', 'p.x*=.55;p.yz*=style.z*.84;')
    s=edit(s,'vec3 v=p-eye;float z=dot(v,dir);\n gl_Position=vec4(dot(v,right)*lens.x+lens.z*z,dot(v,up)*lens.y+lens.w*z,1.00049*z-.08402,z);',
       '''float depth=dot(p-eye,dir)/60.;
 gl_Position=vec4(p.x*lens.x+lens.z,(p.y+p.z*up.z/up.y)*lens.y+lens.w,depth,1.);''')
    s=edit(s,'uniform sampler2D dirt,clouds;','uniform sampler2D dirt,clouds;\nuniform highp sampler2D joints;\nuniform vec4 field;')
    s=edit(s,'vec3 V=normalize(eye-P),n=normalize(N);','vec3 V=-dir,n=normalize(N);')
    s=edit(s,'float d=length(eye-P);','float d=max(0.,field.y+P.y);')
    s=s[:s.index('  if(m==19){')]+piece('terrain.glsl')+s[s.index('    vec2 p=R.xy'):]
    s=edit(s,'if(g==4)c+=vec3(.35,.315,.243)*(style.z>1.1?1.:.10);','if(g==4)c+=style.w>.5?vec3(1.,.55,.1):vec3(.36,.33,.26);')
    s=edit(s,'albedo*=mix(.48,1.,smoothstep(.025,.66,R.z+fleck.r*.16));','albedo*=mix(.66,1.22,smoothstep(.025,.66,R.z+fleck.r*.16));')
    s=s[:s.index('  float air=')]+'''
  float vapour=texture(dirt,P.xy*.046+vec2(.014*t,.023*P.z)).b;
  float farBank=smoothstep(.38,1.16,uv.y);
  float fog=(.064+farBank*farBank*(.11+.35*vapour))*(.52+.48*field.z);
  c=mix(c,vec3(.62,.642,.634),fog);
  c*=mix(vec3(.58,.65,.84),vec3(1.),field.w);
  float gutter=max(abs(P.x-field.x*.5)-field.x*.5,abs(-P.y-field.y*.5)-field.y*.5);
  float border=1.-.52*smoothstep(.05,1.7,gutter)-.36*smoothstep(1.7,7.,gutter);
  c*=mix(1.,border,smoothstep(-.12,.11,gutter));
  if(g==3||g==2)c+=vec3(.059,.048,.031)*smoothstep(.17,1.,R.z);
 }
''' + s[s.index(' c=vec3(.97,'):]
    return s

def scene():
    sources=[old('forge.js'),old('battle.js').split('const speed=')[0],old('destrier.js'),
        old('field.js').split('function models(')[0],old('harness.js'),old('visor.js'),old('march.js'),old('shield.js'),
        light(),piece('land.js'),piece('actors.js'),piece('works.js'),piece('scene.js')]
    return '\n'.join(sources)
def prepare():
    tmp=here/'tmp'
    tmp.mkdir(exist_ok=True)
    (tmp/'engine.js').write_text(scene())
    s=old('render.py').replace('256, 96','256, 256').replace('256*96','256*256').replace('256 by 96','256 by 256')
    s=s.replace('from backend import',f"sys.path.insert(0,{str(b)!r})\nfrom backend import")
    s=s.replace('Path(__file__).with_name(filename)',f'Path({str(b)!r})/filename')
    (tmp/'render.py').write_text(s)
if __name__=='__main__':prepare()
