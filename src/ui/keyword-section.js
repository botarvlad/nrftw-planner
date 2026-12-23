import { h } from "./dom.js";

// Keyword chips with definition tooltips. Hover or focus shows a definition; click filters by keyword.
export function keywordSection(keywords, { keywordDefinitions, boundary, onSelect }) {
  const tooltips = keywords.map((keyword, index) => h("div", {
    id: `keyword-definition-${index}`,
    className: "keyword-tooltip",
    attrs: { role: "tooltip" },
    text: keywordDefinitions.get(keyword),
    hidden: true,
  }));

  // Shows one tooltip (or none), flipping it above the chips when it would overflow `boundary`.
  const showDefinition = (active) => {
    for (const tooltip of tooltips) tooltip.hidden = tooltip !== active;
    if (!active) return;
    active.classList.remove("above");
    if (active.getBoundingClientRect().bottom > boundary.getBoundingClientRect().bottom) active.classList.add("above");
  };

  const chips = keywords.map((keyword, index) => h("button", {
    type: "button",
    className: "keyword-chip",
    text: keyword,
    attrs: { "aria-label": `Filter by keyword ${keyword}`, "aria-describedby": tooltips[index].id },
    on: {
      pointerenter: () => showDefinition(tooltips[index]),
      focus: () => showDefinition(tooltips[index]),
      click: () => {
        onSelect(keyword);
        showDefinition(tooltips[index]);
      },
    },
  }));

  const section = h("div", { className: "keyword-section" },
    h("div", { className: "keyword-heading", text: "Keywords" }),
    h("div", { className: "keyword-list" }, chips),
    tooltips);
  section.addEventListener("pointerleave", () => {
    const focused = document.activeElement.getAttribute("aria-describedby");
    showDefinition(tooltips.find((tooltip) => tooltip.id === focused && !tooltip.hidden));
  });
  section.addEventListener("focusout", (event) => {
    if (!section.contains(event.relatedTarget)) showDefinition();
  });
  return section;
}
