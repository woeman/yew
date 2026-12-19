"""Original dry battle cues for Yew. Run with Python 3 and NumPy."""
from pathlib import Path
import wave
import numpy as np

ROOT = Path(__file__).resolve().parent
SR = 22050
TAU = 2 * np.pi
sine, exp, clip = np.sin, np.exp, np.clip


def start(seconds, seed):
    global noise, t
    noise = np.random.default_rng(seed)
    t = np.arange(round(SR * seconds)) / SR


def band(lo, hi):
    # Smooth band edges keep the shortest impacts free of ringing.
    f = np.fft.rfftfreq(len(t), 1 / SR)
    a = np.fft.rfft(noise.normal(size=len(t)))
    w = np.fft.irfft(a * (1 - exp(-(f / lo)**4)) * exp(-(f / hi)**4), n=len(t))
    return w / w.std()


def env(at, decay, attack=.001):
    u = np.maximum(0, t-at)
    return (1 - exp(-u/attack)) * exp(-u/decay)


def bell(at, width):
    return exp(-.5*((t-at)/width)**2)


def knock(at, root, decay, tension=.37):
    # A small pitch drop on each mode as the wood or leather relaxes.
    u = np.maximum(0, t-at)
    phase = TAU * root * (u + tension*.008*(1-exp(-u/.008)))
    return env(at, decay) * (sine(phase) + .43*sine(phase*1.79)*exp(-u/.021)
                            + .24*sine(phase*3.17)*exp(-u/.009))


def shift(s, x):
    n = round(s*SR)
    return np.pad(x, (n, 0))[:len(x)]


def mud(at, scale=1):
    # Wet earth displaced by a boot, hoof or mallet. Each splash is unique.
    x = .37*knock(at, noise.uniform(77, 96), .041)
    x += .17*env(at, .055)*band(125, 740)
    spray = np.zeros_like(t)
    for _ in range(16):
        hit = at + noise.uniform(.002, .071)
        spray += noise.uniform(.2, 1.0) * env(hit, noise.uniform(.0007, .006), .00022)
    x += scale * (.11*env(at+.001, .041)*band(2150, 7300) + .08*spray*band(520, 4200))
    return x


def steel(at):
    # Metal rings and leather fittings on a strap.
    x = .47*env(at, .005, .00021)*band(800, 6350)
    for f in [1271, 1861, 2429, 3013, 3257]:
        r = f * noise.uniform(.94, 1.06)
        x += .16*env(at, noise.uniform(.020, .065))*sine(TAU*r*(t-at))
    return x


def tail(x, strength=.08):
    # Reflections from nearby planks, trees and the ground.
    for dt, amp in [(.0221, .72), (.037, -.55), (.0648, .31), (.0921, .24), (.114, -.16)]:
        x = x + strength*amp*shift(dt, x)
    return x


def write(name, x, peak, drive, room=.08):
    x = tail(x, room)
    freq = np.fft.rfftfreq(len(t), 1/SR)
    cut = (1 - exp(-(freq/54)**4)) * exp(-(freq/8700)**6)
    x = np.fft.irfft(np.fft.rfft(x)*cut, n=len(t))
    x = np.tanh(x*drive/np.max(abs(x)))
    x *= clip(t/.001, 0, 1) * clip((t[-1]-t)/.019, 0, 1)
    x *= peak / np.max(abs(x))
    with wave.open(str(ROOT/(name+'.wav')), 'wb') as w:
        w.setparams((1,2,SR,len(t),'NONE','none'))
        w.writeframes(np.rint(x*32767).astype('<i2').tobytes())
    print(f'{name:7s}  {len(x)/SR:.3f}s  peak {abs(x).max():.2f}  rms {np.mean(x*x)**.5:.3f}')


def stakes():
    start(.44, 1415)
    # Mallet on split oak, then a second blow to seat the stake.
    x = np.zeros_like(t)
    for i, w in [(.006, .77), (.156, 1.)]:
        x += w*(.60*knock(i, 157, .023) + .59*knock(i+.001, 428, .019))
        x += w*(.48*knock(i, 811, .009) + .46*env(i, .015, .0003)*band(775, 6900))
        x += w*.88*mud(i+.013, 1.2)
    write('stake', x, .69, 1.85)


def company():
    start(.48, 1346)
    # Shake of a bound sheaf over one pair of planted boots.
    x = band(280, 3200) * (.080*bell(.102, .05) + .053*bell(.205, .091))
    for at in (.011, .0224, .029, .042, .066):
        x += .35*knock(at, noise.uniform(430, 1030), .012, .04)
        x += .14*env(at, .012)*band(1750, 6250)
    x += .77*mud(.056, .78) + .93*mud(.224, .96)
    x += .35*steel(.069) + .31*steel(.215) + .17*steel(.26)
    write('deploy', x, .64, 1.75)


def loose(at, root):
    # The string snaps past the brace, then the stave flexes back.
    u = np.maximum(0, t-at)
    ph = TAU * root * (u + .0043*(1 - exp(-u/.016)))
    x = env(at, .038, .00051) * sine(ph)
    for i, a in [(2.014,.47), (3.001,.57), (4.13,.18), (5.16,.21), (8.07,.19)]:
        x += a * env(at, .056/(i**.37), .00054)*sine(i*ph)
    x += .68*knock(at+.001, 127, .042)
    x += .83*env(at, .0034, .00025)*band(710,6450) + .22*env(at+.009,.018)*band(700,3280)
    return x


def passing(at, width, pitch):
    # Wind over the fletching alongside a quieter downward whistle.
    u = t-at
    ph = TAU*pitch*(u-.63*u*u)+.19*sine(TAU*81*t)
    return bell(at, width) * (.24*band(650, 3800)+.084*band(3850, 7400)+.21*sine(ph))


def bow():
    start(.39, 1377)
    write('bow', loose(.005, 192)+passing(.138, .043, 1541)*1.31, .66, 1.86)


def strike():
    start(.32, 1384)
    x = .88*knock(.004,96,.041) + .31*knock(.009,283,.028)
    x += .36*steel(.006) + .86*mud(.009, 1.2)
    x += .39*env(.003, .009, .0005)*band(280, 4830)
    # A short quiver of the shaft.
    x += .18*env(.016, .054)*sine(TAU*(219*t + 2.6*(1-exp(-t/.033))))
    write('impact', x, .59, 1.84)


def salvo():
    start(1.15, 1429)
    x = np.zeros_like(t)
    for i in range(24):
        off = .009 + .289 * (i / 24)**1.31
        x += noise.uniform(.46,1.12) * loose(off, noise.uniform(155, 254))
        x += noise.uniform(.72,1.58)*passing(off + noise.uniform(.127,.3),
                                            noise.uniform(.041,.077),noise.uniform(926, 2187))
    # A low body to the sound of many staves moving at once.
    x += .46*band(80, 361)*bell(.143,.071)
    x += .57*band(257, 1414)*bell(.365, .117)
    for i in range(15):
        at = .49+noise.uniform(0,.38)
        x += .81*mud(at) + .53*knock(at, noise.uniform(143,312),.06)
        if i%4 == 1:
            x += .43*steel(at+.01)
    write('volley', x, .69, 1.82, .18)


def gallop():
    start(.675, 1399)
    x = np.zeros_like(t)
    # A four-beat stride and a second, farther mount half a stride out.
    for at, w in [(.006,1.),(.089,.76),(.173,.62),(.227,.93),(.294,.41),(.387,.48),(.452,.39),(.509,.45)]:
        x += w*(1.61*mud(at, 1.26) + .36*knock(at,noise.uniform(170, 205),.024))
        x += w*.52*knock(at+.008, noise.uniform(348, 483),.016, .06)
    x += .27*steel(.068)+.29*steel(.213)+.21*steel(.297)
    write('hooves', x, .58, 1.9, .14)


def call():
    start(1.875, 1413)
    # A distant horn call with a ragged breath at the attack.
    breath = 1.1*env(.012,.95,.106) + .47*env(.34,.62,.094)
    breath *= np.interp(t,[0,.235,.302,.356,.501,.89,1.086,1.48,1.875],[1,1,.97,1,1,.94,.88,0,0])
    breath *= 1+.022*band(1,8)+.012*sine(TAU*5.06*t)
    hz = 159.3 - 16*exp(-t/.097)
    hz += .48*band(.2,7) + .77*sine(TAU*4.54*t) - 15*clip((t-1.05)/.43,0,1)
    ph = TAU*np.cumsum(hz)/SR
    x = np.zeros_like(t)
    for k,a in enumerate([.81,.72,.59,.42,.27,.19,.13,.11,.048,.023,.019],1):
        amp = a * breath**(1.+k*.108)
        x += amp*sine(k*ph + .064*k*band(11,57) + noise.uniform(-.4,.4))
    x += breath*(.081*band(236,1080) + .038*band(783,3382))
    x += .052*env(.02, .41, .038)*band(80,1285)
    # Diffuse damp reflections off forest margins.
    kernel = band(80,1240) * env(.058,.135,.022)
    kernel *= .057/np.sqrt((kernel*kernel).sum())
    f = np.fft.rfft
    echo = np.fft.irfft(f(x,len(t)*2)*f(kernel,len(t)*2),len(t)*2)[:len(t)]
    write('horn', .70*x+echo, .45, 1.17, .34)


if __name__ == '__main__':
    stakes()
    company()
    bow()
    strike()
    salvo()
    gallop()
    call()
