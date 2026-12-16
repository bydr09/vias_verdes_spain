// Mapa Leaflet: fondo local del IGN y una capa por vía, creada una sola vez.
/* global L */
import { routeColor } from "./logic.js";

const SPAIN_BOUNDS = [[35, -10], [44.5, 5]];
const SELECTED_COLOR = "#e46f2f";

export function createRouteMap(containerId, { onSelect }) {
  const map = L.map(containerId, {
    zoomControl: false, minZoom: 5, maxZoom: 14, maxBounds: [[34, -12], [46, 7]],
    maxBoundsViscosity: 0.8, preferCanvas: true,
  }).setView([40.1, -3.7], 6);

  map.createPane("basemapPane");
  map.getPane("basemapPane").style.zIndex = 200;
  L.control.zoom({ position: "topright" }).addTo(map);
  L.imageOverlay("assets/ign-base.jpg", SPAIN_BOUNDS, {
    pane: "basemapPane", interactive: false,
    attribution: '&copy; <a href="https://www.ign.es/" target="_blank" rel="noopener noreferrer">Instituto Geográfico Nacional</a>',
  }).addTo(map);

  const renderer = L.canvas({ padding: 0.35, tolerance: 8 });
  const group = L.featureGroup().addTo(map);
  const layers = new Map();
  const view = { colorMode: "status", selectedId: null };

  function styleFor(feature) {
    const selected = String(feature.id) === view.selectedId;
    return {
      color: selected ? SELECTED_COLOR : routeColor(feature, view.colorMode),
      weight: selected ? 8 : 5, opacity: selected ? 1 : 0.9, lineCap: "round", lineJoin: "round",
    };
  }

  function setFeatures(features) {
    group.clearLayers();
    layers.clear();
    for (const feature of features) {
      const id = String(feature.id);
      const layer = L.geoJSON(feature, { renderer, style: styleFor }).getLayers()[0];
      layer.bindTooltip(feature.properties.name, { sticky: true, direction: "top" });
      layer.on({
        click: () => onSelect(id),
        mouseover: () => { if (id !== view.selectedId) layer.setStyle({ weight: 7, opacity: 1 }); },
        mouseout: () => { if (id !== view.selectedId) layer.setStyle(styleFor(feature)); },
      });
      layers.set(id, layer);
    }
  }

  /** Muestra solo las vías visibles y aplica colores y selección sin recrear geometrías. */
  function update({ visibleIds, colorMode, selectedId }) {
    view.colorMode = colorMode;
    view.selectedId = selectedId ? String(selectedId) : null;
    for (const [id, layer] of layers) {
      const visible = visibleIds.has(id);
      if (visible && !group.hasLayer(layer)) group.addLayer(layer);
      if (!visible && group.hasLayer(layer)) group.removeLayer(layer);
      if (visible) layer.setStyle(styleFor(layer.feature));
    }
    const selected = view.selectedId && layers.get(view.selectedId);
    if (selected && group.hasLayer(selected)) selected.bringToFront();
  }

  function fit(features) {
    const bounds = L.latLngBounds([]);
    features.forEach((feature) => { const layer = layers.get(String(feature.id)); if (layer) bounds.extend(layer.getBounds()); });
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [35, 35], maxZoom: features.length === 1 ? 12 : 8, animate: false });
  }

  return { setFeatures, update, fit, invalidateSize: () => map.invalidateSize(false) };
}
