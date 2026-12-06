from pathlib import Path
from PIL import Image
import hashlib,json,io,struct,zlib
root=Path('/mnt/data/genesis-polish-v021/houses/revision-05')
refs=json.loads((root/'process-results.json').read_text())
expected={
 'house-2-east':(2387904,'a8ece4984257f7b6fc28908f285b35b954cf58c98242e05317ecbf12ef8de8ed','bcab6e8e1601723332a342e27e7d6b75fdfe6190'),
 'house-3-east':(1966888,'fa959d9de07490127dcd1a7ff71807d758a0e4817c00466183c14c5f9a3f3744','d34ec4ddd874426969ab357ae46b12d249aa901e')}
def hashes(b):return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'gitBlob':hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()}
def crc_verify(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';offset=8
 while offset<len(b):
  l=struct.unpack_from('>I',b,offset)[0];typ=b[offset+4:offset+8];dat=b[offset+8:offset+8+l];crc=struct.unpack_from('>I',b,offset+8+l)[0]
  assert zlib.crc32(typ+dat)&0xffffffff==crc,typ
  offset+=l+12
  if typ==b'IEND':break
 assert offset==len(b)
records=[]
for r in refs:
 name=r['id'];file=root/'source'/f'{name}-prepared-highres-rgba.png';b=file.read_bytes();sig=hashes(b)
 assert (sig['bytes'],sig['sha256'],sig['gitBlob'])==expected[name],sig
 crc_verify(b);prepared=Image.open(io.BytesIO(b));prepared.load();assert prepared.mode=='RGBA'
 crop=prepared.crop(tuple(r['cropBBoxHighres']))
 w,h=crop.size;scale=r['scale'];nw=round(w*scale);nh=round(h*scale)
 assert nw<=86 and nh<=86
 small=crop.resize((nw,nh),Image.Resampling.NEAREST)
 out=Image.new('RGBA',(96,96));px=(96-nw)//2;py=96-5-nh
 out.paste(small,(px,py),small)
 # paste directly instead of mask: preserve alpha exact
 out=Image.new('RGBA',(96,96));out.paste(small,(px,py))
 box=out.getchannel('A').getbbox();margins=[box[0],box[1],96-box[2],96-box[3]]
 assert min(margins)>=4,(name,box,margins)
 assert out.getpixel((0,0))[3]==0
 stem=f'{name}-nearest'
 png=root/f'{stem}.png';source=root/'source'/f'{stem}-native-rgba.png'
 out.save(png,optimize=True);source.write_bytes(png.read_bytes())
 for f in [png,source]:crc_verify(f.read_bytes());x=Image.open(f);x.load();assert x.size==(96,96) and x.mode=='RGBA' and x.tobytes()==out.tobytes()
 preview=root/f'{stem}-preview-4x.png';out.resize((384,384),Image.Resampling.NEAREST).save(preview)
 world=root/f'{stem}-world-preview.png';out.resize((48 if name=='house-2-east' else 72,)*2,Image.Resampling.NEAREST).resize((384,384),Image.Resampling.NEAREST).save(world)
 lanc=Image.open(root/(name+'.png')).convert('RGBA')
 comparison=Image.new('RGBA',(768,384))
 comparison.paste(lanc.resize((384,384),Image.Resampling.NEAREST),(0,0))
 comparison.paste(out.resize((384,384),Image.Resampling.NEAREST),(384,0))
 comparison.save(root/f'{stem}-vs-lanczos.png')
 records.append({'id':stem,'path':str(png),'nativeSource':str(source),'preparedSource':str(file),'referenceLANCZOS':str(root/(name+'.png')),'imageMode':'RGBA','width':96,'height':96,'anchor':[48,96],'bbox':list(box),'margins':margins,'png':hashes(png.read_bytes()),'nativeSourceSignature':hashes(source.read_bytes()),'preparedSignature':sig,'processing':{'cropBBox':r['cropBBoxHighres'],'scale':scale,'finalXY':[px,py],'resample':'Pillow.Image.Resampling.NEAREST','sourceRGBA':True,'originalLANCZOSUnchanged':True},'status':'CANDIDATE_ONLY_NOT_CHROME_ACCEPTED'})
(root/'nearest-review.json').write_text(json.dumps({'version':'v021-revision05-nearest-review','items':records},indent=2),encoding='utf-8')
print(json.dumps(records,indent=2))
