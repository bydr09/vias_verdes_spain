"""Pruebas de la transformación de tramos del IGN en itinerarios (sin red)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from update_ign_data import build_collection, group_segments  # noqa: E402


def segment(route_id, name, length, geometry_type="LineString", **props):
    coordinates = [[-5.0, 40.0], [-5.1, 40.1]]
    return {
        "properties": {"Vial_id": route_id, "Vial_Nombre": name, "SHAPE_Length": length, **props},
        "geometry": {"type": geometry_type, "coordinates": coordinates if geometry_type == "LineString" else [coordinates]},
    }


class GroupSegmentsTest(unittest.TestCase):
    def test_groups_segments_by_route_and_sums_length(self):
        segments = [
            segment("2", "Vía B", 1500, Provincia="Zamora", Firme="Pavimentado"),
            segment("1", "Vía A", 1000, "MultiLineString", Provincia="Salamanca"),
            segment("2", "Vía B", 2500, Provincia="León", Firme="Desconocido"),
        ]
        routes = group_segments(segments)
        self.assertEqual([route["id"] for route in routes], ["1", "2"])
        second = routes[1]["properties"]
        self.assertEqual(second["lengthKm"], 4.0)
        self.assertEqual(second["sourceSegments"], 2)
        self.assertEqual(second["provinces"], ["León", "Zamora"])
        self.assertEqual(second["surfaces"], ["Pavimentado"])
        self.assertEqual(len(routes[1]["geometry"]["coordinates"]), 2)

    def test_builds_metadata(self):
        collection = build_collection([segment("1", "Vía A", 1000)], "2026-04-16", "2026-12-16")
        metadata = collection["metadata"]
        self.assertEqual(metadata["routeCount"], 1)
        self.assertEqual(metadata["sourceSegmentCount"], 1)
        self.assertEqual(metadata["datasetUpdatedAt"], "2026-04-16")
        self.assertEqual(metadata["license"], "CC BY 4.0 FFE")


if __name__ == "__main__":
    unittest.main()
