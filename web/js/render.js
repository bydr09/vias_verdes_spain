// Pintado del listado, la leyenda y la ficha de cada vía.
import { h, externalLink } from "./dom.js";
import { compact, formatDate, formatKm, formatNumber, join } from "./format.js";
import { COLOR_MODES, legendItems, routeColor } from "./logic.js";
import { isFavorite } from "./storage.js";

const PROGRESS_LABELS = { pending: "Pendiente", completed: "Recorrida" };

function savedBadges(id, saved) {
  const badges = [];
  if (isFavorite(saved, id)) badges.push(h("span", { title: "Favorita" }, "★"));
  const progress = PROGRESS_LABELS[saved.progress[String(id)]];
  if (progress) badges.push(h("span", { title: progress }, progress));
  return badges.length ? h("span", { class: "saved-badges" }, badges) : null;
}

export function renderList(container, features, { selectedId, colorMode, saved }) {
  if (!features.length) {
    container.replaceChildren(h("div", { class: "empty-list" }, h("strong", {}, "No hay resultados"), "Prueba con otro nombre o elimina algún filtro."));
    return;
  }
  container.replaceChildren(...features.map((feature) => {
    const p = feature.properties;
    const active = String(feature.id) === String(selectedId);
    return h("button", { class: `route-card${active ? " active" : ""}`, type: "button", dataset: { id: feature.id }, "aria-pressed": String(active) },
      h("span", { class: "route-mark", style: { "--route-color": routeColor(feature, colorMode) } }),
      h("span", {}, h("strong", {}, p.name), h("small", {}, join(p.provinces, join(p.communities, "Ubicación no indicada"))), savedBadges(feature.id, saved)),
      h("span", { class: "route-distance" }, formatKm(p.lengthKm)));
  }));
}

export function renderLegend(container, features, colorMode) {
  container.replaceChildren(
    h("strong", {}, COLOR_MODES[colorMode]),
    ...legendItems(features, colorMode).map((item) => h("span", {}, h("i", { style: { "--legend-color": item.color } }), item.label)),
  );
}

function renderEvidence(container, metadata, evidence) {
  container.replaceChildren(
    h("p", {}, h("strong", {}, "Cartografía:"), ` ${metadata.source}.`),
    h("p", {}, h("strong", {}, "Actualización del conjunto:"), ` ${formatDate(metadata.datasetUpdatedAt)}.`),
    h("p", {}, h("strong", {}, "Licencia:"), ` ${metadata.license}.`),
    ...evidence.map((item) => h("p", {},
      externalLink(item.url, item.publisher || "Fuente verificada"), h("br"),
      h("small", {}, `${item.claim || ""} · comprobado ${formatDate(item.checkedAt)}`))),
    h("p", { class: "evidence-note" }, "La cartografía no demuestra por sí sola apertura oficial ni transitabilidad actual."),
  );
}

function renderTimeline(container, counter, items) {
  counter.textContent = items.length ? `(${items.length})` : "";
  if (!items.length) {
    container.replaceChildren(h("p", { class: "empty-timeline" }, "Todavía no hay hitos editoriales verificados para esta vía."));
    return;
  }
  container.replaceChildren(...items.map((item) => h("article", {},
    h("time", { datetime: item.date }, formatDate(item.date)), h("strong", {}, item.title), h("p", {}, item.summary),
    item.sourceUrl ? externalLink(item.sourceUrl, "Fuente ↗") : null)));
}

export function renderDetail(el, feature, { metadata, editorial, saved }) {
  const p = feature.properties;
  el.detailName.textContent = p.name;
  el.detailAlt.textContent = join(p.alternativeNames, "");
  el.detailAlt.hidden = !p.alternativeNames.length;
  el.detailPlace.replaceChildren(...p.communities.map((value) => h("span", {}, value)), h("br"), h("span", {}, join(p.provinces, "Provincia no indicada")));
  el.detailLength.textContent = formatKm(p.lengthKm);
  el.detailStatus.textContent = compact(p.physicalStatuses, 2);
  el.detailSurface.textContent = compact(p.surfaces, 4);
  el.detailVehicles.textContent = compact(p.vehicles, 3);
  el.detailSituations.textContent = compact(p.situations, 4);
  el.detailOwner.textContent = compact(p.owners, 4);
  el.detailSegments.textContent = formatNumber(p.sourceSegments);
  renderEvidence(el.detailEvidence, metadata, editorial.evidence || []);
  renderTimeline(el.detailTimeline, el.timelineCount, editorial.timeline || []);
  renderPersonalControls(el, feature.id, saved);
}

export function renderPersonalControls(el, id, saved) {
  const favorite = isFavorite(saved, id);
  el.favoriteRoute.setAttribute("aria-pressed", String(favorite));
  el.favoriteRoute.textContent = favorite ? "★ Favorita" : "☆ Favorita";
  el.progressRoute.value = saved.progress[String(id)] || "";
}
