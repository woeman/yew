"""Print the 16 second charge and its playable stems. Python 3 + NumPy.
No sample libraries. The timing of the valley's answer changes with distance.
"""
import wave
from pathlib import Path
import numpy as np

OUT = Path(__file__).resolve().parent
SR, WEB = 48000, 22050
CUES = ((3.35, 1.10), (6.35, .76), (8.95, .47))
rng = np.random.default_rng(25101415)
rand = rng.uniform
tau = 2*np.pi
sin = np.sin

def clock(s):
    return np.arange(round(SR*s)) / SR

def bus(s):
    return np.zeros((round(SR*s), 2))

def phase(f):
    return (tau/SR)*np.cumsum(f)

def band(t, low, high, order=3):
    # Pad to a smooth transform length for grains with non-round durations.
    n = len(t)
    size = n if n % 480 == 0 else 1 << (n-1).bit_length()
    f = np.fft.rfftfreq(size, 1/SR)
    spectrum = np.fft.rfft(rng.standard_normal(size))
    spectrum /= np.sqrt((1+(low/(f+.0001))**(2*order)) * (1+(f/high)**(2*order)))
    v = np.fft.irfft(spectrum, size)[:n]
    return v/(np.std(v)+1.e-10)

def env(t, rise, tail):
    return (1-np.exp(-t/rise))*np.exp(-t/tail)

def peak(t, at, width):
    return np.exp(-.5*((t-at)/width)**2)

def ramp(x):
    u = np.clip(x, 0, 1)
    return u*u*(3-2*u)

def put(out, start, y, pan=0.):
    i = round(start*SR)
    j, k = max(0, -i), min(len(y), len(out)-i)
    if j >= k:
        return
    if y.ndim == 2:
        out[i+j:i+k] += y[j:k]
    else:
        # Energy preserving. Mono weather carries more correlation than effects.
        out[i+j:i+k,0] += y[j:k]*np.sqrt(1-pan)
        out[i+j:i+k,1] += y[j:k]*np.sqrt(1+pan)

def valley(out, start, y, pan, size=1, echoes=.9):
    put(out, start, y, pan)
    for _ in range(17):
        lag = rand(.038, .52)
        put(out, start+size*lag, y*(echoes*.19*np.exp(-lag/.25)), rand(-.96, .96))

def modes(t, modes, rise=.0006):
    return sum(a*sin(tau*f*t)*env(t, rise, tail) for f, a, tail in modes)

def air(out):
    t = clock(16)
    gust = .62+.28*peak(t,1.3,1.15)+.42*peak(t,5.55,1.05)+.52*peak(t,13.8,1.25)
    put(out, 0, gust*(.015*band(t,40,110)+.008*band(t,120,260)))
    for s in (-1,1):
        rain = .009*band(t, 270,860)+.006*band(t,960,2740)+.003*band(t,2200,7210)
        put(out, 0, (rain+.010*band(t,73,217)) * gust * (1+.064*band(t,.7,4.8)), s*.96)
        # Whistling hedge, stronger in the lull.
        wash = .011*sin(phase(129+77*gust+4*sin(t*2.51)))*band(t,2,21)
        put(out,0, wash*(peak(t,2.32,.8)+peak(t,14.6,1.05)),s*.7)
    # Patter on wool, bare wet boughs, steel and shallow standing water.
    t = clock(.084)
    for _ in range(2400):
        f = rand(730,4400)
        v = (.72*sin(tau*f*t*(1+rand(-1,5)*t))+.59*rng.normal(size=len(t)))
        put(out,rand(.01,16), v*env(t,.00029,rand(.0009,.007))*rand(.008,.049),rand(-1,1))
    for _ in range(83):
        f = rand(405,815)
        drop = modes(t, [(f,.052,.012),(f*1.78,.025,.009),(f*3.1,.019,.015)])
        put(out,rand(0,16),drop*rand(.21,1.03),rand(-1,1))
    # Short harsh pairs cross the trees. A distant bird answers at the end.
    for start, f0, level, side in [(.13,440,.027,.73),(.72,404,.021,.66),
                                  (13.61,398,.013,-.61),(14.25,387,.012,-.67)]:
        u = clock(.73)
        p = phase(f0+67*peak(u,.13,.08)-183*u+band(u,10,136)*25)
        call = sin(p)+.53*sin(2*p+.1)+.36*sin(3*p)+.23*sin(4*p)+.64*band(u,464,1650)
        call *= (.76+.3*sin(phase(43+26*u)))*peak(u,.225,.119)*ramp(u/.083)
        valley(out,start,call*level,side,1.48)

def horn(out, at, f0, duration, level, side):
    # A breath-driven brass signal. Sharper upper partials arrive as lip
    # pressure builds, then drop away ahead of the fundamental.
    t = clock(duration)
    amp = ramp(t/.21) * ramp((duration-t)/.35)
    wind = .80+.11*sin(t*4.5)+.034*band(t, 2,13)
    p = phase(f0*(1-.137*np.exp(-t/.052)+.004*sin(27*t)+.005*band(t,1,7)
                  -.091*np.exp((t-duration)/.13)))
    colour = amp*wind
    call = sin(p)*.51+.22*band(t,188,812)*(.94-.48*amp)
    for k,m in enumerate([.84,.63,.44,.29,.17,.14,.10,.065,.043,.026],2):
        call += sin(k*p+.3*k)*m*colour**(.3*k)
    valley(out,at,level*colour*call,side,1.68,1.72)

def signal(out):
    horn(out,.61,146.83,1.9,.068,-.18)
    horn(out,.91,147.7,1.80,.032,.34)
    # The lower open fifth remains under the trees.
    u = clock(4.5)
    rumble = .031*band(u,41,106)+.014*band(u,168,355)
    put(out,.36,rumble*peak(u,1.73,.88))
    for f in (73.42, 110.17):
        put(out, .34, .024*peak(u,1.91,.83)*sin(phase(f+.29*band(u,2,6))))

def hoof():
    # First the weight of the animal, then the harder hoof wall and the
    # collapsing water film. The lifting shoe leaves a much smaller suction.
    t = clock(.32)
    scale = rand(.8,1.16)
    pitch = (rand(49,74)+69*np.exp(-t/.017))*scale
    mass = .73*sin(phase(pitch))*env(t,.0014,.052) + .38*band(t,64,178)*env(t,.002,.035)
    mass += .42*band(t,167,451)*env(t,.0006,.016)
    wall = modes(t, [(153*scale,.45,.027),(298*scale,.32,.019),(563*scale,.20,.012)])
    wall += .42*band(t,500,1690)*env(t,.00043,.011)
    wet = (.18*band(t,970,3320)+.081*band(t,2800,6950))*env(t,.0032,.024)
    wet += .12*band(t,320,1160)*peak(t,.088,.016)
    wet += .13*sin(phase(304+327*peak(t,.095,.013)))*peak(t,.092,.012)
    return mass, wall+wet

def tack():
    t = clock(.23)
    f = rand(990,1650)
    bell = modes(t, [(f,.28,.031),(1.66*f,.23,.039),(2.52*f,.12,.017),(3.07*f,.088,.021)])
    return bell + .44*band(t,1160,5290)*env(t,.00023,.0071)

def cavalry(out):
    stamps = [hoof() for _ in range(42)]
    rings = [tack() for _ in range(17)]
    for j in range(16):
        # The foreground pair defines the rhythm. Other lines are deliberately
        # softer and slightly out of step. Each volley peels away another group.
        lateral = (1 if j%2 else -1)*(.19+j*.048)
        gain = [1,.78,.62,.54][j] if j<4 else rand(.16,.38)
        retreat = 10.32+rand(-.13,.49) if j<5 else [4.45,7.11,9.42][(j-5)%3]+rand(0,.33)
        stride = 1/1.85
        start = (0 if j==0 else rand(0,stride))
        t = start
        while t<15.65:
            dist = max(3,91-9*t) if t<retreat else max(3,91-9*retreat)+(t-retreat)*11
            proximity = (15/(11+dist))**.91
            weight = gain*proximity*(1-.87*ramp((t-retreat)/2.1))
            pan = lateral*min(1.,.18+proximity*.77+.48*ramp((t-retreat)/1.05))
            for delta, w in ((0,.86),(.125,.71),(.36,1.0),(.50,.93)):
                stamp, rim = stamps[rng.integers(len(stamps))]
                at = t+delta*stride+(0 if j==0 else rand(-.006,.006))
                put(out,at,(stamp+rim*(.19+.93*proximity))*(weight*w*rand(.22,.32)),pan)
            if rand() < .83:
                for i in range(rng.integers(2,5)):
                    put(out,t+.27+rand(0,.072), rings[rng.integers(len(rings))]*
                        (.127*weight*proximity*rand(.32,1.12)),pan)
            t += stride*(1+(.0 if j==0 else .033)*rand(-1,1)+.21*ramp((t-retreat)/1.07))
    t = clock(16)
    field = .027*band(t,30,74)+.017*band(t,72,149)+.007*band(t,230,395)
    put(out,0,field*(.4+peak(t,9.87,2.36))*(.86+.18*sin(1.85*t*tau)))
    # Fluttering nostrils and harness creaks around the leaders' shoulders.
    for at, side in ((5.3,.36),(7.77,-.31),(8.32,.36),(10.05,.26),(12.29,-.56)):
        u = clock(.68)
        huff = (.73*band(u,117,351)+.49*band(u,407,1003)+.14*band(u,850,2850))
        huff *= (1+.46*sin(phase(34-23*u)))*env(u,.025,.138)
        put(out,at,huff*rand(.046,.083),side)

def arrest(out):
    # Two voices, the upper breaking into rapid inhalations over a lower
    # guttural tone. Hold enough room for the oak cracking at 10.4 seconds.
    for start,side,scale,level in [(10.12,-.29,.94,.102),(10.82,.56,1.09,.052)]:
        u = clock(2.38)
        trem = phase(3.9+3.3*u)
        f = scale*np.interp(u,[0,.15,.32,.49,.81,1.09,1.58,2.13,2.38],
                            [359,523,713,753,691,545,413,281,232])
        f += (6+u*23)*sin(trem)+5.6*band(u,5,47)
        base = phase(.33*f+sin(trem+.6)*14)
        voice = sin(phase(f))+.39*sin(phase(2.016*f))+.12*sin(phase(3.009*f))
        voice += .6*sin(base)+.33*sin(2*base)+.21*sin(3*base)+.34*band(u,410,1720)
        contour = .67*peak(u,.48,.255)+peak(u,1.24,.394)*(.58+.36*sin(trem-.12))
        valley(out,start,level*voice*contour*ramp(u/.15),side,1.1)
    # Sliding and churning the surface. A pair of hard stops in the centre.
    t = clock(1.3)
    for i in range(9):
        skid = .093*band(t,45,160)+.063*band(t,145,392)+.030*band(t,490,1400)
        skid += .018*band(t,1600,5420)
        skid *= env(t,.023,rand(.106,.244))*(.8+.14*band(t,1,24))
        put(out,rand(10.14,10.93),skid,rand(-.77,.76))
    for at,pan in [(10.34,.12),(10.72,-.34)]:
        shock = .35*env(t,.003,.145)*sin(phase(42+59*np.exp(-t/.036)))
        shock += .18*band(t,70,340)*env(t,.004,.082)
        shock += .09*band(t,810,2720)*env(t,.0004,.019)
        valley(out,at,shock,pan)

def loose(count=13):
    out = bus(.97)
    for i in range(count):
        t = clock(.68)
        at = .002 if not i else rand(.005,.176)
        side = -.13 if not i else rand(-.96,.96)
        gain = 1 if not i else rand(.23,.62)
        pitch = rand(99,151)
        # Wood, string, and the slap where the bolt clears the bow hand.
        p = phase(pitch*(1+.18*np.exp(-t/.012)+.006*sin(t*53)))
        note = .45*sin(p)*env(t,.001,.078)
        for h, level in [(2,.42),(3,.36),(5,.21),(8,.16),(11,.13),(17,.08)]:
            note += level*sin(p*h*(1+.000041*h*h))*env(t,.00056,.074/(1+.16*h))
        note += .45*band(t,365,2410)*env(t,.00037,.014)
        note += .47*band(t,2680,7920)*env(t,.00015,.0061)
        note += .19*band(t,120,570)*env(t,.0013,.039)
        valley(out,at,note*(.32*gain),side,.8,.78)
        # The shafts spread, air moving over feathers in short Doppler falls.
        freq = rand(810,1580)*(1.17-.38*ramp((t-.06)/.226))
        centre = rand(.121,.256)
        rush = .41*band(t,920,3990)+.74*band(t,350,1450)
        rush += sin(phase(freq+band(t,5,55)*24))*(.33+.24*band(t,12,49))
        rush *= peak(t,centre,.071)*ramp(t/.093)
        put(out,at,rush*(.059*gain),side*.78)
    return out

def impact(count=10):
    out = bus(.91)
    for i in range(count):
        at = .001 if not i else rand(.025,.32)
        side = .19 if not i else rand(-.87,.87)
        gain = 1 if not i else rand(.19,.62)
        t = clock(.56)
        f = rand(.83,1.23)
        body = modes(t,[(81*f,.55,.069),(165*f,.41,.033),(302*f,.42,.023),(437*f,.27,.017)])
        body += (.52*band(t,143,690)+.25*band(t,751,2490))*env(t,.00043,.023)
        body += .28*band(t,43,139)*env(t,.008,.084)
        if i%3 == 0:
            # Glancing steel, the rim excited a second time by a falling shaft.
            ring = modes(t,[(873*f,.19,.074),(1282*f,.22,.083),(1931*f,.147,.061),
                            (2990*f,.20,.057),(4036*f,.09,.039)])
            ring += .52*band(t,1670,7240)*env(t,.00018,.006)
            body += ring+.33*np.roll(ring,1683)
        else:
            body += .14*band(t,480,1830)*env(t,.002,.072)
        valley(out,at,body*(.40*gain),side,.82,.74)
    return out

def stakes():
    out = bus(1.42)
    for i in range(4):
        t = clock(.92)
        at = [.003,.079,.237,.53][i]
        side = [.07,-.36,.43,.26][i]
        f = rand(.81,1.20)
        oak = modes(t, [(63*f,.47,.122),(114*f,.37,.092),(263*f,.39,.068),(501*f,.19,.038)])
        oak += .48*band(t,110,590)*env(t,.00079,.034)
        oak += .30*band(t,38,111)*env(t,.023,.125)
        valley(out,at,oak*(.53*.72**i),side)
        for j in range(14):
            u = clock(.19)
            split = .71*band(u,320,1360)+.42*band(u,1260,5440)
            split *= env(u,.00018,rand(.004,.018))
            put(out,at+rand(.0,.225),split*.122*.72**i,side)
    return out

def held():
    out = bus(3.4)
    # D and A on stopped viols with a slow, imperfect bow change.
    for at,hz,side,level in [(0,73.42,-.16,.050),(.10,146.83,-.37,.032),(.38,110,.49,.036),
                             (.66,220,.28,.025),(1.30,146.9,.2,.035)]:
        t = clock(3.25-at)
        p = phase(hz*(1+.0024*sin(28*t)+.002*band(t,2,8)))
        bow = .10*band(t,260,1230)
        for k in range(1,10):
            bow += sin(k*p+rand(0,tau))*(1/k**1.13)
        contour = ramp(t/.42)*ramp((3.24-at-t)/1.08)*(.79+.24*sin(3.7*t)+.042*band(t,1,12))
        put(out,at,level*bow*contour,side)
    return out

def finish(sound):
    # Broadband soft ceiling preserves brief transients. Remove infrasonics
    # from the horse bus before limiting. Fade to exact digital silence.
    n = len(sound)
    spec = np.fft.rfft(sound,axis=0)
    f = np.fft.rfftfreq(n,1/SR)
    spec *= ((1+(32/(f+.001))**8)**-.5)[:,None]
    signal = np.fft.irfft(spec,n,axis=0)
    t = np.arange(n)/SR
    fade = ramp(t/(.09 if n>SR*5 else .001))*ramp((t[-1]-t)/(.48 if n>SR*5 else .024))
    return .88*np.tanh(1.78*signal)*fade[:,None]

def mobile(stereo):
    x = stereo.mean(1)
    n = round(len(x)*WEB/SR)
    freqs = np.fft.rfftfreq(n,1/WEB)
    taper = .5+.5*np.cos(np.pi*np.clip((freqs-8850)/1860,0,1))
    return np.fft.irfft(np.fft.rfft(x)[:len(freqs)]*taper,n)*n/len(x)

def write(name, data, rate):
    assert np.isfinite(data).all() and abs(data).max() < .97
    with wave.open(str(OUT/(name+'.wav')), 'wb') as stream:
        stream.setparams((data.ndim,2,rate,len(data),'NONE','none'))
        stream.writeframes(np.rint(data*32767).astype('<i2').tobytes())
    print(name,len(data),rate,'peak/RMS dB',
          round(20*np.log10(abs(data).max()),2),round(10*np.log10((data**2).mean()),2))

def main():
    bed = bus(16)
    air(bed)
    signal(bed)
    cavalry(bed)
    arrest(bed)
    film = bed.copy()
    release, hit, breach, victory = loose(), impact(), stakes(), held()
    for i, (at, flight) in enumerate(CUES):
        put(film,at,[1.04,1.0,1.11][i]*(loose() if i else release))
        put(film,at+flight,[.61,.86,1.10][i]*(impact() if i else hit))
    put(film,10.36,breach*.81)
    put(film,12.43,victory)
    write('charge',finish(film),SR)
    for name,sound in [('bed',bed),('release',release),('hit',hit),('breach',breach),('victory',victory)]:
        write(name,mobile(finish(sound)),WEB)

if __name__ == '__main__':
    main()
