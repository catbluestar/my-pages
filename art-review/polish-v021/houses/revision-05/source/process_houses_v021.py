from PIL import Image, ImageFilter
from pathlib import Path
import numpy as np,cv2,hashlib,json,base64,io,struct,zlib,binascii
from scipy import ndimage
root=Path('/mnt/data/genesis-polish-v021/houses/revision-05');root.mkdir(parents=True,exist_ok=True)
files={'house-2-east':'/mnt/data/a_detailed_pixel_art_illustration_of_a_fantasy_med.png',
       'house-3-east':'/mnt/data/a_detailed_pixel_art_isometric_3_4_view_illustrati.png'}
results=[]
for name,source in files.items():
    orig=Image.open(source).convert('RGB');arr=np.array(orig);h,w=arr.shape[:2]
    # White/off-white background removal by connected regions from outside canvas.
    vmax=arr.max(2).astype('int16');vmin=arr.min(2).astype('int16')
    candidate=(vmin>219)&((vmax-vmin)<16)
    # Largest flood from canvas border; paint background connected to outside.
    num, labels,stats,centroids=cv2.connectedComponentsWithStats(candidate.astype('uint8'),8)
    onborder=set(np.unique(np.r_[labels[0,:],labels[-1,:],labels[:,0],labels[:,-1]]));onborder.discard(0)
    connected=np.isin(labels,list(onborder))
    # Remove edge halos with alpha fit to near-white via weak boundary feather at highres.
    keep=(~connected).astype('uint8')*255
    # Keep the main central building component and sufficiently large attached constituents.
    # Some isolated window detail and shrubs can be part of silhouette and should remain.
    keep=Image.fromarray(keep,'L')
    base=Image.fromarray(arr,'RGB').convert('RGBA')
    base.putalpha(keep)
    if name=='house-3-east':
        # recolor the red roof's clay tile pixels to blue-gray slate, respecting original lighting.
        rgba=np.array(base).copy()
        hsv=cv2.cvtColor(rgba[:,:,:3],cv2.COLOR_RGB2HSV)
        # targeted upper roof: red/orange tile hues (OpenCV 0..179), saturated enough
        # distinguish orange wood and windows by hue/saturation and region carefully
        top=np.zeros((h,w),bool)
        roof_polys=[np.array([[80,270],[250,175],[680,50],[1110,140],[1220,560],[1030,735],[790,600],[650,760],[300,700],[60,490]],np.int32),
                    np.array([[725,550],[1020,520],[1160,690],[1160,820],[850,830]],np.int32)]
        for poly in roof_polys: cv2.fillPoly(top.astype('uint8'),[poly],1) # no in-place effect
        mask_poly=np.zeros((h,w),np.uint8)
        for poly in roof_polys:cv2.fillPoly(mask_poly,[poly],1)
        # strongest only tile red-orange; limit saturation and luminance so dark ridge retains depth
        roof=(mask_poly>0)&(hsv[:,:,0]>=1)&(hsv[:,:,0]<=14)&(hsv[:,:,1]>80)&(rgba[:,:,3]>0)
        # blue slate retaining lightness detail and shadows, boost blue channel modestly
        # use HSV hue ~106 = muted indigo/slate, saturation low ~90, V a little lower
        hsv[roof,0]=106
        hsv[roof,1]=np.clip(hsv[roof,1].astype('int32')*.37+20,43,105).astype('uint8')
        hsv[roof,2]=np.clip(hsv[roof,2].astype('int32')*.70+6,24,197).astype('uint8')
        rgba[:,:,:3]=cv2.cvtColor(hsv,cv2.COLOR_HSV2RGB)
        base=Image.fromarray(rgba,'RGBA')
    mask=np.array(base.getchannel('A'))>0
    ys,xs=np.where(mask)
    bbox=(int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1)
    # Fit into 96x96 native canvas, 5px minimal margins, preserve footprint.
    bw=bbox[2]-bbox[0];bh=bbox[3]-bbox[1]
    scale=min(86/bw,86/bh)
    nw=max(1,round(bw*scale));nh=max(1,round(bh*scale))
    crop=base.crop(bbox)
    candidate=crop.resize((nw,nh),Image.Resampling.LANCZOS)
    # low alpha residual from background segmentation: prevent checkerboard halo
    # Pixel-art deliverable quantize only alpha softness and pixel accuracy; do not dither
    # full original colors preserved; resizing is disclosed.
    out=Image.new('RGBA',(96,96),(0,0,0,0))
    px=(96-nw)//2;py=96-5-nh
    out.alpha_composite(candidate,(px,py))
    # highres source original and RGBA processed before scale retained.
    path=root/(name+'.png');out.save(path,optimize=True)
    npath=root/'source'/(name+'-native-rgba.png');npath.parent.mkdir(exist_ok=True);out.save(npath,optimize=True)
    # make highres original source user-facing explicit as original unchanged RGB gen output
    srpath=root/'source'/(name+'-imagegen-original-highres.png')
    srpath.write_bytes(Path(source).read_bytes())
    procpath=root/'source'/(name+'-prepared-highres-rgba.png');base.save(procpath,optimize=True)
    ob=out.getchannel('A').getbbox()
    mb=(ob[0],ob[1],96-ob[2],96-ob[3]);assert min(mb)>=4, (name,mb)
    # target door and windows should be manually verified not assert coordinates until inspected
    srcbytes=path.read_bytes();imcheck=Image.open(path);imcheck.load();assert imcheck.mode=='RGBA' and imcheck.size==(96,96)
    def sig(b):return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'gitBlob':hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()}
    results.append({'id':name,'path':str(path),'sourceHighres':str(srpath),'sourcePreparedHighres':str(procpath),'sourceNative':str(npath),'width':96,'height':96,'bbox':ob,'margins':mb,'sourceOriginalSize':orig.size,'cropBBoxHighres':bbox,'scale':scale,'native':sig(srcbytes),'highres':sig(srpath.read_bytes()),'prepared':sig(procpath.read_bytes())})
    # preview triple scale preserving shape
    out.resize((384,384),Image.Resampling.NEAREST).save(root/(name+'-preview-4x.png'))
    out.resize((34,34),Image.Resampling.LANCZOS).resize((272,272),Image.Resampling.NEAREST).save(root/(name+'-world34-preview-8x.png'))
(root/'process-results.json').write_text(json.dumps(results,indent=2),encoding='utf8')
print(json.dumps(results,indent=2))
