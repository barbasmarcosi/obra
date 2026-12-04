import sys, io, warnings, json
from PIL import Image,ImageOps
Image.MAX_IMAGE_PIXELS=25_000_000
warnings.simplefilter('error',Image.DecompressionBombWarning)
try:
    raw=sys.stdin.buffer.read(10*1024*1024+1)
    if len(raw)>10*1024*1024: raise ValueError('size')
    im=Image.open(io.BytesIO(raw))
    if im.format not in ('JPEG','PNG','WEBP') or getattr(im,'n_frames',1)!=1: raise ValueError('type')
    im=ImageOps.exif_transpose(im)
    logo=len(sys.argv)>2 and sys.argv[2]=='logo'
    im.thumbnail((800,800) if logo else (1600,1600))
    im=im.convert('RGBA'); bg=im if logo else Image.new('RGB',im.size,'white')
    if not logo: bg.paste(im,mask=im.getchannel('A'))
    bg.save(sys.argv[1],format='WEBP',lossless=logo,quality=83,method=4)
    if not logo:
        for w in (480,800,1200):
            if bg.width>w:
                small=bg.resize((w,max(1,round(bg.height*w/bg.width))),Image.Resampling.LANCZOS)
                small.save(sys.argv[1].removesuffix('.webp')+'-'+str(w)+'.webp',format='WEBP',quality=80,method=4)
    sample=bg.convert('RGBA').resize((32,32),Image.Resampling.BILINEAR)
    bins={k:0 for k in ('blue','green','warm','red','violet')}
    n=total=delta=0
    prev=None
    for r,g,b,a in sample.getdata():
        if a<128:
            prev=None
            continue
        light=.2126*r+.7152*g+.0722*b
        n+=1; total+=light
        if prev is not None: delta+=abs(light-prev)
        prev=light
        if max(r,g,b)-min(r,g,b)<32 or max(r,g,b)<35: continue
        if b>r*1.12 and b>g*1.07: tone='blue'
        elif g>r*1.1 and g>b*1.06: tone='green'
        elif r>b*1.15 and g>=r*.48 and g>=b*.85: tone='warm'
        elif r>g*1.22 and r>b*1.1: tone='red'
        elif b>=g*1.12 and r>=g*1.12: tone='violet'
        elif g>=r*.97 and b>=r*1.05: tone='blue'
        else: continue
        bins[tone]+=1
    winner=max(bins,key=bins.get)
    confidence=round(100*bins[winner]/n) if n else 0
    visual={'tone':winner if confidence>=8 else 'neutral','confidence':confidence,'light':round(total/n/255*100) if n else 50,'detail':min(100,round(delta/n/255*200)) if n else 0}
    pixels=list(sample.getdata())
    flat=sum(1 for r,g,b,a in pixels if a<128 or min(r,g,b)>230 or max(r,g,b)<25)
    graphic_bins={}
    for r,g,b,a in pixels:
        if a<128: continue
        k=(r//32,g//32,b//32)
        if k not in ((7,7,7),(0,0,0)): graphic_bins[k]=graphic_bins.get(k,0)+1
    visual['graphic']=flat/len(pixels)>=.42 and (flat+sum(sorted(graphic_bins.values(),reverse=True)[:3]))/len(pixels)>=.82
    def lum(x,y):
        r,g,b,a=pixels[y*32+x]
        return .2126*r+.7152*g+.0722*b
    weight_sum=sx=sy=active=0
    for y in range(1,31):
        for x in range(1,31):
            if pixels[y*32+x][3]<128: continue
            edge=abs(lum(x+1,y)-lum(x-1,y))+abs(lum(x,y+1)-lum(x,y-1))
            weight=max(0,edge-18)
            if weight:
                active+=1;weight_sum+=weight;sx+=weight*x;sy+=weight*y
    if weight_sum<250 or active<5: interest={'x':50,'y':50,'confidence':0}
    else:
        x=round(100*sx/weight_sum/31);y=round(100*sy/weight_sum/31)
        interest={'x':x,'y':y,'confidence':min(100,round(((x-50)**2+(y-50)**2)**.5*2.4))}
    visual['interest']=interest
    colors={}; visible=0
    for r,g,b,a in pixels:
        if a<128: continue
        visible+=1
        if max(r,g,b)-min(r,g,b)<32 or max(r,g,b)<45: continue
        k=(r//48,g//48,b//48); v=colors.setdefault(k,[0,0,0,0]);v[0]+=1;v[1]+=r;v[2]+=g;v[3]+=b
    if colors:
        best=max(colors.values(),key=lambda v:v[0])
        if best[0]/visible>=.12: visual['dominant']='#'+''.join(format(int(x/best[0]+.5),'02x') for x in best[1:])
    print(json.dumps({'width':bg.width,'height':bg.height,'visual':visual}))
except Exception:
    sys.exit(2)
