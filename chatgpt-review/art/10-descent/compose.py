"""Mix the captured cues with the pavilion and field rain and encode an MP4."""
import sys,subprocess,wave,json,os
import numpy as np
from pathlib import Path
os.chdir(Path(__file__).parent)
field=Path('../11-field')
rate=48000
portrait='field' in sys.argv
tracks=Path('preamble') if portrait else Path('tour')
target=field/'Yew-Take-the-Field.mp4' if portrait else Path('Yew-The-Descent.mp4')
total=len(list(tracks.glob('*.jpg')))
assert total==(95+384 if portrait else 380),total
N=total*2000
mix=np.zeros((N,2))
def sound(p):
 with wave.open(str(p),'rb') as s:
  x=np.frombuffer(s.readframes(s.getnframes()),dtype='<i2').astype(float).reshape(-1,s.getnchannels())/32768
  if x.shape[1]==1:x=np.hstack([x,x])
  return np.stack([np.interp(np.arange(0,len(x),s.getframerate()/rate),np.arange(len(x)),c) for c in x.T],axis=1)
def add(p,t,v,pan=0):
 src=sound(p);j=round(t*rate);m=min(N-j,len(src))
 if m>0:mix[j:j+m]+=src[:m]*v*np.array([min(1,1-.66*pan),min(1,1+.66*pan)])
t=np.arange(N)/rate
rain=sound('../06-weather/title.wav')
inside=sound('../08-pavilion/hall.wav')
cross=np.clip((t-.58)/1.6,0,1) if portrait else np.full_like(t,.3)
mix+=np.resize(inside,mix.shape)*(.70*(1-cross))[:,None]+np.resize(rain,mix.shape)*(.46*cross)[:,None]
for i in range(1 if portrait else 4):
 start=i*95/24
 add('../06-weather/press.wav',start+.54,.82)
 if i in [0,3] or portrait:add(field/'horn.wav',start+.67,.79)
 if i==1:add(field/'impact.wav',start+2.53,.58,-.24)
 if i==2:
  for s in [2.04,2.57,3.1]:add(field/'hooves.wav',start+s,.33,.16)
 if i==3 or portrait:add(field/'volley.wav',start+2.23,.65)
if portrait:
 last={}
 gaps={'hooves':.536,'bow':.168,'impact':.127,'horn':1.75,'stake':.078,'deploy':.1,'volley':.8}
 gain=dict(stake=.75,deploy=.75,bow=.54,impact=.46,volley=.73,hooves=.59,horn=.94)
 for j,k,level,pan in json.loads((field/'cues.json').read_text()):
  sec=(j+95)/24
  if sec-last.get(k,-5)<gaps[k]:continue
  last[k]=sec
  if k=='volley':last['bow']=last['impact']=sec+.6
  add(field/(k+'.wav'),sec,gain[k]*level,pan)
mix*=np.minimum(1,np.minimum(t/.08,(N/rate-t)/.53))[:,None]
mix=.92*np.tanh(mix*1.15)
print('Audio',mix.shape,round(float(np.max(abs(mix))),3))
with wave.open('mix.wav','wb') as s:
 s.setparams((2,2,rate,N,'NONE',''));s.writeframes((mix*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','24','-i',str(tracks/'%04d.jpg'),'-i','mix.wav','-map','0:v:0','-map','1:a:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf',os.getenv('CRF','21'),'-maxrate','3600k','-bufsize','4500k','-preset','medium','-threads','4','-c:a','aac','-b:a','144k','-movflags','+faststart',str(target)],check=True)
print(target,target.stat().st_size)

