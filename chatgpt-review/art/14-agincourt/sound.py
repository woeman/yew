"""The battle at Agincourt. All sound is generated with Python 3 and NumPy.
Run python3 sound.py to render a stereo 24-second film mix and smaller mono
effects. Bow, tack, plate and mud voices derive from Yew batches 12 and 13.
"""
import wave
from pathlib import Path
import numpy as np
OUT=Path(__file__).resolve().parent
SR,WEB=48000,22050
CUES=((2.25,3.29,'wheel',-.60),(5.15,5.96,'wheel',.60),(8.10,8.79,'block',0.),
      (11.20,11.80,'hit',-.52),(14.46,14.95,'hit',.52),(17.80,18.18,'hit',0.))
rng=np.random.default_rng(14150214)
rand=rng.uniform
tau=2*np.pi
sin=np.sin

def clock(s):
    return np.arange(round(SR*s)) / SR

def bus(s):
    return np.zeros((round(SR*s), 2),dtype=np.float32)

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

def write(name, data, rate):
    assert np.isfinite(data).all() and abs(data).max() < .97
    with wave.open(str(OUT/(name+'.wav')), 'wb') as stream:
        stream.setparams((data.ndim,2,rate,len(data),'NONE','none'))
        stream.writeframes(np.rint(data*32767).astype('<i2').tobytes())
    print(name,len(data),rate,'peak/RMS dB',
          round(20*np.log10(abs(data).max()),2),round(10*np.log10((data**2).mean()),2))

def weather(out):
    # Tiles overlap with equal-power crossfades. Carry the gust through the seams.
    t=clock(3)
    overlap=sin(np.pi*.5*ramp(t/.5))*sin(np.pi*.5*ramp((3-t)/.5))
    for start in np.arange(-.5,24,2.5):
        x=start+t
        gust=.66+.29*peak(x,.8,1.2)+.32*peak(x,7.2,1.3)+.41*peak(x,19.9,1.5)
        put(out,start,overlap*gust*(.014*band(t,44,110)+.008*band(t,143,266)))
        for side in (-1,1):
            rain=.011*band(t,298,886)+.006*band(t,1060,2890)+.004*band(t,2470,7440)
            wind=.011*band(t,84,245)+.006*band(t,192,310)*peak(x,19.86,1.36)
            put(out,start,(wind+rain)*gust*overlap*(1+.063*band(t,.9,4.6)),.97*side)
    g=clock(.069)
    for _ in range(3200):
        f=rand(640,4480)
        v=.66*sin(tau*f*g*(1+rand(-.8,4)*g))+.6*rng.normal(size=len(g))
        put(out,rand(0,24),v*env(g,.00028,rand(.001,.0068))*rand(.008,.047),rand(-1,1))
    # Water drops and two crows calling across the trees.
    for _ in range(132):
        f=rand(390,810)
        drop=modes(g,[(f,.051,.012),(f*1.8,.022,.009),(f*3.1,.014,.013)])
        put(out,rand(0,24),drop*rand(.25,.96),rand(-1,1))
    for start,f0,level,side in [(.08,449,.026,.78),(.57,420,.020,.65),
                                (19.83,385,.015,-.53),(20.42,357,.012,-.69)]:
        u=clock(.71)
        p=phase(f0+67*peak(u,.14,.08)-183*u+band(u,10,136)*25)
        call=sin(p)+.53*sin(2*p+.1)+.36*sin(3*p)+.23*sin(4*p)+.64*band(u,463,1650)
        call*=(.76+.3*sin(phase(43+26*u)))*peak(u,.226,.119)*ramp(u/.083)
        valley(out,start,call*level,side,1.48)

def rush(out):
    # A deep, distinct four-beat gallop. The left wing arrives first.
    stamps=[hoof() for _ in range(28)]
    rings=[tack() for _ in range(15)]
    for sign,turn in [(-1,3.29),(1,5.96)]:
        for j in range(6):
            step=1/1.85
            t=.045 if not j else rand(.01,.49)
            scale=[1,.63,.41,.37,.33,.23][j]
            bend=turn+rand(-.08,.28)
            while t<turn+4.7:
                # In play the gallop continues under user-driven wheel and skid cues.
                close=.36+.57*ramp((t+.6)/(bend+.7))
                level=close*scale*(1-.99*ramp((t-bend)/2.94))
                pan=sign*min(.94,.33+.16*close+.35*ramp((t-bend)/1.49)+.024*j)
                for shift,w in [(0,.82),(.134,.67),(.35,1.0),(.50,.88)]:
                    stamp,rim=stamps[rng.integers(len(stamps))]
                    a=t+shift*step+rand(-.004,.004)
                    put(out,a,(stamp+rim*(.18+.95*close))*level*w*rand(.22,.30),pan)
                for _ in range(3):
                    put(out,t+rand(.19,.33),rings[rng.integers(len(rings))]*level*.099,pan)
                t+=step*(1+rand(-.013,.013)+.31*ramp((t-bend)/.9))
        u=clock(4.8)
        rumble=.034*band(u,36,73)+.019*band(u,73,159)+.010*band(u,238,450)
        put(out,turn-3.0,rumble*peak(u,2.45,1.14)*(.86+.14*sin(1.85*u*tau)),sign*.66)
        v=clock(.68)
        for start in [turn-1.75,turn-.90,turn+.043]:
            huff=.73*band(v,117,351)+.49*band(v,407,1003)+.14*band(v,850,2850)
            huff*=(1+.46*sin(phase(34-23*v)))*env(v,.025,.138)
            put(out,start,huff*rand(.052,.082),sign*.63)

def wheel(scale=1):
    out=bus(2.33)
    put(out,0,impact(7)*.87)
    # Faltering whinny and harness brake outlast the impact by two strides.
    u=clock(2.13)
    trem=phase(3.9+3.3*u)
    f=scale*np.interp(u,[0,.15,.32,.49,.81,1.09,1.58,2.13],
                      [350,521,713,752,682,536,387,249])
    f+=(6+u*23)*sin(trem)+5.6*band(u,5,47)
    base=phase(.33*f+sin(trem+.6)*14)
    voice=sin(phase(f))+.37*sin(phase(2.016*f))+.11*sin(phase(3.01*f))
    voice+=.6*sin(base)+.34*sin(2*base)+.2*sin(3*base)+.41*band(u,410,1720)
    contour=.71*peak(u,.46,.255)+peak(u,1.24,.39)*(.61+.38*sin(trem-.12))
    valley(out,.056,.095*voice*contour*ramp(u/.146)*ramp((2.13-u)/.42),.013,1.1)
    t=clock(1.28)
    for _ in range(6):
        skid=.085*band(t,43,162)+.055*band(t,141,394)+.034*band(t,490,1400)
        skid+=.021*band(t,1640,5320)
        skid*=env(t,.023,rand(.12,.222))*(.8+.14*band(t,1,24))
        put(out,rand(.052,.68),skid,rand(-.72,.75))
    for at,side in [(.18,-.35),(.38,.4),(.71,.31)]:
        stamp,rim=hoof()
        put(out,at,.3*stamp+.25*rim,side)
        put(out,at+.021,.19*tack(),side)
    return out

def march(out,film):
    boots=[boot() for _ in range(27)]
    rings=[mail() for _ in range(31)]
    for column,stop in enumerate([11.80,18.18,14.95]):
        if not film: stop=19.68
        for man in range(15):
            side=(column-1)*.53+(man%3-1)*.11
            lead=man==1
            strength=(1 if lead else rand(.18,.47))*(1-.091*(man//3))
            step=(1+(.0 if lead else rand(-.015,.015)))/2.26
            t=.04+column*.092+(.0 if lead else rand(-.127,.149))
            i=0
            while t<21:
                near=.117+.99*ramp((t-2)/16.)
                trail=(1-.95*ramp((t-stop+.11)/(1.49+man*.081)))
                if film and column==1:trail*=1-.61*peak(t,9.01,.26)
                g=near*strength*trail*(1 if i%2 else .89)*rand(.90,1.11)
                w=side*(.56+.35*near)
                weight,soil=boots[rng.integers(len(boots))]
                put(out,t,g*(weight*.158+soil*(.082+.091*near)),w)
                put(out,t+rand(.021,.061),g*.064*rings[rng.integers(len(rings))],w)
                put(out,t+rand(.2,.26),g*.034*rings[rng.integers(len(rings))],w)
                t+=step+rand(-.011,.012)+.042*ramp((t-stop)/.82)
                i+=1
    for start,s in [(6.53,-.55),(7.72,.06),(10.08,.52),(13.37,.055),(16.85,.13)]:
        t=clock(.49)
        v=(.19*band(t,324,793)+.11*band(t,720,3196))*peak(t,.14,.068)
        put(out,start,.23*v,s)
        put(out,start+.208,.071*plates(t,529,.059),s)

def drum(lift):
    t=clock(1.35)
    tone=np.zeros(len(t))
    for f,a,d in [(57,1,.22),(92,.57,.15),(134,.16,.19),(169,.12,.106),(277,.09,.071)]:
        tone+=a*sin(phase(f*(1.0+lift+.23*np.exp(-t/.055))))*env(t,.0021,d)
    tone+=.51*band(t,210,666)*env(t,.0011,.017)
    tone+=.35*band(t,680,1570)*env(t,.0009,.008)
    return tone

def score(out):
    horn(out,.18,146.83,1.93,.065,-.35)
    horn(out,.68,110,1.61,.046,.23)
    horn(out,6.52,110,1.38,.042,.43)
    horn(out,7.19,146.83,1.44,.044,.04)
    # A field drum answers the hoofbeats, then locks to each second step.
    skin=[drum(x) for x in [0,.016,-.014,-.065]]
    for i in range(22):
        t=.11+i*2/2.26
        amp=[.084,.041,.051,.036][i%4]
        if i in (8,12,16,20):amp*=1.39
        valley(out,t,skin[i%4]*amp,-.37,1.47,1.21)
        if i in [3,7,11,15,17,18,19]:
            valley(out,t+.651,skin[1]*.041,.39,1.47,1.21)
    # Open fifths emerging from the weather, with a breath before the last call.
    for i in range(6):
        t=clock(4.5)
        x=t+3.5*i
        w=ramp(t/.9)*ramp((4.5-t)/.9)
        tide=(.41+.34*ramp(x/11)+.24*peak(x,16.5,2.3))*w*ramp((19.93-x)/1.88)
        for f,pan,vol in [(55,-.4,.031),(73.42,.38,.027),(110.2,-.16,.017)]:
            p=phase(f+.21*band(t,.2,1.7)+.28*sin(7.1*t+pan*4))
            v=sin(p)+.42*sin(2*p)+.246*sin(3*p)+.088*sin(4*p)
            put(out,3.5*i,tide*vol*v*(1+.17*sin(t*1.27+pan*3)),pan)

def cadence(success):
    out=bus(3.)
    if not success:
        horn(out,.0,123.47,.92,.093,.42)
        horn(out,.60,92.5,1.83,.105,-.33)
        valley(out,.44,drum(-.16)*.132,.07)
        return out
    horn(out,.02,146.83,1.23,.054,-.37)
    horn(out,.67,220.,1.93,.042,.23)
    valley(out,.67,drum(.01)*.087,.18)
    for start,hz,side,level in [(0,73.42,-.33,.079),(.08,146.83,.11,.043),
                                (.4,110,.43,.049),(.87,220,-.16,.028),(1.34,293.66,.28,.024)]:
        t=clock(2.91-start)
        p=phase(hz*(1+.0022*sin(22*t)+.0016*band(t,2,8)))
        tone=sum(sin(k*p+rand(0,tau))*k**-1.23 for k in range(1,9))
        tone+=.115*band(t,320,1500)
        put(out,start,level*tone*ramp(t/.23)*ramp((t[-1]-t)/1.21),side)
    return out

def master(x):
    # Short blocks keep the long mix inexpensive. A centred low-pass difference
    # removes subsonic energy. Clamp after summing the layers to preserve attacks.
    n=len(x)
    out=np.empty_like(x)
    edge=338
    for a in range(0,n,SR):
        b=min(n,a+SR)
        u=np.arange(a,b)
        f=ramp(u/(SR*(.09 if n>5*SR else .001)))
        f*=ramp((n-1-u)/(SR*(.49 if n>5*SR else .024)))
        for i in [0,1]:
            y=np.pad(x[max(0,a-edge):b+edge,i],(max(0,edge-a)+1,max(0,b+edge-n)))
            total=np.cumsum(y,dtype=np.float64)
            low=(total[2*edge+1:]-total[:-2*edge-1])/(2*edge+1)
            out[a:b,i]=.86*f*np.tanh(1.85*(x[a:b,i]-.84*low))
    return out

def mobile(stereo):
    # Windowed sinc sample-rate conversion, 32 taps and 147 fractional phases.
    x=np.pad(stereo.mean(1),(16,16))
    n=round(len(stereo)*WEB/SR)
    y=np.zeros(n,dtype=np.float32)
    for a in range(0,n,WEB):
        p=np.arange(a,min(a+WEB,n))*SR/WEB
        idx=p.astype(int)
        z=np.zeros(len(idx))
        norm=np.zeros_like(z)
        for k in range(-15,17):
            d=idx+k-p
            w=np.sinc(.405*d)*(.5+.5*np.cos(np.pi*d/16))
            norm+=w
            z+=x[idx+16+k]*w
        y[a:a+len(p)]=z/norm
    return y

def main():
    bed=bus(24)
    weather(bed)
    score(bed)
    rush(bed)
    film=bed.copy()
    march(film,True)
    march(bed,False)
    stems=dict(release=loose(),block=blocked(),hit=unsteady(),wheel=wheel(),
               victory=cadence(True),breach=cadence(False))
    for i,(at,landing,name,side) in enumerate(CUES):
        put(film,at,stems['release'] if not i else loose())
        colour=stems[name] if i in (0,2,3) else wheel(.875) if i==1 else unsteady()
        gain=[.85,.95,1.,.86,.94,1.08][i]
        put(film,landing,colour*np.sqrt([1-side,1+side])*gain)
    put(film,21,stems['victory'])
    picture=master(film)
    write('field',picture,SR)
    # Replay uses the same stereo master downmixed after its PCM quantisation.
    write('replay',mobile(np.rint(picture*32767)/32767),WEB)
    del film,picture
    stems['bed']=bed
    for key,sound in stems.items():
        write(key,mobile(master(sound)),WEB)

if __name__=='__main__':
    main()
