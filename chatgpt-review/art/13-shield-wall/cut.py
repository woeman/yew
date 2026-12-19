"""Trim supersampling noise before the H.264 pass, add a last beat over the line."""
from pathlib import Path
from PIL import Image, ImageFont, ImageDraw
import os
from math import sin,pi
out=Path('wide')
out.mkdir(exist_ok=True)
def font(size):
    src=Path(os.environ.get('YEW_FONT_DIR','.'))/'cinzel-latin-600-normal.ttf'
    if not src.is_file():src=Path('cinzel-latin-600-normal.ttf')
    return ImageFont.truetype(str(src),size)
def ease(v):
    v=max(0,min(1,v))
    return v*v*(3-2*v)
for i in range(432):
    p=f'{i:04d}.jpg'
    im=Image.open(Path('rush')/p).resize((960,540),Image.Resampling.LANCZOS)
    t=i/24
    if t>15.32:
        q=ease((t-15.32)/1.04)
        im=Image.blend(im,Image.new('RGB',im.size,'#070b0e'),q*.66)
        ink=ImageDraw.Draw(im,'RGBA')
        ink.text((480,239),'Y E W',font=font(92),anchor='mm',fill=(241,221,175,int(251*q)))
        ink.text((480,331),'T H E   S H I E L D   W A L L',font=font(16),anchor='mm',fill=(248,229,187,int(249*q)))
        gold=(216,177,119,int(233*q))
        for side in [-1,1]:ink.line((480+side*10,302,480+side*(11+139*q),302),gold,1)
        ink.polygon([(476,302),(480,298),(484,302),(480,306)],gold)
    if i<6 or i>423:im=Image.blend(Image.new('RGB',im.size),im,min(1,(i+3)/9,(432-i)/9))
    if i<6 or t>15.32:im.save(out/p,quality=92,subsampling=2)
    else:os.link(Path('rush')/p,out/p)
