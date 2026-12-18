"""Offline Yew preview encoder. Requires Python 3, numpy and Blender 5.3."""
from pathlib import Path
import sys, os, struct, re, json, argparse, subprocess, tempfile, wave

def blender_task():
    import bpy
    params = json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text())
    fps, files, audio, outfile, crf = (params[k] for k in ('fps','frames','audio','output','crf'))
    sc=bpy.context.scene
    sc.frame_start=1
    sc.frame_end=len(files)
    r=sc.render
    sc.view_settings.view_transform='Standard'
    sc.view_settings.look='None'
    sc.view_settings.exposure=0
    sc.view_settings.gamma=1
    sc.sequencer_colorspace_settings.name='sRGB'
    r.use_sequencer=True
    r.use_compositing=False
    r.fps=fps
    r.fps_base=1
    r.resolution_percentage=100
    r.dither_intensity=0
    r.save_output=True
    im=bpy.data.images.load(str(files[0]))
    w,h=im.size[:]
    bpy.data.images.remove(im)
    if w%2 or h%2 or w<4 or h<4: raise ValueError('Frame dimensions must both be even')
    r.resolution_x, r.resolution_y = w,h
    strips=sc.sequence_editor_create().strips
    seq=strips.new_image('Yew',files[0],1,1)
    for p in files[1:]: seq.elements.append(Path(p).name)
    seq.frame_final_duration=len(files)
    if audio:
        snd=strips.new_sound("Rain and bow",audio,2,1)
    r.image_settings.media_type='VIDEO'
    r.image_settings.file_format='FFMPEG'
    r.image_settings.color_mode='RGB'
    ff=r.ffmpeg
    ff.format='MPEG4'
    ff.codec='H264'
    ff.ffmpeg_preset='GOOD'
    ff.constant_rate_factor='CUSTOM'
    ff.custom_constant_rate_factor=crf
    ff.gopsize=fps
    ff.use_autosplit=False
    ff.audio_codec='AAC' if audio else 'NONE'
    ff.audio_bitrate=192
    ff.audio_mixrate=48000
    ff.audio_channels='STEREO'
    r.filepath=outfile
    r.use_file_extension=False
    bpy.ops.render.render(animation=True)
    print(f'Encoded {w}x{h} at {fps}fps, {len(files)} frames, audio={bool(audio)}')

def atoms(data,start,end):
    while start+8<=end:
        size,tag=struct.unpack_from('>I4s',data,start)
        skip=8
        if size==1:
            size=struct.unpack_from('>Q',data,start+8)[0]; skip=16
        elif size==0: size=end-start
        assert start+skip<=start+size<=end
        yield tag,start,skip,size
        start+=size
    assert start==end

def faststart(source,out,audio,count):
    data=source.read_bytes()
    top=list(atoms(data,0,len(data)))
    _,mp,_,ms=next(t for t in top if t[0]==b'moov')
    _,dp,_,ds=next(t for t in top if t[0]==b'mdat')
    assert b'avc1' in data and (not audio or b'mp4a' in data)
    assert mp<dp or mp>=dp+ds
    moov=bytearray(data[mp:mp+ms])
    track_counts=[]
    def update(a,b):
        for tag,p,s,n in atoms(moov,a,b):
            if tag in (b'moov',b'trak',b'mdia',b'minf',b'stbl'): update(p+s,p+n)
            if tag in (b'stco',b'co64'):
                q=p+s+4
                items=struct.unpack_from('>I',moov,q)[0]
                fmt='>I' if tag==b'stco' else '>Q'
                for i in range(items):
                    j=q+4+i*struct.calcsize(fmt)
                    v=struct.unpack_from(fmt,moov,j)[0]
                    assert dp<v<dp+ds
                    if dp<mp: struct.pack_into(fmt,moov,j,v+ms)
            if tag==b'stsz': track_counts.append(struct.unpack_from('>I',moov,p+s+8)[0])
    update(0,ms)
    assert count in track_counts,(count,track_counts)
    if dp<mp: data=data[:dp]+moov+data[dp:mp]+data[mp+ms:]
    assert data.find(b'moov')<data.find(b'mdat')
    print('MP4, H264, AAC' if audio else 'MP4, H264',track_counts,'samples. Fast start verified.',len(data),'bytes')
    out.write_bytes(data)

def make_audio(target,duration,releases,draw):
    """Original Foley. Time parameters are seconds relative to first displayed frame."""
    import numpy as np
    sr=48000
    n=round(duration*sr)
    rng=np.random.default_rng(1415)
    mix=np.zeros((n,2))
    def clock(sec): return np.arange(max(32,round(sec*sr)))/sr
    def noise(t,low,high):
        m=len(t)
        f=np.fft.rfftfreq(m,1/sr)
        shape=((1+(f/high)**6)*(1+(low/(f+0.001))**6))**-.5
        v=np.fft.irfft(np.fft.rfft(rng.normal(size=m))*shape,n=m)
        return v/(v.std()+1e-8)
    def put(start,signal,pan=0):
        i=round(start*sr)
        lo=max(0,i); hi=min(n,i+len(signal))
        if hi<=lo:return
        p=np.clip(pan,-1,1)
        gains=np.sqrt(np.array([1-p,1+p]).T)
        m=signal[lo-i:hi-i,None]
        mix[lo:hi]+=m*(gains if gains.ndim==1 else gains[lo-i:hi-i])
    def env(t,rise,decay):return (1-np.exp(-t/rise))*np.exp(-t/decay)
    def modes(t,partials):
        v=np.zeros_like(t)
        for f,a,d in partials:
            v+=a*np.sin(2*np.pi*(f*t+0.013*f*(1-np.exp(-t/.12))*.12))*env(t,.0007,d)
        return v
    # Gusts over the field with fine, spatially separated droplets.
    t=clock(duration)
    gust=.84+.17*np.sin(1.13*t)+.06*np.sin(4.3*t)
    put(0,.025*gust*noise(t,62,210))
    for side in (-1,1):
        bed=.014*noise(t,260,870)+.008*noise(t,1000,5300)
        put(0,bed*(.5+.45*gust),side)
    for i in range(round(duration*51)):
        u=clock(.046)
        f=rng.uniform(500,5700)
        splash=.67*rng.normal(size=len(u))+.37*np.sin(2*np.pi*f*u*(1+8*u))
        put(rng.random()*duration,splash*env(u,.00045,rng.uniform(.001,.007))*rng.uniform(.008,.044),rng.uniform(-1,1))
    # Soft jacket movement below the string, flexing wood and a few slip-stick creaks.
    for hit in releases:
        u=clock(draw+.04)
        progress=u/draw
        flex=np.sin(np.pi*np.clip(progress,0,1))**1.5
        put(hit-draw,flex*(.032*noise(u,220,580)+.016*noise(u,840,2400)),-.14)
        for j,frac in enumerate((.15,.33,.52,.70,.76,.83,.87)):
            length=rng.uniform(.07,.18)
            u=clock(length)
            k=rng.uniform(102,162)+frac*76
            v=(.085*np.sin(2*np.pi*(k*u+31*u*u)+.5*np.sin(u*104))+.041*noise(u,k*2,k*2.5)+.015*noise(u,570,2400))
            put(hit-draw*(1-frac),v*np.sin(np.pi*u/length)**2*(.5+.32*np.sin(u*(128+29*j))**3),-.08)
        # Tight fibre snap with an irregular, rapidly damped wood/string resonance.
        u=clock(.75)
        snap=.28*noise(u,680,4900)*env(u,.00035,.008)+.17*noise(u,1700,9100)*env(u,.0002,.011)
        body=modes(u,[(96,.245,.048),(172,.185,.037),(232,.128,.06),(361,.15,.057),(752,.109,.031),(1085,.068,.042)])
        string=modes(u,[(158,.178,.146),(317,.193,.135),(489,.1,.112),(902,.078,.096)])
        wavelet=snap+body+string+.062*noise(u,145,420)*env(u,.002,.079)
        put(hit,wavelet,.06)
        for j in range(12):
            lag=rng.uniform(.05,.38)
            put(hit+lag,wavelet*.057*np.exp(-lag/.17),rng.uniform(-1,1))
        # Arrow rush, fast high-frequency loss across the field.
        u=clock(.42)
        rush=.24*noise(u,1120,3700)*env(u,.012,.064)+.13*noise(u,440,1260)*env(u,.011,.095)
        put(hit+.026,rush,np.minimum(.88,u*5.4))
        # Quiet exhale after release.
        u=clock(.82)
        put(hit+.28,np.sin(np.pi*u/.82)**2*(.022*noise(u,420,940)+.012*noise(u,160,400)),-.24)
    mix*=np.minimum(1,np.minimum(t/.20,(duration-t)/.30))[:,None]
    # Gentle soft clip for the initial string transient, with room for AAC overshoot.
    mix=.91*np.tanh(1.38*mix)
    print('Audio peak %.1f dBFS, RMS %.1f dBFS' % (20*np.log10(abs(mix).max()),10*np.log10(np.mean(mix**2))))
    with wave.open(str(target),'wb') as w:
        w.setparams((2,2,sr,n,'NONE','none')); w.writeframes((mix*32767).astype('<i2').tobytes())

def command():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('frames',type=Path)
    ap.add_argument('output',type=Path)
    ap.add_argument('--fps',type=int,default=24)
    ap.add_argument('--release',type=float,nargs='*',default=[],help='Release timestamps in seconds, space separated')
    ap.add_argument('--draw',type=float,default=1.8,help='Seconds of bow tension before each release')
    ap.add_argument('--wav',type=Path,help='Use this WAV instead of the procedural mix')
    ap.add_argument('--save-wav',type=Path,help='Keep generated PCM at this path')
    ap.add_argument('--silent',action='store_true')
    ap.add_argument('--crf',type=int,default=17)
    ap.add_argument('--frames',dest='count',type=int,help='Limit to first N frames')
    ap.add_argument('--blender',default=os.getenv('BLENDER','/Applications/Blender.app/Contents/MacOS/Blender'))
    args=ap.parse_args()
    def idx(x): return int(re.search(r'(\d+)$',x.stem).group(1))
    frames=sorted((p for p in args.frames.absolute().iterdir() if p.suffix.lower() in ('.jpg','.jpeg','.png') and re.search(r'(\d+)$',p.stem)),key=idx)
    if args.count: frames=frames[:args.count]
    if len(frames)<2: raise ValueError('Expected a directory of numbered image frames')
    for a,b in zip(frames,frames[1:]):
        if idx(b)!=idx(a)+1: raise ValueError(f'Missing or duplicate frame between {a.name} and {b.name}')
    with tempfile.TemporaryDirectory(prefix='encode_',dir=Path(__file__).resolve().parent) as tmp:
        temp=Path(tmp)
        raw=temp/'stream.mp4'
        audio=None
        if not args.silent:
            if args.wav:
                audio=args.wav.resolve(strict=True)
            else:
                audio=args.save_wav.absolute() if args.save_wav else temp/'foley.wav'
                make_audio(audio,len(frames)/args.fps,args.release,args.draw)
        spec=temp/'spec.json'
        spec.write_text(json.dumps(dict(fps=args.fps,frames=list(map(str,frames)),audio=str(audio) if audio else '',output=str(raw),crf=args.crf)))
        cmd=[args.blender,'-b','--factory-startup','-t','3','--python-exit-code','1','--python',str(Path(__file__).resolve()),'--',str(spec)]
        proc=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
        print(proc.stdout[-1300:] if proc.returncode!=0 else proc.stdout[-250:])
        proc.check_returncode()
        if not raw.exists(): raw=next(temp.glob('*.mp4'))
        faststart(raw,args.output,audio,len(frames))

if __name__=='__main__':
    if '--' in sys.argv: blender_task()
    else: command()
