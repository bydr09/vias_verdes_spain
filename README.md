# Mapa de Vías Verdes de España

Web estática para consultar sobre mapa las Vías Verdes publicadas por el IGN/CNIG.
Sin backend, sin base de datos y sin proceso de compilación: **la raíz de este
directorio es directamente el contenido publicable en GitHub Pages**.

Estado: **144 itinerarios** agrupados a partir de 11.561 tramos oficiales.

## Funcionalidades

- Búsqueda sin distinguir mayúsculas ni tildes.
- Filtros por comunidad, provincia, estado físico, firme, uso y longitud.
- Orden por nombre, provincia o longitud y resumen de kilómetros filtrados.
- Coloreado del mapa por estado físico, firme o uso permitido.
- Enlaces permanentes a vías y filtros mediante parámetros de URL.
- Fichas ampliadas con procedencia, fecha, licencia y descarga GeoJSON.
- Favoritos y estado personal (pendiente/recorrida) guardados solo en el navegador.
- Capa editorial estática preparada en `data/observatorio.json`, sin afirmaciones no verificadas.
- Aplicación instalable y recursos locales para funcionamiento sin depender de un CDN.
- Validación automática del GeoJSON y pruebas de la lógica de filtrado.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `index.html`, `app.js`, `styles.css` | La web (mapa Leaflet, buscador y fichas) |
| `data/vias-verdes.geojson` | Copia estática y simplificada de la capa oficial |
| `assets/ign-base.jpg` | Fondo cartográfico local extraído del WMS del IGN |
| `scripts/` | Regeneradores del GeoJSON y del fondo desde servicios del IGN |
| `serve-local.ps1`, `server.mjs`, `package.json` | Servidores estáticos de desarrollo |
| `.github/workflows/pages.yml` | Despliegue automático en GitHub Pages (**falta: copiar a mano**) |
| `docs/` | Datos, publicación, especificación ampliada e infografía |

## Ver en local

```powershell
.\serve-local.ps1     # http://127.0.0.1:4174
```

Con Node en lugar de Python: `npm run dev` (mismo puerto; `PORT` lo cambia).
`npm run check` valida la sintaxis y los datos; `npm test` ejecuta las pruebas.

## Actualizar la cartografía

Requiere Python 3 y acceso a Internet. Ambos scripts escriben en su destino final
resolviendo la ruta desde su propia ubicación, así que pueden lanzarse desde
cualquier directorio:

```powershell
python scripts\update_ign_data.py     # -> data/vias-verdes.geojson
python scripts\update_basemap.py      # -> assets/ign-base.jpg
```

## Datos

Geometrías y atributos del [Centro de Descargas del CNIG](https://centrodedescargas.cnig.es/CentroDescargas/vias-verdes),
aportados por la Fundación de los Ferrocarriles Españoles (Programa Vías Verdes),
licencia CC BY 4.0 FFE. Última actualización oficial del conjunto: 16/04/2026.
Detalle completo y pasos de publicación en `docs/datos-y-publicacion.md`.

## Documentación

- `docs/datos-y-publicacion.md` — procedencia de los datos, prueba local y
  publicación en GitHub Pages paso a paso.
- `docs/observatorio_vias_verdes_ampliacion.md` — especificación ampliada del
  Observatorio (modelo de estados, fichas, criterios de aceptación).
- `docs/funcionalidades_ciclismo.md` y `docs/prompts_funcionalidades_ciclismo.md` —
  especificación y prompts de la plataforma cicloturista completa. **Compartidas**
  con el proyecto `brevets`; se mantienen en la misma carpeta porque la
  especificación ampliada las enlaza en relativo.
- `docs/infografia-observatorio-vias-verdes.png` — infografía de resumen.

## Pendiente

- **Falta `.github/workflows/pages.yml`.** Sin él no hay despliegue automático.
  Copiarlo a mano desde
  `Desktop\Randonneurs_VV\observatorio-vias-verdes\.github\workflows\pages.yml`.
- `pages.yml` publica el repositorio entero (`path: .`), así que `docs/` —infografía
  de 2,2 MB incluida— también queda servido. Conviene limitar el artefacto o mover la
  web a un subdirectorio si no se desea.
- Leaflet 1.9.4 se distribuye en `vendor/leaflet/`; el visor no depende de un CDN.
- No hay `.gitignore`: antes de publicar, excluir al menos `__pycache__/`, `.env` y
  cualquier credencial.
- El código vive en la raíz, lo que es correcto para Pages pero impide separar la web
  de la documentación en el artefacto de despliegue.
