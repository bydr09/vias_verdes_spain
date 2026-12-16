// Lógica pura del mapa: filtros, orden, categorías de color y estado de la URL.
// No toca el DOM ni Leaflet, así que se prueba directamente con `node --test`.

/**
 * Única definición de los filtros. De aquí salen los controles del formulario,
 * los parámetros de la URL, el filtrado y el contador de filtros activos.
 * - `property`: array de `feature.properties` con el que se compara (filtros de lista).
 * - `counts`: si cuenta como filtro activo (el orden no).
 */
export const FILTERS = [
  { key: "query", control: "search", param: "q", event: "input" },
  { key: "community", control: "community", param: "community", property: "communities" },
  { key: "province", control: "province", param: "province", property: "provinces" },
  { key: "status", control: "status", param: "status", property: "physicalStatuses" },
  { key: "surface", control: "surface", param: "surface", property: "surfaces" },
  { key: "vehicle", control: "vehicle", param: "vehicle", property: "vehicles" },
  { key: "lengthRange", control: "length-range", param: "length" },
  { key: "saved", control: "saved-filter", param: "saved" },
  { key: "sort", control: "sort", param: "sort", defaultValue: "name", counts: false },
];

export const COLOR_MODES = { status: "Estado físico", surface: "Firme", vehicle: "Uso" };
export const DEFAULT_COLOR_MODE = "status";

export function emptyFilters() {
  return Object.fromEntries(FILTERS.map((filter) => [filter.key, filter.defaultValue ?? ""]));
}

export function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function parseLengthRange(value) {
  if (!value) return null;
  const parts = value.split("-").map(Number);
  return parts.length === 2 && parts.every(Number.isFinite) ? parts : null;
}

function matchesSaved(id, value, saved) {
  if (!value) return true;
  return value === "favorite" ? saved.favorites.includes(id) : saved.progress[id] === value;
}

export function filterFeatures(features, filters, saved) {
  const query = normalize(filters.query);
  const range = parseLengthRange(filters.lengthRange);
  const listFilters = FILTERS.filter((filter) => filter.property && filters[filter.key]);
  return features.filter((feature) => {
    const p = feature.properties;
    const length = Number(p.lengthKm || 0);
    if (query && !normalize([p.name, p.alternativeNames, p.communities, p.provinces].flat().join(" ")).includes(query)) return false;
    if (listFilters.some((filter) => !(p[filter.property] || []).includes(filters[filter.key]))) return false;
    if (range && !(length >= range[0] && length < range[1])) return false;
    return matchesSaved(String(feature.id), filters.saved, saved);
  });
}

export function sortFeatures(features, mode) {
  const output = features.slice();
  const byName = (a, b) => a.properties.name.localeCompare(b.properties.name, "es");
  const byLength = (a, b) => Number(a.properties.lengthKm) - Number(b.properties.lengthKm);
  if (mode === "length-desc") return output.sort((a, b) => byLength(b, a) || byName(a, b));
  if (mode === "length-asc") return output.sort((a, b) => byLength(a, b) || byName(a, b));
  if (mode === "province") return output.sort((a, b) => (a.properties.provinces[0] || "").localeCompare(b.properties.provinces[0] || "", "es") || byName(a, b));
  return output.sort(byName);
}

const CATEGORY_SOURCES = {
  status: { property: "physicalStatuses", mixed: "Estado mixto" },
  surface: { property: "surfaces", mixed: "Firme mixto" },
  vehicle: { property: "vehicles", mixed: "Uso mixto" },
};

export function routeCategory(feature, mode) {
  const source = CATEGORY_SOURCES[mode] || CATEGORY_SOURCES[DEFAULT_COLOR_MODE];
  const values = feature.properties[source.property] || [];
  if (values.length > 1) return source.mixed;
  return values[0] || "Sin especificar";
}

const PALETTES = {
  status: { "En servicio": "#16824c", "Estado mixto": "#dd7a22", "Sin especificar": "#7c8780" },
  surface: { "Pavimentado": "#386cb0", "Tratamiento superficial": "#7b61a8", "Sin tratamiento superficial": "#b4793d", "Firme mixto": "#dd7a22", "Sin especificar": "#7c8780" },
  vehicle: { "Peatón+bici": "#16824c", "Peatón+bici+vehículo": "#c45b36", "Solo peatón": "#386cb0", "Uso mixto": "#dd7a22", "Sin especificar": "#7c8780" },
};
const FALLBACK_COLOR = "#6f796f";

export function routeColor(feature, mode) {
  return PALETTES[mode]?.[routeCategory(feature, mode)] || FALLBACK_COLOR;
}

export function legendItems(features, mode) {
  const seen = new Map();
  features.forEach((feature) => {
    const category = routeCategory(feature, mode);
    if (!seen.has(category)) seen.set(category, routeColor(feature, mode));
  });
  return Array.from(seen, ([label, color]) => ({ label, color })).sort((a, b) => a.label.localeCompare(b.label, "es"));
}

export function activeFilterCount(filters) {
  return FILTERS.filter((filter) => filter.counts !== false && filters[filter.key]).length;
}

/** Lee filtros, modo de color y vía seleccionada de una cadena `location.search`. */
export function parseUrlState(search) {
  const params = new URLSearchParams(search);
  const filters = emptyFilters();
  FILTERS.forEach((filter) => { if (params.has(filter.param)) filters[filter.key] = params.get(filter.param); });
  const color = params.get("color");
  return {
    filters,
    colorMode: COLOR_MODES[color] ? color : DEFAULT_COLOR_MODE,
    selectedId: params.get("via") || null,
  };
}

/** Construye la query string omitiendo los valores por defecto. */
export function buildUrlQuery({ filters, colorMode, selectedId }) {
  const params = new URLSearchParams();
  FILTERS.forEach((filter) => {
    const value = filters[filter.key];
    if (value && value !== (filter.defaultValue ?? "")) params.set(filter.param, value);
  });
  if (colorMode && colorMode !== DEFAULT_COLOR_MODE) params.set("color", colorMode);
  if (selectedId) params.set("via", selectedId);
  const query = params.toString();
  return query ? `?${query}` : "";
}
