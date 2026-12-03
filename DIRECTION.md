# Motor de dirección artística v0.3
- Análisis local de 32×32 píxeles: familias cromáticas, confianza, luminancia aproximada y variación luminosa. Ignora píxeles transparentes; no identifica objetos, caras ni calidad artística. El servidor recalcula métricas al optimizar y guarda las características; los datos históricos sin métricas siguen funcionando.
- Paleta automática prioriza color del logo, luego fotos con señal cromática suficiente y luego rubro. Siete combinaciones curadas y tipografía manual. No se copian colores exactos sin verificar contraste.
- Recomendación determinista entre las tres composiciones basada en cantidad, orientación, tamaño y tipo declarado de foto, rubro y objetivo. Siempre se mantienen las tres disponibles. No cambia los bloques fijados.
- Encuadres manuales y selección de portada. Las publicaciones anteriores sin art mantienen la apariencia base. Cambiar la dirección queda en borrador hasta publicar.
- Revisión de contraste de pares de paleta (WCAG 2.2 1.4.3), resolución de portada, descripciones, contenido y contacto. No equivale a Lighthouse, revisión humana, certificación WCAG o puntuación Awwwards.
- Pruebas: npm run test:unit (requiere Node 22 y Python/Pillow; primero npm run build); Docker ejecuta compilación y pruebas. La suite e2e anterior debe adaptarse al nuevo panel por pestañas.
- Hosting de prueba Render free: almacenamiento efímero; no cargar datos irremplazables.

## v0.3.1
- La vista previa interactiva se carga de inmediato y se recrea cuando cambia la identidad visual, el layout o el encuadre. Las miniaturas permanecen lazy.
- El build comprueba con Chromium real la clase de paleta, CSS computado, encuadre, tipografía y anchos del editor y sitio. Chromium solo existe en la etapa de build; no en el contenedor de ejecución.
