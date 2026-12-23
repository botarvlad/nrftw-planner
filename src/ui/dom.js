// Tiny DOM helpers so views read as structure, not as long createElement sequences.

// h("button", { className: "x", text: "Go", attrs: { "aria-label": "Go" }, on: { click } }, ...children)
// Props are applied in order; `undefined`/`null` props and children are skipped.
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (key === "attrs") {
      for (const [name, attr] of Object.entries(value)) if (attr != null) node.setAttribute(name, String(attr));
    } else if (key === "on") {
      for (const [event, handler] of Object.entries(value)) node.addEventListener(event, handler);
    } else if (key === "text") {
      node.textContent = String(value);
    } else {
      node[key] = value;
    }
  }
  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}

// Read-only label chip (keyword tag, type pill).
export const tag = (text, className = "keyword-chip") => h("span", { className, text });
