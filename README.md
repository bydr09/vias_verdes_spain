# Mapa de Vías Verdes de España

Web estática para consultar sobre mapa las Vías Verdes publicadas por el IGN/CNIG.
Sin backend, sin base de datos y sin proceso de compilación: lo que se publica en
GitHub Pages es la carpeta `web/` tal cual.

Estado: **144 itinerarios** agrupados a partir de 11.561 tramos oficiales.

## Funcionalidades

- Búsqueda sin distinguir mayúsculas ni tildes.
- Filtros por comunidad, provincia, estado físico, firme, uso y longitud.
- Orden por nombre, provincia o longitud y resumen de kilómetros filtrados.
- Coloreado del mapa por estado físico, firme o uso permitido.
- Enlaces permanentes a vías y filtros mediante parámetros de URL.
- Fichas con procedencia, fecha, licencia y descarga GeoJSON.
- Favoritos y estado personal (pendiente/recorrida) guardados solo en el navegador.
- Capa editorial estática en `web/data/observatorio.json`, vacía hasta tener evidencias verificadas.
- Aplicación instalable con caché offline y sin depender de un CDN.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `web/index.html`, `web/styles.css` | Página y estilos |
| `web/js/` | Módulos: `main.js` (arranque), `logic.js` (filtros, orden, URL), `map.js` (Leaflet), `render.js`, `dom.js`, `format.js`, `storage.js`, `pwa.js` |
| `web/data/vias-verdes.geojson` | Copia estática y simplificada de la capa oficial (generada) |
| `web/data/observatorio.json` | Capa editorial manual y su esquema |
| `web/assets/` | Icono y fondo cartográfico local del WMS del IGN (generado) |
| `web/vendor/leaflet/` | Leaflet 1.9.4 con su licencia |
| `web/service-worker.js`, `web/manifest.webmanifest` | Aplicación instalable y caché |
| `scripts/` | Regeneración de datos y fondo, validación, comprobación de sintaxis y servidor de desarrollo |
| `tests/` | Pruebas de la lógica (Node) y del importador (Python) |
| `docs/` | Especificación del Observatorio e infografía |
| `.github/workflows/pages.yml` | Validación y despliegue en GitHub Pages |

## Ver en local

```powershell
.\serve-local.ps1     # http://127.0.0.1:4174
```

Usa Node (`scripts/dev-server.mjs`) si está instalado y, si no, Python. La variable
`PORT` cambia el puerto. Con Node también vale `npm run dev`.

## Validar

```powershell
npm run verify
python -m unittest discover -s tests -p "test_*.py"
```

`npm run verify` comprueba la sintaxis de todos los módulos, valida el GeoJSON y la
capa editorial y ejecuta las pruebas de la lógica. Requiere Node 20 o superior.

## Datos

- **Geometrías y atributos:** [Centro de Descargas del CNIG](https://centrodedescargas.cnig.es/CentroDescargas/vias-verdes),
  capa `Vías verdes` del servicio IGR-RT del IGN.
- **Proveedor temático:** Fundación de los Ferrocarriles Españoles, Programa Vías Verdes.
- **Licencia:** CC BY 4.0 FFE.
- **Actualización oficial del conjunto:** 16 de abril de 2026.

El fondo `web/assets/ign-base.jpg` procede del WMS oficial del IGN y se incluye
localmente para no depender de servidores de teselas.

## Actualizar la cartografía

Requiere Python 3 y acceso a Internet. Los scripts escriben en su destino final
resolviendo la ruta desde su propia ubicación:

```powershell
python scripts\update_ign_data.py                                   # -> web/data/vias-verdes.geojson
python scripts\update_ign_data.py --dataset-updated-at 2026-04-16   # si el CNIG publica otra fecha
python scripts\update_basemap.py                                    # -> web/assets/ign-base.jpg
```

El importador agrupa los tramos por itinerario. La fecha oficial del conjunto no la
da el servicio: se conserva la anterior salvo que se indique otra con
`--dataset-updated-at`. Después, ejecuta la validación y actualiza las cifras de
este README si han cambiado.

## Publicar en GitHub Pages

1. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions**.
2. Cada `push` a `main` ejecuta la validación y, si pasa, publica `web/`.
   Las pull requests solo se validan.
