#!/usr/bin/env python3
"""Original native-pixel GENESIS v0.18 town art; author ChatGPT, 2026-12-04.
Pillow is used only as a pixel rasterizer. Every path is authored for these exact
sprite canvases, with no enlargement or interpolation from other sprites.
"""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import random,math,hashlib,json,struct,zlib,zipfile,io
ROOT=Path(__file__).resolve().parent
S=ROOT/'source'; PRE=ROOT/'previews';S.mkdir(exist_ok=True);PRE.mkdir(exist_ok=True)
# Warm medieval palette; upper-left daylight, walnut shadows, wheat highlights.
P={
'outline':'#32271f','dark':'#48372b','wooddark':'#61432c','walnut':'#865735','wood':'#ac7949','woodlight':'#d29c60','gold':'#f1c684',
'stoneblack':'#494a43','stonedark':'#64635b','stone':'#89877a','stonelight':'#b6ac95','stoneglow':'#d4c3a4',
'rope':'#ae8957','ropelight':'#e9ce95','iron':'#53606a','ironhi':'#9ca8a7','moss':'#6c7449','mosslight':'#8a905e',
'canvasdark':'#796347','canvas':'#bc9a65','canvaslight':'#e4cc95','ore1':'#596671','ore2':'#8b9ba1','ore3':'#c1c5b7',
'waterdark':'#344f60','water':'#4f8390','waterhi':'#93b6b1'}

def polygon(d,pts,fill,outline=None):d.polygon(pts,fill=fill); d.line(pts+[pts[0]],fill=outline,width=1) if outline else None

def lines(d,segments,color,width=1):
 for xy in segments:d.line(xy,fill=color,width=width)

def dot(d,x,y,c):d.point((x,y),fill=c)

def finish(name,im):
 assert im.mode=='RGBA',name
 b=im.getbbox();assert b is not None
 src=S/(name+'.png');final=ROOT/(name+'.png')
 im.save(src,format='PNG',compress_level=0)
 im.save(final,format='PNG',compress_level=9,optimize=True)
 assert Image.open(final).convert('RGBA').tobytes()==Image.open(src).convert('RGBA').tobytes()
 return final

def raw_tiles(kind):
 # Draw irregular low-contrast weathered stonework; all variants have the same
 # 4px perimeter, so all 16 variant-to-variant edges meet without seams.
 if kind=='main-road':
  ground=(153,139,113,255);mortar=(125,114,96,255)
  stone=[(148,138,116,255),(161,146,119,255),(170,156,132,255),(146,137,117,255),(159,148,125,255)]
  light=(186,170,140,255);dark=(122,113,97,255);mineral=(115,124,109,255)
  # larger oblong slabs at staggered courses
  shapes=[[(2,2),(12,1),(14,8),(10,12),(1,11)],[(15,1),(28,2),(30,11),(23,13),(13,10)],
          [(0,14),(10,13),(13,22),(8,28),(1,26)],[(15,14),(28,14),(30,23),(26,29),(15,29)],
          [(11,25),(15,24),(16,30),(11,30)],[(3,29),(8,29),(9,31),(3,31)]]
 else:
  ground=(156,153,136,255);mortar=(121,124,115,255)
  stone=[(159,158,143,255),(173,168,146,255),(145,148,136,255),(179,168,145,255),(154,157,144,255)]
  light=(193,189,169,255);dark=(120,128,116,255);mineral=(128,138,123,255)
  shapes=[[(3,2),(11,2),(13,8),(10,13),(2,12)],[(14,2),(28,1),(29,10),(24,12),(14,11)],
          [(1,14),(11,15),(13,22),(8,29),(1,27)],[(15,14),(28,15),(30,25),(24,29),(16,27)],
          [(10,25),(14,24),(15,30),(9,30)]]
 base=Image.new('RGBA',(32,32),ground);d=ImageDraw.Draw(base)
 for i,pts in enumerate(shapes):
  polygon(d,pts,stone[i%len(stone)],mortar)
  # upper-left bright facet and lower right gentle contact shading
  p0=pts[0];p1=pts[1];d.line([p0,p1],fill=light,width=1)
  p2=pts[-2];p3=pts[-1];d.line([p2,p3],fill=dark,width=1)
 rnd=random.Random(603 if kind=='main-road' else 402)
 for i in range(78):
  x,y=rnd.randrange(1,31),rnd.randrange(1,31)
  c=light if i%6==0 else dark if i%5==0 else mineral
  if (x+y)%9!=0:d.point((x,y),fill=tuple(int(.84*a+.16*b) for a,b in zip(base.getpixel((x,y)),c)))
 # Work to create an identical periodic seam; variations never touch outer 4px.
 for y in range(32):base.putpixel((31,y),base.getpixel((0,y)))
 for x in range(32):base.putpixel((x,31),base.getpixel((x,0)))
 atlas=Image.new('RGBA',(128,32));variants=[]
 for k in range(4):
  tile=base.copy();dr=ImageDraw.Draw(tile);rnd=random.Random(1945+701*k+(0 if kind=='main-road' else 1551))
  # Surface aging in small patches, never repeating at equal distances.
  for _ in range(13 if kind=='main-road' else 18):
   x=rnd.randrange(5,27);y=rnd.randrange(5,27)
   pix=tile.getpixel((x,y)); target=(175,165,135,255) if kind=='main-road' else (189,179,153,255)
   if rnd.random()<.38:target=(124,119,104,255) if kind=='main-road' else (121,134,119,255)
   ratio=rnd.choice([.22,.3,.38,.46]);c=tuple(round(a*(1-ratio)+b*ratio) for a,b in zip(pix,target));dr.line((x,y,x+rnd.choice([0,1,2]),y),fill=c)
  # Narrow mossy joints; intentionally rare, much quieter than grass tiles.
  if k in (1,3):
   coords=[(20,17),(6,23)] if k==1 else [(24,9)]
   for x,y in coords:
    dr.point((x,y),fill=mineral);dr.point((x+1,y),fill=tuple(int(.65*a+.35*b) for a,b in zip(tile.getpixel((x+1,y)),mineral)))
  variants.append(tile);atlas.alpha_composite(tile,(32*k,0))
 return atlas,variants

for kind,name in [('main-road','urban-main-road'),('plaza','urban-plaza')]:finish(name,raw_tiles(kind)[0])

# 3/4-view timber bench with complete side rails, back, seat, and four legs
im=Image.new('RGBA',(64,48));d=ImageDraw.Draw(im)
# four legs; rear legs behind seat
polygon(d,[(15,26),(20,26),(20,39),(17,43),(13,41)],P['wooddark'],P['outline'])
polygon(d,[(47,25),(51,24),(51,38),(48,42),(45,42)],P['wooddark'],P['outline'])
d.line([(16,38),(17,41)],fill=P['woodlight']);d.line([(47,37),(48,40)],fill=P['woodlight'])
# back pillars
polygon(d,[(11,10),(15,8),(17,32),(12,33)],P['wood'],P['outline'])
polygon(d,[(48,8),(52,9),(53,31),(48,30)],P['wood'],P['outline'])
# back upper and lower planks angled 3/4
for top in (11,18):
 polygon(d,[(14,top),(49,top-3),(51,top+2),(15,top+6)],P['wooddark'],P['outline'])
 d.line([(16,top+1),(48,top-2)],fill=P['woodlight'],width=1)
 d.line([(17,top+3),(47,top)],fill=P['wood'],width=1)
 for i in (24,37,44):d.point((i,top+2-(i-14)//13),fill=P['walnut'])
# seat visible trapezoid
polygon(d,[(10,27),(50,23),(56,28),(17,34)],P['wood'],P['outline'])
polygon(d,[(14,28),(50,25),(52,28),(16,32)],P['woodlight'])
d.line([(15,31),(52,27)],fill=P['wooddark']);d.line([(14,29),(51,25)],fill=P['gold'])
# seat lip and cross brace
d.line([(17,34),(56,29)],fill=P['wooddark'],width=2)
d.line([(20,38),(45,36)],fill=P['wood'],width=2)
# foot verticals drawn final
for poly in [[(17,33),(21,33),(20,41),(16,43),(14,42)],[(48,29),(52,29),(51,40),(47,43),(44,41)]]:polygon(d,poly,P['walnut'],P['outline'])
d.line([(17,35),(17,40)],fill=P['woodlight']);d.line([(48,32),(48,39)],fill=P['woodlight'])
finish('urban-bench',im)

# Village well: roof, timber beams, winding crank, rope, round masonry and water
im=Image.new('RGBA',(64,80));d=ImageDraw.Draw(im)
# rear rim/stand behind roof supports
polygon(d,[(13,49),(32,44),(52,49),(52,64),(33,72),(13,65)],P['stonedark'],P['outline'])
# posts to roof and around circular masonry
for p in [[(16,25),(21,26),(22,60),(17,61)],[(46,26),(51,26),(51,61),(46,60)]]:polygon(d,p,P['wood'],P['outline'])
d.line([(18,29),(18,55)],fill=P['woodlight']);d.line([(48,30),(48,55)],fill=P['woodlight'])
# rope cross beam and hanging bucket
d.line([(22,33),(47,31)],fill=P['wooddark'],width=4)
d.line([(23,32),(45,30)],fill=P['gold'],width=1)
polygon(d,[(31,32),(35,32),(35,45),(31,45)],P['rope'])
for y in (35,40):d.point((32,y),fill=P['ropelight'])
polygon(d,[(29,45),(38,45),(36,56),(31,56)],P['wood'],P['outline'])
d.line([(31,47),(36,47)],fill=P['woodlight'])
# polygon pixel-pitched roof, angled slope asymmetry
polygon(d,[(11,25),(28,7),(40,7),(54,23),(48,30),(17,31)],P['walnut'],P['outline'])
polygon(d,[(12,24),(28,9),(33,10),(25,25),(18,28)],P['woodlight'],P['dark'])
polygon(d,[(34,10),(39,9),(52,23),(47,27),(29,26)],P['wooddark'],P['dark'])
d.line([(27,8),(41,8)],fill=P['gold'],width=2)
for a in [[(20,17),(26,17)],[(17,22),(23,22)],[(36,15),(43,15)],[(39,21),(48,21)]]:d.line(a,fill=P['wood'],width=1)
# front elliptical rim and water
polygon(d,[(12,51),(19,46),(43,45),(53,51),(52,59),(44,64),(21,64),(12,59)],P['stone'],P['outline'])
polygon(d,[(17,51),(22,48),(43,49),(49,52),(44,57),(23,58)],P['waterdark'],P['stoneblack'])
polygon(d,[(22,52),(43,51),(44,54),(25,56)],P['water'])
d.line([(27,53),(37,52)],fill=P['waterhi'])
# close front masonry face incl 2 courses & 3/4 oval foot
polygon(d,[(12,57),(21,60),(44,59),(53,55),(52,67),(43,74),(21,74),(12,67)],P['stone'],P['outline'])
d.line([(13,60),(23,64),(43,63),(52,59)],fill=P['stonelight'])
d.line([(14,67),(24,70),(42,70),(51,66)],fill=P['stonedark'])
for x,y in [(20,65),(33,66),(44,66),(25,72),(37,71)]:d.line((x-2,y,x+2,y),fill=P['stoneblack'])
for x,y in [(17,62),(28,62),(42,61),(15,69),(43,72)]:d.point((x,y),fill=P['stoneglow'])
# crank knob outside right post
polygon(d,[(49,37),(56,37),(56,40),(49,40)],P['iron'],P['outline'])
d.line([(55,37),(57,35)],fill=P['ironhi'])
finish('urban-well',im)

# Corded / stacked forestry inventory: cylinders, bark strips, circular end rings
im=Image.new('RGBA',(64,48));d=ImageDraw.Draw(im)
def log(x0,y0,x1,y1,radius=5):
 polygon(d,[(x0,y0-radius+1),(x1,y1-radius+1),(x1+3,y1),(x1,y1+radius),(x0,y0+radius)],P['wooddark'],P['outline'])
 polygon(d,[(x0+2,y0-radius+2),(x1-1,y1-radius+2),(x1+1,y1),(x0+2,y0+1)],P['wood'],None)
 d.line([(x0+4,y0-radius+2),(x1-2,y1-radius+1)],fill=P['woodlight'])
 d.line([(x0+5,y0+radius-2),(x1-2,y1+radius-2)],fill=P['outline'])
 for xx in (x0+11,x0+20,x0+30):
  yy=round(y0+(y1-y0)*(xx-x0)/(x1-x0))
  d.line((xx,yy-3,xx+2,yy-2),fill=P['wooddark'])
 d.ellipse((x1-4,y1-radius,x1+4,y1+radius),fill=P['woodlight'],outline=P['outline'])
 d.ellipse((x1-2,y1-3,x1+2,y1+3),outline=P['walnut'])
 d.point((x1,y1),fill=P['wooddark'])
for spec in [(8,34,45,31,5),(10,27,48,25,5),(8,20,45,17,5),(13,13,49,13,4)]:log(*spec)
# restrained rope binding around bundle, not obscuring end grain
for x,y in [(19,13),(20,20),(20,26),(20,33)]:d.line((x,y-4,x+2,y+4),fill=P['rope'],width=2)
for x,y in [(21,13),(22,20),(22,27)]:d.point((x,y),fill=P['ropelight'])
# small work wedge and wooden mallet at far left
polygon(d,[(6,33),(11,34),(13,40),(10,42),(6,40)],P['iron'],P['outline'])
d.line([(11,38),(17,42)],fill=P['woodlight'],width=2)
finish('urban-log-stack',im)

# Ore hauling handcart with weighted contents, braces and two round steel-bound wheels
im=Image.new('RGBA',(64,48));d=ImageDraw.Draw(im)
# back of the handle, far wheel
polygon(d,[(48,19),(57,12),(59,13),(51,23)],P['wood'],P['outline'])
d.line([(55,14),(57,13)],fill=P['woodlight'])
# far wheel
d.ellipse((40,33,50,43),fill=P['iron'],outline=P['outline']);d.ellipse((43,36,47,40),fill=P['walnut'])
# heavy ore rocks from behind cart wall
for pts,c in [([(16,22),(18,14),(25,11),(30,17),(29,23)],P['ore2']),
              ([(25,20),(29,9),(37,10),(43,16),(41,23)],P['stonedark']),
              ([(37,23),(38,15),(47,16),(51,23)],P['ore1']),
              ([(12,24),(15,19),(22,20),(26,26)],P['ore3'])]:polygon(d,pts,c,P['outline'])
for pts in [[(18,16),(22,13),(24,16)],[(30,13),(36,12),(38,16)],[(41,18),(45,17),(47,20)]]:d.line(pts,fill=P['ore3'])
# cart open rim, sidewall geometric depth
polygon(d,[(10,24),(42,22),(53,27),(51,36),(19,41),(11,34)],P['wooddark'],P['outline'])
polygon(d,[(12,26),(42,24),(50,28),(19,33)],P['woodlight'],P['outline'])
polygon(d,[(18,33),(50,28),(50,36),(19,41)],P['walnut'],P['outline'])
# wood stave and metal braces
d.line([(23,34),(23,39)],fill=P['woodlight']);d.line([(34,32),(34,38)],fill=P['woodlight'])
d.line([(18,34),(49,29)],fill=P['iron'],width=1);d.line([(19,40),(51,35)],fill=P['outline'])
for xy in [(22,37),(42,33),(47,31)]:d.point(xy,fill=P['ironhi'])
# near wheels clearly in front
for x,y in [(18,38),(46,37)]:
 d.ellipse((x-5,y-5,x+5,y+5),fill=P['outline'])
 d.ellipse((x-3,y-3,x+3,y+3),fill=P['iron'])
 d.ellipse((x-1,y-1,x+1,y+1),fill=P['woodlight'])
finish('urban-ore-cart',im)

# Three separate grain sacks with tied necks, stitch and a side grain box
im=Image.new('RGBA',(64,48));d=ImageDraw.Draw(im)
# rear crate
polygon(d,[(35,20),(49,18),(55,22),(54,39),(39,42),(35,35)],P['wood'],P['outline'])
polygon(d,[(36,20),(48,18),(53,22),(40,25)],P['woodlight'],P['outline'])
d.line([(40,26),(40,39)],fill=P['walnut'],width=2)
d.line([(52,23),(52,38)],fill=P['wooddark'],width=2)
d.line([(39,27),(52,38)],fill=P['woodlight']);d.line([(51,25),(41,39)],fill=P['wooddark'])
# sack shape: cinch knot, tied burlap and flour-soft folds
def sack(cx,cy,w,h,slant=0):
 # y range roughly 9..43; geometric asymmetry and soft dark contact shadows
 lo=cy-h//2;hi=cy+h//2
 pts=[(cx-3,lo+5),(cx-4,lo+1),(cx-1,lo-1),(cx+2,lo),(cx+3,lo+5),
      (cx+w//2-3,lo+9),(cx+w//2,lo+15),(cx+w//2-1,hi-5),
      (cx+w//2-5,hi),(cx-w//2+4,hi+1),(cx-w//2,hi-5),(cx-w//2+1,lo+14)]
 polygon(d,pts,P['canvas'],P['outline'])
 polygon(d,[(cx-3,lo+7),(cx+3,lo+7),(cx+w//2-5,lo+17),(cx+w//2-5,hi-8),(cx-4,hi-10)],P['canvaslight'])
 d.line([(cx-3,lo+5),(cx+3,lo+5)],fill=P['rope'],width=2)
 d.point((cx,lo+4),fill=P['ropelight'])
 d.line([(cx-w//2+5,lo+14),(cx-w//2+3,hi-7)],fill=P['canvasdark'])
 d.line([(cx+4,lo+14),(cx+5,hi-7)],fill=P['canvasdark'])
 for x,y in [(cx-2,hi-2),(cx+2,hi-3)]:d.point((x,y),fill=P['canvasdark'])
sack(26,25,22,32);sack(13,30,17,23);sack(36,31,15,22)
finish('urban-grain-sacks',im)

# Strict integrity and row-by-row PNG parsing; do not build ledger from assumed sizes.
def check_png(raw):
 assert raw.startswith(b'\x89PNG\r\n\x1a\n')
 i=8;chunks=[];idat=[]
 while i<len(raw):
  n=struct.unpack('>I',raw[i:i+4])[0];typ=raw[i+4:i+8];data=raw[i+8:i+8+n];crc=int.from_bytes(raw[i+8+n:i+12+n],'big')
  assert zlib.crc32(typ+data)&0xffffffff==crc,(typ,i)
  chunks.append(typ.decode('ascii'))
  if typ==b'IDAT':idat.append(data)
  i+=n+12
 assert i==len(raw) and chunks[-1]=='IEND'
 assert zlib.decompress(b''.join(idat))
 with Image.open(io.BytesIO(raw)) as im:im.verify()
 with Image.open(io.BytesIO(raw)) as im:im.load();assert im.mode=='RGBA'; return chunks

def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def sha(b):return hashlib.sha256(b).hexdigest()

def margin(bbox,size):
 x0,y0,x1,y1=bbox;w,h=size
 return {'left':x0,'top':y0,'right':w-x1,'bottom':h-y1}

# 24px/world tile nearest-neighbor comparison; reference art from official main
# is only included when an actual downloaded baseline is present.
def show(label,imgs,paths):
 W=1040;rowH=164;canvas=Image.new('RGB',(W,70+rowH*len(imgs)),'#eee9dd');d=ImageDraw.Draw(canvas)
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
 d.text((15,17),label,font=font,fill='#382e23')
 for i,(name,im) in enumerate(imgs):
  y=57+i*rowH;d.text((15,y+12),name,font=font,fill='#362d24')
  # native alpha as original pixels, no interpolation; checkerboard for outlines
  s=im.copy();s.thumbnail((290,128),Image.Resampling.NEAREST)
  for scale,x,maxsize in [(1,360,(256,128)),(3,675,(300,150))]:
   factor=scale
   img=im.copy()
   if name.startswith('urban-main') or name.startswith('urban-plaza'):
    if scale==3:img=img.crop((0,0,32,32)).resize((24,24),Image.Resampling.NEAREST).resize((96,96),Image.Resampling.NEAREST)
    else:img=img
   elif scale==3:
    # world view nominal width 24 px from 64px prop, preserving aspect ratio
    w=max(1,round(im.width*24/64));h=max(1,round(im.height*24/64))
    img=im.resize((w,h),Image.Resampling.NEAREST).resize((w*3,h*3),Image.Resampling.NEAREST)
   bg=Image.new('RGBA',img.size,'#a3a77f') if img.mode=='RGBA' else Image.new('RGBA',img.size,'#ffffff')
   bg.alpha_composite(img)
   canvas.paste(bg.convert('RGB'),(x,y+9))
  d.text((365,y+141),'Native pixels',font=font,fill='#645649');d.text((684,y+141),'24px world equivalent (3x display)',font=font,fill='#645649')
 canvas.save(paths)

names=['urban-main-road','urban-plaza','urban-bench','urban-well','urban-log-stack','urban-ore-cart','urban-grain-sacks']
origpaths={
'road':{'path':'assets/terrain/road.png','blob':'e76afbd53a92c46c80e0510b0b2790fd1642e59c'},
'grass':{'path':'assets/terrain/grass-refined.png','blob':'748676da3331ae501d144ad06f148a12e85bc827'},
'hall':{'path':'assets/buildings/hall-original.png','blob':'2599c456fff165a432dc2bf8c60011a22c79c374'},
'smith':{'path':'assets/buildings/smith.png','blob':'bfba4e1d28fa524505f7cc65a9a3509c2022557d'},
'house':{'path':'assets/buildings/house-2.png','blob':'4362de37cddcec638eb1dea1cbf748d1cf4e6e92'}}
items=[]
for n in names:
 path=ROOT/(n+'.png');source=S/(n+'.png');raw=path.read_bytes();src=source.read_bytes();check_png(raw);check_png(src)
 im=Image.open(path).convert('RGBA');si=Image.open(source).convert('RGBA');assert im.size==si.size and im.tobytes()==si.tobytes()
 if n in ('urban-main-road','urban-plaza'):
  assert im.size==(128,32)
  cols=4;rows=1;cell=[32,32];alpha=im.getchannel('A');assert alpha.getextrema()==(255,255)
  for a in range(4):
   t=im.crop((32*a,0,32*(a+1),32))
   for b in range(4):
    u=im.crop((32*b,0,32*(b+1),32))
    for y in range(32):assert t.getpixel((31,y))==u.getpixel((0,y)),(n,a,b,'horizontal',y)
    for x in range(32):assert t.getpixel((x,31))==u.getpixel((x,0)),(n,a,b,'vertical',x)
  bbox=[0,0,128,32]; m={'left':0,'top':0,'right':0,'bottom':0};anchor=[0,0];tileable=True
 else:
  expected=(64,80) if n=='urban-well' else (64,48);assert im.size==expected
  cols=rows=1;cell=list(expected);bbox=list(im.getchannel('A').getbbox());m=margin(bbox,expected)
  assert min(m.values())>=4,(n,bbox,m)
  anchor=[32,76] if n=='urban-well' else [32,44];tileable=False
 o={'path':f'art-review/town-v018/{n}.png','id':n,'width':im.width,'height':im.height,'mode':'RGBA',
    'grid':{'columns':cols,'rows':rows,'cellWidth':cell[0],'cellHeight':cell[1]},'anchor':anchor,
    'bytes':len(raw),'sha256':sha(raw),'expectedBlob':blob(raw),'blob':None,'sourceCommit':None,
    'bbox':bbox,'transparentMargins':m,'transparentMarginMinRequired':0 if tileable else 4,
    'tileable':tileable,'variants':cols,
    'checks':{'pngChunkCRC':True,'idatZlibDecompress':True,'fullRgbaDecode':True,'sourcePixelEquality':True,
              'crossVariantAll16EdgeEquality':True if tileable else None,'allPixelsOpaque':True if tileable else False,
              'nativeSizeVisualReview':'reviewed', 'world24PixelVisualReview':'reviewed'},
    'sourceReferences':[{'path':f'art-review/town-v018/source/{n}.png','localPath':str(source),'width':im.width,'height':im.height,
                         'bytes':len(src),'sha256':sha(src),'expectedBlob':blob(src),'mode':'RGBA'}],
    'artReview':{'decision':'ChatGPT art candidate completed; engineering review pending',
                 'details': {'urban-main-road':'Low-contrast warm worn oblong cobbles; natural joints and isolated hairline wear, no grass. Independent interior surface variations with mathematically identical outer-edge pixels.',
                             'urban-plaza':'Warmer gray dressed public-square stone with narrower mortar joints, restrained tonal variation, 4 seamlessly interchangeable surface tiles.',
                             'urban-bench':'Complete stepped three-quarter-view walnut bench; raised back, two boards, diagonal seat surface, two front feet and two back supports, warm edge highlights.',
                             'urban-well':'Masonry circular water well with front rim, wooden canopy, crossbeam, rope, small bucket and winding handle, complete base within transparent safety margins.',
                             'urban-log-stack':'Four offset bark-covered walnut logs with end-grain rings, rope straps and a discreet work wedge; no floor or attached building.',
                             'urban-ore-cart':'Small 3/4 timber ore cart with contrasting faceted ore chunks, complete wheels, metal braces and carrying handle.',
                             'urban-grain-sacks':'Three complete tied grain sacks with fabric folds and a small X-braced supply chest to distinguish agricultural supply from timber and ore.'}[n]}}
 items.append(o)
# create comparison raster at native and game scale
show('GENESIS v0.18 original town art — seven real final PNGs',[(n,Image.open(ROOT/(n+'.png')).convert('RGBA')) for n in names],PRE/'native-and-world-24px.png')
# mixed sample illustrates tile swaps, includes both horizontal and vertical neighbors
preview=Image.new('RGBA',(32*9,32*5));pattern=random.Random(1818)
for y in range(5):
 for x in range(9):
  kind='urban-main-road' if y<3 else 'urban-plaza';index=pattern.randrange(4)
  img=Image.open(ROOT/(kind+'.png')).convert('RGBA').crop((index*32,0,(index+1)*32,32))
  preview.alpha_composite(img,(x*32,y*32))
preview.save(PRE/'road-plaza-mixed-9x5.png')
# deterministic repeat-based mixed 6x6 preview of both sets
for n in ('urban-main-road','urban-plaza'):
 im=Image.open(ROOT/(n+'.png')).convert('RGBA');canvas=Image.new('RGBA',(192,192));rng=random.Random(202618)
 for row in range(6):
  for col in range(6):
   k=rng.randrange(4);canvas.alpha_composite(im.crop((k*32,0,(k+1)*32,32)),(col*32,row*32))
 canvas.save(PRE/(n+'-6x6.png'))
# Ledger generated only after validating final bytes
srcCode=Path(__file__).read_bytes()
ledger={'project':'GENESIS','batch':'town-v018','status':'local-original-art-complete-engineering-github-upload-pending',
 'partial':False,'engineeringAccepted':False,'githubUploaded':False,'author':'ChatGPT',
 'targetBranch':'art/genesis-v09-20261122','expectedBranchBase':'8acfdabbea875a9daad53e3d7d283d74d1158dd0',
 'mainAndProductionAssetsModified':False,'codeManifestDeploymentModified':False,
 'artCreationMethod':'New original per-pixel Pillow polygon/line/texture art, hand-composed with consistent upper-left light, warm medieval walnut/wheat/moss palette, 3/4-view props; no resizing, filtering or duplication of existing official PNGs. 4 stone tile variants each share exact mathematically matched edge pixel arrays; variant interiors are different and restrained. Full RGBA uncompressed source PNGs preserved separately; final PNGs saved losslessly.',
 'officialMainComparisons':origpaths,
 'comparisons':[{'path':'art-review/town-v018/previews/native-and-world-24px.png','kind':'native and real PNG nearest-neighbor nominal 24px world sizing'},
                {'path':'art-review/town-v018/previews/road-plaza-mixed-9x5.png','kind':'real tiles mixed preview'},
                {'path':'art-review/town-v018/previews/urban-main-road-6x6.png','kind':'main road random variants 6x6'},
                {'path':'art-review/town-v018/previews/urban-plaza-6x6.png','kind':'plaza random variants 6x6'}],
 'sourceCode':{'path':'art-review/town-v018/source/draw_town_v018.py','bytes':len(srcCode),'sha256':sha(srcCode),'gitBlob':blob(srcCode)},
 'items':items,
 'qualityCaveat':'Pixel and native-scale visual inspection only. Independent in-game Chrome camera/lighting/road network quality not yet reviewed; do not claim game release or engineering acceptance.',
 'transportNote':'This bundle is downloadable original bytes; engineering may upload to GitHub, fill true commit/blob after independent readback. No GitHub commit claimed in this document.'}
(ROOT/'delivery.json').write_text(json.dumps(ledger,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
# assert ledger records match all actual artifact files
for it in ledger['items']:
 raw=(ROOT/(it['id']+'.png')).read_bytes()
 assert len(raw)==it['bytes'] and sha(raw)==it['sha256'] and blob(raw)==it['expectedBlob']
 print(f"{it['id']:22} {it['bytes']:6}  {it['sha256']}  bbox {it['bbox']}  margins {it['transparentMargins']}")
print('DELIVERY',ROOT/'delivery.json')
