"""Synchronise the preview touches and volley to the scripted sequence."""
import numpy as np,wave,sys,tempfile
from pathlib import Path
base=Path(__file__).resolve().parent
weather=base.parent/'06-weather'
if not weather.exists():weather=base
rig=base.parent/'04-longbowman'
if not rig.exists():rig=base.parent/'b04'
sys.path.insert(0,str(rig))
from encode import make_audio
def read(file):
 with wave.open(str(file),'rb') as f:
  ar=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape(-1,f.getnchannels())/32768.
  return ar,f.getframerate()
def convert(ar,old):
 return np.interp(np.arange(round(len(ar)*48000/old))*old/48000,np.arange(len(ar)),ar[:,0])
bed,_=read(weather/'weather.wav')
press=convert(*read(weather/'press.wav'))
out=bed[:16*48000].copy()
out*=np.interp(np.arange(len(out))/48000,[0,.94,1.18,5.9,6.3,11.8,12.6,16],[0,0,.86,.86,.38,.38,.67,.67])[:,None]
for t in [1.04,5.83,7.66,9.54,11.78]:
 i=int(48000*t)
 out[i:i+len(press)]+=.66*press[:,None]
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'shot.wav'
 make_audio(p,4,[40/24,40/24+.071,40/24+.124],1.25)
 shot,_=read(p)
 out[-len(shot):]+=shot*.83
out[-21600:]*=np.linspace(1,0,21600)[:,None]
out*=.84/np.abs(out).max()
with wave.open(str(base/'walk.wav'),'wb') as f:
 f.setparams((2,2,48000,len(out),'NONE','not compressed'))
 f.writeframes((out*32767).astype('<i2').tobytes())
