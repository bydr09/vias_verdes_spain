# Instrucciones de trabajo

## Proyecto y alcance

Este repositorio mantiene el **Mapa de Vías Verdes de España**, una web estática e
independiente que muestra sobre mapa las Vías Verdes publicadas por el IGN/CNIG.
No forma parte de una plataforma conjunta con Brevets o Cicloturismo.

Mantén el producto centrado en mapa, buscador, filtros y fichas de cada vía. No
añadas cuentas, backend, base de datos, analítica, servicios externos de teselas ni
formularios sin una petición explícita.

## Arquitectura

La raíz del repositorio es directamente el contenido publicable en GitHub Pages:

- `index.html`, `styles.css`, `app.js`: la web (mapa Leaflet, buscador y fichas).
- `logic.js`: lógica pura de filtrado, orden y categorías; la cubren las pruebas.
- `data/vias-verdes.geojson`: copia estática y simplificada de la capa oficial;
  se genera con `scripts/update_ign_data.py` y no se edita a mano.
- `data/observatorio.json` (+ `observatorio.schema.json`): capa editorial manual
  de evidencias y cronologías verificadas; hoy está vacía a propósito.
- `assets/ign-base.jpg`: fondo cartográfico local del WMS del IGN, generado con
  `scripts/update_basemap.py`.
- `vendor/leaflet/`: Leaflet 1.9.4 distribuido localmente; no se usa CDN.
- `service-worker.js` y `manifest.webmanifest`: aplicación instalable y caché offline.
- `server.mjs` y `serve-local.ps1`: servidores estáticos de desarrollo.
- `scripts/validate_data.mjs` y `tests/`: validación de datos y pruebas de `logic.js`.
- `docs/`: procedencia de datos, publicación y especificaciones.

La web no tiene proceso de compilación ni dependencias npm. Los scripts de Python
solo usan la biblioteca estándar.

## Reglas para datos y contenido

- No inventes vías, tramos, estados, aperturas, evidencias ni enlaces.
- La cartografía no demuestra apertura oficial ni transitabilidad: no lo afirmes.
- Toda entrada de `data/observatorio.json` necesita fuente (`url`, `publisher`,
  `claim`, `checkedAt`) y debe referirse a un `id` existente del GeoJSON.
- Conserva en `metadata` del GeoJSON la fuente, licencia (CC BY 4.0 FFE), fecha
  oficial del conjunto y fecha de generación, y mantén `routeCount` coherente.
- Mantén la atribución al IGN/CNIG y a la FFE visible en la interfaz.
- Cualquier dato insertado en plantillas HTML pasa por `escapeHtml`; las URL que
  se muestren deben ser HTTP(S). Prefiere `textContent` en código nuevo.
- Si cambian los datos, actualiza las cifras de `README.md` y
  `docs/datos-y-publicacion.md` (hoy: 144 itinerarios, 11.561 tramos).
- No guardes secretos, tokens o credenciales en el repositorio.

## Trabajo local

Para servir la web en `http://127.0.0.1:4174`:

```powershell
.\serve-local.ps1
```

o, con Node, `npm run dev` (la variable `PORT` cambia el puerto).

Para regenerar la cartografía (requiere Internet):

```powershell
python scripts\update_ign_data.py
python scripts\update_basemap.py
```

## Validación mínima

Antes de confirmar cambios relevantes:

```powershell
git diff --check
npm run verify
python -m py_compile scripts\update_ign_data.py scripts\update_basemap.py
```

`npm run verify` comprueba la sintaxis de `app.js`, `logic.js` y `server.mjs`,
valida el GeoJSON y la capa editorial y ejecuta las pruebas.

Comprueba además que:

- la página carga las 144 vías sin errores de consola;
- si cambias cualquier archivo que cachea el service worker, subes la versión de
  `CACHE` en `service-worker.js` y mantienes al día `APP_FILES`;
- el repositorio queda sin archivos temporales ni cambios ajenos a la tarea.

## Git y despliegue

- Trabaja en local y no hagas `push` ni despliegues salvo petición explícita.
- No reescribas historial, fuerces actualizaciones ni descartes cambios del usuario.
- Usa commits breves y descriptivos, sin líneas de coautoría (`Co-Authored-By`)
  ni otras atribuciones a asistentes.
- Todavía no hay workflow de GitHub Pages. Si se añade, fija las Actions a SHA
  completos y limita el artefacto publicado para no servir `docs/`.

## Seguridad y privacidad

Mantén `rel="noopener noreferrer"` en enlaces externos abiertos en otra pestaña y
la construcción segura del DOM. Favoritos y progreso se guardan solo en
`localStorage`; la web no debe incorporar cookies, seguimiento ni servicios
externos sin solicitar autorización.
