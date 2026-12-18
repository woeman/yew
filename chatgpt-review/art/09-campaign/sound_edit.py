"""Mix a scripted portrait capture from the same entrance, ambience and seal cues."""
from pathlib import Path
import wave
import numpy as np
here=Path(__file__).resolve().parent
src=here.parent/'08-pavilion'
if not src.is_dir():src=here
old=src.parent/'06-weather'
def pcm(file):
 with wave.open(str(file),'rb') as f:
  sr=f.getframerate()
  v=np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape((-1,f.getnchannels())).astype(float)/32768.
  if sr!=48000:
   return np.interp(np.arange(round(len(v)*48000/sr))*sr/48000,np.arange(len(v)),v[:,0])[:,None]
  return v
bed=pcm(src/'hall.wav')[:12*48000]
entry=pcm(src/'enter.wav')
press=pcm(old/'press.wav')
bed[:len(entry)]+=.66*entry
for t in [4,8.5,9.76,10.96]:
 i=int(t*48000)
 bed[i:i+len(press)]+=.615*press
bed[-16800:]*=np.linspace(1,0,16800)[:,None]
bed*=.82/np.max(abs(bed))
with wave.open(str(here/'marks.wav'),'wb') as f:
 f.setparams((2,2,48000,len(bed),'NONE','none'));f.writeframes((bed*32767).astype('<i2').tobytes())
