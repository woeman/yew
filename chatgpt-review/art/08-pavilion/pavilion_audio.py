"""Yew / The King's Pavilion. Synthesize the tent interior and entry cue.
Run with python3 pavilion_audio.py. Only NumPy and the standard library are needed.
"""
from pathlib import Path
import wave
import numpy as np

D = Path(__file__).resolve().parent
sr = 48000
duration = 16
n = duration * sr
mix = np.zeros((n, 2), np.float64)
rng = np.random.default_rng(14152026)
rnd = rng.uniform
tau = np.pi * 2
sin = np.sin

def time(sec):
    return np.arange(round(sec * sr)) / sr

def band(t, low, high, slope=3):
    m = len(t)
    f = np.fft.rfftfreq(m, 1 / sr)
    v = np.fft.rfft(rng.standard_normal(m))
    v /= np.sqrt((1+(f/high)**(2*slope)) * (1+(low/(.001+f))**(2*slope)))
    b = np.fft.irfft(v, m)
    return b / (b.std()+1e-10)

def bell(t, centre, width):
    return np.exp(-.5 * ((t-centre)/width)**2)

def wrapbell(t, centre, width):
    # Distance on the loop rather than linearly from time zero.
    return bell((t-centre+duration/2) % duration-duration/2, 0, width)

def env(t, attack, decay):
    return (1 - np.exp(-t/attack)) * np.exp(-t/decay)

def phase(f):
    return tau * np.cumsum(f) / sr

def put(start, signal, pan):
    offset = round(start * sr) % n
    cut = min(n-offset, len(signal))
    stereo = signal[:,None] * np.sqrt([1-pan, 1+pan])
    mix[offset:offset+cut] += stereo[:cut]
    if cut < len(signal):
        mix[:len(signal)-cut] += stereo[cut:]

def outside(start, signal, pan):
    # Smear the source against mud, neighbouring tents and the rear curtain.
    put(start, signal, pan)
    for k in range(19):
        lag = rnd(.018, .38)
        put(start+lag, signal * (.14*np.exp(-lag/.19)), rnd(-.9,.9))

def roof():
    t = time(duration)
    g = .88 + .27*wrapbell(t,4.1,1.2) + .22*wrapbell(t,12.4,1.8) + .045*sin(t*tau*7/duration)
    put(0, g * (.015*band(t,175,650)+.009*band(t,750,2000)), .04)
    for side in (-1,1):
        # Broadband rustle of rain heard through soaked sailcloth.
        flutter = .84 + .03*band(t,1,5)
        bed = .010*band(t,130,390)+.011*band(t,490,1480)+.007*band(t,1490,3260)+.003*band(t,3300,6500)
        put(0, g * bed * flutter, side*.96)
    # A wash of light rain near the flap, ahead and slightly right.
    put(0, (.008*band(t,860,3550)+.004*band(t,3100,6110))*(g-.11), .36)
    # Excite different canvas modes with a sparse train of rain impacts.
    # Circular convolution lets a drop near the loop seam ring out naturally.
    b = time(.081)
    f = np.arange(n)
    for panel in range(36):
        pan = rnd(-.97,.97)
        hits = rng.integers(0,n,round(rnd(130,310)))
        train = np.zeros(n)
        train[hits] = rng.lognormal(-.33,.66,len(hits)).clip(.14,3.3)*g[hits]
        scale = rnd(.70,1.38)
        mode = rnd(215,595)
        impulse = .43*sin(tau*b*mode*(1+.041*np.exp(-b*330)))*env(b,.00042,.0074*scale)
        impulse += .28*sin(tau*b*mode*rnd(1.23,1.93))*env(b,.00016,.0046*scale)
        impulse += .73*band(b,740,2160)*env(b,.00021,.0025*scale)
        impulse += .43*band(b,1750,4400)*env(b,.00008,.0011)
        impulse *= .0105
        pulse = np.fft.irfft(np.fft.rfft(train)*np.fft.rfft(impulse,n), n)
        put(0,pulse,pan)
    # Large drops from the ridge seam tap more sharply next to each ear.
    b = time(.113)
    for j in range(118):
        f0 = rnd(225,625)
        knock = .65*sin(tau*b*f0)*env(b,.0007,.008)
        knock += .31*band(b,425,1650)*env(b,.00038,.004)
        knock += .56*band(b,2190,4910)*env(b,.00015,.0019)
        put(rnd(0,16),knock*rnd(.022,.078),rnd(-.96,.96))

def wind_and_flaps():
    t = time(duration)
    drift = .73 + .51*wrapbell(t,3.76,1.11) + .33*wrapbell(t,12.16,1.6)
    put(0, drift*(.016*band(t,40,95)+.015*band(t,88,234)), .07)
    for side in (-1,1):
        put(0, drift*(.010*band(t,67,188)+.0065*band(t,280,730)), .87*side)
    for tm,side in [(3.7,.73),(12.4,-.6)]:
        b = time(5.9)
        movement = bell(b,2.97,.84)
        pitch = 131+37*movement+5*sin(3.1*b)+.85*band(b,2,8)
        whistle = .008*band(b,3,17)*sin(phase(pitch))+.004*band(b,8,29)*sin(phase(1.93*pitch))
        put(tm-3, movement*(whistle+.010*band(b,230,420)), .6*side)
        for idx in range(10):
            u = time(.57)
            bend = env(u,.012,rnd(.035,.076))
            flap = .047*band(u,56,147)+.019*band(u,140,410)+.008*band(u,590,1780)
            put(tm+rnd(-1,1),bend*flap,side)
        # A short rope rubbing against a wet pole.
        u = time(.82)
        rub = .018*band(u,245,475)+.012*sin(phase(169+25*sin(16*u)+5*band(u,6,28)))
        put(tm-.36, rub*bell(u,.36,.14)*(.78+.19*sin(213*u)), .7*side)

def beeswax():
    t = time(duration)
    put(0, (.003*band(t,2380,6760)+.002*band(t,6350,8630))*(.82+.09*band(t,.2,3)), -.83)
    b = time(.086)
    for j in range(28):
        p = rnd(-.92,-.55)
        start = rnd(0,16)
        # Larger flecks of wax briefly spit, followed by tiny falling ticks.
        for k in range(rng.integers(1,5)):
            snap = .24*band(b,1180,2760)*env(b,.00013,.0028)
            snap += .70*band(b,2300,7300)*env(b,.00007,.00094)
            snap += .11*band(b,5100,9100)*env(b,.00045,.0068)
            put(start+k*rnd(.006,.048), snap*rnd(.023,.090)*.76**k, p)

def camp():
    # Vowels filtering through the tent, with no discernible words.
    for j in range(44):
        b = time(rnd(.65,2.15))
        f0 = rnd(84,151)+rnd(-14,5)*b+4*sin(11*b)+1.4*band(b,6,20)
        base = phase(f0)
        mouth = rnd(360,610)+63*sin(b*6)
        v = .28*band(b,260,713)
        for h in range(1,8):
            v += sin(h*base+rnd(0,tau))*(.33/h+.56*bell(f0*h,mouth,87)+.16*bell(f0*h,852,138))
        v *= sin(np.pi*b*sr/len(b))**2*(.67+.29*sin(b*rnd(11,19)))
        put(rnd(0,16), v*rnd(.002,.0085), rnd(-.65,.78))
    # A horse shifts at the line, then walks a few paces through wet earth.
    for at,side in ((1.35,.39),(10.65,-.41),(14.2,.52)):
        for i,dt in enumerate((.0,.17,.49,.87,1.03)):
            b = time(.48)
            contact = .10*sin(tau*rnd(63,99)*b)*env(b,.0018,.055)
            contact += .055*sin(tau*rnd(180,314)*b)*env(b,.0008,.020)
            contact += (.108*band(b,105,560)+.031*band(b,640,1560))*env(b,.0012,.020)
            outside(at+dt+rnd(-.028,.024), contact*rnd(.26,.59),side-i*.039)
    b = time(1.85)
    tr = phase(4.1+2.48*b)
    freq = np.interp(b,[0,.21,.38,.52,.78,1.05,1.4,1.85],[293,595,701,685,561,447,372,265])
    freq += sin(tr)*(9+27*b)+band(b,6,36)*4.6
    signal = sin(phase(freq))+.23*sin(phase(freq*2.015))+.22*band(b,335,1200)
    bass = phase(freq*.327+12*sin(tr+.55))
    signal += .44*sin(bass)+.25*sin(2*bass)
    w = bell(b,.39,.20)*.63+bell(b,1,.35)*(.57+.40*sin(tr))
    outside(10.39,signal*w*(1-np.exp(-17*b))*.027,-.20)

def storm():
    # A broad single roll from right to left, no lightning crack inside the tent.
    for j,tm in enumerate([5.56,5.78,6.1,6.49,6.71,7.19,7.83,8.47]):
        b = time(5)
        part = .61*band(b,37,67)+.58*band(b,58,122)+.26*band(b,120,250)
        shell = (.20*band(b,205,429)+.11*band(b,467,637))*env(b,.045,.26)
        put(tm, .081*np.exp(-.215*j)*(part*env(b,.055 if j==0 else rnd(.08,.33),.79)+shell), .41-.12*j)

def entry():
    b = time(1)
    fold = .086*band(b,73,222)+.064*band(b,241,882)+.043*band(b,1250,3010)
    cue = fold*bell(b,.20,.069)+.46*fold*bell(b,.318,.058)
    for when,scale in ((.278,.63),(.335,.42),(.374,.72),(.419,.99)):
        paper = (.17*band(b,563,1690)+.14*band(b,1770,4400))*env(b,.0006,.014)
        cue += np.roll(paper*scale,round(when*sr))
    wood = .235*band(b,115,650)*env(b,.0018,.029)
    for hz,a,tail in [(81,.35,.067),(147,.28,.049),(284,.15,.034),(481,.086,.025),(746,.054,.021)]:
        wood += a*sin(tau*hz*b)*env(b,.001,tail)
    for when,vol in ((.43,.91),(.477,.21),(.563,.10)):
        cue += vol*np.roll(wood,round(when*sr))
    cue += .021*band(b,310,1370)*bell(b,.616,.059)
    cue *= np.clip(b/.012,0,1)*np.clip((1-b)/.10,0,1)
    return .84*np.tanh(1.28*cue)

def mobile(x):
    count = round(len(x)*22050/sr)
    f = np.fft.rfftfreq(count,1/22050)
    taper = .5+.5*np.cos(np.pi*np.clip((f-8780)/1960,0,1))
    return np.fft.irfft(np.fft.rfft(x)[:len(f)]*taper,count)*count/len(x)

def write(name,a,rate):
    data=np.rint(np.clip(a,-.999,.999)*32767).astype('<i2')
    with wave.open(str(D/name),'wb') as f:
        f.setparams((data.ndim,2,rate,len(a),'NONE','none'))
        f.writeframes(data.tobytes())
    db=lambda x:20*np.log10(x+1e-13)
    print(name,len(a),rate,'peak/RMS dB',round(db(abs(a).max()),2),round(db(np.mean(a*a)**.5),2),
          'seam/rms step',round(abs(a[0]-a[-1]).max()/np.mean(np.diff(a,axis=0)**2)**.5,3))

if __name__=='__main__':
    roof(); wind_and_flaps(); beeswax(); camp(); storm()
    # Circular low cut keeps the floor clear while allowing the distant thunder body.
    x=np.fft.rfft(mix,axis=0)
    f=np.fft.rfftfreq(n,1/sr)
    x*=((1+(34/(f+.001))**8)**-.5)[:,None]
    stereo=.91*np.tanh(2.42*np.fft.irfft(x,n,axis=0))
    write('hall.wav',stereo,sr)
    write('hall-mobile.wav',mobile(stereo.mean(1)*1.065),22050)
    write('enter.wav',mobile(entry()),22050)
