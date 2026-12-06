from PIL import Image,ImageDraw,ImageChops
from pathlib import Path
root=Path('/mnt/data/genesis-polish-v021/houses/revision-03')
w=Image.open(root/'house-1-west-imagegen.png').convert('RGBA')
c=w.crop((7,42,39,91))
mask=Image.new('L',c.size,0);d=ImageDraw.Draw(mask)
d.polygon([(6,0),(24,0),(31,10),(31,17),(28,19),(28,37),(26,44),(21,48),(5,48),(0,43),(0,14)],fill=255)
c.putalpha(ImageChops.multiply(c.getchannel('A'),mask))
# Complete right-hand timber post using matching rendered timber on the left; preserve pixel palette.
for y in range(19,39):
 for t in range(4):
  src=c.getpixel((3+t,y))
  if src[3]>20: c.putpixel((27-t,y),src)
# A few original colored edge pixels are needed to fully close wooden post, but no new roof/texture invented.
layer=Image.new('RGBA',(96,96),(0,0,0,0))
layer.alpha_composite(c,(32,40))
assert layer.getbbox() is not None
out=Path('/mnt/data/genesis-polish-v021/houses/revision-04');out.mkdir(parents=True,exist_ok=True)
layer.save(out/'house-1-north-back-porch-layer.png')
layer.resize((576,576),Image.Resampling.NEAREST).save(out/'north-porch-6x.png')
print('bbox',layer.getbbox())
