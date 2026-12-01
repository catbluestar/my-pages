from PIL import Image, ImageDraw
import math, random, hashlib, json
from pathlib import Path
ROOT=Path('/mnt/data/quality-v015'); ROOT.mkdir(parents=True,exist_ok=True)
SRC=ROOT/'source'; SRC.mkdir(exist_ok=True)

def art_bakery():
    im=Image.new('RGBA',(256,256),(0,0,0,0));d=ImageDraw.Draw(im)
    ink='#312923';deep='#40332b';walnut='#62422e';wood='#8b5734';honey='#bf7e3d';lit='#f5c070';sun='#f7d99c';stone='#a99978';shadow='#786d59'
    # rear chimney physically inset from roof on north east
    d.polygon([(190,46),(211,46),(215,125),(188,126)],fill=ink)
    d.polygon([(194,51),(208,51),(211,116),(193,116)],fill='#9f8b70')
    for yy in [65,78,91,104,115]:
        d.line((194,yy,209,yy),fill='#655e53',width=2)
        d.line((202,yy,201,yy+8),fill='#716354',width=2)
    d.rectangle((188,43,214,54),fill=ink);d.rectangle((191,46,211,50),fill='#b5a083')
    d.rectangle((193,41,211,45),fill='#725f4f');d.line((195,45,210,45),fill='#e9ca92',width=2)
    # building body side polygon
    d.polygon([(26,133),(117,81),(219,119),(226,215),(219,227),(32,229),(23,216)],fill=ink)
    d.polygon([(34,140),(111,104),(113,222),(35,221)],fill='#a99572')
    d.polygon([(113,103),(215,127),(217,218),(113,225)],fill='#b5a181')
    # rendered stone courses back and side, controlling irregular material transitions
    rng=random.Random(112)
    for yy in range(145,221,13):
        x=34
        while x<217:
            n=rng.randint(15,28); x2=min(x+n,218)
            color=rng.choice(['#b9ae93','#b2a184','#a69b80','#c5b69a','#ab997b'])
            if x<110: color=rng.choice(['#b2a181','#c0b094','#aa9878'])
            d.rectangle((x+1,yy+1,x2-2,yy+10),fill=color)
            d.line((x+2,yy+2,x2-4,yy+2),fill='#d5c4a3',width=1)
            d.line((x+1,yy+9,x2-2,yy+9),fill='#807664',width=1)
            x=x2+1
    # vertical timber studs and stone base
    for x in (34,110,212):
        d.rectangle((x-3,135,x+4,224),fill=ink)
        d.rectangle((x-1,139,x+1,222),fill=wood)
        d.line((x+2,142,x+2,218),fill='#c18c53',width=1)
    d.rectangle((30,211,218,228),fill=ink)
    d.rectangle((33,213,215,220),fill='#90816a')
    for xx in range(35,211,21):d.line((xx,213,xx-3,221),fill='#5d5345',width=2)
    d.line((34,224,214,224),fill='#574b3c',width=3)
    # diagonal timber braces on visible side
    d.line((36,174,108,129),fill=ink,width=10);d.line((36,171,108,127),fill=wood,width=5)
    d.line((34,186,107,225),fill=ink,width=8);d.line((35,183,107,221),fill='#b3743d',width=4)
    d.line((114,139,210,173),fill=ink,width=10);d.line((116,138,208,172),fill=wood,width=5)
    d.line((117,221,209,161),fill=ink,width=8);d.line((117,218,207,160),fill='#a86e3d',width=5)
    # gable upper face: shaded triangular plaster and cross-timber
    d.polygon([(29,125),(106,56),(186,124),(182,152),(105,118),(32,160)],fill=ink)
    d.polygon([(39,129),(106,70),(176,128),(105,110)],fill='#e2c69a')
    d.line((52,123,106,78,164,128),fill='#745035',width=8, joint='curve')
    d.line((57,120,106,82,160,127),fill='#b78145',width=4, joint='curve')
    d.line((105,76,105,125),fill='#553d2a',width=7)
    d.line((72,116,141,116),fill=ink,width=7);d.line((74,114,139,114),fill='#b58249',width=3)
    # attic window within gable
    d.rectangle((89,90,120,116),fill=ink)
    d.rectangle((93,94,116,109),fill='#48352a')
    d.rectangle((96,96,102,106),fill='#b6935e');d.rectangle((107,96,113,106),fill='#d2a66a')
    d.line((105,94,105,111),fill=ink,width=3)
    d.line((92,111,119,111),fill=wood,width=5)
    d.line((93,110,116,110),fill='#ebbb68',width=2)
    # chimney exhaust outlet and warm lamp at frontal facade
    # roof broad left and right fields; dark drop eave edges
    left=[(15,137),(43,101),(93,57),(108,50),(125,54),(130,80),(111,105),(40,157),(18,156)]
    right=[(107,50),(127,55),(211,95),(239,141),(222,157),(116,107),(109,85)]
    d.polygon(left,fill=ink);d.polygon([(20,136),(47,102),(95,61),(109,56),(124,62),(122,82),(107,104),(38,151),(22,150)],fill='#a64e2a')
    d.polygon(right,fill=ink);d.polygon([(115,57),(127,61),(208,101),(232,141),(220,149),(119,103),(116,85)],fill='#bc632c')
    # roof tile courses carefully clipped with mask, directional layering
    roofmask=Image.new('1',im.size);md=ImageDraw.Draw(roofmask)
    md.polygon([(20,136),(47,102),(95,61),(109,56),(124,62),(122,82),(107,104),(38,151),(22,150)],fill=1)
    md.polygon([(115,57),(127,61),(208,101),(232,141),(220,149),(119,103),(116,85)],fill=1)
    overlay=Image.new('RGBA',im.size,(0,0,0,0));t=ImageDraw.Draw(overlay)
    # courses are slanted to roof face, irregular but not random dust
    for yy in range(67,160,11):
        for xx in range(9,245,17):
            shift=((yy//11)%2)*8
            x=xx+shift
            t.line((x-9,yy+4,x+10,yy+4),fill='#6b3525',width=3)
            t.line((x-9,yy+1,x+10,yy+1),fill='#d88945',width=2)
            t.line((x-8,yy-2,x-5,yy+3),fill='#8c3f25',width=2)
            t.line((x-5,yy-2,x+3,yy-2),fill='#e7a75c',width=2)
    clipped=Image.new('RGBA', im.size,(0,0,0,0))
    clipped.paste(overlay,(0,0),roofmask)
    im.alpha_composite(clipped)
    d=ImageDraw.Draw(im)
    # dimensional ridge and eaves unify silhouette
    d.line([(19,146),(37,150),(111,99),(124,79)],fill=ink,width=8,joint='curve')
    d.line([(21,143),(38,147),(110,95),(122,78)],fill='#d17c39',width=4,joint='curve')
    d.line([(117,84),(221,152),(237,143)],fill=ink,width=8,joint='curve')
    d.line([(119,79),(221,147),(235,139)],fill='#ec9e52',width=4,joint='curve')
    d.line([(106,51),(127,55),(135,62)],fill=ink,width=10)
    d.line([(106,47),(126,53),(134,60)],fill='#e9a04b',width=5)
    # side wall opening / bread display - right beneath awning on left
    d.rectangle((41,162,103,208),fill=ink)
    d.rectangle((45,165,98,204),fill='#513f2e')
    for yy in [177,190,202]:d.rectangle((46,yy,97,yy+3),fill='#a66b36')
    for x,y,scale in [(51,167,1),(67,167,1),(83,167,1),(53,182,1),(69,182,1),(86,182,1)]:
        d.ellipse((x,y,x+12,y+8),fill='#eec06a',outline='#784523',width=2)
        d.line((x+4,y+1,x+7,y+1),fill='#fff0ad',width=1)
    # canopy on wooden beam, alternating cream wheat and ochre fabric
    d.polygon([(32,145),(105,139),(113,159),(34,165)],fill=ink)
    for i in range(7):
        x=36+i*10; col='#f4cf87' if i%2==0 else '#bf672d'
        d.polygon([(x,147),(x+8,146),(x+11,160),(x+2,160)],fill=col)
        d.line((x+1,148,x+8,147),fill='#ffe0a0' if i%2==0 else '#e9944a',width=1)
    d.line((34,163,111,158),fill='#6a452c',width=3)
    d.line((36,166,36,212),fill=ink,width=6);d.line((39,167,39,207),fill='#a76e3b',width=3)
    # front shop doorway prominently anchored just right of center
    d.rounded_rectangle((134,161,188,230),radius=18,fill=ink)
    d.rounded_rectangle((139,165,183,227),radius=14,fill='#705038')
    d.rounded_rectangle((144,169,178,226),radius=11,fill='#352c27')
    d.rectangle((148,189,178,225),fill='#684932')
    d.line((150,193,150,222),fill='#bf8450',width=3)
    d.line((161,191,161,222),fill='#2d2623',width=3)
    d.line((174,191,174,223),fill='#b77b43',width=2)
    d.line((144,184,178,184),fill='#b58049',width=3)
    d.ellipse((171,204,176,209),fill='#e8c27a')
    d.line((132,231,191,231),fill=ink,width=4)
    d.line((138,228,184,228),fill='#e0b077',width=3)
    # right wall window and trim on frontage
    d.rectangle((193,171,210,196),fill=ink)
    d.rectangle((196,174,206,193),fill='#604b39')
    d.line((202,174,202,193),fill='#f1c885',width=2)
    d.line((197,182,208,182),fill='#dcb16c',width=2)
    d.rectangle((190,195,213,201),fill=ink);d.rectangle((192,195,211,198),fill='#a87542')
    # distinct chimney fire oven hood / brick apron on right
    d.rectangle((211,197,232,230),fill=ink);d.rectangle((214,199,228,226),fill='#856d56')
    d.line((214,204,228,204),fill='#d4af81',width=2)
    d.line((213,217,227,217),fill='#544638',width=2)
    d.rectangle((206,226,236,233),fill=ink);d.rectangle((210,226,233,229),fill='#bba47b')
    # minimal flour sacks wholly inside canvas
    d.ellipse((23,209,40,232),fill=ink)
    d.ellipse((25,211,39,230),fill='#ccb280')
    d.line((28,214,35,214),fill='#f5d6a1',width=2)
    d.rectangle((27,206,36,211),fill='#a88456')
    # visually complete modest hanging lamp, no glow outside silhouette
    d.line((188,149,188,162),fill=ink,width=3)
    d.polygon([(182,161),(193,161),(196,172),(180,172)],fill=ink)
    d.rectangle((184,163,192,170),fill='#e7b55c')
    d.rectangle((186,164,189,167),fill='#ffdfa3')
    d.line((180,172,196,172),fill='#513924',width=3)
    # bark shadow accents under eaves
    d.line((114,107,214,162),fill='#523727',width=4)
    d.line((37,157,110,109),fill='#4b3627',width=4)
    # ensure four margins remain >=8 px by pre-designed composition
    alpha=im.getchannel('A');print('bakery bbox',alpha.getbbox()); assert alpha.getbbox()[0]>=8 and alpha.getbbox()[1]>=8 and alpha.getbbox()[2]<=248 and alpha.getbbox()[3]<=248
    return im

def art_tree():
    im=Image.new('RGBA',(128,192),(0,0,0,0));d=ImageDraw.Draw(im)
    outline='#302d25';dark='#3b3c2c';bark='#65432b';mid='#875936';hi='#ac7842';shine='#d49c57'
    # roots/trunk, upper branches behind the crown
    d.polygon([(51,181),(58,165),(61,119),(57,106),(64,94),(73,106),(70,124),(77,157),(83,179),(90,184),(83,187),(70,183),(65,176),(58,185),(48,187),(40,185)],fill=outline)
    d.polygon([(48,182),(59,163),(62,117),(60,108),(65,103),(70,110),(68,133),(73,164),(83,183),(73,179),(65,169),(57,184),(47,184)],fill=bark)
    d.polygon([(61,110),(66,105),(67,168),(59,177)],fill=mid)
    for pts,color,w in [([(65,117),(60,104),(46,93),(37,75)],'#493729',7), ([(66,132),(80,107),(89,85),(99,78)],'#493729',7), ([(62,147),(49,124),(28,114)],'#493729',6), ([(73,147),(90,128),(99,112)],'#493729',6)]:
        d.line(pts,fill=color,width=w,joint='curve')
    for pts in [[(65,117),(60,104),(46,93),(37,75)],[(65,132),(79,107),(89,85),(99,78)],[(62,147),(49,124),(28,114)],[(73,147),(90,128),(99,112)]]:
        d.line(pts,fill='#966338',width=3,joint='curve')
    for pts in [[(61,135),(61,165)],[(70,150),(72,168)],[(53,179),(48,183)],[(75,178),(85,184)]]:
        d.line(pts,fill='#c18b4a',width=2)
    # layered foliage clusters with shaped contours + leaf patches, depth order rear -> front
    rng=random.Random(51790)
    clusters=[ # cx,cy,rx,ry, palette tier, seed 
      (42,74,31,27,0,1),(86,72,28,27,0,2),(63,48,34,32,1,3),
      (31,107,25,25,0,4),(96,110,24,25,0,5),(61,115,37,31,1,6),
      (42,35,25,23,2,7),(87,37,25,24,2,8),(64,23,25,18,3,9),
      (29,82,19,23,1,10),(99,82,18,20,1,11),(58,91,29,23,2,12),
      (78,119,21,20,1,13)]
    colors=[('#29452c','#3b6137','#527b3e','#72964b'),('#325538','#4f793d','#77a448','#a0b85c'),('#416c37','#669440','#96b34d','#c4ce70'),('#547d3b','#83a84a','#b6c962','#d3d782')]
    for cx,cy,rx,ry,tier,seed in clusters:
        cx+=1;cy+=2
        rr=random.Random(seed*1447)
        # silhouette scalloped in a non-random, intentional overlapping leaf mass
        vertices=[]
        for i in range(24):
            a=(i/24)*math.tau
            wave=1+0.09*math.sin(i*2.4+seed*2.1)+0.06*math.cos(i*3.1+seed)
            vertices.append((round(cx+rx*wave*math.cos(a)),round(cy+ry*wave*math.sin(a))))
        d.polygon(vertices,fill=outline)
        vertices2=[]
        for x,y in vertices:vertices2.append((int(cx+(x-cx)*0.93),int(cy+(y-cy)*0.93-2)))
        d.polygon(vertices2,fill=colors[tier][0])
        d.ellipse((cx-rx+5,cy-ry+4,cx+rx-8,cy+ry-12),fill=colors[tier][1])
        d.pieslice((cx-rx+9,cy-ry+8,cx+rx-8,cy+ry-18),195,344,fill=colors[tier][2])
        # controlled leaf shaped facets, upper-left light, lower-right shade, not noise
        for j in range(12):
            x=int(cx+rr.uniform(-0.70,0.6)*rx);y=int(cy+rr.uniform(-0.65,0.5)*ry)
            if x<6 or x>121 or y<7 or y>166:continue
            size=rr.choice([3,4,5,6]); col=colors[tier][2] if j%4 else colors[tier][3]
            d.polygon([(x-3,y),(x,y-2),(x+size,y-1),(x+size-1,y+2),(x+1,y+2)],fill=col)
            if j%3==1: d.line((x+2,y+3,x+5,y+3),fill=colors[tier][0],width=1)
    # lower branches visible in front for depth
    d.line([(58,130),(48,137),(42,151)],fill=outline,width=5,joint='curve')
    d.line([(58,129),(48,136),(43,149)],fill=mid,width=2,joint='curve')
    d.line([(73,133),(84,145)],fill=outline,width=5)
    d.line([(73,132),(83,144)],fill=hi,width=2)
    # bark cuts, dimensional roots
    d.line([(62,146),(60,160)],fill='#3c3025',width=2)
    d.line([(67,156),(69,172)],fill=shine,width=2)
    d.line([(55,176),(51,182)],fill='#c28a48',width=2)
    # clipped tips? ensure safe edges
    bbox=im.getchannel('A').getbbox();print('tree bbox',bbox);assert bbox[0]>=4 and bbox[1]>=4 and bbox[2]<=124 and bbox[3]<=188
    return im

for name,build in [('bakery-refined',art_bakery),('tree-refined',art_tree)]:
 im=build();path=SRC/(name+'-source-rgba.png');im.save(path,optimize=True)
 # preserve RGBA native pixel values, no quantization/dither
 png=ROOT/(name+'.png');im.save(png,optimize=True)
 re=Image.open(png).convert('RGBA');assert re.tobytes()==im.tobytes()
 for p in (path,png):
  data=p.read_bytes(); print(p, len(data),hashlib.sha256(data).hexdigest())
