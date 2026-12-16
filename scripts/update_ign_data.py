"""Descarga y agrupa las Vías Verdes publicadas por el IGN/CNIG.

Fuente: capa 9 del servicio IGR-RT Viario. Los datos son aportados por la
Fundación de los Ferrocarriles Españoles y se publican bajo CC BY 4.0 FFE.
"""

from __future__ import annotations

import json
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date
from pathlib import Path


SERVICE = (
    "https://certiserviciosgis.ign.es/servicios/rest/services/"
    "RT/igr_rt_viario/MapServer/9/query"
)
FIELDS = [
    "OBJECTID",
    "Vial_id",
    "Vial_Nombre",
    "Vial_Nombre_alt",
    "CCAA",
    "Provincia",
    "Titular",
    "Situacion",
    "Estadofis",
    "Firme",
    "TipoVehic",
    "Fuente",
    "SHAPE_Length",
]
OUTPUT = Path(__file__).resolve().parents[1] / "web" / "data" / "vias-verdes.geojson"


def request_page(offset: int) -> dict:
    params = {
        "where": "1=1",
        "outFields": ",".join(FIELDS),
        "returnGeometry": "true",
        "outSR": "4326",
        "geometryPrecision": "5",
        "maxAllowableOffset": "0.00003",
        "orderByFields": "OBJECTID",
        "resultOffset": str(offset),
        "resultRecordCount": "2000",
        "f": "geojson",
    }
    url = f"{SERVICE}?{urllib.parse.urlencode(params)}"
    request = urllib.request.Request(url, headers={"User-Agent": "ObservatorioVV/1.0"})
    with urllib.request.urlopen(request, timeout=90) as response:
        return json.load(response)


def values(value):
    return {str(value).strip()} if value not in (None, "", "Desconocido") else set()


def main() -> None:
    grouped: dict[str, dict] = {}
    offset = 0

    while True:
        page = request_page(offset)
        features = page.get("features", [])
        if not features:
            break

        for feature in features:
            props = feature.get("properties", {})
            route_id = str(props.get("Vial_id") or props.get("Vial_Nombre") or "sin-id")
            route = grouped.setdefault(
                route_id,
                {
                    "id": route_id,
                    "name": props.get("Vial_Nombre") or "Vía Verde sin nombre",
                    "alternativeNames": set(),
                    "communities": set(),
                    "provinces": set(),
                    "owners": set(),
                    "situations": set(),
                    "physicalStatuses": set(),
                    "surfaces": set(),
                    "vehicles": set(),
                    "sources": set(),
                    "lengthMeters": 0.0,
                    "sourceSegments": 0,
                    "lines": [],
                },
            )
            route["alternativeNames"].update(values(props.get("Vial_Nombre_alt")))
            route["communities"].update(values(props.get("CCAA")))
            route["provinces"].update(values(props.get("Provincia")))
            route["owners"].update(values(props.get("Titular")))
            route["situations"].update(values(props.get("Situacion")))
            route["physicalStatuses"].update(values(props.get("Estadofis")))
            route["surfaces"].update(values(props.get("Firme")))
            route["vehicles"].update(values(props.get("TipoVehic")))
            route["sources"].update(values(props.get("Fuente")))
            route["lengthMeters"] += float(props.get("SHAPE_Length") or 0)
            route["sourceSegments"] += 1

            geometry = feature.get("geometry") or {}
            if geometry.get("type") == "LineString":
                route["lines"].append(geometry.get("coordinates", []))
            elif geometry.get("type") == "MultiLineString":
                route["lines"].extend(geometry.get("coordinates", []))

        offset += len(features)
        print(f"Descargados {offset} tramos…")
        if len(features) < 2000:
            break
        time.sleep(0.15)

    output_features = []
    for route in sorted(grouped.values(), key=lambda item: item["name"].casefold()):
        properties = {
            key: sorted(value)
            if isinstance(value, set)
            else round(value / 1000, 1)
            if key == "lengthMeters"
            else value
            for key, value in route.items()
            if key != "lines"
        }
        properties["lengthKm"] = properties.pop("lengthMeters")
        output_features.append(
            {
                "type": "Feature",
                "id": route["id"],
                "properties": properties,
                "geometry": {"type": "MultiLineString", "coordinates": route["lines"]},
            }
        )

    result = {
        "type": "FeatureCollection",
        "metadata": {
            "title": "Vías Verdes de España",
            "source": "Instituto Geográfico Nacional / CNIG",
            "sourceUrl": "https://centrodedescargas.cnig.es/CentroDescargas/vias-verdes",
            "serviceUrl": SERVICE.rsplit("/query", 1)[0],
            "license": "CC BY 4.0 FFE",
            "datasetUpdatedAt": "2026-04-16",
            "generatedAt": date.today().isoformat(),
            "routeCount": len(output_features),
            "sourceSegmentCount": offset,
        },
        "features": output_features,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Generadas {len(output_features)} vías en {OUTPUT} ({OUTPUT.stat().st_size / 1024:.0f} KiB)")


if __name__ == "__main__":
    main()
