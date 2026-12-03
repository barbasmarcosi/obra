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
    print(json.dumps({'width':bg.width,'height':bg.height}))
except Exception:
    sys.exit(2)
