"""Recreate the English line soundscape and oak menu press. Python 3 + NumPy."""
from pathlib import Path
import wave
import numpy as np
D=Path(__file__).resolve().parent
sr=48000
length=20
N=length*sr
mix=np.zeros((N,2),float)
rng=np.random.default_rng(14151025)
rand=rng.uniform
sin=np.sin
pi2=2*np.pi
def t(sec):return np.arange(round(sec*sr))/sr
def phase(f):return np.cumsum(f)*(pi2/sr)
def noise(u,lo,hi,order=3):
    n=len(u)
    f=np.fft.rfftfreq(n,1/sr)
    a=np.fft.rfft(rng.normal(size=n))
    a*=((1+(f/hi)**(2*order))*(1+(lo/(f+.001))**(2*order)))**-.5
    v=np.fft.irfft(a,n=n)
    return v/(np.std(v)+1e-10)
def bell(u,c,w):return np.exp(-.5*((u-c)/w)**2)
def env(u,r,d):return (1-np.exp(-u/r))*np.exp(-u/d)
def put(start,y,pan=0):
    i=round(start*sr)%N
    count=min(N-i,len(y))
    stereo=y[:,None]*np.sqrt(np.array([1-pan,1+pan]))
    mix[i:i+count]+=stereo[:count]
    if count<len(y):mix[:len(y)-count]+=stereo[count:]
def distant(start,y,pan):
    put(start,y,pan)
    for k in range(20):
        d=rand(.030,.70)
        put(start+d,y*.13*np.exp(-d/.33),rand(-1,1))
def tones(u,pairs):
    a=np.zeros_like(u)
    for f,v,r in pairs:a+=v*sin(pi2*f*u)*env(u,.00075,r)
    return a
def write(name,a,rate):
    with wave.open(str(D/name),'wb') as f:
        f.setparams((a.ndim,2,rate,len(a),'NONE','none'));f.writeframes(np.clip(np.rint(a*32767),-32767,32767).astype('<i2').tobytes())
    print(name,len(a),rate,'peak/RMS dB',np.round([20*np.log10(abs(a).max()),10*np.log10((a*a).mean())],2))
def to_mono(a):
    # Anti-alias with a raised-cosine low pass and wrap at the exact loop boundary.
    n=len(a);out=round(n*22050/sr)
    f=np.fft.rfftfreq(out,1/22050)
    low=.5+.5*np.cos(np.pi*np.clip((f-8850)/1870,0,1))
    return np.fft.irfft(np.fft.rfft(a)[:len(f)]*low,out)*out/n
def press():
    u=t(1)
    palm=tones(u,[(94,.32,.073),(166,.38,.045),(347,.16,.017),(523,.14,.023)])
    palm+=.205*noise(u,120,1450)*env(u,.0005,.017)
    latch=tones(u,[(803,.064,.067),(1325,.092,.118),(2120,.037,.076),(3546,.044,.053)])
    latch+=.10*noise(u,1200,6600)*env(u,.0006,.006)
    v=.89*palm+.75*np.roll(latch,652)+.25*np.roll(palm,3340)+.25*np.roll(latch,3470)
    v*=np.clip((1-u)*10,0,1)
    write('press.wav',to_mono(.69*np.tanh(v)),22050)
def rain_wind():
    u=t(length)
    # Low, wide field wind. Slow drift in canvas and branches over the planted stakes.
    gust=bell(u,5,1.23)+bell(u,14,1.39)
    wall=.68+.39*gust+.065*sin(u*3*pi2/20)+.041*sin(u*7*pi2/20)
    put(0,wall*(.027*noise(u,46,144)+.013*noise(u,180,400)))
    for side in (-1,1):
        put(0,(.64+.59*gust)*(.020*noise(u,92,237)+.012*noise(u,287,683)),side*.92)
        put(0,wall*(.014*noise(u,400,1500)+.011*noise(u,1480,5100)+.004*noise(u,5100,8700)),side)
    for peak,pan in ((5,-.65),(14,.47)):
        b=t(8)
        v=bell(b,4,1.08)
        pitch=183+56*v+7*sin(3.4*b)+2*sin(7*b+.54)
        wind=.017*noise(b,11,36)*sin(phase(pitch))+.009*noise(b,6,22)*sin(phase(pitch*1.97))+.013*noise(b,658,1150)
        put(peak-4,v*wind,pan)
        for k in range(8):
            f=t(.38)
            flap=env(f,.009,.058)*(.050*noise(f,65,145)+.017*noise(f,540,1700))
            put(peak+rand(-1.2,1.1),flap,pan)
    # Scattered contacts on leaves, churned mud and the helmet.
    b=t(.069)
    for k in range(2390):
        hz=rand(510,5400)
        body=sin(pi2*hz*b*(1+rand(-3,7)*b))*.25+.34*rng.normal(size=len(b))
        put(rand(0,20),body*env(b,.0003,rand(.0012,.0078))*rand(.016,.086),rand(-1,1))
    b=t(.144)
    for k in range(61):
        y=tones(b,[(rand(710,1012),.017,.015),(rand(1600,2950),.018,.028)])
        put(rand(0,20),y*rand(.3,1.8),rand(-.3,.3))
def thunder():
    # Rolling wave with a soft horizon crack and diffuse, progressively darker tails.
    for k,tm in enumerate((5.53,5.78,6.16,6.62,7.41,8.10,8.62)):
        u=t(5)
        r=.041 if k==0 else rand(.06,.29)
        z=env(u,r,.77)*(.68*noise(u,32,65)+.55*noise(u,53,103)+.28*noise(u,102,204))
        z+=env(u,r,.23)*noise(u,120,545)*.33
        put(tm,z*.114*np.exp(-.21*k),.43-.117*k)
def army():
    # Overlapping, indistinct vowel/formant clusters at the far wood.
    for j in range(93):
        b=t(rand(.52,2.6))
        pitch=rand(85,160)+rand(-17,10)*b+rand(2,9)*sin(b*rand(3,11))
        form=rand(375,680)+85*sin(b*rand(3,8))
        phi=phase(pitch)+.013*noise(b,2,70)
        v=.38*noise(b,266,800)
        for h in range(1,10):
            v+=sin(phi*h+rand(0,pi2))*(.4/h+.54*bell(h*pitch,form,98)+.24*bell(h*pitch,915,104))
        v*=sin(np.pi*b/(len(b)/sr))**2*(.59+.33*sin(b*rand(9,19)))
        put(rand(0,20),v*rand(.004,.016),rand(-.8,.8))
def animals():
    # Irregular paired hoof contacts. Each step has a dull earth part and a short hard rim.
    for tm,pan in ((1.37,-.52),(9.62,.18),(16.18,.56)):
        for dt in (0,.178,.625,.835,1.066,1.62):
            b=t(.52)
            impact=tones(b,[(rand(56,79),.17,.071),(rand(104,139),.12,.044),(rand(247,369),.09,.019)])
            impact+=env(b,.001,.021)*(.17*noise(b,130,520)+.064*noise(b,680,1690))
            impact+=.034*env(b,.018,.093)*noise(b,65,390)
            distant(tm+dt+rand(-.04,.03),impact*rand(.27,.60),pan)
    # Distant biphonic whinny, descending into an unvoiced flutter.
    b=t(2.25)
    trill=phase(4.1+2.28*b)
    pitch=np.interp(b,[0,.16,.27,.37,.63,.91,1.24,1.73,2.25],[345,637,708,758,726,594,478,366,270])
    pitch+=sin(trill)*(8+21*b)+noise(b,9,39)*4
    airy=sin(phase(pitch))+sin(phase(pitch*2.023))*.38+.2*noise(b,660,1810)
    low=phase(.32*pitch+11*sin(trill+.74))
    airy+=.46*sin(low)+.28*sin(low*2)+.22*sin(low*3)
    w=bell(b,.46,.24)*.57+bell(b,1.09,.4)*(.56+.36*sin(trill))
    distant(9.96,.054*airy*w*(1-np.exp(-b*15)),-.49)
    # Two muted calls from a single crow.
    for start,base in [(2.12,460),(2.92,436)]:
        b=t(.61)
        ph=phase(base+58*bell(b,.14,.115)-89*b+noise(b,18,80)*16)
        cry=sin(ph)+.72*sin(2*ph+.6)+.39*sin(3*ph+1.6)+.15*sin(4*ph)+.66*noise(b,460,1480)
        cry*=.78+.23*sin(phase(49+11*b))
        distant(start,.039*cry*bell(b,.22,.114)*np.clip(b/.06,0,1),.71)
def foley():
    for k,tm in enumerate((4.5,13.5)):
        b=t(.98)
        coat=(.027*noise(b,190,580)+.033*noise(b,730,1550)+.008*noise(b,2700,4600))
        put(tm-.55,coat*bell(b,.42,.175),.06)
        for dt in (-.23,-.176,-.144,.074):
            v=t(.17)
            put(tm+dt,.036*bell(v,.058,.024)*(.82*noise(v,350,690)+sin(phase(181+32*sin(42*v)))),.08)
        for dt,wt in [(0,1),(.032,.45),(.138,.46)]:
            off=rand(.89,.97)+.155*k
            z=tones(b,[(583*off,.058,.063),(1378*off,.083,.096),(2149*off,.063,.064),(3611*off,.041,.098)])
            z+=.061*noise(b,1300,5700)*env(b,.0004,.009)
            put(tm+dt,z*wt*(.7-.16*k),-.12)
        put(tm+.22,.016*bell(b,.42,.20)*noise(b,326,1050),.06)
if __name__=='__main__':
    rain_wind(); army(); animals(); thunder(); foley()
    mix=.91*np.tanh(2.24*mix)
    write('weather.wav',mix,sr)
    write('title.wav',to_mono(mix.mean(1)*1.055),22050)
    press()
