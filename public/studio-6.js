
(()=>{const body=document.body;if(!body.classList.contains('edition-6')||body.classList.contains('studio-preview'))return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),desktop=matchMedia('(min-width:701px)'),off=body.classList.contains('motion-off'),subtle=body.classList.contains('motion-subtle');
document.querySelectorAll('.studio-hero').forEach(hero=>{
 const slides=Array.from(hero.querySelectorAll('.hero-slide')),controls=hero.querySelector('.reel-controls');if(slides.length<2||!controls)return;controls.hidden=false;let current=0,busy=false;const pos=controls.querySelector('.reel-position'),label=hero.querySelector('.image-label');const count=String(slides.length).padStart(2,'0');
 const change=async delta=>{if(busy)return;busy=true;const i=(current+delta+slides.length)%slides.length,old=slides[current],next=slides[i],img=next.querySelector('img');try{img.loading='eager';await img.decode()}catch{busy=false;return}next.hidden=false;next.classList.add('is-current');next.removeAttribute('aria-hidden');old.classList.remove('is-current');old.setAttribute('aria-hidden','true');current=i;pos.textContent=String(i+1).padStart(2,'0')+' / '+count;if(label)label.textContent=img.alt;const end=()=>{old.hidden=true;old.style.removeProperty('opacity');next.style.removeProperty('opacity');next.style.removeProperty('clip-path');busy=false};if(next.animate&&!off&&!reduce.matches&&hero.dataset.sectionEffect!=='off'){const a=next.animate([{opacity:0},{opacity:1}],{duration:subtle?250:650,easing:'ease-out'}),b=old.animate([{opacity:1},{opacity:0}],{duration:subtle?200:550,easing:'ease-out'});const stop=()=>{if(reduce.matches){a.cancel();b.cancel()}};reduce.addEventListener?.('change',stop);a.finished.then(()=>{reduce.removeEventListener?.('change',stop);end()},()=>{reduce.removeEventListener?.('change',stop);end()})}else end()};
 controls.querySelector('.reel-prev').addEventListener('click',()=>change(-1));controls.querySelector('.reel-next').addEventListener('click',()=>change(1));
 controls.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();change(1)}if(e.key==='ArrowLeft'){e.preventDefault();change(-1)}});
});
const hero=document.querySelector('.studio-hero.depth-enabled'),media=hero?.querySelector('.hero-media');if(!media)return;
let raf=0;const enabled=()=>!off&&!subtle&&!reduce.matches&&desktop.matches;
function draw(){raf=0;if(!enabled()){media.style.removeProperty('--depth-y');return}const r=hero.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const shift=Math.max(-18,Math.min(18,-r.top*.035));media.style.setProperty('--depth-y',shift.toFixed(2)+'px')}
function request(){if(!raf)raf=requestAnimationFrame(draw)}
addEventListener('scroll',request,{passive:true});addEventListener('resize',request,{passive:true});reduce.addEventListener?.('change',request);desktop.addEventListener?.('change',request);request();
})();
