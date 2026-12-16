# Mapa de Vías Verdes de España

Web estática para consultar las Vías Verdes publicadas por el IGN/CNIG. Está preparada para funcionar directamente en GitHub Pages: no usa backend, base de datos ni proceso de compilación.

## Datos

- **Geometrías y atributos:** [Centro de Descargas del CNIG](https://centrodedescargas.cnig.es/CentroDescargas/vias-verdes).
- **Proveedor temático:** Fundación de los Ferrocarriles Españoles, Programa Vías Verdes.
- **Licencia:** CC BY 4.0 FFE.
- **Actualización oficial del conjunto:** 16 de abril de 2026.
- **Copia incluida:** 144 itinerarios, agrupados a partir de 11.561 tramos oficiales.

El fichero `data/vias-verdes.geojson` contiene una copia estática y simplificada de la capa oficial para que el mapa sea rápido y siga funcionando sin una API propia.

El fondo `assets/ign-base.jpg` procede del WMS oficial del IGN y se incluye localmente para evitar dependencias de servidores de teselas durante la navegación.

## Probar en local

```powershell
.\serve-local.ps1
```

Abre `http://127.0.0.1:4174`.

## Publicar en GitHub Pages

Este directorio debe ser el contenido de un repositorio independiente. Incluye el workflow `.github/workflows/pages.yml`.

1. Crea un repositorio vacío en GitHub.
2. Sube el contenido de este directorio a la rama `main`.
3. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions**.
4. El workflow publicará la web automáticamente.

## Actualizar la cartografía

Con Python 3 y acceso a Internet:

```powershell
python scripts\update_ign_data.py
python scripts\update_basemap.py
```

El script consulta la capa oficial `Vías verdes` del servicio IGR-RT del IGN, agrupa sus segmentos por itinerario y vuelve a generar el GeoJSON estático.
