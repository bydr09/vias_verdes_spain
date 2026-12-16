"""Descarga una imagen base estática del WMS oficial del IGN.

La imagen usa EPSG:3857 para coincidir exactamente con la proyección de Leaflet.
Se conserva en el repositorio para evitar fallos de teselas en GitHub Pages.
"""

from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen


OUTPUT = Path(__file__).resolve().parents[1] / "web" / "assets" / "ign-base.jpg"
PARAMS = {
    "SERVICE": "WMS",
    "VERSION": "1.1.1",
    "REQUEST": "GetMap",
    "LAYERS": "IGNBaseTodo",
    "STYLES": "default",
    "SRS": "EPSG:3857",
    "BBOX": "-1113194.91,4163881.14,556597.45,5543147.20",
    "WIDTH": "3000",
    "HEIGHT": "2480",
    "FORMAT": "image/jpeg",
    "TRANSPARENT": "false",
}


def main() -> None:
    url = "https://www.ign.es/wms-inspire/ign-base?" + urlencode(PARAMS)
    request = Request(url, headers={"User-Agent": "ViasVerdesSpain/1.0"})
    with urlopen(request, timeout=120) as response:
        content_type = response.headers.get("Content-Type", "")
        data = response.read()
    if "image" not in content_type or len(data) < 50_000:
        raise RuntimeError(f"Respuesta inesperada: {content_type}, {len(data)} bytes")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(data)
    print(f"Mapa base guardado en {OUTPUT} ({len(data) / 1024:.0f} KiB)")


if __name__ == "__main__":
    main()
