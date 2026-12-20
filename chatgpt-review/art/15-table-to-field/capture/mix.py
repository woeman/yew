"""Play the room, seal, rain and battle cues from the same builds, aligned to the edit."""
from pathlib import Path
import wave, base64, io, json, re, sys
import numpy as np
p=json.loads(Path('render/plan.json').read_text())
src=Path(sys.argv[1]).read_text(encoding='utf8')
sr=48000
clock=sr//p['fps']
out=np.zeros((clock*p['length'],2))
def read(f):
    with wave.open(f,'rb') as wav:
        assert wav.getsampwidth()==2
        rate=wav.getframerate()
        data=np.frombuffer(wav.readframes(wav.getnframes()),'<i2').astype(float)
        data=data.reshape(-1,wav.getnchannels())/32768
    if rate==sr:return data
    new=np.arange(round(len(data)*sr/rate))*rate/sr
    return np.stack([np.interp(new,np.arange(len(ch)),ch) for ch in data.T],axis=1)
def cue(regex):
    m=re.search(regex+r"([A-Za-z0-9+/=]+)'",src)
    if not m: raise ValueError(regex)
    return read(io.BytesIO(base64.b64decode(m[1])))
room=cue(r"room.buffer=wave\('")
door=cue(r"entry=wave\('")
rain=cue(r"bed.buffer=wave\('")
seal=cue(r"chime=wave\('")
horn=cue(r"horn:\s*\['")
loose=cue(r"volley:\s*\['")
field=read(sys.argv[2])
def mix(sound,i,count,gain,rise=.015,release=.035):
    first=i*clock
    n=min(len(out)-first,len(sound),count*clock)
    t=np.arange(n,dtype=float)/sr
    env=np.clip(np.minimum(t/rise,(n/sr-t)/release),0,1)[:,None]
    out[first:first+n]+=sound[:n]*env*gain
mix(room,0,p['launch']+22,.70,.14,.82)
mix(door,0,24,.62)
mix(seal,p['launch'],24,.70)
mix(horn,p['launch'],58,.58)
mix(loose,p['launch']+38,24,.50)
mix(rain,p['launch'],p['start']-p['launch']+10,.35,.60,.54)
mix(field,p['start'],576,1.,.08,.35)
mix(rain,p['end']+32,p['returnAt']-p['end']-19,.24,.45,.50)
mix(room,p['returnAt'],p['length']-p['returnAt'],.73,.16,.62)
mix(door,p['returnAt'],24,.61)
peak=np.max(abs(out))
print('Mix peak',peak,'RMS',np.sqrt(np.mean(out**2)))
with wave.open('render/mix.wav','wb') as f:
    f.setparams((2,2,sr,len(out),'NONE','none'))
    f.writeframes(np.rint(out*min(1.,.97/peak)*32767).astype('<i2').tobytes())
