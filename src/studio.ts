
/* Studio rendering is shared by previews and publication. No client text is HTML. */
function renderStudio(s:Site,resolve:(p:{src:string})=>string,preview=false):string{
 const edition=s.art?.edition===5,mode=edition?galleryStyle(s):'mosaic';const visible=s.blocks.filter(b=>!b.hidden),d=direction(s),motion=s.art?.motion==='off'?'off':s.art?.motion==='subtle'?'subtle':'cinematic';
 const get=(id?:string)=>s.photos.find(p=>p.id===id)||s.photos[0];
 const photo=(p?:Photo,priority=false)=>p?'<img class="focus-'+(focusOptions.includes(p.focus||'auto')?p.focus||'auto':'auto')+'" '+(priority?'fetchpriority="high"':'loading="lazy"')+' decoding="async" width="'+p.width+'" height="'+p.height+'" src="'+esc(resolve(p))+'" alt="'+esc(p.alt||'Trabajo de '+s.name)+'">':'';
 const arrows='<span aria-hidden="true">↗</span>';
 const action=(cls='site-cta')=>'<a class="'+cls+'" href="'+esc(s.demo?'#demo-contact':contactHref(s))+'">'+esc(cta(s))+' '+arrows+'</a>';
 const logo=s.logo?'<span class="site-logo"><img src="'+esc(resolve(s.logo))+'" alt="" width="'+s.logo.width+'" height="'+s.logo.height+'"></span>':'<span class="studio-monogram" aria-hidden="true">'+esc(s.name.trim().slice(0,1).toUpperCase()||'O')+'</span>';
 const wordmark='<div class="site-brand">'+logo+'<strong>'+esc(s.name)+'</strong></div>';
 const links=visible.filter(b=>['gallery','services','contact'].includes(b.type)).map(b=>'<a href="#section-'+esc(b.id)+'">'+({gallery:'Trabajos',services:'Servicios',contact:'Contacto'} as Record<string,string>)[b.type]+'</a>').join('');
 const headline=(title:string)=>'<h1 data-entrance>'+(edition?'<span class="headline-inner">'+esc(title||s.name)+'</span>':esc(title||s.name))+'</h1>';
 const sub=(b:Block)=>b.text?'<p data-entrance>'+esc(b.text)+'</p>':'';
 const eyebrow='<span class="eyebrow" data-entrance><i></i>'+esc(s.trade)+'</span>';
 const scroll=visible.length>1?'<a class="studio-scroll" href="#section-'+esc(visible[1].id)+'"><span aria-hidden="true">↓</span> Explorar</a>':'';
 const gallery=(b:Block)=>{
  const fig=(p:Photo,i:number)=>'<figure class="'+(p.height>p.width?'vertical':'horizontal')+'" data-reveal><button class="photo-open" type="button" data-photo="'+i+'" aria-label="Ampliar foto '+(i+1)+'">'+photo(p)+'<span aria-hidden="true" class="photo-plus">↗</span></button><figcaption><span class="photo-index">'+String(i+1).padStart(2,'0')+'</span><span>'+esc(p.alt||({trabajo:'Trabajo',detalle:'Detalle',espacio:'Espacio'}[p.kind]))+'</span></figcaption></figure>';
  const rail=edition&&mode==='strip'&&s.photos.length>1;const grid=(rail?'<div class="rail-toolbar"><span class="rail-position" aria-live="polite">01 / '+String(s.photos.length).padStart(2,'0')+'</span><div><button class="rail-prev" type="button" aria-label="Trabajos anteriores">←</button><button class="rail-next" type="button" aria-label="Trabajos siguientes">→</button></div></div>':'')+'<div class="photo-grid count-'+Math.min(s.photos.length,3)+'"'+(rail?' tabindex="0" aria-label="Galería desplazable"':'')+'>'+s.photos.map(fig).join('')+'</div>';
  return '<section id="section-'+esc(b.id)+'" class="works studio-section gallery-mode-'+mode+'"><div class="section-head" data-reveal><div><span class="eyebrow">PORTFOLIO / '+String(s.photos.length).padStart(2,'0')+'</span><h2>'+esc(b.title)+'</h2></div>'+(b.text?'<p>'+esc(b.text)+'</p>':'<span class="section-note">Una mirada más de cerca. <span aria-hidden="true">↘</span></span>')+'</div>'+grid+'</section>';
 };
 const blocks=visible.map((b,i)=>{
  const p=get(b.photo),id='section-'+esc(b.id),title=esc(b.title),t=esc(b.text);
  if(b.type==='hero'){
   const media='<div class="hero-media">'+photo(p,true)+'</div>';
   if(s.layout==='editorial')return '<section id="'+id+'" class="hero studio-hero cinema '+(p&&p.height>p.width?'portrait':'')+'">'+media+'<div class="cinema-shade"></div><div class="hero-copy">'+eyebrow+headline(b.title)+sub(b)+'<div data-entrance>'+action()+'</div></div><div class="cinema-bottom"><span>'+esc(s.name)+'</span>'+scroll+'</div></section>';
   if(s.layout==='gallery')return '<section id="'+id+'" class="hero studio-hero atelier"><div class="hero-copy">'+eyebrow+headline(b.title)+'<div class="atelier-bottom">'+sub(b)+'<div data-entrance>'+action()+'</div></div></div><div class="atelier-image">'+media+'<span class="image-label">'+esc(p?.alt||s.name)+'</span></div></section>';
   const second=s.photos.find(x=>x.id!==p?.id);
   return '<section id="'+id+'" class="hero studio-hero impact"><div class="hero-copy">'+eyebrow+headline(b.title)+sub(b)+'<div data-entrance>'+action()+'</div><div class="impact-index" data-entrance>01 <span></span> '+esc(s.name)+'</div></div><div class="impact-visual">'+media+(second?'<div class="impact-detail">'+photo(second)+'</div>':'')+'<span class="impact-label">'+esc(s.trade)+' / '+String(s.photos.length).padStart(2,'0')+'</span></div></section>';
  }
  if(b.type==='gallery')return gallery(b);
  if(b.type==='services'){
   const detail=s.photos.find(p=>p.kind==='detalle')||s.photos.find(p=>p.id!==get(visible.find(x=>x.type==='hero')?.photo)?.id);
   return '<section id="'+id+'" class="services studio-section"><div class="service-story" data-reveal><span class="eyebrow">LO QUE HACEMOS / '+String(i+1).padStart(2,'0')+'</span><h2>'+title+'</h2><p>'+t+'</p>'+action()+'</div>'+(detail?'<div class="service-image" data-reveal>'+photo(detail)+'</div>':'')+'</section>';
  }
  if(b.type==='contact')return '<section id="'+id+'" class="contact studio-section"><div data-reveal><span class="eyebrow">HABLEMOS</span><h2>'+title+'</h2>'+(t?'<p>'+t+'</p>':'')+'</div><div class="contact-actions" data-reveal>'+action()+'<span>'+esc(s.name)+'</span></div></section>';
  if(b.type==='compare'&&b.pair&&b.pair[0]!==b.pair[1]){const a=s.photos.find(p=>p.id===b.pair![0]),z=s.photos.find(p=>p.id===b.pair![1]);if(!a||!z)return '';return '<section id="'+id+'" class="comparison studio-section"><div data-reveal><h2>'+title+'</h2><p>'+t+'</p></div><div class="comparison-pics">'+photo(a)+'<div class="after">'+photo(z)+'</div><span class="before-label">Antes</span><span class="after-label">Después</span></div><label>Compará el resultado <input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></label></section>'}
  return '';
 }).join('');
 const type=['auto','sans','serif'].includes(s.art?.type||'auto')?s.art?.type||'auto':'auto';
 const trade=({'Detailing':'detail','Muebles a medida':'wood','Remodelaciones':'build','Fotografía':'photo'} as Record<string,string>)[s.trade]||'other';
 const cls=(edition?'edition-5 ':'')+'site '+s.layout+' trade-'+trade+' direction-v3 palette-'+d.palette+' type-'+type+' studio motion-'+motion+(preview?' studio-preview':'');
 return '<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(s.name)+'</title><meta name="description" content="'+esc(s.trade+' · '+s.name)+'"><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/site-v2.css"><link rel="stylesheet" href="/site-v3.css"><link rel="stylesheet" href="/studio.css">'+(edition?'<link rel="stylesheet" href="/studio-5.css">':'')+'<script src="/compare.js" defer></script><script src="/vendor/gsap.min.js" defer></script><script src="/studio.js" defer></script></head><body class="'+cls+'"><div class="scroll-progress" aria-hidden="true"></div>'+(s.demo?'<div class="demo-banner" id="demo-contact">DEMO FICTICIA · imágenes de referencia · no envía consultas</div>':'')+'<header class="site-nav">'+wordmark+'<nav aria-label="Secciones">'+links+'</nav>'+action('nav-contact')+'</header><main>'+blocks+'</main><footer>'+wordmark+'<span>'+esc(s.trade)+'</span>'+action('footer-link')+(s.demo&&edition?'<a class="demo-credits" href="/showcase/credits" target="_blank" rel="noopener">Créditos fotográficos ↗</a>':'')+'</footer><dialog class="photo-dialog" aria-label="Fotografía ampliada"><div class="lightbox-top"><span class="lightbox-count"></span><button type="button" class="lightbox-close" aria-label="Cerrar fotografía">Cerrar ×</button></div><img class="lightbox-image" alt=""><div class="lightbox-bottom"><button type="button" class="lightbox-prev" aria-label="Foto anterior">←</button><span class="lightbox-caption"></span><button type="button" class="lightbox-next" aria-label="Foto siguiente">→</button></div></dialog></body></html>';
}
