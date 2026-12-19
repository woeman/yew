from pathlib import Path
from PIL import Image
art=Path(__file__).resolve().parent.parent
src=art/'04-longbowman/horizon.png'
if not src.exists(): src=art/'b04/horizon.png'
Image.open(src).convert('RGB').save('sky.jpg',quality=95,subsampling=0)
