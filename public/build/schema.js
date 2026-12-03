"use strict";
const layouts = ['editorial', 'gallery', 'service'];
const labels = { editorial: 'Editorial', gallery: 'Galería', service: 'Servicios' };
const uid = () => Math.random().toString(36).slice(2, 12);
const cta = (s) => ({ 'consultas': 'Escribinos', 'presupuesto': 'Pedí presupuesto', 'reservar': 'Consultá disponibilidad' }[s.goal] || 'Contactanos');
function initial() { return { version: 1, name: '', trade: 'Detailing', goal: 'consultas', channel: 'whatsapp', contact: '', demo: false, layout: 'editorial', photos: [], blocks: [{ id: 'hero', type: 'hero', title: '', text: '', hidden: false, pinned: false }, { id: 'gallery', type: 'gallery', title: 'Nuestros trabajos', text: '', hidden: false, pinned: false }, { id: 'services', type: 'services', title: 'Qué hacemos', text: '', hidden: false, pinned: false }, { id: 'contact', type: 'contact', title: 'Hablemos de tu proyecto', text: '', hidden: false, pinned: false }] }; }
function photoChoice(s, l) { return [...s.photos].sort((a, b) => { const score = (p) => l === 'editorial' ? (p.width / p.height > 1.2 ? 3 : 0) + (p.kind === 'trabajo' ? 2 : 0) : l === 'service' ? (p.kind === 'detalle' ? 3 : 0) + (p.height > p.width ? 2 : 0) : (p.kind === 'trabajo' ? 2 : 0) + Math.min(p.width / p.height, 2); return score(b) - score(a); })[0]?.id; }
function switchDesign(s, l) { const order = { editorial: ['hero', 'gallery', 'services', 'compare', 'contact'], gallery: ['hero', 'gallery', 'compare', 'contact', 'services'], service: ['hero', 'services', 'contact', 'gallery', 'compare'] }; const movable = s.blocks.filter(b => !b.pinned).sort((a, b) => order[l].indexOf(a.type) - order[l].indexOf(b.type)); return { ...s, layout: l, blocks: s.blocks.map(b => { if (b.pinned)
        return b; const n = movable.shift(); return n.type === 'hero' ? { ...n, photo: photoChoice(s, l) } : n; }) }; }
function complete(s) { return switchDesign({ ...s, blocks: s.blocks.map(b => b.type === 'hero' ? { ...b, title: b.title || s.name, text: b.text || s.trade } : b.type === 'services' ? { ...b, text: b.text || s.trade } : b) }, s.layout); }
function contactHref(s) { if (s.demo)
    return '#demo-contact'; const n = s.contact.replace(/[^0-9+]/g, ''); if (s.channel === 'whatsapp')
    return 'https://wa.me/' + n.replace(/\+/g, '') + '?text=' + encodeURIComponent('Hola, vi tu web. ' + (s.goal === 'presupuesto' ? 'Quisiera pedir un presupuesto.' : s.goal === 'reservar' ? 'Quisiera consultar disponibilidad.' : 'Quisiera hacer una consulta.')); return s.channel === 'phone' ? 'tel:' + n : 'mailto:' + encodeURIComponent(s.contact).replace('%40', '@'); }
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function renderSite(s, resolve = (p) => p.src) { const get = (id) => s.photos.find(p => p.id === id) || s.photos[0]; const img = (p, priority = false) => p ? `<img ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" src="${esc(resolve(p))}" alt="${esc(p.alt || 'Trabajo de ' + s.name)}">` : ''; const button = `<a class="site-cta" href="${esc(contactHref(s))}">${esc(cta(s))} <span aria-hidden="true">↗</span></a>`; const blocks = s.blocks.filter(b => !b.hidden).map(b => { const title = esc(b.title), t = esc(b.text), p = get(b.photo); switch (b.type) {
    case 'hero': return `<section class="hero ${p && p.height > p.width ? 'portrait' : ''}"><div class="hero-media">${img(p, true)}</div><div class="hero-copy"><span class="eyebrow">${esc(s.trade)}</span><h1>${title}</h1>${t ? `<p>${t}</p>` : ''}${button}</div></section>`;
    case 'gallery': return `<section class="works"><div class="section-head"><span class="eyebrow">01 / PORTFOLIO</span><h2>${title}</h2>${t ? `<p>${t}</p>` : ''}</div><div class="photo-grid count-${Math.min(s.photos.length, 3)}">${s.photos.map(p => `<figure class="${p.height > p.width ? 'vertical' : 'horizontal'}">${img(p)}</figure>`).join('')}</div></section>`;
    case 'services': return `<section class="services"><span class="eyebrow">LO QUE HACEMOS</span><h2>${title}</h2><p>${t}</p></section>`;
    case 'contact': return `<section class="contact" id="contact"><div><span class="eyebrow">CONTACTO</span><h2>${title}</h2>${t ? `<p>${t}</p>` : ''}</div>${button}</section>`;
    case 'compare': {
        if (!b.pair || b.pair[0] === b.pair[1])
            return '';
        const a = s.photos.find(p => p.id === b.pair[0]), z = s.photos.find(p => p.id === b.pair[1]);
        if (!a || !z)
            return '';
        return `<section class="comparison"><h2>${title}</h2><p>${t}</p><div class="comparison-pics">${img(a)}<div class="after">${img(z)}</div><span class="before-label">Antes</span><span class="after-label">Después</span></div><label>Compará el resultado <input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></label></section>`;
    }
} }).join(''); return `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s.name)}</title><meta name="description" content="${esc(s.trade + ' · ' + s.name)}"><link rel="stylesheet" href="/site.css"><script src="/compare.js" defer></script></head><body class="site ${s.layout}">${s.demo ? '<div class="demo-banner" id="demo-contact">DEMO FICTICIA · imágenes ilustrativas · no envía consultas</div>' : ''}<header class="site-nav"><strong>${esc(s.name)}</strong><a href="${esc(contactHref(s))}">${esc(cta(s))} ↗</a></header><main>${blocks}</main><footer>${esc(s.name)} <span>${esc(s.trade)}</span></footer></body></html>`; }
const Kit = { initial, complete, switchDesign, renderSite, contactHref, layouts, labels, cta, uid };
if (typeof module !== 'undefined')
    module.exports = Kit;
