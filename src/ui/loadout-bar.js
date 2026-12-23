import { SLOT_LIMITS, TOTAL_TRAIT_SLOTS, TRAIT_TYPES } from "../config.js";
import { equippedCount } from "../domain/loadout.js";
import { h } from "./dom.js";
import { typeClass } from "./format.js";

// "Your build" bar: one row of trait slots. Filled slots open their trait; × removes it.
export function createLoadoutBar({ list, summary, reset }, { actions, onOpen }) {
  reset.addEventListener("click", () => actions.resetBuild());

  function slot(type, trait, selectedId) {
    const selected = trait?.id === selectedId;
    const row = h("div", {
      className: `slot-row${trait ? " filled" : ""}${trait && selected ? " selected" : ""}`,
      title: trait ? `${type}: ${trait.name} (${trait.className})` : `${type}: empty`,
    },
    h("span", { className: `slot-label ${typeClass(type)}`, text: type }),
    h("span", { className: trait ? "slot-name" : "slot-empty", text: trait ? trait.name : "Empty" }),
    h("span", { className: "slot-class", text: trait ? trait.className : "" }));
    if (!trait) return row;

    row.prepend(h("button", {
      type: "button", className: "slot-open",
      attrs: { "aria-label": `Show details for ${trait.name}`, "aria-pressed": String(selected) },
      on: { click: () => onOpen(trait.id) },
    }));
    row.append(h("button", {
      type: "button", className: "remove-slot", text: "×",
      attrs: { "aria-label": `Remove ${trait.name} from character` },
      on: { click: () => actions.removeTrait(trait.id) },
    }));
    return row;
  }

  return {
    select: (state) => [state.loadout, state.selectedId, state.traitsById],
    render({ loadout, selectedId, traitsById }) {
      summary.textContent = `${equippedCount(loadout)} / ${TOTAL_TRAIT_SLOTS} equipped`;
      list.replaceChildren(...TRAIT_TYPES.flatMap((type) => Array.from(
        { length: SLOT_LIMITS[type] },
        (_, index) => slot(type, traitsById.get(loadout[type][index]), selectedId),
      )));
    },
  };
}
