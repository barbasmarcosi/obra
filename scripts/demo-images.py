"""Build-time fetch of explicitly credited sample images. No runtime network requests."""
import concurrent.futures,io,json,pathlib,sys,time,urllib.request
from PIL import Image, ImageOps
root=pathlib.Path(__file__).resolve().parent.parent
target=root/'public/demo/studio'
target.mkdir(parents=True,exist_ok=True)
items=json.loads((root/'scripts/demo-images.json').read_text())
def download(row):
    path=target/row['file']
    url='https://images.unsplash.com/photo-'+row['id']+'?auto=format&fit=crop&w=1800&q=82&fm=jpg'
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 obra-demo'}),timeout=15) as response:
                data=response.read(12*1024*1024)
            with Image.open(io.BytesIO(data)) as img:
                img=ImageOps.exif_transpose(img).convert('RGB')
                img=ImageOps.fit(img,(row['width'],row['height']),Image.Resampling.LANCZOS)
                img.save(path,'JPEG',quality=86,optimize=True)
                for w in (480,800,1200):
                    if img.width>w:
                        small=img.resize((w,max(1,round(img.height*w/img.width))),Image.Resampling.LANCZOS)
                        small.save(path.with_name(path.stem+'-'+str(w)+'.jpg'),'JPEG',quality=80,optimize=True)
            print('DEMO IMAGE',row['file'],path.stat().st_size,flush=True)
            return
        except Exception as e:
            if attempt==2: raise RuntimeError(row['file']+': '+str(e))
            time.sleep(attempt+1)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    list(pool.map(download,items))
