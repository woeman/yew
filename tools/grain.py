"""Paints assets/GroundGrain.webp, the close grain of the ground in the 3D battles.

One grey picture, two square tiles that repeat without a seam: grass above, trodden earth below.
Bright stands for high as well as light; render/ground.js works the relief out from it.
    pip install pillow numpy && python3 tools/grain.py
"""
import math
import random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1024
random.seed(1415)
rng = np.random.default_rng(1415)


def noise(cells, seed):
    """Smooth noise that wraps, `cells` lumps to a side."""
    g = np.random.default_rng(seed).random((cells, cells))
    t = np.arange(N) * cells / N
    i = t.astype(int)
    f = t - i
    f = f * f * (3 - 2 * f)
    j = (i + 1) % cells
    top = g[np.ix_(i, i)] * (1 - f) + g[np.ix_(i, j)] * f
    low = g[np.ix_(j, i)] * (1 - f) + g[np.ix_(j, j)] * f
    return top * (1 - f[:, None]) + low * f[:, None]


def fbm(cells, octaves, seed):
    out, amp, total = np.zeros((N, N)), 1, 0
    for k in range(octaves):
        out += amp * noise(cells * 2 ** k, seed + k)
        total += amp
        amp *= .55
    return out / total


def wrapped(draw_one, x, y, reach):
    for dx in (-N, 0, N):
        for dy in (-N, 0, N):
            if -reach < x + dx < N + reach and -reach < y + dy < N + reach:
                draw_one(x + dx, y + dy)


def even(a, low, high):
    """Stretch to the range low..high, leaving out the few extreme points."""
    p, q = np.percentile(a, [1, 99])
    return np.clip(low + (a - p) / (q - p) * (high - low), 0, 1)


def grass():
    im = Image.new('L', (N, N), 40)
    d = ImageDraw.Draw(im)
    lean = fbm(3, 2, 5)
    tufts = [(random.random() * N, random.random() * N, random.random()) for _ in range(900)]
    blades = 15000
    for k in range(blades):
        high = k / blades
        tx, ty, tone = random.choice(tufts)
        x, y = (tx + random.gauss(0, 26)) % N, (ty + random.gauss(0, 26)) % N
        a = lean[int(y), int(x)] * 9 + random.gauss(0, .75)
        long = random.uniform(22, 62) * (.7 + .6 * tone)
        bend = random.gauss(0, .5)
        wide = random.uniform(1.5, 3.4)
        light = 46 + 150 * high ** 1.3 + 38 * (tone - .5) + random.gauss(0, 16)

        def one(px, py):
            pts, back = [], []
            for s in range(5):
                u = s / 4
                b = a + bend * u
                cx, cy = px + math.cos(b) * long * u, py + math.sin(b) * long * u
                w = wide * (1 - u) ** .7
                pts.append((cx - math.sin(b) * w, cy + math.cos(b) * w))
                back.append((cx + math.sin(b) * w, cy - math.cos(b) * w))
            d.polygon(pts + back[::-1], fill=int(max(12, min(250, light))))
        wrapped(one, x, y, 80)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), float) / 255
    return even(a * (.8 + .4 * fbm(6, 3, 9)), .1, .92)


def earth():
    base = fbm(5, 7, 21) * .75 + .25 * np.abs(fbm(9, 5, 41) - .5) * 2
    im = Image.fromarray((even(base, .3, .7) * 255).astype(np.uint8))
    d = ImageDraw.Draw(im, 'L')

    def lump(x, y, r, tone, squash, turn):
        pts = []
        for i in range(9):
            t = i / 9 * math.tau
            q = r * random.uniform(.75, 1.15)
            u, v = math.cos(t) * q, math.sin(t) * q * squash
            pts.append((u * math.cos(turn) - v * math.sin(turn), u * math.sin(turn) + v * math.cos(turn)))
        inner = [(a * .62 - r * .12, b * .62 - r * .16) for a, b in pts]

        def one(px, py):
            d.polygon([(px + a + r * .22, py + b + r * .28) for a, b in pts], fill=int(tone * .5))
            d.polygon([(px + a, py + b) for a, b in pts], fill=int(tone))
            d.polygon([(px + a, py + b) for a, b in inner], fill=int(min(250, tone * 1.18)))
        wrapped(one, x, y, r * 2)

    # The dents of feet and hooves, each with a rim pushed up round it.
    for _ in range(320):
        x, y, t, r = random.random() * N, random.random() * N, random.uniform(0, 6.3), random.uniform(15, 24)

        def print_(px, py):
            for k, tone in ((1.25, 168), (1, 78), (.66, 62)):
                pts = [(math.cos(i / 14 * math.tau) * r * k, math.sin(i / 14 * math.tau) * r * k * .52) for i in range(14)]
                d.polygon([(px + a * math.cos(t) - b * math.sin(t), py + a * math.sin(t) + b * math.cos(t)) for a, b in pts], fill=tone)
        wrapped(print_, x, y, 60)
    im = im.filter(ImageFilter.GaussianBlur(3))
    d = ImageDraw.Draw(im, 'L')
    for _ in range(1000):
        lump(random.random() * N, random.random() * N, random.uniform(2, 8) ** 1.05, random.uniform(105, 175), random.uniform(.6, 1), random.uniform(0, 3))
    for _ in range(120):
        lump(random.random() * N, random.random() * N, random.uniform(4, 9), random.uniform(140, 190), random.uniform(.6, .95), random.uniform(0, 3))
    for _ in range(300):       # straw
        x, y, t, s = random.random() * N, random.random() * N, random.uniform(0, 6.3), random.uniform(12, 40)
        wrapped(lambda px, py: d.line((px, py, px + math.cos(t) * s, py + math.sin(t) * s), fill=190, width=2), x, y, 60)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), float) / 255
    return even(a + .22 * (fbm(64, 4, 77) - .5) + .12 * (rng.random((N, N)) - .5), .12, .9)


both = np.vstack([grass(), earth()])
out = Path(__file__).resolve().parent.parent / 'assets' / 'GroundGrain.webp'
Image.fromarray((both * 255).astype(np.uint8)).convert('RGB').save(out, quality=72, method=6)
print(out, out.stat().st_size // 1024, 'KB')
