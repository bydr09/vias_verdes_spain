// Punto de entrada: carga los datos, conecta los controles y coordina mapa, listado y ficha.
import { FILTERS, activeFilterCount, buildUrlQuery, emptyFilters, filterFeatures, parseUrlState, sortFeatures } from "./logic.js";
import { formatDate, formatKm, formatNumber, plural } from "./format.js";
import { createRouteMap } from "./map.js";
import { renderDetail, renderLegend, renderList, renderPersonalControls } from "./render.js";
import { loadSaved, setProgress, toggleFavorite } from "./storage.js";
import { setupPwa } from "./pwa.js";

const MOBILE_BREAKPOINT = 650;

const camel = (id) => id.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
const el = Object.fromEntries([
  "color-mode", "route-list", "result-label", "route-total", "km-total", "province-total", "dataset-date", "active-filter-count",
  "map-key", "detail-card", "detail-name", "detail-alt", "detail-place", "detail-length", "detail-status", "detail-surface",
  "detail-vehicles", "detail-situations", "detail-owner", "detail-segments", "detail-evidence", "detail-timeline", "timeline-count",
  "favorite-route", "progress-route", "loading", "error-message", "sidebar", "mobile-scrim", "toast", "install-app",
].map((id) => [camel(id), document.getElementById(id)]));
const controls = Object.fromEntries(FILTERS.map((filter) => [filter.key, document.getElementById(filter.control)]));

const state = {
  data: null,
  byId: new Map(),
  editorial: { routes: {} },
  filtered: [],
  filters: emptyFilters(),
  colorMode: "status",
  selectedId: null,
  saved: loadSaved(),
};

const map = createRouteMap("map", { onSelect: (id) => selectRoute(id, { zoom: true }) });
const selectedFeature = () => state.byId.get(String(state.selectedId));

// --- Estado <-> controles <-> URL -------------------------------------------------

function writeControls() {
  FILTERS.forEach((filter) => { controls[filter.key].value = state.filters[filter.key]; });
  el.colorMode.value = state.colorMode;
}

function readControls() {
  state.filters = Object.fromEntries(FILTERS.map((filter) => [filter.key, controls[filter.key].value.trim()]));
}

function restoreUrlState() {
  Object.assign(state, parseUrlState(location.search));
  writeControls();
}

function syncUrl(push = false) {
  const url = `${location.pathname}${buildUrlQuery(state)}`;
  history[push ? "pushState" : "replaceState"]({}, "", url);
}

// --- Pintado ------------------------------------------------------------------------

function render() {
  const km = state.filtered.reduce((sum, feature) => sum + Number(feature.properties.lengthKm || 0), 0);
  el.resultLabel.textContent = `${plural(state.filtered.length, "itinerario", "itinerarios")} · ${formatKm(km)}`;
  renderList(el.routeList, state.filtered, state);
  renderLegend(el.mapKey, state.filtered, state.colorMode);
  map.update({ visibleIds: new Set(state.filtered.map((feature) => String(feature.id))), colorMode: state.colorMode, selectedId: state.selectedId });
}

function updateStats() {
  const { features, metadata } = state.data;
  const km = features.reduce((sum, feature) => sum + Number(feature.properties.lengthKm || 0), 0);
  el.routeTotal.textContent = formatNumber(metadata.routeCount);
  el.kmTotal.textContent = formatNumber(Math.round(km));
  el.provinceTotal.textContent = formatNumber(new Set(features.flatMap((feature) => feature.properties.provinces)).size);
  el.datasetDate.textContent = `Cartografía actualizada el ${formatDate(metadata.datasetUpdatedAt)}. Copia generada el ${formatDate(metadata.generatedAt)}.`;
}

function populateFilters() {
  FILTERS.filter((filter) => filter.property).forEach((filter) => {
    const values = [...new Set(state.data.features.flatMap((feature) => feature.properties[filter.property] || []))].sort((a, b) => a.localeCompare(b, "es"));
    values.forEach((value) => controls[filter.key].add(new Option(value, value)));
  });
}

// --- Acciones -----------------------------------------------------------------------

function applyFilters({ fit = false } = {}) {
  readControls();
  state.filtered = sortFeatures(filterFeatures(state.data.features, state.filters, state.saved), state.filters.sort);
  if (state.selectedId && !state.filtered.some((feature) => String(feature.id) === String(state.selectedId))) hideDetail();
  const count = activeFilterCount(state.filters);
  el.activeFilterCount.textContent = count ? `(${count})` : "";
  render();
  syncUrl(false);
  if (fit) map.fit(state.filtered);
}

function selectRoute(id, { zoom = false, push = true } = {}) {
  const feature = state.byId.get(String(id));
  if (!feature) return;
  state.selectedId = String(feature.id);
  renderDetail(el, feature, { metadata: state.data.metadata, editorial: state.editorial.routes[state.selectedId] || {}, saved: state.saved });
  el.detailCard.hidden = false;
  render();
  if (zoom) map.fit([feature]);
  if (window.innerWidth <= MOBILE_BREAKPOINT) closeSidebar();
  syncUrl(push);
}

function hideDetail() {
  state.selectedId = null;
  el.detailCard.hidden = true;
}

function closeDetail() {
  hideDetail();
  render();
  syncUrl(false);
}

function onToggleFavorite() {
  const added = toggleFavorite(state.saved, state.selectedId);
  renderPersonalControls(el, state.selectedId, state.saved);
  applyFilters();
  showToast(added ? "Guardada como favorita" : "Eliminada de favoritas");
}

function onProgressChange() {
  setProgress(state.saved, state.selectedId, el.progressRoute.value);
  applyFilters();
  showToast("Estado personal actualizado");
}

async function shareSelected() {
  syncUrl(true);
  try { await navigator.clipboard.writeText(location.href); showToast("Enlace copiado"); }
  catch { window.prompt("Copia este enlace:", location.href); }
}

function downloadSelected() {
  const feature = selectedFeature();
  if (!feature) return;
  const { source, license, datasetUpdatedAt } = state.data.metadata;
  const blob = new Blob([JSON.stringify({ type: "FeatureCollection", metadata: { source, license, datasetUpdatedAt }, features: [feature] }, null, 2)], { type: "application/geo+json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `via-verde-${feature.id}.geojson`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
  showToast("GeoJSON preparado");
}

function clearFilters() {
  state.filters = emptyFilters();
  FILTERS.forEach((filter) => { controls[filter.key].value = state.filters[filter.key]; });
  applyFilters({ fit: true });
}

function openSidebar() { el.sidebar.classList.add("open"); el.mobileScrim.hidden = false; }
function closeSidebar() { el.sidebar.classList.remove("open"); el.mobileScrim.hidden = true; }

let toastTimer;
function showToast(message) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
}

// --- Eventos ------------------------------------------------------------------------

function bindEvents() {
  FILTERS.forEach((filter) => controls[filter.key].addEventListener(filter.event || "change", () => applyFilters()));
  el.colorMode.addEventListener("change", () => { state.colorMode = el.colorMode.value; render(); syncUrl(false); });
  el.routeList.addEventListener("click", (event) => {
    const card = event.target.closest("[data-id]");
    if (card) selectRoute(card.dataset.id, { zoom: true });
  });
  const on = (id, handler) => document.getElementById(id).addEventListener("click", handler);
  on("clear-filters", clearFilters);
  on("fit-results", () => map.fit(state.filtered));
  on("detail-close", closeDetail);
  on("zoom-route", () => { const feature = selectedFeature(); if (feature) map.fit([feature]); });
  on("share-route", shareSelected);
  on("download-route", downloadSelected);
  on("open-sidebar", openSidebar);
  on("close-sidebar", closeSidebar);
  el.favoriteRoute.addEventListener("click", onToggleFavorite);
  el.progressRoute.addEventListener("change", onProgressChange);
  el.mobileScrim.addEventListener("click", closeSidebar);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openSidebar(); controls.query.focus(); }
    if (event.key === "Escape") { closeSidebar(); if (!el.detailCard.hidden) closeDetail(); }
  });
  window.addEventListener("popstate", () => {
    restoreUrlState();
    const selected = state.selectedId;
    hideDetail();
    applyFilters();
    if (selected) selectRoute(selected, { zoom: true, push: false });
  });
}

// --- Arranque -----------------------------------------------------------------------

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} al cargar ${url}`);
  return response.json();
}

async function init() {
  try {
    const [data, editorial] = await Promise.all([
      loadJson("data/vias-verdes.geojson"),
      loadJson("data/observatorio.json").catch(() => ({ routes: {} })),
    ]);
    state.data = data;
    state.editorial = editorial;
    state.byId = new Map(data.features.map((feature) => [String(feature.id), feature]));
    map.setFeatures(data.features);
    populateFilters();
    restoreUrlState();
    const selected = state.selectedId;
    state.selectedId = null;
    updateStats();
    bindEvents();
    applyFilters();
    el.loading.hidden = true;
    map.invalidateSize();
    if (selected && state.byId.has(selected)) selectRoute(selected, { zoom: true, push: false });
    else map.fit(state.filtered);
    setupPwa(el.installApp);
  } catch (error) {
    console.error(error);
    el.loading.hidden = true;
    el.errorMessage.querySelector("span").textContent = error?.message || String(error);
    el.errorMessage.hidden = false;
  }
}

init();
