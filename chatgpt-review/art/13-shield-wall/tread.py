"""The Iron March · 18 seconds plus matching playable mono stems.
Run with Python 3 and NumPy. Weather, bow and mix routines derive from
the First Charge. All cues are synthesised in the time or frequency domain.
"""
import wave
from pathlib import Path
import numpy as np

OUT = Path(__file__).resolve().parent
SR, WEB = 48000, 22050
CUES = ((3.1, 3.78), (6.3, 6.9), (9.7, 10.17), (13., 13.34))
rng = np.random.default_rng(14150125)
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
    t = clock(18)
    gust = .62+.28*peak(t,1.3,1.15)+.42*peak(t,5.55,1.05)+.52*peak(t,15.37,1.18)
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
        put(out,rand(.01,18), v*env(t,.00029,rand(.0009,.007))*rand(.008,.049),rand(-1,1))
    for _ in range(83):
        f = rand(405,815)
        drop = modes(t, [(f,.052,.012),(f*1.78,.025,.009),(f*3.1,.019,.015)])
        put(out,rand(0,18),drop*rand(.21,1.03),rand(-1,1))
    # Short harsh pairs cross the trees. A distant bird answers at the end.
    for start, f0, level, side in [(.13,440,.027,.73),(.72,404,.021,.66),
                                  (15.21,398,.013,-.61),(15.85,387,.012,-.67)]:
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

def loose(count=17):
    out = bus(.97)
    for i in range(count):
        t = clock(.68)
        at = .002 if not i else rand(.005,.176)
        side = -.13 if not i else rand(-.96,.96)
        gain = 1 if not i else rand(.23,.62)
        pitch = rand(99,151)
        # Wood, string, and the slap where the arrow clears the bow hand.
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
        centre = rand(.114,.220)
        rush = .41*band(t,920,3990)+.74*band(t,350,1450)
        rush += sin(phase(freq+band(t,5,55)*24))*(.33+.24*band(t,12,49))
        rush *= peak(t,centre,.071)*ramp(t/.093)
        put(out,at,rush*(.059*gain),side*.78)
    return out

def finish(sound):
    # Broadband soft ceiling preserves brief transients. Remove infrasonics
    # from the storm and footfalls before limiting. Fade to exact digital silence.
    n = len(sound)
    spec = np.fft.rfft(sound,axis=0)
    f = np.fft.rfftfreq(n,1/SR)
    spec *= ((1+(32/(f+.001))**8)**-.5)[:,None]
    signal = np.fft.irfft(spec,n,axis=0)
    t = np.arange(n)/SR
    fade = ramp(t/(.09 if n>SR*5 else .001))*ramp((t[-1]-t)/(.48 if n>SR*5 else .024))
    return .88*np.tanh(1.89*signal)*fade[:,None]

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

# An uneven, pulsing D pedal. Beating between two courses thickens as the
# line nears the stakes. Quiet upper partials carry the pace on small speakers.
def weather_and_horns(out):
    air(out)
    horn(out,.29,146.83,1.99,.069,-.33)
    horn(out,.89,110.0,1.81,.044,.16)
    t=clock(18)
    pulse = ((1+np.cos(t*2.26*tau))*.5)**4
    tide = (.42+.51*ramp(t/10)+.27*pulse)*ramp((15.44-t)/2.08)*ramp(t/.52)
    put(out,0,tide*(.027*band(t,39,69)+.016*band(t,102,181)))
    for f,side,lvl in [(55,-.17,.035),(73.42,.34,.031),(110.41,-.44,.017)]:
        th=phase(f+.13*band(t,.2,1.7)+.24*sin(6.11*t+side*4))
        v=sin(th)+.48*sin(th*2+.33)+.23*sin(th*3+.5)+.062*sin(th*4+.8)
        put(out,0,tide*lvl*v*(1+.17*sin(t*1.27+side*3)),side)
    # Roll across the ridge before the first volley.
    q=clock(5)
    thunder=(band(q,33,71)*.039+band(q,61,138)*.017+band(q,187,394)*.009)
    put(out,.34,thunder*(peak(q,1.12,.52)+.75*peak(q,2.52,.74)),.31)

def plates(t,f,tail):
    # Three resonances of a curved plate, each excited by two uneven
    # contacts. Damping is greater at the leather-backed edge.
    bumps=[(f,.47,tail),(f*1.51,.29,tail*.79),(f*2.63,.24,tail*.5),
           (f*3.12,.14,tail*.43),(f*4.81,.07,tail*.31)]
    v=modes(t,bumps,.00032)
    v+=.35*band(t,1540,5500)*env(t,.00017,.005)
    lag=int(SR*rand(.008,.027))
    v[lag:]+=v[:-lag].copy()*.48
    return v

def boot():
    t=clock(.45)
    mass=sin(phase(rand(55,87)+57*np.exp(-t/.023)))*env(t,.002,.055)
    mass+=band(t,51,196)*env(t,.0026,.042)*.41
    mass+=band(t,220,599)*env(t,.0014,.022)*.36
    # The boot displaces a film of water, then pulls clear with suction.
    wet=(.23*band(t,610,2300)+.12*band(t,2440,7000))*env(t,.003,.045)
    wet+=.15*band(t,360,1400)*peak(t,.092,.017)
    bubble=.132*sin(phase(213+rand(90,243)*peak(t,.111,.026)))*peak(t,.124,.018)
    heel=.39*band(t,242,627)*env(t,.001,.016)
    return .78*mass+heel,wet+bubble

def mail():
    t=clock(.285)
    links=np.zeros(len(t))
    # Tiny rings at grazing angles generate a continuous rustling band.
    g=clock(.038)
    for _ in range(16):
        i=int(SR*rand(0,.213))
        f=rand(2240,4450)
        v=sin(tau*g*f)+.54*sin(tau*g*f*1.47)+.28*sin(tau*g*f*1.89)
        links[i:i+len(g)]+=v*env(g,.00018,rand(.003,.009))*rand(.14,.51)
    scrape=.21*band(t,730,3240)+.23*band(t,3190,6000)
    links=(links+scrape)*peak(t,.088,.054)
    return links+.46*plates(t,rand(660,1450),rand(.026,.06))

def files(out):
    boots=[boot() for _ in range(37)]
    rings=[mail() for _ in range(47)]
    period=1/2.26
    for file,stop in enumerate([10.17,6.90,13.34]):
        for man in range(9):
            side=(file-1)*.59+(man%3-1)*.105
            lead=man%3==1 and man<3
            strength=(1 if lead else rand(.29,.58))*(1-.073*(man//3))
            step=period*(1+(.0 if lead else rand(-.014,.014)))
            # Preserve the pulse of three separate companies.
            t=.034+file*.082+(.0 if lead else rand(-.102,.142))
            i=0
            while t<16.71:
                near=.29+.005*t*t
                trail=(1-.92*ramp((t-stop+.11)/(1.83+man*.051)))
                if file==0:trail*=1-.58*peak(np.array(t),4.07,.28)
                g=near*strength*trail*(1 if i%2 else .89)*rand(.90,1.11)
                w=side*(.61+.34*near)
                weight,soil=boots[rng.integers(len(boots))]
                put(out,t,g*(weight*.159+soil*(.082+.093*near)),w)
                put(out,t+.033+rand(-.013,.032),g*.065*rings[rng.integers(len(rings))],w)
                put(out,t+.223+rand(-.016,.039),g*.038*rings[rng.integers(len(rings))],w)
                t+=step+rand(-.012,.012)+.042*ramp((t-stop)/.82)
                i+=1
    # A scrape and a compression of the shield straps just before contact.
    for start,s in [(2.99,-.55),(4.82,.06),(7.68,-.52),(11.37,.55)]:
        t=clock(.49)
        v=(.19*band(t,324,793)+.11*band(t,720,3196))*peak(t,.14,.068)
        put(out,start,.24*v,s)
        put(out,start+.208,.071*plates(t,529,.059),s)

def blocked():
    out=bus(1.39)
    for j in range(12):
        t=clock(.74)
        offset=.0 if j==0 else rand(.013,.278)
        side=-.24 if not j else rand(-.93,.71)
        k=rand(.87,1.19)
        weight=1 if not j else rand(.19,.58)
        wood=modes(t,[(83*k,.73,.107),(171*k,.59,.061),(362*k,.33,.035),(721*k,.23,.016)])
        wood+=band(t,109,460)*env(t,.001,.044)*.43
        wood+=band(t,618,3682)*env(t,.00021,.009)*.58
        if j%3==0:
            wood+=plates(t,rand(623,981),.157)
            skip=.23*sin(phase((1855-1387*ramp(t/.25))*k))*env(t,.005,.084)
            valley(out,offset+.023,skip*weight,-side,.68,.73)
        valley(out,offset,.40*weight*wood,side,.92,1.07)
        for n in range(6):
            chip=clock(.09)
            splinter=band(chip,rand(477,1470),rand(2600,6900))*env(chip,.00009,rand(.003,.012))
            put(out,offset+rand(.001,.103),splinter*.088*weight,side)
    return out

def unsteady():
    out=bus(1.47)
    for i in range(11):
        t=clock(.788)
        at=0 if i==0 else rand(.018,.20)
        pan=.03 if i==0 else rand(-.89,.89)
        scale=1 if i==0 else rand(.17,.42)
        plate=plates(t,rand(560,1090),rand(.076,.143))
        jolt=.33*band(t,111,538)*env(t,.0011,.040)
        jolt+=.48*sin(phase(104+110*np.exp(-t/.028)))*env(t,.0012,.067)
        valley(out,at,.447*scale*(plate+jolt),pan)
        if i%2==0:
            slip=.27*band(t,71,287)+.21*band(t,315,1072)+.087*band(t,1090,3680)
            put(out,at+.054,scale*.38*slip*peak(t,.16,.059),pan)
            floor,wet=boot()
            fall=rand(.26,.42)
            put(out,fall+at,(floor+wet)*scale*.39,pan)
            put(out,fall+at+.048,plates(t,rand(502,727),.069)*scale*.23,pan)
            put(out,fall+at+.069,scale*.21*mail(),pan)
            put(out,fall+at+.01,.29*scale*band(t,49,179)*env(t,.002,.126),pan)
    return out

def cadence(success):
    out=bus(2.9)
    if not success:
        horn(out,.015,123.47,.88,.087,.39)
        horn(out,.568,92.5,1.72,.094,-.37)
        t=clock(2.83)
        put(out,0,.052*band(t,44,159)*peak(t,.95,.68))
        return out
    for start,hz,side,level in [(0,73.42,-.33,.075),(.08,146.83,.11,.044),(.4,110,.43,.049),(.9,220,-.16,.026)]:
        t=clock(2.79-start)
        p=phase(hz*(1+.0022*sin(22*t)+.0016*band(t,2,8)))
        tone=sum(sin(k*p+rand(0,tau))*k**-1.23 for k in range(1,9))
        tone+=.138*band(t,320,1500)
        put(out,start,level*tone*ramp(t/.23)*ramp((t[-1]-t)/1.21),side)
    return out

def main():
    bed=bus(18)
    weather_and_horns(bed)
    files(bed)
    film=bed.copy()
    release,block,hit,victory,breach=loose(),blocked(),unsteady(),cadence(True),cadence(False)
    for i,(at,landing) in enumerate(CUES):
        put(film,at,release if i==0 else loose())
        blow=block if i==0 else hit if i==1 else unsteady()
        pan=[-.52,0,-.55,.54][i]
        put(film,landing,blow*np.sqrt([1-pan,1+pan])*[.88,.81,.92,1.05][i])
    put(film,15.1,victory)
    write('iron',finish(film),SR)
    stems={}
    for key,sound in [('bed',bed),('release',release),('hit',hit),('block',block),
                      ('breach',breach),('victory',victory)]:
        stems[key]=mobile(finish(sound))
        write(key,stems[key],WEB)
    combined=stems['bed'].copy()
    for i,(at,landing) in enumerate(CUES):
        for name,when in [('release',at),('block' if i==0 else 'hit',landing)]:
            k=round(when*WEB)
            combined[k:k+len(stems[name])]+=stems[name]
    combined[round(15.1*WEB):]+=stems['victory']
    print('Web at .55 peak/RMS dB',20*np.log10(abs(combined).max()*.55),10*np.log10(np.mean((combined*.55)**2)))

if __name__=='__main__':
    main()
