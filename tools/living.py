"""Works out what may move in the painted campaign map and writes assets/road/living.webp.

    python3 tools/living.py            needs numpy and Pillow

The file holds two square pictures side by side, read by render/living.js:
  left   red: water   green: river, not sea   blue: how much the wind moves it (trees most, grass a little, houses never)
  right  red, green: which way the water runs (0.5 is still)   blue: nearness to the shore
Positions below are in a 1440-pixel copy of the painting. If the painting changes, look at every one again.
"""
import heapq, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N = 720
SHIPS = [(838, 62, 22, 27), (397, 480, 25, 34), (134, 516, 25, 36), (188, 702, 40, 52), (80, 1116, 21, 30), (118, 1099, 19, 28), (143, 1118, 20, 28), (177, 1110, 17, 26)]
HOUSES = [(842, 250, 48, 45), (746, 385, 34, 30), (930, 545, 24, 26), (823, 715, 33, 36), (675, 757, 22, 22), (573, 850, 22, 25), (243, 1045, 46, 42), (570, 1085, 63, 62), (1000, 830, 60, 66),
  (1064, 835, 18, 26), (1116, 785, 24, 26), (1214, 815, 28, 32), (1207, 915, 20, 25), (1285, 125, 62, 40), (637, 140, 30, 30), (1152, 228, 30, 22), (1070, 278, 66, 30), (1010, 370, 40, 48), (1318, 335, 84, 36),
  (1100, 502, 26, 12), (1215, 592, 18, 11), (1250, 620, 26, 18), (1230, 722, 36, 20), (755, 800, 40, 22), (845, 962, 32, 20), (775, 970, 34, 20), (1065, 915, 30, 14), (1035, 965, 22, 16), (1148, 1075, 36, 24),
  (1126, 1010, 26, 40), (973, 1175, 26, 26), (860, 1258, 46, 38), (1280, 1050, 38, 16), (1255, 1147, 32, 18), (1342, 1240, 16, 40), (1365, 1295, 45, 32), (1425, 1245, 18, 18), (280, 1155, 22, 16), (200, 1275, 62, 30),
  (480, 1285, 32, 20), (627, 1335, 34, 34), (192, 1360, 36, 24), (555, 990, 30, 16), (470, 990, 22, 12), (56, 1305, 14, 12), (115, 145, 30, 24), (345, 88, 20, 16), (293, 183, 12, 14), (332, 177, 10, 8), (290, 268, 14, 12), (310, 268, 14, 12), (1228, 870, 10, 14), (1350, 885, 26, 18)]

src = Image.open('assets/road/map.webp').convert('RGB').resize((N, N), Image.LANCZOS)
a = np.asarray(src).astype(np.int32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
yy, xx = np.mgrid[0:N, 0:N] * 2     # in 1440 units
img = lambda m: Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8'))
blur = lambda m, s: np.asarray(img(m).filter(ImageFilter.GaussianBlur(s))) / 255.
def spots(list_, grow=1.0):
    k = Image.new('L', (N, N), 0); d = ImageDraw.Draw(k)
    for x, y, rx, ry in list_: d.ellipse([(x - rx * grow) / 2, (y - ry * grow) / 2, (x + rx * grow) / 2, (y + ry * grow) / 2], fill=255)
    return np.asarray(k) > 127

def reach(ok, starts, cost=None):     # steps from the starts, only over `ok`
    d = np.full((N, N), np.inf); q = []
    for x, y in starts: d[y, x] = 0; q.append((0., x, y))
    while q:
        v, x, y = heapq.heappop(q)
        if v > d[y, x]: continue
        for dx, dy, w in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.41), (1, -1, 1.41), (-1, 1, 1.41), (-1, -1, 1.41)):
            u, t = x + dx, y + dy
            if 0 <= u < N and 0 <= t < N and ok[t, u]:
                n = v + w * (cost[t, u] if cost is not None else 1)
                if n < d[t, u]: d[t, u] = n; heapq.heappush(q, (n, u, t))
    return d

blue = (b > r + 22) & (b > g * .92) & (b > 62)
inland = ((xx > 292) & (yy > 985)) | ((xx > 716) & (yy > 512))
ships = spots(SHIPS)
# the sea, with the white surf along the coast of Normandy
white = (a.min(-1) > 150) & (a.max(-1) - a.min(-1) < 60) & (xx > 150) & (xx < 730) & (yy > 660) & (yy < 1062) & (yy > 1062 - (xx - 150) * .74 - 60)
crest = (xx < 760) & (yy > 340) & (yy < 1170) & (yy < 1040 - (xx - 160) * .60 - np.clip(xx - 400, 0, 200) * .1)     # gold crests well out at sea
body = np.asarray(img((blue | white | crest | ships) & ~inland).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))) > 127
sea = np.isfinite(reach(body & ~inland, [(100, 225), (400, 60), (30, 560)]))
near = blur(sea * 1., 3) > .5; sea = near & ~spots(HOUSES, .82) & ~inland
river = blue & inland & (b > 80) & ~spots(HOUSES, .8)
river = blur(river * 1., 1.2) > .42
wet = np.asarray(img((sea | river)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))) > 127     # closes the seam where rivers meet the sea
water = np.clip(blur((wet & ~spots(SHIPS)) * 1., 1), 0, 1)
# which way it runs: down the rivers to the sea; at sea with the wind, turning in towards the land near the shore
dist = reach(np.ones((N, N), bool), [(146, 540), (359, 333), (294, 436)], np.where(river, 1., 7.)); d = dist / dist.max(); s = blur(d, 5); gy, gx = np.gradient(s)
n = np.hypot(gx, gy) + 1e-9; rx, ry = -gx / n, -gy / n
land = ~(wet | ships)
shore = np.zeros((N, N)); grow = land.astype(float)
for k, sg in ((.5, 3), (.3, 7), (.2, 13)): shore += k * np.minimum(1, 2 * blur(grow, sg))
shore *= 1 - np.clip(blur(((abs(xx - 716) < 34) & (yy > 500) & (yy < 668)) * 1., 4) * 1.5, 0, 1)     # no surf across the mouth of the Somme
sy, sx = np.gradient(blur(grow, 12)); m = np.hypot(sx, sy); w = np.minimum(1, m * 60)
fx, fy = .93 * (1 - w) + w * sx / (m + 1e-9), .36 * (1 - w) + w * sy / (m + 1e-9); q = np.hypot(fx, fy) + 1e-9; fx, fy = fx / q, fy / q
FX, FY = np.where(inland, rx, fx), np.where(inland, ry, fy); FX, FY = blur(FX * .5 + .5, 2), blur(FY * .5 + .5, 2)
# wind: leaves are strong in colour or dark beside the fields
sat = (a.max(-1) - a.min(-1)) / (a.max(-1) + 1.); lum = blur(a.mean(-1) / 255., 1.5)
tree = blur(((lum < .36) & ~blue) * 1., 2.4); tree = np.clip((tree - .28) * 2.2, 0, 1)
wind = np.clip(.3 + .7 * tree, 0, 1); still = blur(spots(HOUSES, 1.02) * 1., 2.2)
cliff = blur(((a.min(-1) > 128) & (yy < 380) & (xx < 780)) * 1., 2.5)
wind *= (1 - np.clip(still * 1.25, 0, 1)) * (1 - np.clip(water * 1.6, 0, 1)) * (1 - np.clip(cliff * 2, 0, 1))
out = Image.new('RGB', (N * 2, N))
stack = lambda *c: Image.fromarray(np.stack([(np.clip(v, 0, 1) * 255).astype('uint8') for v in c], -1))
out.paste(stack(water, blur(inland * 1., 4), wind), (0, 0)); out.paste(stack(FX, FY, shore), (N, 0))
out.save('assets/road/living.webp', quality=88, method=6)
if len(sys.argv) > 1:     # a look at the result
    v = Image.new('RGB', (N * 2, N)); v.paste(stack(water * .3 + a[..., 0] / 400., wind * .6 + a[..., 1] / 500., water * .7 + a[..., 2] / 500.), (0, 0)); v.paste(stack(FX, FY, shore), (N, 0)); v.save(sys.argv[1])
