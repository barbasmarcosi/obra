"use strict";
const h = React.createElement;
const btn = (text, fn, cls = '', disabled = false) => h('button', { type: 'button', onClick: fn, className: cls, disabled }, text);
const field = (label, element) => h('label', { className: 'field' }, label, React.cloneElement(element, { 'aria-label': label }));
const input = (value, change, props = {}) => h('input', { value, onChange: (e) => change(e.target.value), ...props });
const select = (value, change, options, props = {}) => h('select', { value, onChange: (e) => change(e.target.value), ...props }, options.map(o => { const [v, l] = typeof o === 'string' ? [o, o] : o; return h('option', { key: v, value: v }, l); }));
const frame = (s, title, interactive = true) => h('iframe', { title, srcDoc: renderSite(s), sandbox: 'allow-scripts allow-same-origin', loading: 'lazy', ...(interactive ? {} : { tabIndex: -1, 'aria-hidden': true }) });
async function api(path, method = 'GET', body) { const r = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json', 'X-Obra': '1' }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }); const d = await r.json(); if (!r.ok)
    throw Error(d.error || 'No se pudo completar'); return d; }
function readPhoto(file) { return new Promise((ok, fail) => { if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    fail(Error('Usá JPG, PNG o WebP de hasta 10 MB.'));
    return;
} const r = new FileReader(); r.onerror = () => fail(Error('No se pudo leer la foto')); r.onload = () => { const im = new Image(); im.onerror = () => fail(Error('Foto inválida')); im.onload = () => { const scale = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * scale)); c.height = Math.max(1, Math.round(im.naturalHeight * scale)); const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height); ok({ id: uid(), src: c.toDataURL('image/jpeg', .84), width: c.width, height: c.height, kind: 'trabajo', alt: '' }); }; im.src = String(r.result); }; r.readAsDataURL(file); }); }
const demo = () => { let s = initial(); s = { ...s, name: 'Norte Detailing', trade: 'Detailing', goal: 'presupuesto', demo: true, channel: 'email', contact: 'demo@example.invalid', photos: [{ id: 'demo1', src: '/demo/car1.jpg', width: 1200, height: 760, kind: 'trabajo', alt: 'Ilustración de auto gris' }, { id: 'demo2', src: '/demo/car2.jpg', width: 760, height: 1000, kind: 'detalle', alt: 'Ilustración de rueda' }, { id: 'demo3', src: '/demo/car3.jpg', width: 1200, height: 760, kind: 'espacio', alt: 'Ilustración de auto en taller' }] }; s.blocks = s.blocks.map(b => b.type === 'hero' ? { ...b, title: 'El detalle hace la diferencia.', text: 'Norte Detailing · Proyecto ficticio' } : b.type === 'services' ? { ...b, text: 'Ejemplo de servicios: limpieza interior, cuidado exterior y pulido.' } : b); return complete(s); };
class Editor extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { s: initial(), step: 'start', device: 'desktop', user: null, projects: [], project: null, email: '', password: '', auth: false, intent: '', error: '', note: '', busy: false, drag: '', before: '', after: '', payment: '', requested: false };
        this.session = uid();
        this.fit = () => { document.querySelectorAll('.choice-viewport,.frame-wrap').forEach(el => { const mini = el.classList.contains('choice-viewport'), mobile = el.classList.contains('mobile'), w = mini ? 820 : mobile ? 390 : 1100, h = mini ? 610 : mobile ? 780 : 850, scale = Math.min(1, el.clientWidth / w); if (scale > 0) {
            el.style.setProperty('--view-w', w + 'px');
            el.style.setProperty('--view-h', h + 'px');
            el.style.setProperty('--view-scale', String(scale));
            el.style.height = Math.ceil(h * scale) + 'px';
        } }); };
        this.modalKeys = (e) => { if (!this.state.auth)
            return; if (e.key === 'Escape') {
            this.setState({ auth: false, intent: '', error: '' });
            return;
        } if (e.key === 'Tab') {
            const f = Array.from(document.querySelectorAll('.dialog button:not([disabled]),.dialog input:not([disabled])'));
            if (f.length && e.shiftKey && document.activeElement === f[0]) {
                e.preventDefault();
                f[f.length - 1].focus();
            }
            else if (f.length && !e.shiftKey && document.activeElement === f[f.length - 1]) {
                e.preventDefault();
                f[0].focus();
            }
        } };
        this.update = (patch) => this.setState((x) => ({ s: { ...x.s, ...patch }, note: '', error: '' }));
        this.block = (id, patch) => this.update({ blocks: this.state.s.blocks.map(b => b.id === id ? { ...b, ...patch } : b) });
        this.error = (e) => this.setState({ error: e.message || String(e), busy: false });
        this.event = (name, layout) => api('events', 'POST', { name, session: this.session, layout }).catch(() => { });
        this.addPhotos = async (files) => { if (!files)
            return; try {
            this.setState({ busy: true, error: '' });
            if (this.state.s.photos.length + files.length > 10)
                throw Error('Podés tener hasta 10 fotos.');
            const photos = await Promise.all(Array.from(files).map(readPhoto));
            this.update({ photos: [...this.state.s.photos, ...photos] });
            this.event('upload');
            this.setState({ busy: false });
        }
        catch (e) {
            this.error(e);
        } };
        this.replacePhoto = async (id, file) => { if (!file)
            return; try {
            this.setState({ busy: true });
            const p = await readPhoto(file);
            const old = this.state.s.photos.find(x => x.id === id);
            this.photo(id, { ...p, id, kind: old.kind, alt: old.alt });
            this.event('upload');
            this.setState({ busy: false });
        }
        catch (e) {
            this.error(e);
        } };
        this.photo = (id, p) => this.update({ photos: this.state.s.photos.map(x => x.id === id ? { ...x, ...p } : x) });
        this.remove = (id) => { const photos = this.state.s.photos.filter(x => x.id !== id); this.update({ photos, blocks: this.state.s.blocks.map(b => ({ ...b, ...(b.photo === id ? { photo: photos[0]?.id } : {}), ...(b.pair?.includes(id) ? { pair: undefined, hidden: true } : {}) })) }); };
        this.generate = () => { try {
            this.valid();
            this.setState({ s: complete(this.state.s), step: 'edit', error: '', note: 'Elegí una propuesta y hacela tuya.' });
            this.event('design', this.state.s.layout);
        }
        catch (e) {
            this.error(e);
        } };
        this.choose = (l) => { this.update(switchDesign(this.state.s, l)); this.event('design', l); };
        this.move = (id, to) => { const b = [...this.state.s.blocks], i = b.findIndex(x => x.id === id); if (to < 0 || to >= b.length || i === to)
            return; const [m] = b.splice(i, 1); b.splice(to, 0, m); this.update({ blocks: b }); };
        this.ask = (publish) => { if (!this.state.user) {
            this.setState({ auth: true, intent: publish ? 'publish' : 'save', error: '' });
            return;
        } this.persist(publish); };
    }
    componentDidMount() { window.addEventListener('resize', this.fit); window.addEventListener('keydown', this.modalKeys); this.fit(); api('session').then(d => { this.setState({ user: d.email }); if (d.email)
        this.loadList(); }).catch(() => { }); }
    componentDidUpdate(_p, prev) { this.fit(); if (this.state.auth && !prev.auth)
        document.querySelector('.dialog input')?.focus(); }
    componentWillUnmount() { window.removeEventListener('resize', this.fit); window.removeEventListener('keydown', this.modalKeys); }
    async loadList() { try {
        const d = await api('sites');
        this.setState({ projects: d.sites });
    }
    catch (e) {
        this.error(e);
    } }
    async open(id) { try {
        const p = await api('sites/' + id);
        this.setState({ s: p.draft, project: p, step: 'edit', note: 'Proyecto recuperado.', requested: !!p.requested, payment: p.payment || '' });
    }
    catch (e) {
        this.error(e);
    } }
    valid() { const s = this.state.s; if (!s.name.trim() || !s.trade.trim() || !s.photos.length)
        throw Error('Completá nombre, rubro y al menos una foto.'); if (s.channel === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contact) : !/^\+?[0-9 ()-]{7,23}$/.test(s.contact) || s.contact.replace(/\D/g, '').length < 7)
        throw Error('Revisá el contacto. Para WhatsApp usá código de país y número.'); }
    async authenticate(mode) { try {
        this.setState({ busy: true, error: '' });
        const d = await api('auth/' + mode, 'POST', { email: this.state.email, password: this.state.password });
        const intent = this.state.intent;
        this.setState({ user: d.email, auth: false, password: '', busy: false, intent: '' });
        await this.loadList();
        if (intent)
            await this.persist(intent === 'publish');
    }
    catch (e) {
        this.error(e);
    } }
    async persist(publish) { try {
        this.valid();
        this.setState({ busy: true, error: '', note: '' });
        let s = this.state.s;
        const photos = [];
        for (const p of s.photos) {
            if (p.src.startsWith('data:') || p.src.startsWith('/demo/')) {
                let data = p.src;
                if (data.startsWith('/demo/')) {
                    const blob = await (await fetch(data)).blob();
                    data = await new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = fail; r.readAsDataURL(blob); });
                }
                const d = await api('media', 'POST', { data });
                photos.push({ ...p, src: d.src, width: d.width, height: d.height });
            }
            else
                photos.push(p);
        }
        s = { ...s, photos };
        let p = await api('sites' + (this.state.project ? '/' + this.state.project.id : ''), this.state.project ? 'PUT' : 'POST', { draft: s });
        this.setState({ s, project: p });
        if (publish) {
            p = await api('sites/' + p.id + '/publish', 'POST', {});
            this.event('publish', s.layout);
        }
        this.setState({ project: p, busy: false, note: publish ? 'Tu web se publicó. Las próximas ediciones quedan en borrador.' : 'Borrador guardado en la nube.', requested: !!p.requested, payment: p.payment || '' });
        this.loadList();
    }
    catch (e) {
        this.error(e);
    } }
    async request() { try {
        const p = await api('sites/' + this.state.project.id + '/request', 'POST', {});
        this.event('request');
        this.setState({ requested: true, payment: p.payment || '', project: p, note: 'Solicitud recibida. La activación requiere verificar el pago.' });
    }
    catch (e) {
        this.error(e);
    } }
    contactFields() { const s = this.state.s; return h('div', { className: 'fields' }, field('Nombre del negocio', input(s.name, v => this.update({ name: v }), { placeholder: 'Ej. Norte Detailing', maxLength: 100 })), field('Rubro', select(s.trade, v => this.update({ trade: v }), ['Detailing', 'Muebles a medida', 'Remodelaciones', 'Fotografía', 'Otro'])), field('Objetivo principal', select(s.goal, v => this.update({ goal: v }), [['consultas', 'Recibir consultas'], ['presupuesto', 'Pedir presupuesto'], ['reservar', 'Reservar / consultar disponibilidad']])), field('Canal de contacto', select(s.channel, v => this.update({ channel: v }), [['whatsapp', 'WhatsApp'], ['email', 'Correo electrónico'], ['phone', 'Teléfono']])), field(s.channel === 'email' ? 'Email de contacto' : 'Número con código de país', input(s.contact, v => this.update({ contact: v }), { placeholder: s.channel === 'email' ? 'hola@tunegocio.com' : '+54 9 …', type: s.channel === 'email' ? 'email' : 'tel' })), s.demo ? h('div', { className: 'notice' }, 'Demo ficticia: el contacto está desactivado. ', btn('Crear mi propia web', () => this.setState({ s: initial(), step: 'start', project: null, requested: false, payment: '', note: 'Ahora cargá tus propios datos y fotos.' }))) : null); }
    photos() { const s = this.state.s; return h('div', null, h('div', { className: 'photo-drop' }, h('strong', null, 'Subí tus mejores trabajos'), h('span', { className: 'muted' }, `${s.photos.length}/10 fotos · JPG, PNG, WebP`), h('input', { type: 'file', multiple: true, accept: 'image/jpeg,image/png,image/webp', 'aria-label': 'Subir fotos', disabled: this.state.busy, onChange: (e) => { this.addPhotos(e.target.files); e.target.value = ''; } })), h('div', { className: 'thumbs' }, s.photos.map((p, i) => h('div', { className: 'thumb', key: p.id }, h('img', { src: p.src, alt: p.alt || 'Foto ' + (i + 1) }), h('span', { className: 'muted' }, `${i + 1} · ${p.width}×${p.height}`), select(p.kind, v => this.photo(p.id, { kind: v }), ['trabajo', 'detalle', 'espacio'], { 'aria-label': 'Tipo foto ' + (i + 1) }), input(p.alt, v => this.photo(p.id, { alt: v }), { placeholder: 'Descripción opcional', 'aria-label': 'Descripción foto ' + (i + 1), maxLength: 150 }), h('label', { className: 'replace-label' }, 'Cambiar foto ' + (i + 1), h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', 'aria-label': 'Cambiar foto ' + (i + 1), onChange: (e) => { this.replacePhoto(p.id, e.target.files?.[0] || null); e.target.value = ''; } })), btn('Quitar foto ' + (i + 1), () => this.remove(p.id)))))); }
    comparison() { const s = this.state.s; if (s.photos.length < 2)
        return null; const opts = [['', 'Elegí una foto'], ...s.photos.map((p, i) => [p.id, 'Foto ' + (i + 1)])]; return h('details', null, h('summary', null, 'Agregar antes / después'), h('div', { className: 'fields', style: { marginTop: 10 } }, h('p', { className: 'muted' }, 'Solo si son fotos del mismo trabajo, antes y después.'), field('Antes', select(this.state.before, v => this.setState({ before: v }), opts)), field('Después', select(this.state.after, v => this.setState({ after: v }), opts)), btn('Confirmar par', () => { const pair = [this.state.before, this.state.after]; const old = s.blocks.find(b => b.type === 'compare'); if (old)
        this.block(old.id, { pair, hidden: false });
    else
        this.update({ blocks: [...s.blocks, { id: uid(), type: 'compare', title: 'Antes y después', text: '', hidden: false, pinned: false, pair }] }); }, '', !this.state.before || !this.state.after || this.state.before === this.state.after))); }
    blocks() { const s = this.state.s; return h('div', null, s.blocks.map((b, i) => h('div', { className: 'block', key: b.id, draggable: true, onDragStart: (e) => { this.setState({ drag: b.id }); e.dataTransfer.setData('text/plain', b.id); }, onDragOver: (e) => e.preventDefault(), onDrop: (e) => { e.preventDefault(); this.move(e.dataTransfer.getData('text/plain') || this.state.drag, i); } }, h('h3', null, ({ hero: 'Portada', gallery: 'Galería', services: 'Servicios', contact: 'Contacto', compare: 'Antes / después' }[b.type]), b.pinned ? ' · Fijada' : ''), h('div', { className: 'actions' }, btn(b.pinned ? 'Liberar' : 'Conservá esto', () => this.block(b.id, { pinned: !b.pinned }), b.pinned ? 'chosen' : ''), btn(b.hidden ? 'Mostrar' : 'Ocultar', () => this.block(b.id, { hidden: !b.hidden })), btn('↑ Subir', () => this.move(b.id, i - 1), '', i === 0), btn('↓ Bajar', () => this.move(b.id, i + 1), '', i === s.blocks.length - 1)), h('div', { className: 'fields' }, field('Título ' + ({ hero: 'portada', gallery: 'galería', services: 'servicios', contact: 'contacto', compare: 'comparación' }[b.type]), input(b.title, v => this.block(b.id, { title: v }), { maxLength: 150 })), field('Texto ' + ({ hero: 'portada', gallery: 'galería', services: 'servicios', contact: 'contacto', compare: 'comparación' }[b.type]), h('textarea', { value: b.text, maxLength: 1500, onChange: (e) => this.block(b.id, { text: e.target.value }) })), b.type === 'hero' ? field('Foto de portada', select(b.photo || s.photos[0]?.id || '', v => this.block(b.id, { photo: v }), s.photos.map((p, j) => [p.id, 'Foto ' + (j + 1)]))) : null)))); }
    render() { const x = this.state, s = x.s; return h('div', null, h('header', { className: 'top' }, h('div', null, h('div', { className: 'brand' }, 'obra', h('i', null, '.')), h('div', { className: 'tag' }, 'Tu trabajo, tu web')), h('div', { className: 'actions' }, x.user ? h('span', { className: 'status' }, x.user) : btn('Ingresar', () => this.setState({ auth: true, intent: '', error: '' })), x.user ? btn('Mis webs', () => { this.loadList(); this.setState({ step: 'projects' }); }) : null, x.user ? btn('Salir', async () => { await api('logout', 'POST', {}); this.setState({ user: null, projects: [], project: null, s: initial(), step: 'start', note: '', requested: false, payment: '' }); }) : null, x.step === 'edit' ? btn('Guardar borrador', () => this.ask(false), '', x.busy) : null, x.step === 'edit' ? btn('Publicar', () => this.ask(true), 'primary', x.busy) : null)), h('main', { className: 'shell' }, h('div', { className: 'steps' }, h('span', { className: x.step === 'start' ? 'active' : '' }, '01 · Tu negocio'), h('span', { className: x.step === 'edit' ? 'active' : '' }, '02 · Diseñá'), h('span', { className: x.project?.published ? 'active' : '' }, '03 · Publicá')), x.error ? h('div', { className: 'notice error', role: 'alert' }, x.error) : null, x.note ? h('div', { className: 'notice', role: 'status' }, x.note) : null, x.busy ? h('p', { role: 'status' }, 'Procesando…') : null, x.step === 'start' ? h('div', null, h('div', { className: 'intro' }, h('div', { className: 'tag' }, 'EMPEZÁ SIN CUENTA'), h('h1', null, 'Mostrá lo que hacés.'), h('p', null, 'Subí tus fotos y elegí una web hecha para tu negocio.'), btn('Probar demo de detailing', () => { this.setState({ s: demo(), step: 'edit', project: null, error: '', note: 'Demo ficticia. Explorá el editor sin registrarte.' }); this.event('design', 'editorial'); })), h('div', { className: 'onboard' }, h('section', { className: 'panel' }, h('h2', null, 'Tu negocio'), this.contactFields()), h('section', { className: 'panel' }, h('h2', null, 'Tus fotos'), this.photos(), h('p', { className: 'muted' }, 'No hace falta que tengan el mismo formato.'), btn('Generar tres diseños', this.generate, 'primary', x.busy)))) : x.step === 'projects' ? h('section', { className: 'panel' }, h('h1', null, 'Mis webs'), btn('Nueva web', () => this.setState({ s: initial(), step: 'start', project: null, requested: false, payment: '', note: '' })), x.projects.map(p => h('div', { className: 'block', key: p.id }, h('h3', null, p.name), h('p', null, p.status), btn('Abrir ' + p.name, () => this.open(p.id))))) : h('div', null, h('div', { className: 'intro' }, h('div', { className: 'tag' }, 'TRES FORMAS DE MOSTRARTE'), h('h1', null, 'Elegí tu estilo.'), h('p', null, 'Conservá los bloques que te gustan y probá otros diseños sin perder tu contenido.')), h('div', { className: 'choices' }, layouts.map(l => h('div', { className: 'choice ' + (s.layout === l ? 'selected' : ''), key: l }, h('div', { className: 'choice-viewport' }, frame(switchDesign(s, l), 'Propuesta ' + labels[l], false)), h('button', { type: 'button', onClick: () => this.choose(l), 'aria-pressed': s.layout === l }, labels[l] + (s.layout === l ? ' · Elegido' : ''), h('small', null, ({ editorial: 'Foto protagonista', gallery: 'Portfolio visual', service: 'Servicios y contacto' }[l])))))), h('div', { className: 'actions' }, btn('Probá otro diseño', () => this.choose(layouts[(layouts.indexOf(s.layout) + 1) % 3])), btn('Volver a tus datos', () => this.setState({ step: 'start' }))), x.project?.published ? h('section', { className: 'notice' }, h('strong', null, x.project.status === 'paused' ? 'Tu web está pausada' : 'Tu web está publicada'), h('p', null, 'Vigencia: ' + new Date(x.project.expires).toLocaleDateString('es-AR')), h('a', { href: '/s/' + x.project.slug, target: '_blank', rel: 'noopener' }, location.origin + '/s/' + x.project.slug), h('p', null, 'Plan anual · dominio propio aparte. Activación manual después de verificar el pago.'), btn(x.requested ? 'Solicitud enviada' : 'Solicitar mantener mi web activa', () => this.request(), '', x.requested), x.payment ? h('p', null, h('a', { href: x.payment, target: '_blank', rel: 'noopener' }, 'Ir al enlace de pago')) : x.requested ? h('p', null, 'El enlace de pago aún no está configurado.') : null) : null, h('div', { className: 'editor-grid', style: { marginTop: 16 } }, h('aside', { className: 'side' }, h('section', { className: 'panel' }, h('h2', null, 'Contenido'), h('p', { className: 'muted' }, 'Fijá, ocultá o mové cada sección.'), this.blocks(), this.comparison()), h('section', { className: 'panel' }, h('h2', null, 'Fotos'), this.photos()), h('section', { className: 'panel' }, h('h2', null, 'Datos del negocio'), this.contactFields())), h('section', { className: 'preview' }, h('div', { className: 'previewbar' }, h('strong', null, 'Vista previa'), h('div', { className: 'actions' }, btn('Móvil', () => this.setState({ device: 'mobile' }), x.device === 'mobile' ? 'chosen' : ''), btn('Escritorio', () => this.setState({ device: 'desktop' }), x.device === 'desktop' ? 'chosen' : ''))), h('div', { className: 'frame-wrap ' + x.device }, frame(s, 'Vista previa del sitio')))))), x.auth ? h('div', { className: 'dialog' }, h('section', { className: 'panel', role: 'dialog', 'aria-label': 'Ingresar o crear cuenta', 'aria-modal': true }, h('h2', null, 'Guardá tu trabajo'), h('p', null, 'Creá una cuenta o ingresá para guardar y publicar. No pedimos tarjeta.'), x.error ? h('p', { role: 'alert', className: 'error' }, x.error) : null, h('div', { className: 'fields' }, field('Email de cuenta', input(x.email, v => this.setState({ email: v }), { type: 'email', autoComplete: 'email' })), field('Contraseña', input(x.password, v => this.setState({ password: v }), { type: 'password', autoComplete: 'current-password', placeholder: 'Mínimo 10 caracteres' }))), h('div', { className: 'actions', style: { marginTop: 14 } }, btn('Crear cuenta', () => this.authenticate('register'), 'primary', x.busy), btn('Iniciar sesión', () => this.authenticate('login'), '', x.busy), btn('Cancelar', () => this.setState({ auth: false, intent: '', error: '' }))))) : null); }
}
if (ReactDOM.createRoot)
    ReactDOM.createRoot(document.getElementById('app')).render(h(Editor));
else
    ReactDOM.render(h(Editor), document.getElementById('app'));
