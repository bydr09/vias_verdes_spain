// Favoritos y estado personal (pendiente/recorrida), guardados solo en este navegador.

const STORAGE_KEY = "vias-verdes-personal-v1";
const PROGRESS_VALUES = new Set(["pending", "completed"]);

export function loadSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const progress = Object.fromEntries(Object.entries(value.progress || {}).filter(([, status]) => PROGRESS_VALUES.has(status)));
    return { favorites: Array.isArray(value.favorites) ? value.favorites.map(String) : [], progress };
  } catch {
    return { favorites: [], progress: {} };
  }
}

function persist(saved) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* almacenamiento no disponible */ }
}

export function isFavorite(saved, id) {
  return saved.favorites.includes(String(id));
}

/** Alterna la favorita y devuelve `true` si queda marcada. */
export function toggleFavorite(saved, id) {
  const key = String(id);
  const index = saved.favorites.indexOf(key);
  if (index >= 0) saved.favorites.splice(index, 1); else saved.favorites.push(key);
  persist(saved);
  return index < 0;
}

export function setProgress(saved, id, status) {
  const key = String(id);
  if (PROGRESS_VALUES.has(status)) saved.progress[key] = status; else delete saved.progress[key];
  persist(saved);
}
