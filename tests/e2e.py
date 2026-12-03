"""Real server + Chromium. --bridge uses an in-memory page and actual HTTP via
Python when the browser's environment blocks localhost. Default: direct navigation."""
import argparse,base64,json,os,subprocess,tempfile,time,sqlite3,re,shutil
from pathlib import Path
import requests
from PIL import Image
from playwright.sync_api import sync_playwright,expect
R=Path(__file__).resolve().parents[1]; BASE='http://127.0.0.1:38765'; H={'X-Obra':'1','Content-Type':'application/json'}
p=argparse.ArgumentParser();p.add_argument('--bridge',action='store_true');p.add_argument('--screenshots',default=str(R/'test-output'));a=p.parse_args();out=Path(a.screenshots);out.mkdir(parents=True,exist_ok=True); log=[]
def check(x):log.append(x);print('PASS',x,flush=True)
def start(dat,offset=0):
 env={**os.environ,'PORT':'38765','DATA_DIR':dat,'TEST_CLOCK_OFFSET_MS':str(offset),'NODE_ENV':'test','PAYMENT_URL':'https://example.invalid/pago'};p=subprocess.Popen(['node','server.cjs'],cwd=R,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 for _ in range(80):
  try:
   if requests.get(BASE+'/api/session',timeout=.25).ok:return p
  except requests.RequestException:time.sleep(.1)
 p.terminate();raise RuntimeError('Server did not start')
def stop(p):p.terminate();p.wait(timeout=5)
def uri(content,mime='image/webp'):return 'data:'+mime+';base64,'+base64.b64encode(content).decode()
def api(s,m,path,d=None):return s.request(m,BASE+'/api/'+path,json=d,headers=H,timeout=30)
def setup(ctx,s):
 page=ctx.new_page();page.set_default_timeout(10000)
 if not a.bridge:page.goto(BASE);return page
 def fetch(_,req):
  r=s.request(req.get('method','GET'),BASE+req['path'],data=req.get('body'),headers=H,timeout=30);return {'status':r.status_code,'data':r.text}
 page.expose_binding('bridgeHttp',fetch);page.set_content('<div id="app"></div>');page.add_style_tag(content=(R/'public/editor.css').read_text());page.add_script_tag(content="window.fetch=async (url,options={})=>{const d=await window.bridgeHttp({path:url,method:options.method||'GET',body:options.body});return {ok:d.status>=200&&d.status<300,status:d.status,json:async()=>JSON.parse(d.data)}};")
 for f in ['vendor/react.js','vendor/react-dom.js','build/schema.js']:page.add_script_tag(content=(R/'public'/f).read_text())
 css=(R/'public/site.css').read_text();demo={f'/demo/car{i}.jpg':uri((R/f'public/demo/car{i}.jpg').read_bytes(),'image/jpeg') for i in range(1,4)}
 page.add_script_tag(content='const testCSS='+json.dumps(css)+';const testDemo='+json.dumps(demo)+";const testRender=renderSite;renderSite=(s)=>testRender(s,p=>testDemo[p.src]||p.src).replace('<link rel=\"stylesheet\" href=\"/site.css\">','<style>'+testCSS+'</style>');")
 page.add_script_tag(content=(R/'public/build/editor.js').read_text());return page
def public_doc(page,html,s):
 css=(R/'public/site.css').read_text();html=html.replace('<link rel="stylesheet" href="/site.css">','<style>'+css+'</style>').replace('<script src="/compare.js" defer></script>','');html=re.sub(r'src="(/s/[^\"]+/media/[^\"]+)"',lambda m:'src="'+uri(s.get(BASE+m[1]).content)+'"',html);page.set_content(html);page.add_script_tag(content=(R/'public/compare.js').read_text())
with tempfile.TemporaryDirectory() as dat, sync_playwright() as pw:
 server=start(dat);b=None
 try:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox']);c=b.new_context(viewport={'width':360,'height':850},reduced_motion='reduce');s=requests.Session();page=setup(c,s);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  expect(page.get_by_role('heading',name='Mostrá lo que hacés.')).to_be_visible();assert page.evaluate('document.documentElement.scrollWidth')==360;page.screenshot(path=str(out/'01-inicio-360.png'),full_page=True);check('Inicio 360 px sin desborde')
  page.get_by_label('Nombre del negocio').fill('Taller visual prueba');page.get_by_label('Objetivo principal').select_option('presupuesto');page.get_by_label('Número con código de país').fill('+54 9 1112345678');page.get_by_label('Subir fotos').set_input_files(str(R/'tests/fixtures/photo-landscape.jpg'));expect(page.get_by_text('1/10 fotos',exact=False)).to_be_visible();page.get_by_role('button',name='Generar tres diseños').click();expect(page.get_by_role('heading',name='Elegí tu estilo.')).to_be_visible();assert page.locator('.choice').count()==3;check('Una foto real genera tres propuestas sin cuenta')
  f=page.frame_locator('iframe[title="Vista previa del sitio"]')
  for label,layout in [('Editorial','editorial'),('Galería','gallery'),('Servicios','service')]:
   page.get_by_role('button',name=re.compile('^'+label)).click();expect(f.locator('h1')).to_have_text('Taller visual prueba');assert f.locator('body').get_attribute('class')=='site '+layout;assert f.locator('main section').count()==4
  check('Tres composiciones completas diferenciadas')
  page.get_by_label('Subir fotos').set_input_files(str(R/'tests/fixtures/photo-portrait.jpg'));expect(page.get_by_text('2/10 fotos',exact=False)).to_be_visible();page.get_by_label('Tipo foto 2').select_option('detalle');page.get_by_label('Foto de portada').select_option(label='Foto 2');page.get_by_label('Título portada').fill('Portada conservada');page.get_by_role('button',name='Conservá esto').first.click();page.get_by_role('button',name='Probá otro diseño').click();expect(page.get_by_label('Título portada')).to_have_value('Portada conservada');assert page.get_by_label('Foto de portada').locator('option:checked').inner_text()=='Foto 2';expect(page.get_by_role('heading',name='Portada · Fijada')).to_be_visible();check('Fijar portada conserva foto, texto y bloque')
  page.get_by_role('button',name='Móvil',exact=True).click();assert page.evaluate('document.documentElement.scrollWidth')==360;assert f.locator('html').evaluate('()=>innerWidth')==390;page.screenshot(path=str(out/'02-editor-360.png'),full_page=True);check('Editor móvil sin desborde; vista previa de ancho 390 real');page.get_by_role('button',name='Escritorio',exact=True).click();assert f.locator('html').evaluate('()=>innerWidth')==1100;check('Viewport de escritorio real de 1100 px desde móvil');page.get_by_role('button',name='Móvil',exact=True).click()
  assert f.locator('.comparison').count()==0;page.get_by_text('Agregar antes / después',exact=True).click();page.get_by_label('Antes',exact=True).select_option(index=1);page.get_by_label('Después',exact=True).select_option(index=2);page.get_by_role('button',name='Confirmar par').click();expect(f.locator('.comparison')).to_be_visible();check('Comparador solo tras confirmación explícita')
  page.get_by_role('button',name='Publicar',exact=True).click();expect(page.get_by_role('dialog')).to_be_visible();page.get_by_label('Email de cuenta').fill('test-owner@example.invalid');page.get_by_label('Contraseña').fill('TestOwner!12345');page.get_by_role('button',name='Crear cuenta').click();expect(page.get_by_text('Tu web se publicó.',exact=False)).to_be_visible(timeout=30000)
  if not a.bridge:
   for cookie in c.cookies():s.cookies.set(cookie['name'],cookie['value'])
  sid=api(s,'GET','sites').json()['sites'][0]['id'];site=api(s,'GET','sites/'+sid).json();slug=site['slug'];url='/s/'+slug;assert site['published'] and 29.9*86400000<site['expires']-time.time()*1000<30.1*86400000;check('Registro al publicar; 30 días de vigencia')
  anon=requests.Session();public=anon.get(BASE+url);assert public.status_code==200 and 'Portada conservada' in public.text and '/api/media/' not in public.text;assert 'wa.me/5491112345678' in public.text and 'presupuesto' in public.text;assert anon.get(BASE+site['draft']['photos'][0]['src']).status_code==401
  visitor=b.new_context(viewport={'width':360,'height':800}).new_page()
  if a.bridge:public_doc(visitor,public.text,anon)
  else:visitor.goto(BASE+url)
  expect(visitor.locator('h1')).to_have_text('Portada conservada');assert visitor.locator('a.site-cta').first.get_attribute('href').startswith('https://wa.me/5491112345678?text=');assert visitor.evaluate('document.documentElement.scrollWidth')==360;expect(visitor.locator('img').first).to_be_visible();visitor.screenshot(path=str(out/'03-publicada-360.png'),full_page=True);check('HTTP público sin sesión y enlace WhatsApp correcto; render a 360 px')
  page.get_by_label('Título portada').fill('Cambio privado');page.get_by_role('button',name='Guardar borrador').click();expect(page.get_by_text('Borrador guardado en la nube.',exact=False)).to_be_visible(timeout=30000);assert 'Cambio privado' not in anon.get(BASE+url).text and 'Portada conservada' in anon.get(BASE+url).text;check('Borrador no modifica versión publicada')
  before=api(s,'GET','sites/'+sid).json();res=api(s,'POST','media',{'data':uri((R/'tests/fixtures/photo-landscape.jpg').read_bytes(),'image/jpeg')});assert res.status_code==201;private=res.json()['src'];assert anon.get(BASE+url+'/media/'+private.split('/')[-1]).status_code==404;check('Foto no publicada inaccesible en ruta pública')
  other=requests.Session();assert api(other,'POST','auth/register',{'email':'other@example.invalid','password':'OtherTest!12345'}).status_code==200;assert api(other,'GET','sites/'+sid).status_code==404;assert api(other,'PUT','sites/'+sid,{'draft':before['draft']}).status_code==404;assert api(other,'POST','sites/'+sid+'/publish',{}).status_code==404;assert other.get(BASE+private).status_code==404;assert api(other,'POST','sites',{'draft':before['draft']}).status_code==400;check('Dos cuentas aisladas: lectura, escritura, publicación y fotos')
  assert api(s,'POST','media',{'data':'data:image/jpeg;base64,SGVsbG8='}).status_code==400;check('Rechaza imagen inválida')
  pubmedia=anon.get(BASE+url+'/media/'+before['draft']['photos'][0]['src'].split('/')[-1]);assert pubmedia.status_code==200 and pubmedia.headers['Content-Type']=='image/webp';from io import BytesIO;im=Image.open(BytesIO(pubmedia.content));assert max(im.size)<=1600 and not im.getexif() and not im.info.get('exif');check('WebP optimizada y sin EXIF')
  page.get_by_role('button',name='Solicitar mantener mi web activa').click();expect(page.get_by_text('Solicitud recibida.',exact=False)).to_be_visible();assert api(s,'GET','sites/'+sid).json()['payment']=='https://example.invalid/pago';assert api(s,'GET','sites/'+sid).json()['expires']==site['expires'];check('Solicitud y enlace de pago no activan plan')
  stop(server);server=start(dat,31*86400000);assert anon.get(BASE+url).status_code==410;assert anon.get(BASE+url+'/media/'+before['draft']['photos'][0]['src'].split('/')[-1]).status_code==410;expired=api(s,'GET','sites/'+sid).json();assert expired['status']=='paused' and expired['draft']['blocks'][0]['title']=='Cambio privado';assert api(s,'POST','sites/'+sid+'/publish',{}).status_code==409;check('Simular +31 días pausa web e imágenes y conserva borrador')
  subprocess.run(['node','admin.cjs','activate',slug,'TEST-VERIFIED-001'],cwd=R,env={**os.environ,'DATA_DIR':dat},check=True,capture_output=True);assert anon.get(BASE+url).status_code==200 and 'Cambio privado' not in anon.get(BASE+url).text;check('Activación manual conserva versión publicada');assert api(s,'POST','sites/'+sid+'/publish',{}).status_code==200;assert 'Cambio privado' in anon.get(BASE+url).text;check('Republicar actualiza la instantánea sin renovar el plazo')
  with sqlite3.connect(Path(dat)/'obra.sqlite') as db:
   events={r[0] for r in db.execute('select distinct name from events')};assert {'upload','design','publish','request'}<=events;assert {r[1] for r in db.execute('pragma table_info(events)')}=={'name','day','session','layout'}
  check('Embudo sin email, teléfono o fotos')
  dp=setup(b.new_context(viewport={'width':1360,'height':900}),requests.Session());dp.get_by_role('button',name='Probar demo de detailing').click();expect(dp.get_by_role('heading',name='Elegí tu estilo.')).to_be_visible()
  for label in ['Editorial','Galería','Servicios']:
   dp.get_by_role('button',name=re.compile('^'+label)).click();expect(dp.frame_locator('iframe[title="Vista previa del sitio"]').get_by_text('DEMO FICTICIA',exact=False)).to_be_visible();dp.screenshot(path=str(out/f'demo-{label.lower()}.png'));dp.locator('iframe[title="Vista previa del sitio"]').screenshot(path=str(out/f'web-{label.lower()}.png'))
  check('Demo ficticia y tres vistas escritorio');assert not errors,errors
 finally:
  if b:b.close()
  if server.poll() is None:stop(server)
  (out/'results.json').write_text(json.dumps({'mode':'browser document + real HTTP bridge' if a.bridge else 'direct browser navigation','passed':log,'count':len(log)},ensure_ascii=False,indent=2))
print('TOTAL',len(log))
