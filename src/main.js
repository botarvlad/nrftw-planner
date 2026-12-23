// Entry point: loads data, creates the store, wires views and global shortcuts.
import { createActions } from "./app/actions.js";
import { loadTraitCatalog } from "./data/trait-catalog.js";
import { EMPTY_FILTERS } from "./domain/trait-filter.js";
import { traitExamples } from "./examples/index.js";
import { readLoadout, writeLoadout } from "./store/loadout-storage.js";
import { connect, createStore } from "./store/store.js";
import { createCatalog } from "./ui/catalog.js";
import { createClassList } from "./ui/class-list.js";
import { h } from "./ui/dom.js";
import { createFilters } from "./ui/filters.js";
import { createLoadoutBar } from "./ui/loadout-bar.js";
import { createToast } from "./ui/toast.js";
import { createTraitDetail } from "./ui/trait-detail.js";

const $ = (selector) => document.querySelector(selector);

function showLoadError(error) {
  console.error("Could not load the trait compendium.", error);
  $("#trait-count").textContent = "DATABASE ERROR";
  $("#trait-grid").replaceChildren(h("div", {
    className: "empty-results",
    text: "The trait database could not be loaded. Serve this folder over localhost and check that data/traits.json is available.",
  }));
}

async function start() {
  let catalog;
  try {
    catalog = await loadTraitCatalog();
  } catch (error) {
    showLoadError(error);
    return;
  }

  const notify = createToast($("#toast"));
  const store = createStore({
    ...catalog,
    activeClass: catalog.classes[0] || "",
    selectedId: "",
    filters: EMPTY_FILTERS,
    loadout: readLoadout(catalog.traitsById),
  });
  store.subscribe((state, previous) => {
    if (state.loadout !== previous.loadout && !writeLoadout(state.loadout)) {
      notify("Could not save this build in browser storage.");
    }
  });
  const actions = createActions(store, { notify });

  const filters = createFilters(
    { text: $("#text-filter"), keyword: $("#keyword-filter"), type: $("#type-filter"), clear: $("#clear-filters") },
    { actions },
  );
  const catalogView = createCatalog(
    { activeClass: $("#active-class-label"), title: $("#page-title"), results: $("#results-count"), filterNote: $("#filter-note"), grid: $("#trait-grid") },
    { actions },
  );
  const detail = createTraitDetail({ root: $("#trait-detail"), index: $("#detail-index") }, { actions, examples: traitExamples });
  const loadoutBar = createLoadoutBar(
    { list: $("#loadout"), summary: $("#loadout-summary"), reset: $("#reset-build") },
    {
      actions,
      onOpen: (traitId) => {
        actions.selectTrait(traitId);
        catalogView.revealSelected();
      },
    },
  );
  const classList = createClassList({ list: $("#class-list"), count: $("#class-count") }, { actions });

  $("#trait-count").textContent = `${catalog.traits.length} traits · ${catalog.classes.length} classes`;
  for (const view of [filters, catalogView, classList, detail, loadoutBar]) connect(store, view);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") detail.hideTooltip();
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      filters.focusSearch();
    }
  });
  new ResizeObserver(() => detail.paginate()).observe($(".right-rail"));
}

start();
