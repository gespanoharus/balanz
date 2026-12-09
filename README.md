# Transferencia de Títulos · Propuesta

Prototipo del panel de **Transferencia de Títulos múltiple** (plataforma de asesores, Balanz), exportado desde el lienzo de diseño.

## Cómo verlo

Abrí `index.html` en el navegador. Ahí están todas las pantallas, interactivas, en tres bloques:

- **Prototipo y estados**: Emisora, Receptora, error al cargar especies y faltan datos obligatorios.
- **Detalle de la operación**: con muchas especies, con una y con dos.
- **Paso a paso**: 12 pasos con la explicación de cómo se busca, se selecciona, se edita y se quita.

Cada pantalla también se puede abrir sola (por ejemplo `emisora.html`).

> Si el navegador bloquea los marcos al abrir el archivo con doble clic, levantá un servidor local en la carpeta (por ejemplo `npx serve .` o `python3 -m http.server`) o publicalo con GitHub Pages.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Página con todas las pantallas y las notas del paso a paso |
| `emisora.html` | Prototipo principal (Emisora por defecto; tiene el cambio a Receptora) |
| `emisora-con-adjunto.html` / `receptora-con-adjunto.html` | Panel con un archivo adjunto cargado |
| `receptora.html` | Mismo panel en Receptora |
| `error-carga.html` | Error si no llega la lista de especies, con Reintentar |
| `faltan-datos.html` | Errores de datos obligatorios al tocar Continuar |
| `detalle*.html` (incluye `detalle-con-adjunto.html`) | Detalle de la operación (muchas, una y dos especies) |
| `paso-01.html` … `paso-12.html` | Cada paso del recorrido, con su estado precargado |
| `tablet-*.html` / `mobile-*.html` | Versiones tablet (768 × 1024) y mobile (390 × 844) |
| `dc-lite.js` | Runtime mínimo que dibuja cada pantalla (sin dependencias) |

## Notas para desarrollo

- Cada pantalla tiene dos partes: la plantilla dentro de `<x-dc>` (marcado con `{{valores}}`, `<sc-for>` y `<sc-if>`) y la lógica en `<script type="text/x-dc">` (`renderVals()` arma los valores que usa la plantilla).
- Los datos de especies (200, de varios tipos) son de ejemplo y se generan en el propio script.
- Es una referencia de diseño y comportamiento, no código de producción.
- Es una copia del lienzo: si el diseño cambia, hay que volver a exportarlo.
