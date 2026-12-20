"""Run via Blender, checking video duration, frame samples and stereo audio."""
import aud,bpy,numpy as np,os
from pathlib import Path
base=Path(__file__).resolve().parent
for film,w,h in [('Yew-The-Bend',480,1040)]:
    path=base/(film+'.mp4')
    clip=bpy.data.movieclips.load(str(path))
    print('CHECK',film,clip.fps,tuple(clip.size),clip.frame_duration,flush=True)
    assert tuple(clip.size)==(w,h) and clip.frame_duration==672 and clip.fps==24
    sound=aud.Sound(str(path))
    wave=sound.data()
    print('sound',sound.specs,wave.shape,np.max(abs(wave)),np.mean(wave**2)**.5,flush=True)
    assert np.max(abs(wave))<1 and np.isfinite(wave).all() and np.mean(wave**2)**.5>.0001
    assert abs(len(wave)/sound.specs[0]-28)<.15 and wave.shape[1]==2
    sc=bpy.context.scene;sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.resolution_percentage=100
    sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='JPEG'
    sc.render.fps=24;sc.frame_end=672;sc.render.use_sequencer=True
    ed=sc.sequence_editor_create()
    st=ed.strips.new_movie(film,str(path),channel=1,frame_start=1)
    for i in [13,80,192,264,330,403,440,535,617,672]:
        sc.frame_set(i);sc.render.filepath=str(base/'decoded'/(film+'-%03d.jpg'%i))
        bpy.ops.render.render(write_still=True)
    sc.sequence_editor_clear()
