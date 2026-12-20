"""Assemble the native campaign renders and first 519 playable frames of Six Volleys."""
import bpy, json, sys, os, aud
import numpy as np
from pathlib import Path
dest=Path.cwd()
d=dest/'render'
p=json.loads((d/'plan.json').read_text())
args=sys.argv[sys.argv.index('--')+1:]
target=dest/'Yew-From-Table-to-Field.mp4'
b14=Path(args[0]).resolve()
b04=Path(args[1]).resolve()
sys.path.insert(0,str(b04))
from encode import faststart
fps,n=p['fps'],p['length']
w,h=p['W'],p['H']
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=n
r=scene.render
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.sequencer_colorspace_settings.name='sRGB'
r.use_sequencer=True
r.use_compositing=False
r.fps,r.fps_base=fps,1.
r.resolution_percentage=100
r.dither_intensity=0
r.save_output=True
r.resolution_x,r.resolution_y=w,h
ed=scene.sequence_editor_create()
for setting in ['use_cache_raw','use_cache_preprocessed','use_cache_composite','use_cache_final','use_prefetch']:
    if hasattr(ed,setting):setattr(ed,setting,False)
strips=ed.strips
def sequence(title,folder,first,end,channel=1,alpha=False):
    seq=strips.new_image(title,str(d/folder/f'{first:04d}.png'),channel,first+1)
    for i in range(first+1,end): seq.elements.append(f'{i:04d}.png')
    seq.frame_final_duration=end-first
    if alpha:seq.blend_type='ALPHA_OVER'
    return seq
def inspect():
    clip=bpy.data.movieclips.load(str(target))
    assert tuple(clip.size)==(w,h) and clip.frame_duration==n and clip.fps==fps
    snd=aud.Sound(str(target))
    audio=snd.data()
    assert abs(len(audio)/snd.specs[0]-n/fps)<.1 and audio.shape[1]==2
    assert np.isfinite(audio).all()
    levels=[]
    for a,b in [(0,p['launch']),(p['launch'],p['start']),(p['start'],p['end']),(p['end'],n)]:
        levels.append(np.sqrt(np.mean(audio[round(a*snd.specs[0]/fps):round(b*snd.specs[0]/fps)]**2)))
    assert min(levels)>.001
    print('Verified',tuple(clip.size),clip.frame_duration,clip.fps,snd.specs,levels,flush=True)
    r.image_settings.media_type='IMAGE'
    r.image_settings.file_format='JPEG'
    r.image_settings.quality=94
    strips.new_movie('Output',str(target),channel=1,frame_start=1)
    for i in [12,106,135,190,230,263,309,378,449,524,602,683,771,812,924]:
        scene.frame_set(i+1)
        r.filepath=str(d/f'proof-{i:04d}.jpg')
        bpy.ops.render.render(write_still=True)
if 'inspect' in args:
    inspect()
else:
    src=b14/'Yew-Six-Volleys.mp4'
    clip=bpy.data.movieclips.load(str(src))
    assert tuple(clip.size)==(w,h) and clip.frame_duration==576 and clip.fps==fps
    sequence('Camera and muster','frames',0,p['start'])
    movie=strips.new_movie('Six volleys',str(src),channel=1,frame_start=p['start']+1)
    movie.frame_final_duration=p['end']-p['start']
    sequence('Dispatch and return','frames',p['end'],n)
    for first,end in p['touches']:
        sequence('Tap','rings',first,end,2,True)
    strips.new_sound('Table and battle',str(d/'mix.wav'),3,1)
    r.image_settings.media_type='VIDEO'
    r.image_settings.file_format='FFMPEG'
    r.image_settings.color_mode='RGB'
    ff=r.ffmpeg
    ff.format='MPEG4'
    ff.codec='H264'
    ff.ffmpeg_preset='GOOD'
    ff.constant_rate_factor='NONE'
    ff.video_bitrate=1730
    ff.maxrate=1870
    ff.buffersize=1730
    ff.gopsize=fps
    ff.use_autosplit=False
    ff.audio_codec='AAC'
    ff.audio_bitrate=160
    ff.audio_mixrate=48000
    ff.audio_channels='STEREO'
    raw=d/'out.mp4'
    r.filepath=str(raw)
    r.use_file_extension=False
    bpy.ops.render.render(animation=True)
    faststart(raw,target,True,n)
