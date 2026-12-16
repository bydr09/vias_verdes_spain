// Construcción segura del DOM: todo el texto entra como nodos de texto, nunca como HTML.

/**
 * Crea un elemento. `props` admite `class`, `style` (variables CSS incluidas),
 * `dataset` y cualquier atributo; los valores `null`, `undefined` y `false` se omiten.
 * Los hijos pueden ser nodos, textos, números o arrays anidados.
 */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "style") Object.entries(value).forEach(([property, styleValue]) => node.style.setProperty(property, styleValue));
    else if (name === "dataset") Object.assign(node.dataset, value);
    else node.setAttribute(name, value === true ? "" : String(value));
  }
  node.append(...flatten(children));
  return node;
}

function flatten(children) {
  return children.flat(Infinity).filter((child) => child != null && child !== false).map((child) => (child instanceof Node ? child : String(child)));
}

/** Devuelve la URL si es HTTP(S) y sin credenciales; si no, `null`. */
export function safeUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value, location.href);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Enlace externo en otra pestaña; si la URL no es segura, solo el texto. */
export function externalLink(url, text) {
  const href = safeUrl(url);
  return href ? h("a", { href, target: "_blank", rel: "noopener noreferrer" }, text) : h("span", {}, text);
}
