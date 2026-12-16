import test from "node:test";
import assert from "node:assert/strict";
import {
  activeFilterCount, buildUrlQuery, emptyFilters, filterFeatures, normalize, parseLengthRange,
  parseUrlState, routeCategory, routeColor, sortFeatures,
} from "../web/js/logic.js";
import { compact, join, plural } from "../web/js/format.js";

const makeFeature = (id, name, lengthKm, overrides = {}) => ({ id, properties: {
  name, lengthKm, alternativeNames: [], communities: ["Castilla y León"], provinces: ["Salamanca"],
  physicalStatuses: ["En servicio"], surfaces: ["Pavimentado"], vehicles: ["Peatón+bici"], ...overrides,
} });
const features = [makeFeature("1", "Vía del Águeda", 20), makeFeature("2", "Ruta Corta", 8, { provinces: ["Zamora"] })];
const saved = { favorites: ["1"], progress: { 2: "completed" } };
const filters = (overrides = {}) => ({ ...emptyFilters(), ...overrides });
const ids = (list) => list.map((feature) => feature.id);

test("normaliza tildes y mayúsculas", () => assert.equal(normalize("ÁGUEDA"), "agueda"));
test("interpreta rangos", () => {
  assert.deepEqual(parseLengthRange("15-40"), [15, 40]);
  assert.equal(parseLengthRange("abc"), null);
});
test("busca sin tildes", () => assert.deepEqual(ids(filterFeatures(features, filters({ query: "agueda" }), saved)), ["1"]));
test("filtra por provincia y longitud", () => assert.deepEqual(ids(filterFeatures(features, filters({ province: "Zamora", lengthRange: "0-15" }), saved)), ["2"]));
test("filtra por estado físico", () => assert.deepEqual(ids(filterFeatures(features, filters({ status: "Fuera de servicio" }), saved)), []));
test("filtra favoritos y progreso", () => {
  assert.deepEqual(ids(filterFeatures(features, filters({ saved: "favorite" }), saved)), ["1"]);
  assert.deepEqual(ids(filterFeatures(features, filters({ saved: "completed" }), saved)), ["2"]);
});
test("ordena por longitud", () => assert.deepEqual(ids(sortFeatures(features, "length-asc")), ["2", "1"]));
test("detecta categorías mixtas", () => assert.equal(routeCategory(makeFeature("3", "Mixta", 5, { surfaces: ["Pavimentado", "Tierra"] }), "surface"), "Firme mixto"));
test("usa color de reserva para categorías sin paleta", () => assert.equal(routeColor(makeFeature("4", "X", 1, { physicalStatuses: ["Otro"] }), "status"), "#6f796f"));
test("cuenta filtros activos sin contar orden", () => assert.equal(activeFilterCount(filters({ query: "ruta", province: "Zamora", sort: "length-asc" })), 2));

test("lee el estado de la URL con valores por defecto", () => {
  const state = parseUrlState("?q=agueda&length=0-15&color=surface&via=123");
  assert.equal(state.filters.query, "agueda");
  assert.equal(state.filters.lengthRange, "0-15");
  assert.equal(state.filters.sort, "name");
  assert.equal(state.colorMode, "surface");
  assert.equal(state.selectedId, "123");
});
test("ignora modos de color desconocidos", () => assert.equal(parseUrlState("?color=nope").colorMode, "status"));
test("construye la URL omitiendo valores por defecto", () => {
  assert.equal(buildUrlQuery({ filters: emptyFilters(), colorMode: "status", selectedId: null }), "");
  const query = buildUrlQuery({ filters: filters({ province: "Zamora", sort: "length-desc" }), colorMode: "vehicle", selectedId: "9" });
  assert.deepEqual(parseUrlState(query), { filters: filters({ province: "Zamora", sort: "length-desc" }), colorMode: "vehicle", selectedId: "9" });
});

test("formatea listas y plurales", () => {
  assert.equal(join([], "vacío"), "vacío");
  assert.equal(compact(["a", "b", "c"], 2), "a · b +1");
  assert.equal(plural(1, "vía", "vías"), "1 vía");
});
