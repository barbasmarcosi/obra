# obra. — Tu trabajo, tu web

MVP de un creador de sitios para negocios visuales. No es una landing comercial. La demo **Norte Detailing** es ficticia, usa ilustraciones originales y no permite enviar consultas reales.

## Ejecutar

Requisitos: Node.js 22.13+ (SQLite integrado), Python 3.10+ con Pillow. El paquete incluye JavaScript compilado y las bibliotecas React/ReactDOM, por lo que **no es necesario npm install** para ejecutar la versión entregada.

```sh
python3 -m pip install -r requirements.txt
npm start
# Abrir http://127.0.0.1:3000
```

Windows: usar `py -m pip install -r requirements.txt` y configurar `PYTHON=python` si no existe `python3`. Node puede advertir que SQLite es experimental en ciertas versiones 22; no impide la ejecución.

Para editar los fuentes TypeScript: `npm install && npm run build` (o `tsc -p tsconfig.json` si ya está instalado). React 16.0.0 se empaquetó por disponibilidad offline; migrar a una versión mantenida antes de un piloto comercial. El editor acepta también ReactDOM.createRoot si se reemplazan los archivos vendor por una distribución compatible. No hay servicio de IA ni dependencia de fuentes externas para publicar.

### Contenedor

```sh
docker build -t obra-mvp .
docker run --rm -p 3000:3000 -v obra-data:/data obra-mvp
```

El Dockerfile no fue construido en este entorno. Persistir `/data` es obligatorio. No usar un sistema de archivos efímero para la prueba comercial.

## Recorrido

1. Cargar datos y 1–10 fotos (JPG, PNG, WebP; máximo 10 MB por foto). Se puede explorar la demo sin cuenta. El tipo de foto lo identifica el usuario, no una IA.
2. Generar editorial (foto protagonista), galería (portfolio) o servicios (contacto y servicios priorizados). Seleccionar cada variante para recorrerla en vista previa completa. La selección usa proporción, tipo y cantidad de fotos; la cantidad afecta la cuadrícula. Los bloques se ordenan según reglas deterministas. Las secciones fijadas conservan posición, contenido y foto asignada al variar la propuesta.
3. Editar texto, reemplazar imágenes, ocultar, arrastrar o mover con botones. Para antes/después, seleccionar las dos fotos y confirmar explícitamente. La demo no inventa reseñas ni precios.
4. Guardar o publicar: crear cuenta con email y contraseña de 10 caracteres como mínimo. No hay verificación de email ni recuperación de contraseña en esta versión. Guardado explícito, no autosave. Antes de guardar, el estado anónimo vive en la memoria de la pestaña; al recargar se pierde.
5. Abrir `/s/<slug>` sin cuenta. La publicación es una instantánea independiente del borrador. Contacto con enlace a WhatsApp, mail o teléfono; reservar significa consultar disponibilidad, no un calendario de reservas.
6. La primera publicación inicia 30 días. Volver a publicar no reinicia el plazo. Al vencer devuelve 410, incluso en las imágenes públicas. El proyecto permanece en la cuenta. Solicitar mantener activa la web muestra un enlace de pago configurable; no activa el plan.

## Arquitectura y datos

- `src/schema.ts`: esquema v1, reglas de composición, escapado y renderizador HTML compartido con el servidor. `src/editor.ts`: editor React/TypeScript. `public/build/` incluye compilación reproducible. `public/site.css`: estilos responsive de los tres diseños.
- `server.cjs`: servidor Node, SQLite, autenticación scrypt con sal aleatoria, cookies de sesión HttpOnly/SameSite=Lax, comprobación de propietario en todas las rutas privadas, token de origen en escrituras, límites de tamaño, validación de esquema, límites básicos de solicitudes. Sin dependencias npm de ejecución. `optimize.py`: valida formato real, rechaza animaciones y bombas de descompresión, reorienta, convierte a WebP de hasta 1600 px sin metadatos y elimina originales de la persistencia. Los originales existen transitoriamente en el cliente y memoria del servidor, no en el disco. `data/` se crea en el primer arranque.
- Rutas públicas sirven solo el snapshot publicado y sus imágenes. Ni el editor ni React son necesarios para renderizarlas. Las imágenes no se sirven desde una carpeta pública; se comprueba que pertenecen al snapshot vigente. `Cache-Control: no-store` permite respetar vencimientos sin caché persistente.
- `events`: evento, fecha UTC, identificador aleatorio de sesión de editor, variante opcional. No registra contacto, imágenes, texto ni IP en la tabla. El conteo no es una atribución analítica exacta (evento cliente, deduplicación pendiente). Ejemplo: `SELECT name, COUNT(*) FROM events GROUP BY name;`.

### Operación del piloto

Variables: `PORT` (3000), `HOST` (127.0.0.1), `DATA_DIR` (./data), `PYTHON` (python3), `SECURE_COOKIE=1` tras TLS, `PAYMENT_URL=https://...`. `TEST_CLOCK_OFFSET_MS` solo para pruebas; prohibido en producción. No usar el enlace de ejemplo para cobrar.

```sh
# Listar solicitudes pendientes
node admin.cjs requests
# Después de comprobar manualmente pago, importe y titular en el proveedor:
node admin.cjs activate taller-ejemplo REFERENCIA-REAL-UNICA
```

La activación anual se hace con acceso administrativo al servidor, no desde la web ni por retorno del pago. Guarda referencia única en el registro de activaciones y extiende un año (365 días) desde la mayor fecha entre vencimiento y momento de activación. No actualiza la publicación con cambios privados. El dominio propio se trata aparte y no hay compra automática.

## Despliegue / subdominios

Para una prueba accesible a terceros: desplegar el contenedor en un servicio Node persistente, montar volumen `/data`, configurar HTTPS, `HOST=0.0.0.0`, `NODE_ENV=production`, `SECURE_COOKIE=1` y `PAYMENT_URL`. Configurar backups y restauración. El proxy debe preservar el Host para la validación de origen.

La ruta `/s/<slug>` funciona en el servidor entregado. Para `negocio.tudominio` todavía hay que comprar/configurar dominio, wildcard DNS y TLS (`*.tudominio`), implementar enrutamiento por hostname validado (resolver slug de subdominio y servir las rutas de recursos correspondientes) y aislar el dominio de autenticación del dominio público. No basta con un registro DNS. Para dominio propio, verificar titularidad DNS, asociar el dominio al sitio y emitir TLS. Estas funcionalidades **no están implementadas**. No se ha desplegado en un host público ni probado DNS o TLS.

## Pruebas

```sh
python3 -m pip install -r requirements-dev.txt
python3 -m playwright install chromium
python3 tests/e2e.py
# Si el entorno bloquea la navegación a localhost:
python3 tests/e2e.py --bridge
```

Si Chromium del sistema no está instalado, Playwright usará su navegador instalado. Se puede indicar `CHROMIUM=/ruta/chromium`. El test crea una DB temporal y simula el paso de 31 días; no modifica datos del usuario. `--bridge` inyecta el código compilado en un documento de Chromium y conecta las llamadas API al servidor HTTP real por transporte Python, con sesiones independientes. En ese modo los recursos de las vistas de prueba se materializan localmente; no equivale a navegar de forma directa por localhost. La prueba de contacto comprueba destino y mensaje, no envía WhatsApp ni mail a terceros.

La carpeta `tests/fixtures` contiene dos fotos reales del entorno de pruebas (flor, del conjunto de ejemplos scikit-learn, y retrato de Grace Hopper, de los ejemplos Matplotlib); se usan solo en la prueba automatizada y no se publican en ningún host externo. No son fotografías de detailing. Los archivos de `public/demo` son ilustraciones generadas por código local; no simulan evidencia fotográfica de un comercio real.

## Resultado registrado

La ejecución final `python tests/e2e.py --bridge` completó 20 comprobaciones, sin errores de JavaScript del editor observados. Se incluye el resultado JSON y capturas en `evidence/`. La compilación TypeScript también finalizó correctamente. El modo directo no pudo ejecutarse en este contenedor: Chromium rechazó `localhost` con `ERR_BLOCKED_BY_ADMINISTRATOR`; no se modificó la política. La publicación HTTP se comprobó con un cliente real sin cookies y el HTML publicado se visualizó por separado en Chromium. El enlace de WhatsApp se validó por su destino y mensaje, sin enviar nada.

## Límites y próximos riesgos a cerrar

No apto para captar clientes reales sin endurecimiento: actualizar React, verificación y recuperación de cuenta, consentimiento/condiciones/privacidad, antifraude y limitación distribuida, cuotas de almacenamiento por cuenta y limpieza de fotos huérfanas, optimización asíncrona de imágenes, protección frente a cargas concurrentes, backups y monitoreo. No se incluye acceso administrativo web; el CLI requiere operador autorizado. No hay ecommerce, blog, pagos automáticos, registro de dominios ni reservas integradas. Las vistas del editor usan un iframe con viewport de 390 px (móvil) o 1100 px (escritorio), escalado al espacio disponible. Se comprobó el ancho interno de ambos en una pantalla de 360 px. Falta auditoría de accesibilidad y prueba exhaustiva en dispositivos iOS/Android reales. No hay pruebas de carga, recuperación de desastre ni auditoría de seguridad independiente. La prueba de vencimiento usa reloj simulado, no espera real de 30 días.

## Preparación para Railway

Este paquete incorpora configuración Docker, ruta `/healthz` y cookies Secure por defecto en Docker. El proceso se ejecuta como usuario sin privilegios tras preparar el directorio de datos. No se probó el build de Docker ni el despliegue remoto.

Crear un repositorio privado nuevo y subir el contenido de esta carpeta (no el ZIP). Conectarlo a un proyecto Railway separado; montar un volumen persistente en `/data` antes de usar datos reales. Generar un dominio público para el puerto 3000. Dejar `PAYMENT_URL` sin configurar durante la prueba. No activar un servicio de pago sin revisar el precio. El puerto escucha en `0.0.0.0`; el proxy debe preservar Host. Para Docker local sin TLS utilizar `-e SECURE_COOKIE=0`.
