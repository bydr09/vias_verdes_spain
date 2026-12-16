/* global L */
import { activeFilterCount, filterFeatures, legendItems, routeCategory, routeColor, sortFeatures } from "./logic.js";

const STORAGE_KEY = "vias-verdes-personal-v1";
const state = {
  data: null,
  editorial: { routes: {} },
  filtered: [],
  selectedId: null,
  colorMode: "status",
  filters: { query: "", community: "", province: "", status: "", surface: "", vehicle: "", lengthRange: "", sort: "name", saved: "" },
  saved: loadSaved()
};

const el = Object.fromEntries([
  "search", "community", "province", "status", "surface", "vehicle", "length-range", "sort", "saved-filter", "color-mode",
  "route-list", "result-label", "route-total", "km-total", "province-total", "dataset-date", "active-filter-count", "map-key",
  "detail-card", "detail-name", "detail-alt", "detail-place", "detail-length", "detail-status", "detail-surface", "detail-vehicles",
  "detail-situations", "detail-owner", "detail-segments", "detail-evidence", "detail-timeline", "timeline-count", "favorite-route",
  "progress-route", "loading", "error-message", "sidebar", "mobile-scrim", "toast", "install-app"
].map((id) => [id.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), document.getElementById(id)]));

const SPAIN_BOUNDS = L.latLngBounds([[35, -10], [44.5, 5]]);
const map = L.map("map", { zoomControl: false, minZoom: 5, maxZoom: 14, maxBounds: [[34, -12], [46, 7]], maxBoundsViscosity: 0.8, preferCanvas: true }).setView([40.1, -3.7], 6);
map.createPane("basemapPane");
map.getPane("basemapPane").style.zIndex = 200;
L.control.zoom({ position: "topright" }).addTo(map);
L.imageOverlay("assets/ign-base.jpg", SPAIN_BOUNDS, {
  pane: "basemapPane", opacity: 1, interactive: false,
  attribution: '&copy; <a href="https://www.ign.es/" target="_blank" rel="noopener">Instituto Geográfico Nacional</a>'
}).addTo(map);

const routeRenderer = L.canvas({ padding: 0.35, tolerance: 8 });
const routeLayer = L.geoJSON(null, {
  renderer: routeRenderer,
  style: routeStyle,
  onEachFeature(feature, layer) {
    layer.bindTooltip(feature.properties.name, { sticky: true, direction: "top" });
    layer.on({
      click: () => selectRoute(feature.id, true),
      mouseover: () => { if (String(feature.id) !== String(state.selectedId)) layer.setStyle({ weight: 7, opacity: 1 }); },
      mouseout: () => { if (String(feature.id) !== String(state.selectedId)) layer.setStyle(routeStyle(feature)); }
    });
  }
}).addTo(map);

function loadSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { favorites: Array.isArray(value.favorites) ? value.favorites.map(String) : [], progress: value.progress || {} };
  } catch { return { favorites: [], progress: {} }; }
}

function persistSaved() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.saved));
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
}

function join(values, empty) { return values && values.length ? values.join(" · ") : empty; }
function compact(values, limit) { return !values || !values.length ? "Sin especificar" : values.length <= limit ? values.join(" · ") : `${values.slice(0, limit).join(" · ")} +${values.length - limit}`; }
function formatKm(value) { return `${Number(value || 0).toLocaleString("es-ES", { maximumFractionDigits: 1 })} km`; }
function formatDate(value) { return value ? new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${value}T12:00:00`)) : "fecha no indicada"; }
function featureById(id) { return state.data.features.find((feature) => String(feature.id) === String(id)); }

function routeStyle(feature) {
  const selected = String(feature.id) === String(state.selectedId);
  return { color: selected ? "#e46f2f" : routeColor(feature, state.colorMode), weight: selected ? 8 : 5, opacity: selected ? 1 : 0.9, lineCap: "round", lineJoin: "round" };
}

function uniqueValues(property) {
  return Array.from(new Set(state.data.features.flatMap((feature) => feature.properties[property] || []))).sort((a, b) => a.localeCompare(b, "es"));
}

function fillSelect(select, values) {
  values.forEach((value) => select.add(new Option(value, value)));
}

function populateFilters() {
  fillSelect(el.community, uniqueValues("communities"));
  fillSelect(el.province, uniqueValues("provinces"));
  fillSelect(el.status, uniqueValues("physicalStatuses"));
  fillSelect(el.surface, uniqueValues("surfaces"));
  fillSelect(el.vehicle, uniqueValues("vehicles"));
}

function restoreUrlState() {
  const params = new URLSearchParams(location.search);
  const mapping = { q: "query", community: "community", province: "province", status: "status", surface: "surface", vehicle: "vehicle", length: "lengthRange", sort: "sort", saved: "saved" };
  Object.entries(mapping).forEach(([param, key]) => { if (params.has(param)) state.filters[key] = params.get(param); });
  state.colorMode = params.get("color") || "status";
  state.selectedId = params.get("via");
  el.search.value = state.filters.query;
  el.community.value = state.filters.community;
  el.province.value = state.filters.province;
  el.status.value = state.filters.status;
  el.surface.value = state.filters.surface;
  el.vehicle.value = state.filters.vehicle;
  el.lengthRange.value = state.filters.lengthRange;
  el.sort.value = state.filters.sort;
  el.savedFilter.value = state.filters.saved;
  el.colorMode.value = state.colorMode;
}

function syncUrl(push = false) {
  const params = new URLSearchParams();
  const values = { q: state.filters.query, community: state.filters.community, province: state.filters.province, status: state.filters.status, surface: state.filters.surface, vehicle: state.filters.vehicle, length: state.filters.lengthRange, sort: state.filters.sort === "name" ? "" : state.filters.sort, saved: state.filters.saved, color: state.colorMode === "status" ? "" : state.colorMode, via: state.selectedId || "" };
  Object.entries(values).forEach(([key, value]) => { if (value) params.set(key, value); });
  const url = `${location.pathname}${params.size ? `?${params}` : ""}`;
  history[push ? "pushState" : "replaceState"]({}, "", url);
}

function updateStats() {
  const features = state.data.features;
  const km = features.reduce((sum, feature) => sum + Number(feature.properties.lengthKm || 0), 0);
  const provinces = new Set(features.flatMap((feature) => feature.properties.provinces));
  el.routeTotal.textContent = state.data.metadata.routeCount.toLocaleString("es-ES");
  el.kmTotal.textContent = Math.round(km).toLocaleString("es-ES");
  el.provinceTotal.textContent = provinces.size.toLocaleString("es-ES");
  el.datasetDate.textContent = `Cartografía actualizada el ${formatDate(state.data.metadata.datasetUpdatedAt)}. Copia generada el ${formatDate(state.data.metadata.generatedAt)}.`;
}

function readFilters() {
  state.filters = {
    query: el.search.value.trim(), community: el.community.value, province: el.province.value, status: el.status.value,
    surface: el.surface.value, vehicle: el.vehicle.value, lengthRange: el.lengthRange.value, sort: el.sort.value, saved: el.savedFilter.value
  };
}

function applyFilters(options = {}) {
  readFilters();
  state.filtered = sortFeatures(filterFeatures(state.data.features, state.filters, state.saved), state.filters.sort);
  if (state.selectedId && !state.filtered.some((feature) => String(feature.id) === String(state.selectedId))) closeDetail(false);
  renderList();
  renderMap();
  renderLegend();
  const count = activeFilterCount(state.filters);
  el.activeFilterCount.textContent = count ? `(${count})` : "";
  syncUrl(false);
  if (options.fit) fitFeatures(state.filtered);
}

function savedBadges(id) {
  const badges = [];
  if (state.saved.favorites.includes(String(id))) badges.push('<span title="Favorita">★</span>');
  if (state.saved.progress[String(id)] === "pending") badges.push('<span title="Pendiente">Pendiente</span>');
  if (state.saved.progress[String(id)] === "completed") badges.push('<span title="Recorrida">Recorrida</span>');
  return badges.length ? `<span class="saved-badges">${badges.join("")}</span>` : "";
}

function renderList() {
  const km = state.filtered.reduce((sum, feature) => sum + Number(feature.properties.lengthKm || 0), 0);
  el.resultLabel.textContent = `${state.filtered.length.toLocaleString("es-ES")} ${state.filtered.length === 1 ? "itinerario" : "itinerarios"} · ${formatKm(km)}`;
  if (!state.filtered.length) {
    el.routeList.innerHTML = '<div class="empty-list"><strong>No hay resultados</strong>Prueba con otro nombre o elimina algún filtro.</div>';
    return;
  }
  el.routeList.innerHTML = state.filtered.map((feature) => {
    const p = feature.properties;
    const active = String(feature.id) === String(state.selectedId);
    return `<button class="route-card${active ? " active" : ""}" data-id="${escapeHtml(feature.id)}" aria-pressed="${active}"><span class="route-mark" style="--route-color:${routeColor(feature, state.colorMode)}"></span><span><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(join(p.provinces, join(p.communities, "Ubicación no indicada")))}</small>${savedBadges(feature.id)}</span><span class="route-distance">${escapeHtml(formatKm(p.lengthKm))}</span></button>`;
  }).join("");
  el.routeList.querySelectorAll("[data-id]").forEach((button) => button.addEventListener("click", () => selectRoute(button.dataset.id, true)));
}

function renderMap() {
  routeLayer.clearLayers();
  routeLayer.addData({ type: "FeatureCollection", features: state.filtered });
  routeLayer.eachLayer((layer) => layer.setStyle(routeStyle(layer.feature)));
}

function renderLegend() {
  const labels = { status: "Estado físico", surface: "Firme", vehicle: "Uso" };
  el.mapKey.innerHTML = `<strong>${labels[state.colorMode]}</strong>${legendItems(state.filtered, state.colorMode).map((item) => `<span><i style="--legend-color:${item.color}"></i>${escapeHtml(item.label)}</span>`).join("")}`;
}

function fitFeatures(features) {
  if (!features.length) return;
  const temporary = L.geoJSON({ type: "FeatureCollection", features });
  const bounds = temporary.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [35, 35], maxZoom: features.length === 1 ? 12 : 8, animate: false });
}

function selectRoute(id, zoom, push = true) {
  const feature = featureById(id);
  if (!feature) return;
  state.selectedId = String(feature.id);
  const p = feature.properties;
  const editorial = state.editorial.routes[state.selectedId] || {};
  el.detailName.textContent = p.name;
  el.detailAlt.textContent = p.alternativeNames.length ? p.alternativeNames.join(" · ") : "";
  el.detailAlt.hidden = !p.alternativeNames.length;
  el.detailPlace.innerHTML = `${p.communities.map((value) => `<span>${escapeHtml(value)}</span>`).join("")}<br><span>${escapeHtml(join(p.provinces, "Provincia no indicada"))}</span>`;
  el.detailLength.textContent = formatKm(p.lengthKm);
  el.detailStatus.textContent = compact(p.physicalStatuses, 2);
  el.detailSurface.textContent = compact(p.surfaces, 4);
  el.detailVehicles.textContent = compact(p.vehicles, 3);
  el.detailSituations.textContent = compact(p.situations, 4);
  el.detailOwner.textContent = compact(p.owners, 4);
  el.detailSegments.textContent = Number(p.sourceSegments || 0).toLocaleString("es-ES");
  renderEvidence(feature, editorial);
  renderTimeline(editorial.timeline || []);
  updatePersonalControls();
  el.detailCard.hidden = false;
  renderList();
  renderMap();
  if (zoom) fitFeatures([feature]);
  if (window.innerWidth <= 650) closeSidebar();
  syncUrl(push);
}

function renderEvidence(feature, editorial) {
  const metadata = state.data.metadata;
  const extra = editorial.evidence || [];
  el.detailEvidence.innerHTML = `<p><strong>Cartografía:</strong> ${escapeHtml(metadata.source)}.</p><p><strong>Actualización del conjunto:</strong> ${escapeHtml(formatDate(metadata.datasetUpdatedAt))}.</p><p><strong>Licencia:</strong> ${escapeHtml(metadata.license)}.</p>${extra.map((item) => `<p><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.publisher || "Fuente verificada")}</a><br><small>${escapeHtml(item.claim || "")} · comprobado ${escapeHtml(formatDate(item.checkedAt))}</small></p>`).join("")}<p class="evidence-note">La cartografía no demuestra por sí sola apertura oficial ni transitabilidad actual.</p>`;
}

function renderTimeline(items) {
  el.timelineCount.textContent = items.length ? `(${items.length})` : "";
  el.detailTimeline.innerHTML = items.length ? items.map((item) => `<article><time>${escapeHtml(formatDate(item.date))}</time><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.summary)}</p>${item.sourceUrl ? `<a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">Fuente ↗</a>` : ""}</article>`).join("") : '<p class="empty-timeline">Todavía no hay hitos editoriales verificados para esta vía.</p>';
}

function closeDetail(sync = true) {
  state.selectedId = null;
  el.detailCard.hidden = true;
  renderList();
  renderMap();
  if (sync) syncUrl(false);
}

function updatePersonalControls() {
  const id = String(state.selectedId);
  const favorite = state.saved.favorites.includes(id);
  el.favoriteRoute.setAttribute("aria-pressed", String(favorite));
  el.favoriteRoute.textContent = favorite ? "★ Favorita" : "☆ Favorita";
  el.progressRoute.value = state.saved.progress[id] || "";
}

function toggleFavorite() {
  const id = String(state.selectedId);
  const index = state.saved.favorites.indexOf(id);
  if (index >= 0) state.saved.favorites.splice(index, 1); else state.saved.favorites.push(id);
  persistSaved(); updatePersonalControls(); applyFilters(); showToast(index >= 0 ? "Eliminada de favoritas" : "Guardada como favorita");
}

function updateProgress() {
  const id = String(state.selectedId);
  if (el.progressRoute.value) state.saved.progress[id] = el.progressRoute.value; else delete state.saved.progress[id];
  persistSaved(); applyFilters(); showToast("Estado personal actualizado");
}

async function shareSelected() {
  syncUrl(true);
  const url = location.href;
  try { await navigator.clipboard.writeText(url); showToast("Enlace copiado"); }
  catch { window.prompt("Copia este enlace:", url); }
}

function downloadSelected() {
  const feature = featureById(state.selectedId);
  const blob = new Blob([JSON.stringify({ type: "FeatureCollection", metadata: { source: state.data.metadata.source, license: state.data.metadata.license, datasetUpdatedAt: state.data.metadata.datasetUpdatedAt }, features: [feature] }, null, 2)], { type: "application/geo+json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `via-verde-${String(feature.id)}.geojson`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
  showToast("GeoJSON preparado");
}

function clearFilters() {
  [el.search, el.community, el.province, el.status, el.surface, el.vehicle, el.lengthRange, el.savedFilter].forEach((control) => { control.value = ""; });
  el.sort.value = "name";
  applyFilters({ fit: true });
}

function openSidebar() { el.sidebar.classList.add("open"); el.mobileScrim.hidden = false; }
function closeSidebar() { el.sidebar.classList.remove("open"); el.mobileScrim.hidden = true; }
function showToast(message) { el.toast.textContent = message; el.toast.hidden = false; clearTimeout(showToast.timer); showToast.timer = setTimeout(() => { el.toast.hidden = true; }, 2200); }

function bindEvents() {
  [el.search, el.community, el.province, el.status, el.surface, el.vehicle, el.lengthRange, el.sort, el.savedFilter].forEach((control) => control.addEventListener(control === el.search ? "input" : "change", () => applyFilters()));
  el.colorMode.addEventListener("change", () => { state.colorMode = el.colorMode.value; renderList(); renderMap(); renderLegend(); syncUrl(false); });
  document.getElementById("clear-filters").addEventListener("click", clearFilters);
  document.getElementById("fit-results").addEventListener("click", () => fitFeatures(state.filtered));
  document.getElementById("detail-close").addEventListener("click", () => closeDetail());
  document.getElementById("zoom-route").addEventListener("click", () => fitFeatures([featureById(state.selectedId)]));
  document.getElementById("share-route").addEventListener("click", shareSelected);
  document.getElementById("download-route").addEventListener("click", downloadSelected);
  el.favoriteRoute.addEventListener("click", toggleFavorite);
  el.progressRoute.addEventListener("change", updateProgress);
  document.getElementById("open-sidebar").addEventListener("click", openSidebar);
  document.getElementById("close-sidebar").addEventListener("click", closeSidebar);
  el.mobileScrim.addEventListener("click", closeSidebar);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openSidebar(); el.search.focus(); }
    if (event.key === "Escape") { closeSidebar(); if (!el.detailCard.hidden) closeDetail(); }
  });
  window.addEventListener("popstate", () => { restoreUrlState(); applyFilters(); if (state.selectedId) selectRoute(state.selectedId, true, false); });
}

function setupPwa() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js").catch(() => {});
  let installPrompt;
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installPrompt = event; el.installApp.hidden = false; });
  el.installApp.addEventListener("click", async () => { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; el.installApp.hidden = true; });
}

Promise.all([
  fetch("data/vias-verdes.geojson").then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); }),
  fetch("data/observatorio.json").then((response) => response.ok ? response.json() : { routes: {} }).catch(() => ({ routes: {} }))
]).then(([data, editorial]) => {
  state.data = data;
  state.editorial = editorial;
  populateFilters();
  restoreUrlState();
  updateStats();
  bindEvents();
  applyFilters();
  el.loading.hidden = true;
  map.invalidateSize(false);
  if (state.selectedId && featureById(state.selectedId)) selectRoute(state.selectedId, true, false); else fitFeatures(state.filtered);
  setupPwa();
}).catch((error) => {
  console.error(error);
  el.loading.hidden = true;
  el.errorMessage.querySelector("span").textContent = error && error.message ? error.message : String(error);
  el.errorMessage.hidden = false;
});
