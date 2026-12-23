// State transitions triggered by the UI. Views call actions; only actions call store.update.
import { assignTrait, createEmptyLoadout, removeTrait } from "../domain/loadout.js";
import { EMPTY_FILTERS } from "../domain/trait-filter.js";

export function createActions(store, { notify }) {
  const traitById = (id) => store.getState().traitsById.get(id);

  return {
    selectClass(className) {
      store.update({ activeClass: className });
    },
    selectTrait(traitId) {
      store.update({ selectedId: traitId });
    },
    setFilters(patch) {
      store.update((state) => ({ filters: { ...state.filters, ...patch } }));
    },
    clearFilters() {
      store.update({ filters: EMPTY_FILTERS });
    },
    assignTrait(traitId) {
      const trait = traitById(traitId);
      const result = assignTrait(store.getState().loadout, trait);
      if (result.status === "equipped") return;
      if (result.status === "full") {
        notify(`All ${trait.type.toLowerCase()} slots are full. Remove one before assigning another.`);
        return;
      }
      store.update({ loadout: result.loadout });
      notify(`${trait.name} added to your character.`);
    },
    removeTrait(traitId) {
      const trait = traitById(traitId);
      store.update((state) => ({ loadout: removeTrait(state.loadout, trait) }));
      notify(`${trait.name} removed from your character.`);
    },
    resetBuild() {
      store.update({ loadout: createEmptyLoadout() });
      notify("Character build cleared.");
    },
  };
}
