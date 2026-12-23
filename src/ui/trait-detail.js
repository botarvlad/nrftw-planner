import { isEquipped, isTypeFull } from "../domain/loadout.js";
import { h, tag } from "./dom.js";
import { formatCost, typeClass } from "./format.js";
import { keywordSection } from "./keyword-section.js";
import { createPager } from "./pager.js";
import { createWorkedExample } from "./worked-example.js";

// Right-rail details for the selected trait: fixed header, paginated body, pager and assign button.
export function createTraitDetail({ root, index }, { actions, examples }) {
  const pager = createPager(root, { label: "Trait details pages" });
  const workedExample = createWorkedExample(examples, { onLayoutChange: () => pager.paginate() });

  const emptyState = () => h("div", { className: "detail-empty" },
    h("span", { className: "empty-glyph", text: "✦", attrs: { "aria-hidden": "true" } }),
    h("h2", { text: "Select a trait" }),
    h("p", { text: "Choose any trait in the compendium to read its effect and add it to your character." }));

  function assignButton(trait, loadout) {
    if (isEquipped(loadout, trait.id)) {
      return h("button", {
        type: "button", className: "assign-button", text: "Remove from character",
        on: { click: () => actions.removeTrait(trait.id) },
      });
    }
    const full = isTypeFull(loadout, trait.type);
    return h("button", {
      type: "button", className: "assign-button",
      text: full ? `${trait.type} slots full` : "Assign to character",
      disabled: full,
      on: { click: () => actions.assignTrait(trait.id) },
    });
  }

  return {
    select: (state) => [state.selectedId, state.traits, state.traitsById, state.keywordDefinitions, state.loadout],
    render({ selectedId, traits, traitsById, keywordDefinitions, loadout }) {
      const trait = traitsById.get(selectedId);
      if (!trait) {
        index.textContent = "—";
        root.replaceChildren(emptyState());
        return;
      }

      index.textContent = `${String(traits.indexOf(trait) + 1).padStart(3, "0")} / ${traits.length}`;
      const head = h("div", { className: "detail-head" },
        h("div", { className: "detail-origin", text: `${trait.className} · Tier ${trait.tier}` }),
        h("h2", { className: "detail-title", text: trait.name }),
        h("div", { className: "detail-badges" },
          tag(trait.type, `type-pill ${typeClass(trait.type)}`),
          h("span", { className: `detail-cost${Number.isFinite(trait.cost) ? "" : " unavailable"}`, text: formatCost(trait.cost) })));
      const pages = h("div", { className: "detail-pages" },
        h("p", { className: "detail-description", text: trait.description || "Description not available in the supplied screenshots." }));
      root.replaceChildren(head, pages);

      if (trait.keywords.length) {
        pages.append(keywordSection(trait.keywords, {
          keywordDefinitions,
          boundary: pages,
          onSelect: (keyword) => actions.setFilters({ keyword }),
        }));
      }
      pages.append(workedExample(trait));
      root.append(pager.element(), assignButton(trait, loadout));
      pager.paginate(trait.id);
    },
    paginate: () => pager.paginate(),
    hideTooltip() {
      const tooltip = root.querySelector(".keyword-tooltip:not([hidden])");
      if (tooltip) tooltip.hidden = true;
    },
  };
}
