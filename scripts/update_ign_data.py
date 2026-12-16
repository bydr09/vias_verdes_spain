"""Descarga y agrupa las Vías Verdes publicadas por el IGN/CNIG.

Fuente: capa 9 del servicio IGR-RT Viario. Los datos son aportados por la
Fundación de los Ferrocarriles Españoles y se publican bajo CC BY 4.0 FFE.

La fecha oficial de actualización del conjunto no la expone el servicio: se
conserva la del GeoJSON actual salvo que se indique otra con
``--dataset-updated-at AAAA-MM-DD`` (consultar el Centro de Descargas del CNIG).
"""

from __future__ import annotations

import argparse
import json
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

SERVICE = (
    "https://certiserviciosgis.ign.es/servicios/rest/services/"
    "RT/igr_rt_viario/MapServer/9/query"
)
SOURCE_URL = "https://centrodedescargas.cnig.es/CentroDescargas/vias-verdes"
USER_AGENT = "ViasVerdesSpain/1.0"
PAGE_SIZE = 2000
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
# Atributo de la fuente -> propiedad de lista en el GeoJSON publicado.
LIST_PROPERTIES = {
    "alternativeNames": "Vial_Nombre_alt",
    "communities": "CCAA",
    "provinces": "Provincia",
    "owners": "Titular",
    "situations": "Situacion",
    "physicalStatuses": "Estadofis",
    "surfaces": "Firme",
    "vehicles": "TipoVehic",
    "sources": "Fuente",
}
OUTPUT = Path(__file__).resolve().parents[1] / "web" / "data" / "vias-verdes.geojson"


# --- Descarga -------------------------------------------------------------------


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
        "resultRecordCount": str(PAGE_SIZE),
        "f": "geojson",
    }
    url = f"{SERVICE}?{urllib.parse.urlencode(params)}"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=90) as response:
        return json.load(response)


def fetch_segments() -> list[dict]:
    """Descarga todos los tramos de la capa, página a página."""
    segments: list[dict] = []
    while True:
        features = request_page(len(segments)).get("features", [])
        segments.extend(features)
        print(f"Descargados {len(segments)} tramos…")
        if len(features) < PAGE_SIZE:
            return segments
        time.sleep(0.15)


# --- Transformación (sin red) ---------------------------------------------------


def values(value) -> set[str]:
    return {str(value).strip()} if value not in (None, "", "Desconocido") else set()


def group_segments(segments: list[dict]) -> list[dict]:
    """Agrupa los tramos oficiales en itinerarios, ordenados por nombre."""
    grouped: dict[str, dict] = {}
    for segment in segments:
        props = segment.get("properties") or {}
        route_id = str(props.get("Vial_id") or props.get("Vial_Nombre") or "sin-id")
        route = grouped.setdefault(route_id, {
            "id": route_id,
            "name": props.get("Vial_Nombre") or "Vía Verde sin nombre",
            **{name: set() for name in LIST_PROPERTIES},
            "lengthMeters": 0.0,
            "sourceSegments": 0,
            "lines": [],
        })
        for name, field in LIST_PROPERTIES.items():
            route[name].update(values(props.get(field)))
        route["lengthMeters"] += float(props.get("SHAPE_Length") or 0)
        route["sourceSegments"] += 1

        geometry = segment.get("geometry") or {}
        if geometry.get("type") == "LineString":
            route["lines"].append(geometry.get("coordinates", []))
        elif geometry.get("type") == "MultiLineString":
            route["lines"].extend(geometry.get("coordinates", []))

    features = []
    for route in sorted(grouped.values(), key=lambda item: item["name"].casefold()):
        properties = {
            "id": route["id"],
            "name": route["name"],
            **{name: sorted(route[name]) for name in LIST_PROPERTIES},
            "sourceSegments": route["sourceSegments"],
            "lengthKm": round(route["lengthMeters"] / 1000, 1),
        }
        features.append({
            "type": "Feature",
            "id": route["id"],
            "properties": properties,
            "geometry": {"type": "MultiLineString", "coordinates": route["lines"]},
        })
    return features


def build_collection(segments: list[dict], dataset_updated_at: str, generated_at: str) -> dict:
    features = group_segments(segments)
    return {
        "type": "FeatureCollection",
        "metadata": {
            "title": "Vías Verdes de España",
            "source": "Instituto Geográfico Nacional / CNIG",
            "sourceUrl": SOURCE_URL,
            "serviceUrl": SERVICE.rsplit("/query", 1)[0],
            "license": "CC BY 4.0 FFE",
            "datasetUpdatedAt": dataset_updated_at,
            "generatedAt": generated_at,
            "routeCount": len(features),
            "sourceSegmentCount": len(segments),
        },
        "features": features,
    }


# --- Línea de órdenes -----------------------------------------------------------


def current_dataset_date(path: Path) -> str | None:
    try:
        return json.loads(path.read_text(encoding="utf-8"))["metadata"]["datasetUpdatedAt"]
    except (OSError, KeyError, ValueError):
        return None


def iso_date(value: str) -> str:
    return date.fromisoformat(value).isoformat()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dataset-updated-at", type=iso_date, help="fecha oficial del conjunto en el CNIG (AAAA-MM-DD)")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()

    dataset_updated_at = args.dataset_updated_at or current_dataset_date(args.output)
    if not dataset_updated_at:
        parser.error("no hay fecha previa: indica --dataset-updated-at con la fecha que publica el CNIG")

    collection = build_collection(fetch_segments(), dataset_updated_at, date.today().isoformat())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Generadas {collection['metadata']['routeCount']} vías en {args.output} ({args.output.stat().st_size / 1024:.0f} KiB)")
    if not args.dataset_updated_at:
        print(f"Fecha oficial conservada: {dataset_updated_at}. Compruébala en {SOURCE_URL}")


if __name__ == "__main__":
    main()
