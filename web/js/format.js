// Formateo de textos para la interfaz (sin DOM).

const DATE_FORMAT = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" });

export function join(values, empty) {
  return values && values.length ? values.join(" · ") : empty;
}

export function compact(values, limit) {
  if (!values || !values.length) return "Sin especificar";
  if (values.length <= limit) return values.join(" · ");
  return `${values.slice(0, limit).join(" · ")} +${values.length - limit}`;
}

export function formatKm(value) {
  return `${Number(value || 0).toLocaleString("es-ES", { maximumFractionDigits: 1 })} km`;
}

export function formatNumber(value) {
  return Number(value || 0).toLocaleString("es-ES");
}

export function formatDate(value) {
  return value ? DATE_FORMAT.format(new Date(`${value}T12:00:00`)) : "fecha no indicada";
}

export function plural(count, singular, pluralForm) {
  return `${formatNumber(count)} ${count === 1 ? singular : pluralForm}`;
}
