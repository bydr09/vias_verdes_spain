export function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function parseLengthRange(value) {
  if (!value) return null;
  const parts = value.split("-").map(Number);
  return parts.length === 2 && parts.every(Number.isFinite) ? parts : null;
}

export function filterFeatures(features, filters, saved) {
  const query = normalize(filters.query);
  const range = parseLengthRange(filters.lengthRange);
  return features.filter((feature) => {
    const p = feature.properties;
    const searchable = normalize([p.name, p.alternativeNames, p.communities, p.provinces].flat().join(" "));
    const id = String(feature.id);
    const savedMatch = !filters.saved || (filters.saved === "favorite" ? saved.favorites.includes(id) : saved.progress[id] === filters.saved);
    return (!query || searchable.includes(query))
      && (!filters.community || p.communities.includes(filters.community))
      && (!filters.province || p.provinces.includes(filters.province))
      && (!filters.status || p.physicalStatuses.includes(filters.status))
      && (!filters.surface || p.surfaces.includes(filters.surface))
      && (!filters.vehicle || p.vehicles.includes(filters.vehicle))
      && (!range || (Number(p.lengthKm || 0) >= range[0] && Number(p.lengthKm || 0) < range[1]))
      && savedMatch;
  });
}

export function sortFeatures(features, mode) {
  const output = features.slice();
  const byName = (a, b) => a.properties.name.localeCompare(b.properties.name, "es");
  if (mode === "length-desc") return output.sort((a, b) => Number(b.properties.lengthKm) - Number(a.properties.lengthKm) || byName(a, b));
  if (mode === "length-asc") return output.sort((a, b) => Number(a.properties.lengthKm) - Number(b.properties.lengthKm) || byName(a, b));
  if (mode === "province") return output.sort((a, b) => (a.properties.provinces[0] || "").localeCompare(b.properties.provinces[0] || "", "es") || byName(a, b));
  return output.sort(byName);
}

export function routeCategory(feature, mode) {
  const p = feature.properties;
  if (mode === "surface") {
    if (p.surfaces.length > 1) return "Firme mixto";
    return p.surfaces[0] || "Sin especificar";
  }
  if (mode === "vehicle") {
    if (p.vehicles.length > 1) return "Uso mixto";
    return p.vehicles[0] || "Sin especificar";
  }
  if (p.physicalStatuses.length > 1) return "Estado mixto";
  return p.physicalStatuses[0] || "Sin especificar";
}

const PALETTES = {
  status: { "En servicio": "#16824c", "Estado mixto": "#dd7a22", "Sin especificar": "#7c8780" },
  surface: { "Pavimentado": "#386cb0", "Tratamiento superficial": "#7b61a8", "Sin tratamiento superficial": "#b4793d", "Firme mixto": "#dd7a22", "Sin especificar": "#7c8780" },
  vehicle: { "Peatón+bici": "#16824c", "Peatón+bici+vehículo": "#c45b36", "Solo peatón": "#386cb0", "Uso mixto": "#dd7a22", "Sin especificar": "#7c8780" }
};

export function routeColor(feature, mode) {
  const category = routeCategory(feature, mode);
  return (PALETTES[mode] && PALETTES[mode][category]) || "#6f796f";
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
  return [filters.query, filters.community, filters.province, filters.status, filters.surface, filters.vehicle, filters.lengthRange, filters.saved].filter(Boolean).length;
}
