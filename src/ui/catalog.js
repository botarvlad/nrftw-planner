import { isEquipped } from "../domain/loadout.js";
import { filterTraits, hasActiveFilters } from "../domain/trait-filter.js";
import { h, tag } from "./dom.js";
import { formatCost, plural, typeClass } from "./format.js";

// Catalog heading, result count, filter note and the trait card grid.
export function createCatalog({ activeClass, title, results, filterNote, grid }, { actions }) {
  function traitCard(trait, { selected, equipped }) {
    return h(
      "button",
      {
        type: "button",
        className: `trait-card${selected ? " selected" : ""}`,
        attrs: { "aria-pressed": String(selected) },
        on: { click: () => actions.selectTrait(trait.id) },
      },
      equipped ? h("span", { className: "equipped-mark", text: "✓ Equipped" }) : null,
      h("div", { className: "trait-card-top" },
        h("h2", { text: trait.name }),
        h("span", { className: "tier-label", text: `Tier ${trait.tier}` })),
      h("div", { className: "card-class", text: trait.className }),
      h("div", { className: "card-meta" },
        tag(trait.type, `type-pill ${typeClass(trait.type)}`),
        h("span", { className: `trait-cost${Number.isFinite(trait.cost) ? "" : " unavailable"}`, text: formatCost(trait.cost) })),
      h("div", { className: "card-keywords" }, trait.keywords.slice(0, 2).map((keyword) => tag(keyword))),
    );
  }

  return {
    select: (state) => [state.traits, state.keywordDefinitions, state.filters, state.activeClass, state.selectedId, state.loadout],
    render(state) {
      const filtered = hasActiveFilters(state.filters);
      activeClass.textContent = filtered ? "All classes" : state.activeClass || "All classes";
      title.textContent = filtered
        ? "Search results"
        : state.activeClass ? `${state.activeClass} traits` : "Trait compendium";

      const visible = filterTraits(state.traits, state);
      results.textContent = plural(visible.length, "trait");
      filterNote.textContent = filtered && state.activeClass
        ? `Filters search all classes; “${state.activeClass}” is not restricting these results.`
        : "";

      if (!visible.length) {
        grid.replaceChildren(h("div", {
          className: "empty-results",
          text: "No traits match these filters. Try a different keyword or clear the filters.",
        }));
        return;
      }
      grid.replaceChildren(...visible.map((trait) => traitCard(trait, {
        selected: trait.id === state.selectedId,
        equipped: isEquipped(state.loadout, trait.id),
      })));
    },
    revealSelected() {
      grid.querySelector(".trait-card[aria-pressed='true']")?.scrollIntoView({ block: "nearest" });
    },
  };
}
