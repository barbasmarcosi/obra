# obra. v0.2 — dirección de diseño
Referencias: Awwwards (https://www.awwwards.com/about-evaluation/), Webby Awards (https://www.webbyawards.com/judging-criteria/), comparativa de editores https://zapier.com/blog/framer-vs-webflow/, y Fontsource (https://fontsource.org/). No se afirma certificación ni puntuación externa.

- Editor: jerarquía, controles táctiles, previsualización móvil por defecto en pantallas pequeñas.
- Web pública: editorial de gran formato, galería asimétrica, servicios con composición dividida. Paletas y tipografía diferenciadas por rubro.
- Tipografías variables autoalojadas: Manrope, Space Grotesk y Newsreader. React 18 solo en editor; CSS y HTML en páginas publicadas. Sin animación obligatoria.
- Logo opcional JPG/PNG/WebP, 10 MB de entrada, 800 px máximo, WebP sin metadatos y con transparencia. No cuenta como foto. Se guarda de forma privada y se publica con la instantánea. No se admiten SVG sin sanitización.
- Desarrollo: ejecutar npm install y npm run build antes de npm start; el Dockerfile compila y ejecuta npm run test:logo. Los archivos compilados históricos en Git son de v0.1 hasta recompilar.
- Verificación adicional pendiente: auditoría Lighthouse/axe, iOS real, pruebas visuales con múltiples rubros. Hosting gratuito: disco efímero.
