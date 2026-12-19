"""Stream top-down RGBA8 frames to an H.264 + stereo AAC movie using Blender.

Usage: python3 -B pipe.py WIDTH HEIGHT MOVIE.mp4 [field.wav] [fps] [frame_count] [bps]
Input has no frame headers, row padding or timestamps. Close stdin after the last frame.
"""
from pathlib import Path
import os, subprocess, sys, tempfile, struct

def encode():
    import bpy
    import numpy as np
    width,height,destination,audio,fps,count,bps=sys.argv[sys.argv.index('--')+1:]
    w,h,fps,count,bps=map(int,(width,height,fps,count,bps))
    out=Path(destination)
    sc=bpy.context.scene
    sc.frame_start=1
    sc.frame_end=count
    r=sc.render
    sc.view_settings.view_transform='Standard'
    sc.view_settings.look='None'
    sc.sequencer_colorspace_settings.name='sRGB'
    r.use_sequencer=True
    r.use_compositing=False
    r.fps=fps
    r.fps_base=1
    r.resolution_percentage=100
    r.dither_intensity=0
    r.save_output=True
    r.resolution_x,r.resolution_y=w,h
    editor=sc.sequence_editor_create()
    for setting in ['use_cache_raw','use_cache_preprocessed','use_cache_composite','use_cache_final','use_prefetch']:
        if hasattr(editor,setting):setattr(editor,setting,False)
    strips=editor.strips
    def frame(i):
        return out.parent/f'{i:06d}.tga'
    index=0
    stream=sys.stdin.buffer
    header=struct.pack('<BBBHHBHHHHBB',0,0,2,0,0,0,0,0,w,h,24,32)
    def feed(i):
        nonlocal index
        data=stream.read(w*h*4)
        if len(data)!=w*h*4:raise ValueError(f'incomplete RGBA input at frame {i}')
        with frame(i).open('wb') as f:
            f.write(header)
            f.write(np.frombuffer(data,dtype=np.uint8).reshape(-1,4)[:,2::-1].tobytes())
        frame(i-2).unlink(missing_ok=True)
        index=i
    feed(1)
    seq=strips.new_image('Yew',str(frame(1)),1,1)
    for i in range(2,count+1):seq.elements.append(frame(i).name)
    seq.frame_final_duration=count
    strips.new_sound('Agincourt',audio,2,1)
    r.image_settings.media_type='VIDEO'
    r.image_settings.file_format='FFMPEG'
    r.image_settings.color_mode='RGB'
    ff=r.ffmpeg
    ff.format='MPEG4'
    ff.codec='H264'
    ff.ffmpeg_preset='GOOD'
    ff.constant_rate_factor='NONE'
    ff.video_bitrate=bps//1000
    ff.maxrate=int(1.05*ff.video_bitrate)
    ff.buffersize=ff.video_bitrate
    ff.gopsize=fps
    ff.use_autosplit=False
    ff.audio_codec='AAC'
    ff.audio_bitrate=160
    ff.audio_mixrate=48000
    ff.audio_channels='STEREO'
    r.filepath=str(out)
    r.use_file_extension=False
    errors=[]
    def update(scene,*_):
        i=scene.frame_current
        if i<=index or errors:return
        try:
            if i!=index+1:raise ValueError(f'non-sequential input {index} to {i}')
            feed(i)
        except Exception as e:
            errors.append(e)
    bpy.app.handlers.render_pre.append(update)
    bpy.ops.render.render(animation=True)
    if errors:raise errors[0]
    assert index==count,(index,count)
    if stream.read(1):raise ValueError('unexpected extra frame bytes')
    for i in [count-1,count]:frame(i).unlink(missing_ok=True)
    clip=bpy.data.movieclips.load(str(out))
    assert tuple(clip.size)==(w,h) and clip.frame_duration==count and clip.fps==fps
    print('pipe:',index,'frames,',out.stat().st_size,'bytes',flush=True)

def write(argv):
    if not 3 <= len(argv) <= 7:raise SystemExit(__doc__)
    width,height,output=argv[:3]
    wav,fps,count,rate=argv[3:]+['field.wav','24','576','3200000'][len(argv)-3:]
    dest=Path(output).absolute()
    wav=Path(wav).resolve(strict=True)
    if int(width)%2 or int(height)%2:raise ValueError('dimensions must be even')
    here=Path(__file__).resolve()
    sys.path.insert(0,str(here.parent.parent/'04-longbowman'))
    sys.path.insert(1,str(here.parent.parent/'b04'))
    from encode import faststart
    with tempfile.TemporaryDirectory(dir=dest.parent,prefix='pipe-') as tmp:
        raw=Path(tmp)/'out.mp4'
        cmd=[os.getenv('BLENDER','/Applications/Blender.app/Contents/MacOS/Blender'),'-b','--factory-startup','-t','2',
          '--python-exit-code','1','-P',str(here),'--',width,height,str(raw),str(wav),fps,count,rate]
        proc=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
        print(proc.stdout[-2600:] if proc.returncode else proc.stdout[-175:],file=sys.stderr)
        proc.check_returncode()
        faststart(raw,dest,True,int(count))

if __name__=='__main__':
    if '--' in sys.argv: encode()
    else: write(sys.argv[1:])
