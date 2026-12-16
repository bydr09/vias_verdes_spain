# Instrucciones de trabajo

## Proyecto y alcance

Este repositorio mantiene el **Mapa de Vías Verdes de España**, una web estática e
independiente que muestra sobre mapa las Vías Verdes publicadas por el IGN/CNIG.
No forma parte de ninguna plataforma conjunta con otros proyectos.

Mantén el producto centrado en mapa, buscador, filtros y fichas de cada vía. No
añadas cuentas, backend, base de datos, analítica, servicios externos de teselas ni
formularios sin una petición explícita. `docs/especificacion_observatorio.md`
describe posibles ampliaciones, no el estado actual.

## Arquitectura

Solo se publica `web/`; el resto del repositorio no llega a GitHub Pages.

- `web/index.html`, `web/styles.css`: página y estilos.
- `web/js/main.js`: arranque, estado y eventos; coordina el resto de módulos.
- `web/js/logic.js`: lógica pura (tabla `FILTERS`, filtrado, orden, colores y
  estado de la URL); sin DOM, la cubren las pruebas de Node.
- `web/js/map.js`: Leaflet; crea una capa por vía una sola vez y luego solo cambia
  su visibilidad y estilo.
- `web/js/render.js`, `web/js/dom.js`: pintado del listado, leyenda y ficha con el
  helper `h()`; `web/js/format.js`, `web/js/storage.js`, `web/js/pwa.js`.
- `web/data/vias-verdes.geojson`: copia simplificada de la capa oficial; se genera
  con `scripts/update_ign_data.py` y no se edita a mano.
- `web/data/observatorio.json` (+ esquema): capa editorial manual de evidencias y
  cronologías verificadas; hoy está vacía a propósito.
- `web/assets/ign-base.jpg`: fondo del WMS del IGN, generado con
  `scripts/update_basemap.py`.
- `web/vendor/leaflet/`: Leaflet 1.9.4 local con su licencia; no se usa CDN.
- `web/service-worker.js`: primero red para página, código y datos; primero caché
  para `vendor/` y `assets/`.
- `scripts/`: importadores (Python, solo biblioteca estándar), `validate_data.mjs`,
  `check_syntax.mjs` y `dev-server.mjs`.
- `tests/`: `*.test.mjs` (Node) y `test_*.py` (Python, sin red).

Para añadir un filtro, añade una entrada a `FILTERS` en `logic.js` y su control en
`index.html` con el mismo `id`; URL, contador, limpieza y eventos salen de la tabla.

## Reglas para datos y contenido

- No inventes vías, tramos, estados, aperturas, evidencias ni enlaces.
- La cartografía no demuestra apertura oficial ni transitabilidad: no lo afirmes.
- Toda entrada de `web/data/observatorio.json` necesita fuente (`url`, `publisher`,
  `claim`, `checkedAt`) y debe referirse a un `id` existente del GeoJSON.
- Conserva en `metadata` del GeoJSON la fuente, licencia (CC BY 4.0 FFE), fecha
  oficial del conjunto y fecha de generación, y mantén `routeCount` coherente.
- Mantén la atribución al IGN/CNIG y a la FFE visible en la interfaz.
- Construye el DOM con `h()` o `textContent`; no uses `innerHTML` con datos. Los
  enlaces externos pasan por `externalLink()`/`safeUrl()` (solo HTTP(S)).
- Si cambian los datos, actualiza las cifras de `README.md` (hoy: 144
  itinerarios, 11.561 tramos).
- No guardes secretos, tokens o credenciales en el repositorio.

## Trabajo local

```powershell
.\serve-local.ps1     # http://127.0.0.1:4174 (Node si está, si no Python)
```

Para regenerar la cartografía (requiere Internet):

```powershell
python scripts\update_ign_data.py [--dataset-updated-at AAAA-MM-DD]
python scripts\update_basemap.py
```

## Validación mínima

Antes de confirmar cambios relevantes:

```powershell
git diff --check
npm run verify
python -m unittest discover -s tests -p "test_*.py"
```

La CI (`.github/workflows/pages.yml`) ejecuta lo mismo y solo despliega si pasa.

Comprueba además que:

- la página carga las 144 vías sin errores de consola;
- si añades o renombras un archivo de `web/`, actualizas `PRECACHE` en
  `service-worker.js`; sube `CACHE` solo si cambian `PRECACHE`, `vendor/` o `assets/`;
- el repositorio queda sin archivos temporales ni cambios ajenos a la tarea.

## Git y despliegue

- Trabaja en local y no hagas `push` ni despliegues salvo petición explícita.
- No reescribas historial, fuerces actualizaciones ni descartes cambios del usuario.
- Usa commits breves y descriptivos, sin líneas de coautoría (`Co-Authored-By`)
  ni otras atribuciones a asistentes.
- Un `push` a `main` valida y publica `web/` en GitHub Pages; después de subir,
  verifica que el workflow termine correctamente.
- Mantén las Actions fijadas a SHA completos y deja que Dependabot proponga
  actualizaciones revisables.
- `AGENTS.md` y `CLAUDE.md` deben ser idénticos: al cambiar uno, copia el otro.

## Seguridad y privacidad

Mantén `rel="noopener noreferrer"` en enlaces externos abiertos en otra pestaña y
la construcción segura del DOM. Favoritos y progreso se guardan solo en
`localStorage`; la web no debe incorporar cookies, seguimiento ni servicios
externos sin solicitar autorización.
