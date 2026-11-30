from PIL import Image,ImageDraw
from pathlib import Path
import hashlib,math,random,json
R=Path('/mnt/data/quality-v014')
W=H=64
rng=random.Random(140117)

def gnoise(seed,size=7):
    r=random.Random(seed)
    return [[r.uniform(-1,1) for _ in range(size)] for _ in range(size)]

def interpolate(grid,x,y,period=64):
    n=len(grid)-1
    xx=x/period*n;yy=y/period*n
    i=min(int(xx),n-1);j=min(int(yy),n-1)
    a=xx-i;b=yy-j
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    return (grid[j][i]*(1-a)*(1-b)+grid[j][i+1]*a*(1-b)+grid[j+1][i]*(1-a)*b+grid[j+1][i+1]*a*b)

shared=gnoise(371,6)
# force exactly the same boundaries and smooth derivative near tile edges.
for j in range(6):
    shared[j][-1]=shared[j][0]
for i in range(6):
    shared[-1][i]=shared[0][i]
textures=[gnoise(741+i*1021,6) for i in range(4)]
textures2=[gnoise(51+i*517,11) for i in range(4)]
image=Image.new('RGBA',(256,64),(0,0,0,255))
for k in range(4):
 for y in range(64):
  for x in range(64):
   # common seamlessly tiled field plus different soft interiors (smooth taper near all edges)
   base=interpolate(shared,x,y,63)
   fade=(math.sin(math.pi*x/63)*math.sin(math.pi*y/63))**2
   n=interpolate(textures[k],x,y,63)*fade
   micro=interpolate(textures2[k],x,y,63)*fade
   # subdued olive-green, generous midtone; no pixels randomly sprinkled across field
   color=(112+round(base*3.0+n*3.5+micro*1.2),140+round(base*3.3+n*4+micro*1.4),78+round(base*2.2+n*2.5+micro*1.0),255)
   image.putpixel((k*64+x,y),color)

def blade(draw,x,y,scale,shade,seed):
 r=random.Random(seed)
 # clump shape built from irregular strokes; different per instance, no copied stamp
 n=r.randrange(4,8)
 for j in range(n):
  dx=r.randint(-8,8)
  dy=r.randint(3,9)
  cx=x+r.choice([-2,-1,0,1,2]);by=y
  dwidth=1 if r.random()<.7 else 2
  c=r.choice(shade)
  draw.line([(cx,by),(cx+dx//2,by-dy//2),(cx+dx,by-dy)],fill=c,width=dwidth)
  if r.random()<.25:draw.point((cx+dx,by-dy+1),fill=r.choice(shade))
 draw.line([(x-2,y),(x+2,y)],fill='#5f8444',width=1)

# Deliberately highly irregular counts and distributions, more subtle than prior dense tufts.
# Keep structural details away from all tile edges, leaving terrain field to blend.
clumps=[[(20,29,0),(46,50,1)],[(37,22,2)],[(17,46,3),(47,25,4)],[(28,49,5)]]
shades=['#557c43','#628549','#6c8e4a','#8ca360','#739451']
for k,things in enumerate(clumps):
 d=ImageDraw.Draw(image)
 for x,y,j in things:
  blade(d,k*64+x,y,1,shades,200+k*47+j*13)
 # randomly spaced low-contrast leaf patches, not a uniform flower/stamp arrangement
 rr=random.Random(k*151+4908)
 for q in range([8,6,9,7][k]):
  x=rr.randint(13,51);y=rr.randint(13,51);w=rr.randint(2,5)
  c=rr.choice(['#779454','#789552','#80995b','#71894e'])
  d.line([(k*64+x,y),(k*64+x+w,y-rr.randint(1,3))],fill=c,width=1)
 # rare small flowers, uneven counts/positions, muted wheat-gold / dusty cream
 for x,y in ([[(33,19)],[],[],[(43,40)]] [k]):
  xx=k*64+x
  d.point((xx,y),fill='#e0c88b'); d.point((xx-1,y+1),fill='#d7bd7c')
  d.point((xx+1,y),fill='#e8d49d');d.point((xx,y+2),fill='#b6a46b')

# Copy common structural edges; never alter any interior clump on boundaries.
for k in range(4):
 for y in range(64):image.putpixel((k*64+63,y),image.getpixel((k*64,y)))
 for x in range(64):image.putpixel((k*64+x,63),image.getpixel((k*64+x,0)))

# Enforce common boundary across variants for all possible adjacency orders.
for k in range(1,4):
 for y in range(64):image.putpixel((k*64,y),image.getpixel((0,y)))
 for x in range(64):image.putpixel((k*64+x,0),image.getpixel((x,0)))
for k in range(4):
 for y in range(64):image.putpixel((k*64+63,y),image.getpixel((k*64,y)))
 for x in range(64):image.putpixel((k*64+x,63),image.getpixel((k*64+x,0)))

orig=R/'source'/'grass-refined-source-rgba.png'
image.save(orig,optimize=True)
# Lossless palette export if possible; mode P is valid user requirement, ensures small original bytes.
col=image.getcolors(256*64);assert col is not None
colors={tuple(c):i for i,(_,c) in enumerate(col)}
if len(colors)<=255:
 pal=Image.new('P',image.size)
 colorvec=[]
 for c,i in colors.items():colorvec+=list(c[:3])
 pal.putpalette(colorvec+[0]*(768-len(colorvec)))
 pal.putdata([colors[px] for px in image.getdata()])
 pal.info['transparency']=bytes([255]*len(colors))
 pal.save(R/'grass-refined.png',optimize=True)
else:
 image.save(R/'grass-refined.png',optimize=True)

loaded=Image.open(R/'grass-refined.png').convert('RGBA')
assert loaded.tobytes()==image.tobytes()
for k in range(4):
 for y in range(64):assert image.getpixel((k*64,y))==image.getpixel((k*64+63,y))
 for x in range(64):assert image.getpixel((k*64+x,0))==image.getpixel((k*64+x,63))
for i in range(4):
 for j in range(4):
  for y in range(64):assert image.getpixel((i*64+63,y))==image.getpixel((j*64,y))
  for x in range(64):assert image.getpixel((i*64+x,63))==image.getpixel((j*64+x,0))
assert len({image.crop((i*64,0,(i+1)*64,64)).tobytes() for i in range(4)})==4

# mixed 6x6 tests, full real output size, not showing merely 4 tiles.
checks=[]
for testseed in [26011,42417]:
 r=random.Random(testseed);order=[]
 for j in range(6):
  row=[]
  for i in range(6):
   eligible=[k for k in range(4) if (not row or k!=row[-1]) and (j==0 or k!=order[-1][i])]
   row.append(r.choice(eligible))
  order.append(row)
 prev=Image.new('RGBA',(384,384))
 for j in range(6):
  for i in range(6):prev.paste(image.crop((order[j][i]*64,0,(order[j][i]+1)*64,64)),(i*64,j*64))
 name=f'grass-refined-6x6-seed{testseed}.png';prev.save(R/name,optimize=True)
 # mismatches across all 5x6 vertical and horizontal boundaries
 horizontal=sum(prev.getpixel((x,j*64+63))!=prev.getpixel((x,(j+1)*64)) for j in range(5) for x in range(384))
 vertical=sum(prev.getpixel((i*64+63,y))!=prev.getpixel(((i+1)*64,y)) for i in range(5) for y in range(384))
 assert horizontal==vertical==0
 checks.append({'name':name,'seed':testseed,'layout':order,'seamMismatches':{'horizontal':horizontal,'vertical':vertical}})

# actual old/new 6x6 mix side-by-side (old single 128x32 atlas only 4 32x32 variants; show same world-pixel scale 384x384)
old=Image.open(R/'reference'/'grass.png') if (R/'reference'/'grass.png').exists() else None
if old is not None:
 old=old.convert('RGBA');oldMix=Image.new('RGBA',(384,384))
 for y in range(12):
  for x in range(12):
   v=((x*13+y*7+(x*y)%3)*7)%4
   oldMix.paste(old.crop((v*32,0,v*32+32,32)),(x*32,y*32))
 newMix=Image.open(R/checks[0]['name']).convert('RGBA')
 comp=Image.new('RGBA',(384*2+28,384),(232,229,214,255))
 comp.paste(oldMix,(0,0));comp.paste(newMix,(384+28,0))
 comp.save(R/'grass-refined-old-new-same-scale.png',optimize=True)

p=R/'grass-refined.png';b=p.read_bytes();bo=orig.read_bytes()
result={'id':'grass-refined','file':str(p),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'expectedBlob':hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest(),'size':[256,64],'mode':Image.open(p).mode,'colorCount':len(colors),'original':{'path':str(orig),'bytes':len(bo),'sha256':hashlib.sha256(bo).hexdigest(),'size':[256,64],'mode':'RGBA','retained':'local only'},'checks':{'opaque':set(image.getchannel('A').getdata())=={255},'distinctVariants':4,'allPairSeamsExact':True,'mixedPreviews':checks}}
(R/'grass-refined-verification.json').write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding='utf8')
print(json.dumps({k:v for k,v in result.items() if k!='checks'}))
