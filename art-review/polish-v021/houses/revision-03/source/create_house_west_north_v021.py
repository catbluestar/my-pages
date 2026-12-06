from PIL import Image, ImageDraw, ImageOps
from pathlib import Path
import hashlib, json, zlib, struct, io
root=Path('/mnt/data/genesis-polish-v021/houses/revision-03');(root/'source').mkdir(parents=True,exist_ok=True);(root/'previews').mkdir(exist_ok=True)
sources={
'west':'/mnt/data/a_detailed_pixel_art_isometric_game_asset_of_a_cot.png',
'north':'/mnt/data/a_detailed_pixel_art_isometric_3_4_view_of_a_thatc.png'}

def crc_chunks(dat):
 assert dat[:8]==b'\x89PNG\r\n\x1a\n'
 o=8; num=0; ids=[]
 while o < len(dat):
  size=struct.unpack('>I',dat[o:o+4])[0];tag=dat[o+4:o+8];chunk=dat[o+8:o+8+size];crc=struct.unpack('>I',dat[o+8+size:o+12+size])[0]
  assert zlib.crc32(tag+chunk)&0xffffffff==crc,(tag,num)
  num+=1;ids.append(tag.decode('ascii'));o+=12+size
 assert o==len(dat) and ids[-1]=='IEND';return num

def sha(dat):return hashlib.sha256(dat).hexdigest()
def gitblob(dat):return hashlib.sha1(b'blob '+str(len(dat)).encode()+b'\0'+dat).hexdigest()
items=[]
for name,path in sources.items():
 src=Image.open(path).convert('RGBA')
 alpha=src.getchannel('A');bbox=alpha.point(lambda v:255 if v>=16 else 0).getbbox()
 cropped=src.crop(bbox)
 scale=min(84/cropped.width,84/cropped.height)
 size=(round(cropped.width*scale),round(cropped.height*scale))
 reduced=cropped.resize(size,Image.Resampling.LANCZOS)
 # Full-coverage alpha smoothing with preservation of hard pixel perimeter.
 canvas=Image.new('RGBA',(96,96),(0,0,0,0))
 left=(96-size[0])//2
 top=92-size[1]
 canvas.paste(reduced,(left,top),reduced)
 # Fix premultiplied alpha issue: paste with mask would square alpha. Use alpha_composite instead.
 canvas=Image.new('RGBA',(96,96),(0,0,0,0))
 canvas.alpha_composite(reduced,(left,top))
 filename=f'house-1-{name}-imagegen.png';out=root/filename;canvas.save(out,compress_level=9)
 src_dest=root/'source'/f'house-1-{name}-imagegen-original-highres.png'
 src_dest.write_bytes(Path(path).read_bytes())
 native=root/'source'/f'house-1-{name}-native-rgba.png';native.write_bytes(out.read_bytes())
 pic=Image.open(out);assert pic.mode=='RGBA' and pic.size==(96,96)
 box=pic.getchannel('A').getbbox();margin=[box[0],box[1],96-box[2],96-box[3]];assert min(margin)>=4
 raw=out.read_bytes();source=src_dest.read_bytes(); assert crc_chunks(raw)>=3
 rebuilt=Image.open(io.BytesIO(raw));rebuilt.load();assert rebuilt.tobytes()==pic.tobytes()
 original=Image.open(src_dest);original.load()
 info={'id':f'house-1-{name}-imagegen','path':f'art-review/polish-v021/houses/revision-03/{filename}',
       'originalSourcePath':f'art-review/polish-v021/houses/revision-03/source/{src_dest.name}',
       'nativeSourcePath':f'art-review/polish-v021/houses/revision-03/source/{native.name}',
       'width':96,'height':96,'mode':'RGBA','anchor':[48,96],'orientation':name,
       'entryOffset':[(-1 if name=='west' else 0),(-1 if name=='north' else 0)],
       'bytes':len(raw),'sha256':sha(raw),'gitBlob':gitblob(raw),'alphaBBoxExclusive':list(box),'transparentMargins':margin,
       'originalHighres':{'width':original.width,'height':original.height,'bytes':len(source),'sha256':sha(source),'gitBlob':gitblob(source),'mode':original.mode},
       'nativeSource':{'bytes':len(raw),'sha256':sha(raw),'gitBlob':gitblob(raw),'pixelIdentical':True},
       'productionMethod':'ImageGen image synthesis based on approved v1 look, then native 96×96 LANCZOS postprocessing from unmodified full-resolution original. No generic Pillow polygon geometry used. Source retained unchanged.',
       'sourceCropBBoxExclusive':list(bbox),'cropToNativeSize':list(size),'cropPasteOrigin':[left,top],
       'artReview':{'status':'SELF_REVIEW_PENDING','engineeringAccepted':False,'notes':'Warm thatch, thick rounded roof log, visible timber joins, shutters, textured stone footing. 33.6 world display loses some microtexture; requires Chrome quality review.'}}
 if name=='west':
  info['doorPoint']=[24,70];info['doorStepPoint']=[23,84];info['visibleDoor']=True
  info['windowPoints']=[[68,66],[31,36]]
  info['chimneyMouthPoint']=[66,10]
 else:
  info['doorPoint']=None;info['doorStepPoint']=None;info['visibleDoor']=False;info['northDoorOccluded']=True
  info['northEntranceVisual']='Back-facing wall currently shows shuttered windows, not a verifiable north door or step. The north entry is logically requested at (0,-1) but physically not shown; candidate should NOT be accepted for directional door until door/route visibility is resolved.'
  info['windowPoints']=[[32,69],[64,70],[48,50]]
  info['chimneyMouthPoint']=[64,10]
 items.append(info)
 # displays, nearest for pixel fidelity
 canvas.resize((384,384),Image.Resampling.NEAREST).save(root/'previews'/f'house-1-{name}-native4x.png')
 canvas.resize((34,34),Image.Resampling.LANCZOS).save(root/'previews'/f'house-1-{name}-world34.png')
 print(name,len(raw),sha(raw),gitblob(raw),box,margin,'source',len(source),sha(source))

v1=Image.open('/mnt/data/house_east_v021_scaletest.png')
review={'schema':'GENESIS house-1 v0.21 directional candidate revision-03','status':'SELF_REVIEW_PENDING','qualityAccepted':False,'engineeringAccepted':False,
 'baseRef':'art/genesis-v09-20261122','southReference':{'path':'assets/buildings/house-1.png','gitBlob':'55ca026d28915f750b698df72f1e0bfa149daff8'},
 'approvedEastReference':{'path':'art-review/polish-v021/houses/revision-02/house-1-east-imagegen-v1.png','bytes':17836,'sha256':'6e6def904dfcb0d8f2641a1a326d3ce858212e10545166d086cc57dbd68e69d7','anchor':[48,96],'doorPoint':[68,74],'doorStepPointApprox':[73,83],'entryOffset':[1,0],
 'chimneyMouthPointApprox':[27,10], 'windowPointsApprox':[{'position':[31,65],'type':'illuminated shuttered side window'},{'position':[64,44],'type':'small upper gable window, appears dark at 96px'}],
 'review':'Visually reviewed actual highres source 1263×1246, native 96×96 and 34×34 display and contrasted with accepted original south thatch cottage. Roof thickness, timber beam joins, warm stone base and light direction retain same family; 96px loses individual straw microstrokes but overall silhouette survives. East-facing door clearly occupies right gable; no broken door, missing roof, truncated frame or truncated step found. Engine has pre-approved v1 style and shape; not yet in-game enabled.'},
 'sourceLineage':{'highResSource':'art-review/polish-v021/houses/revision-02/source/house-1-east-imagegen-v1-original-highres.png','nativePNG':'art-review/polish-v021/houses/revision-02/house-1-east-imagegen-v1.png'},
 'candidates':items,'newMainChanges':False,'existingCandidateOverwritten':False,
 'criticalNote':'North image intentionally does not assert a false visible doorPoint. North entrance currently roof/structure-occluded and must be resolved prior to engineering quality acceptance; do not treat logical entryOffset as pixel door location.'}
(root/'delivery.json').write_text(json.dumps(review,indent=2,ensure_ascii=False)+'\n')
print('DONE')