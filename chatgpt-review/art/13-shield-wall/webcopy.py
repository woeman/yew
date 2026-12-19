"""Make the smaller GitHub preview of a film using the original stereo mix."""
import bpy,sys,json,subprocess,tempfile,os
from pathlib import Path
here=Path(__file__).resolve().parent
prev=here.parent/'04-longbowman'
if not prev.exists(): prev=here.parent/'b04'
sys.path.insert(0,str(prev))
import encode
src=Path(sys.argv[sys.argv.index('--')+1]).resolve()
os.chdir(here)
out=Path('web')/src.name
out.parent.mkdir(exist_ok=True)
sc=bpy.context.scene
sc.frame_start=1
sc.frame_end=432
r=sc.render
sc.view_settings.view_transform='Standard'
sc.view_settings.look='None'
sc.view_settings.exposure=0
sc.view_settings.gamma=1
sc.sequencer_colorspace_settings.name='sRGB'
r.use_sequencer=True
r.use_compositing=False
r.fps=24
r.fps_base=1
r.resolution_percentage=100
r.dither_intensity=0
r.save_output=True
clip=bpy.data.movieclips.load(str(src))
assert clip.frame_duration==432
r.resolution_x,r.resolution_y=clip.size[:]
strips=sc.sequence_editor_create().strips
seq=strips.new_movie('The advance',str(src),channel=1,frame_start=1)
strips.new_sound('The field',str(here/'iron.wav'),channel=2,frame_start=1)
r.image_settings.media_type='VIDEO'
r.image_settings.file_format='FFMPEG'
r.image_settings.color_mode='RGB'
ff=r.ffmpeg
ff.format='MPEG4'
ff.codec='H264'
ff.ffmpeg_preset='GOOD'
ff.constant_rate_factor='CUSTOM'
ff.custom_constant_rate_factor=27
ff.gopsize=24
ff.use_autosplit=False
ff.audio_codec='AAC'
ff.audio_bitrate=192
ff.audio_mixrate=48000
ff.audio_channels='STEREO'
r.use_file_extension=False
with tempfile.TemporaryDirectory(dir=here) as d:
    raw=Path(d)/'film.mp4'
    r.filepath=str(raw)
    bpy.ops.render.render(animation=True)
    encode.faststart(raw,out,True,432)
test=bpy.data.movieclips.load(str(out.absolute()))
assert test.frame_duration==432 and test.fps==24 and tuple(test.size)==tuple(clip.size)
print('Checked',out,out.stat().st_size,tuple(test.size))
