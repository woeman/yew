"""Batch 16 documentary mix. NODE=../node python3 -B score.py writes action.wav.
Reuses original Yew instruments from Batch 14 and game samples embedded in Batch 15.
The live game keeps using its own audio system.
"""
from pathlib import Path
import sys, json, wave, os, re, io, subprocess, base64
import numpy as np

P=Path(__file__).resolve().parent
def prior(which,folder):
    return next(x for x in [P.parent/folder,P.parent/('b'+str(which))] if x.is_dir())

sys.path.insert(0,str(prior(14,'14-agincourt')))
import sound as S
SR=S.SR
assert SR==48000
rng=np.random.default_rng(161415)
rand=rng.uniform
def original_sounds():
    page=(prior(15,'15-table-to-field')/'Yew-From-Table-to-Field.html').read_text('utf8')
    bank={}
    for name in ('deploy','stake','bow','volley','impact','horn'):
        data=re.search(name+r":\s*\['([A-Za-z0-9+/=]+)'",page)[1]
        with wave.open(io.BytesIO(base64.b64decode(data)),'rb') as f:
            assert f.getsampwidth()==2 and f.getnchannels()==1
            x=np.frombuffer(f.readframes(f.getnframes()),'<i2')/32768
            step=f.getframerate()/SR
            bank[name]=np.interp(np.arange(0,len(x),step),np.arange(len(x)),x)
    return bank

def breeze(out,wet,horse,pan,first,last):
    # Equal-power crossfades keep the wind continuous at time cuts.
    t=S.clock(3)
    window=np.sin(np.pi*.5*S.ramp(t/.5))*np.sin(np.pi*.5*S.ramp((3-t)/.5))
    sec=len(out)/SR
    times=np.arange(len(wet))*sec/len(wet)
    for start in np.arange(-.5,sec,2.5):
        x=start+t
        moisture=np.interp(x,times,wet)
        strength=.79+.16*np.sin(x*.67)+.15*np.cos(x*1.5)
        S.put(out,start,.0127*window*strength*S.band(t,48,96))
        for side in [-1,1]:
            rain=(.012*S.band(t,285,947)+.007*S.band(t,970,3450)+.005*S.band(t,2480,8120))
            wind=.013*S.band(t,78,230)+.005*S.band(t,223,426)
            S.put(out,start,window*strength*(wind+rain*(.37+.80*moisture)),side*.974)
        # Low resonances arrive with the cavalry. The field remains quiet in build mode.
        rumble=.029*S.band(t,38,79)+.015*S.band(t,91,202)+.008*S.band(t,268,534)
        pressure=np.interp(x,times,horse)
        S.put(out,start,window*rumble*np.minimum(1,np.sqrt(pressure*.22)),np.interp(start+1,times,pan))
    grain=S.clock(.066)
    for _ in range(round(sec*54)):
        at=rand(0,sec)
        f=rand(1030,4500)
        v=np.sin(S.tau*f*grain*(1+rand(-.8,4)*grain))+.63*rng.normal(size=len(grain))
        S.put(out,at,v*S.env(grain,.0003,rand(.001,.008))*rand(.007,.027)*(.26+np.interp(at,times,wet)),rand(-.98,.98))
    for a,b,side in [(.16,446,.69),(.74,420,.53),(sec-2.53,393,-.8)]:
        t=S.clock(.55)
        ph=S.phase(b+60*S.peak(t,.11,.067)-170*t+S.band(t,10,120)*26)
        rasp=(np.sin(ph)+.63*np.sin(2*ph+.4)+.35*np.sin(3*ph)+.77*S.band(t,361,1690))
        call=rasp*(.74+.32*np.sin(S.phase(36+17*t)))*S.peak(t,.196,.109)*S.ramp(t/.08)
        S.valley(out,a,call*.020,side,1.32,.91)
    # Muted open fifth. Build toward the charge and leave a breath after the last flight.
    for start in np.arange(-.65,sec,3.5):
        t=S.clock(4.5)
        x=start+t
        tide=(.56+.38*S.ramp((x-first)/3)+.15*S.ramp((x-last+2)/2))
        tide*=S.ramp(t/.9)*S.ramp((4.5-t)/.9)*S.ramp((sec-x)/1.5)
        for hz,side,v in [(55,-.26,.029),(73.42,.42,.022),(110.2,-.04,.016)]:
            p=S.phase(hz+.18*S.band(t,.4,1.6)+.21*np.sin(t*8.8+side))
            bow=np.sin(p)+.52*np.sin(2*p)+.25*np.sin(3*p)+.12*np.sin(4*p)
            S.put(out,start,tide*v*bow*(1+.21*np.sin(t*1.23+side*5)),side)

def crack():
    # A short split, lower knock and a shower of wooden splinters.
    out=np.zeros(round(.46*SR))
    for n in range(16):
        f=rand(200,325) if n==0 else rand(399,2270)
        t=S.clock(.16)
        tone=S.modes(t,[(f,.67,.039),(f*2.18,.39,.02),(f*2.93,.18,.01)])
        split=.54*S.band(t,1300,7790)*S.env(t,.0001,.004)
        i=int(SR*.265*(n/16)**1.9)
        out[i:i+len(t)]+=(tone+split)*.46*np.exp(-n/5)
    return out

def mix(cues):
    bank=original_sounds()
    # Vary the touch of each release and impact in a dense group.
    for name in ('impact','bow','stake','deploy'):
        v=bank[name]
        bank[name]=[np.interp(np.arange(0,len(v),speed),np.arange(len(v)),v)
                    for speed in np.linspace(.88,1.06,12)]
    fps=cues['fps']
    wet,horse,men,pan=np.array(cues['frames']).T
    sec=len(wet)/fps
    events=cues['events']
    out=S.bus(sec)
    mounted=np.flatnonzero(horse>0)
    combat=np.flatnonzero((horse+men)>0)
    first=combat[0]/fps if len(combat) else sec*.24
    last=mounted[0]/fps if len(mounted) else sec*.70
    breeze(out,wet,horse,pan,first,last)
    # Horn figures mark the opening and the arrival of cavalry.
    S.horn(out,.09,110,1.77,.053,-.36)
    S.horn(out,.48,146.83,1.75,.041,.20)
    if last>4:
        S.horn(out,last-.24,146.83,1.42,.06,.32)
        S.horn(out,last+.19,220.,1.16,.032,-.43)
    drum=[S.drum(x) for x in [0,.01,-.045,-.01]]
    for i,at in enumerate(np.arange(first+.07,sec-.2,.762)):
        weight=[.084,.027,.044,.035][i%4]*(1+.28*S.ramp((at-last+2)/3))
        S.valley(out,at,drum[i%4]*weight,-.35,1.4,1.)
        if i%4==3:S.valley(out,at+.56,drum[2]*.038,.4,1.48,1.)
    boots=[S.boot() for _ in range(14)]
    hooves=[S.hoof() for _ in range(15)]
    bells=[S.tack() for _ in range(14)]
    links=[S.mail() for _ in range(12)]
    knocks=[S.plates(S.clock(.48),rand(625,1090),rand(.047,.127)) for _ in range(15)]
    draws=[S.loose(1).mean(1) for _ in range(12)]
    falls=[S.impact(3).mean(1) for _ in range(8)]
    whinny=S.wheel(.92).mean(1)
    def take(a):return a[rng.integers(len(a))]
    prev={}
    groups={}
    for at,kind,side,gain in events:
        delay=at-prev.get(kind,-99.)
        prev[kind]=at
        groups[kind]=groups.get(kind,0)+1
        level=gain*rand(.85,1.11)
        pan=float(np.clip(side+rand(-.04,.04),-.9,.9))
        def play(x,value,lag=0):
            S.put(out,at+lag,x*(value*level),pan)
        if kind in ('deploy','stake','upgraded'):
            play(take(bank['stake' if kind=='stake' else 'deploy']),.60)
            if kind=='upgraded':
                play(take(knocks),.39,.016)
                play(take(bells),.30,.115)
                play(take(knocks),.19,.155)
        elif kind=='horn' and delay>2.3:
            play(bank['horn'],.46)
        elif kind=='volley':
            play(bank['volley'],.36)
            S.put(out,at,S.loose(9)*.47)
        elif kind in ('bow','bolt'):
            # Sub-frame releases in a company overlap, but the first string stays distinct.
            level*=.35+.65*S.ramp(delay/.14)
            play(take(draws),.90)
            play(take(bank['bow']),.36 if kind=='bow' else .29)
            if kind=='bolt':play(take(bells),.31)
        elif kind=='land':
            level*=.34+.66*S.ramp(delay/.084)
            play(take(bank['impact']),.39)
            play(take(knocks),.19)
        elif kind in ('killed','mountedFall','destroyed'):
            play(take(falls),.57)
            if kind=='destroyed':play(crack(),.81)
            play(take(links),.14,.043)
            if kind=='mountedFall' and delay>2.7:play(whinny,.46)
        elif kind=='hoof':
            mass,mud=take(hooves)
            play(mass+.88*mud,.183)
            play(take(bells),.09,.027)
        elif kind=='boot':
            mass,mud=take(boots)
            play(mass+.74*mud,.115)
            play(take(links),.056,.043)
        elif kind=='clear' and delay>2:
            S.put(out,at,S.cadence(True)*.64)
    print(f'{len(wet)} frames, {sec:.3f} seconds, {groups}')
    return S.master(out*.85)

def main():
    node=os.getenv('NODE') or (P.parent/'node' if (P.parent/'node').exists() else 'node')
    cue=json.loads(subprocess.check_output([node,'cue.cjs'],cwd=P))
    audio=mix(cue)*.79  # room for reconstructed AAC peaks
    assert len(audio)==len(cue['frames'])*SR//cue['fps']
    assert np.isfinite(audio).all() and np.max(np.abs(audio))<.96
    assert (np.mean(audio**2,axis=0)>.001).all()
    S.OUT=P
    S.write('action',audio,SR)
    with wave.open(str(P/'action.wav'),'rb') as f:
        assert f.getnframes()==len(audio) and f.getframerate()==SR and f.getnchannels()==2
        assert f.readframes(len(audio))==np.rint(audio*32767).astype('<i2').tobytes()
if __name__=='__main__':main()
