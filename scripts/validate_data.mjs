import fs from "node:fs";

const data = JSON.parse(fs.readFileSync(new URL("../web/data/vias-verdes.geojson", import.meta.url), "utf8"));
const editorial = JSON.parse(fs.readFileSync(new URL("../web/data/observatorio.json", import.meta.url), "utf8"));
const errors = [];
const warnings = [];
const ids = new Set();
const allowedGeometry = new Set(["LineString", "MultiLineString"]);

if (data.type !== "FeatureCollection") errors.push("El documento no es una FeatureCollection.");
if (!Array.isArray(data.features) || !data.features.length) errors.push("No hay features.");

for (const [index, feature] of (data.features || []).entries()) {
  const label = `feature ${index + 1}`;
  const id = String(feature.id || "");
  if (!id) errors.push(`${label}: falta id.`);
  if (ids.has(id)) errors.push(`${label}: id duplicado ${id}.`);
  ids.add(id);
  if (!feature.properties?.name) errors.push(`${label}: falta name.`);
  if (!allowedGeometry.has(feature.geometry?.type)) errors.push(`${label}: geometría no permitida ${feature.geometry?.type || "ausente"}.`);
  if (!Number.isFinite(Number(feature.properties?.lengthKm)) || Number(feature.properties.lengthKm) <= 0) errors.push(`${label}: lengthKm inválida.`);
  for (const property of ["communities", "provinces", "owners", "situations", "physicalStatuses", "surfaces", "vehicles", "sources"]) {
    if (!Array.isArray(feature.properties?.[property])) errors.push(`${label}: ${property} debe ser un array.`);
  }
  if (!feature.properties?.owners?.length) warnings.push(`${feature.properties?.name || label}: titular sin especificar.`);
}

if (data.metadata?.routeCount !== data.features?.length) errors.push(`metadata.routeCount (${data.metadata?.routeCount}) no coincide con features (${data.features?.length}).`);
if (editorial.schemaVersion !== 1 || typeof editorial.routes !== "object" || Array.isArray(editorial.routes)) errors.push("data/observatorio.json no respeta la estructura editorial básica.");
for (const [routeId, route] of Object.entries(editorial.routes || {})) {
  if (!ids.has(String(routeId))) errors.push(`Capa editorial: la ruta ${routeId} no existe en el GeoJSON.`);
  for (const evidence of route.evidence || []) {
    if (!evidence.url || !evidence.publisher || !evidence.claim || !evidence.checkedAt) errors.push(`Capa editorial ${routeId}: evidencia incompleta.`);
  }
  for (const milestone of route.timeline || []) {
    if (!milestone.date || !milestone.title || !milestone.summary || !milestone.sourceUrl) errors.push(`Capa editorial ${routeId}: hito incompleto.`);
  }
}
console.log(`Validación: ${data.features?.length || 0} rutas, ${errors.length} errores, ${warnings.length} avisos.`);
warnings.slice(0, 10).forEach((warning) => console.warn(`AVISO: ${warning}`));
if (warnings.length > 10) console.warn(`AVISO: ${warnings.length - 10} avisos adicionales omitidos.`);
errors.forEach((error) => console.error(`ERROR: ${error}`));
if (errors.length) process.exitCode = 1;
