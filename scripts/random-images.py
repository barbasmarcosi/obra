"""Public licensed Pexels images; independent source pool, no hand-selected crops."""
import concurrent.futures,io,json,pathlib,time,urllib.request
from PIL import Image,ImageOps,ImageEnhance
root=pathlib.Path(__file__).resolve().parent.parent
target=root/'public/demo/random'
target.mkdir(parents=True,exist_ok=True)
cases=json.loads((root/'scripts/random-cases.json').read_text())
def fetch(row):
    ident=row['id']
    url=f'https://images.pexels.com/photos/{ident}/pexels-photo-{ident}.jpeg?auto=compress&cs=tinysrgb&w=1600'
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=20) as response: raw=response.read(12*1024*1024)
            im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
            im.thumbnail((1600,1600))
            if row['degrade']=='small':
                im.thumbnail((360,360))
            elif row['degrade']=='dark':
                im=ImageEnhance.Brightness(im).enhance(.52)
            im.save(target/f'{ident}.jpg',quality=50 if row['degrade']=='small' else 84,optimize=True)
            print('RANDOM IMAGE',ident,im.size,row['degrade'],flush=True)
            return
        except Exception as e:
            if attempt==2: raise RuntimeError(f'{ident}: {e}')
            time.sleep(attempt+1)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    list(pool.map(fetch,[p for c in cases for p in c['photos']]))
