import test from "node:test";
import assert from "node:assert/strict";
import { activeFilterCount, filterFeatures, normalize, parseLengthRange, routeCategory, sortFeatures } from "../web/logic.js";

const makeFeature = (id, name, lengthKm, overrides = {}) => ({ id, properties: {
  name, lengthKm, alternativeNames: [], communities: ["Castilla y León"], provinces: ["Salamanca"],
  physicalStatuses: ["En servicio"], surfaces: ["Pavimentado"], vehicles: ["Peatón+bici"], ...overrides
} });
const features = [makeFeature("1", "Vía del Águeda", 20), makeFeature("2", "Ruta Corta", 8, { provinces: ["Zamora"] })];
const emptyFilters = { query: "", community: "", province: "", status: "", surface: "", vehicle: "", lengthRange: "", saved: "" };
const saved = { favorites: ["1"], progress: { "2": "completed" } };

test("normaliza tildes y mayúsculas", () => assert.equal(normalize("ÁGUEDA"), "agueda"));
test("interpreta rangos", () => assert.deepEqual(parseLengthRange("15-40"), [15, 40]));
test("busca sin tildes", () => assert.deepEqual(filterFeatures(features, { ...emptyFilters, query: "agueda" }, saved).map((f) => f.id), ["1"]));
test("filtra por provincia y longitud", () => assert.deepEqual(filterFeatures(features, { ...emptyFilters, province: "Zamora", lengthRange: "0-15" }, saved).map((f) => f.id), ["2"]));
test("filtra favoritos y progreso", () => {
  assert.deepEqual(filterFeatures(features, { ...emptyFilters, saved: "favorite" }, saved).map((f) => f.id), ["1"]);
  assert.deepEqual(filterFeatures(features, { ...emptyFilters, saved: "completed" }, saved).map((f) => f.id), ["2"]);
});
test("ordena por longitud", () => assert.deepEqual(sortFeatures(features, "length-asc").map((f) => f.id), ["2", "1"]));
test("detecta categorías mixtas", () => assert.equal(routeCategory(makeFeature("3", "Mixta", 5, { surfaces: ["Pavimentado", "Tierra"] }), "surface"), "Firme mixto"));
test("cuenta filtros activos sin contar orden", () => assert.equal(activeFilterCount({ ...emptyFilters, query: "ruta", province: "Zamora" }), 2));
