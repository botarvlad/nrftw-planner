const TYPES = ["Offensive", "Defensive", "Utility", "Ascension"];
const SLOT_LIMITS = { Offensive: 2, Defensive: 2, Utility: 1, Ascension: 1 };
const STORAGE_KEY = "nrftw-trait-compendium-v1";

const elements = {
  classes: document.querySelector("#class-list"),
  classCount: document.querySelector("#class-count"),
  activeClass: document.querySelector("#active-class-label"),
  title: document.querySelector("#page-title"),
  traitCount: document.querySelector("#trait-count"),
  results: document.querySelector("#results-count"),
  textFilter: document.querySelector("#text-filter"),
  keywordFilter: document.querySelector("#keyword-filter"),
  typeFilter: document.querySelector("#type-filter"),
  clear: document.querySelector("#clear-filters"),
  filterNote: document.querySelector("#filter-note"),
  grid: document.querySelector("#trait-grid"),
  detail: document.querySelector("#trait-detail"),
  detailIndex: document.querySelector("#detail-index"),
  loadout: document.querySelector("#loadout"),
  loadoutSummary: document.querySelector("#loadout-summary"),
  reset: document.querySelector("#reset-build"),
  toast: document.querySelector("#toast"),
};

let traits = [];
let keywordDefinitions = new Map();
let classes = [];
let activeClass = "";
let selectedId = "";
let exampleTraitId = "";
let examplePanel;
let detailPage = { traitId: "", page: 0, blocks: [], pageOf: () => 0, count: 1 };
let loadout = Object.fromEntries(TYPES.map((type) => [type, []]));
let toastTimer;

function readLoadout() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return;
    for (const type of TYPES) {
      if (!Array.isArray(saved[type])) continue;
      loadout[type] = saved[type]
        .filter((id) => traits.some((trait) => trait.id === id && trait.type === type))
        .slice(0, SLOT_LIMITS[type]);
    }
  } catch (error) {
    console.warn("Could not read the saved character build.", error);
  }
}

function saveLoadout() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loadout));
  } catch (error) {
    console.error("Could not save the character build.", error);
    showToast("Could not save this build in browser storage.");
  }
}

function escapeText(value) {
  return String(value ?? "");
}

function setText(node, value) {
  node.textContent = escapeText(value);
}

function makeTag(text, className = "keyword-chip") {
  const tag = document.createElement("span");
  tag.className = className;
  tag.textContent = text;
  return tag;
}

function isEquipped(id) {
  return TYPES.some((type) => loadout[type].includes(id));
}

function equippedCount() {
  return TYPES.reduce((total, type) => total + loadout[type].length, 0);
}

function typeClass(type) {
  return `type-${type.toLowerCase()}`;
}

function formatCost(cost) {
  return Number.isFinite(cost) ? cost.toLocaleString() : "Not shown";
}

function hasFilters() {
  return Boolean(elements.textFilter.value.trim() || elements.keywordFilter.value || elements.typeFilter.value);
}

function renderClasses() {
  elements.classes.replaceChildren();
  elements.classCount.textContent = String(classes.length);

  const allButton = document.createElement("button");
  allButton.type = "button";
  allButton.className = `class-button${activeClass === "" ? " active" : ""}`;
  allButton.append("All classes");
  const allCount = document.createElement("span");
  allCount.className = "class-size";
  allCount.textContent = String(traits.length);
  allButton.append(allCount);
  allButton.addEventListener("click", () => {
    activeClass = "";
    render();
  });
  elements.classes.append(allButton);

  for (const name of classes) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `class-button${activeClass === name ? " active" : ""}`;
    button.append(name);
    const count = document.createElement("span");
    count.className = "class-size";
    count.textContent = String(traits.filter((trait) => trait.className === name).length);
    button.append(count);
    button.addEventListener("click", () => {
      activeClass = name;
      render();
    });
    elements.classes.append(button);
  }
}

function matchesFilters(trait) {
  if (!hasFilters() && activeClass && trait.className !== activeClass) return false;
  const search = elements.textFilter.value.trim().toLocaleLowerCase();
  if (search) {
    const searchable = [
      trait.name, trait.className, trait.type, trait.description,
      ...trait.keywords.flatMap((keyword) => [keyword, keywordDefinitions.get(keyword)]),
    ].join(" ").toLocaleLowerCase();
    if (!searchable.includes(search)) return false;
  }
  if (elements.keywordFilter.value && !(trait.keywords || []).includes(elements.keywordFilter.value)) return false;
  if (elements.typeFilter.value && trait.type !== elements.typeFilter.value) return false;
  return true;
}

function renderTraits() {
  const visible = traits.filter(matchesFilters);
  elements.grid.replaceChildren();
  elements.results.textContent = `${visible.length} ${visible.length === 1 ? "trait" : "traits"}`;
  elements.clear.hidden = !hasFilters();
  elements.filterNote.textContent = hasFilters() && activeClass
    ? `Filters search all classes; “${activeClass}” is not restricting these results.`
    : "";

  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-results";
    empty.textContent = "No traits match these filters. Try a different keyword or clear the filters.";
    elements.grid.append(empty);
    return;
  }

  for (const trait of visible) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `trait-card${selectedId === trait.id ? " selected" : ""}`;
    card.setAttribute("aria-pressed", String(selectedId === trait.id));

    const top = document.createElement("div");
    top.className = "trait-card-top";
    const heading = document.createElement("h2");
    heading.textContent = trait.name;
    const tier = document.createElement("span");
    tier.className = "tier-label";
    tier.textContent = `Tier ${trait.tier}`;
    top.append(heading, tier);
    const origin = document.createElement("div");
    origin.className = "card-class";
    origin.textContent = trait.className;

    const meta = document.createElement("div");
    meta.className = "card-meta";
    meta.append(makeTag(trait.type, `type-pill ${typeClass(trait.type)}`));
    const cost = document.createElement("span");
    cost.className = "trait-cost";
    cost.textContent = formatCost(trait.cost);
    if (!Number.isFinite(trait.cost)) cost.classList.add("unavailable");
    meta.append(cost);

    const keywordLine = document.createElement("div");
    keywordLine.className = "card-keywords";
    for (const keyword of (trait.keywords || []).slice(0, 2)) keywordLine.append(makeTag(keyword));
    if (isEquipped(trait.id)) {
      const equipped = document.createElement("span");
      equipped.className = "equipped-mark";
      equipped.textContent = "✓ Equipped";
      card.append(equipped);
    }
    card.append(top, origin, meta, keywordLine);
    card.addEventListener("click", () => {
      selectedId = trait.id;
      render();
    });
    elements.grid.append(card);
  }
}

function renderWorkedExample(trait) {
  if (exampleTraitId === trait.id) return examplePanel;
  const model = TraitExamples.build(trait);
  // The section and results use display: contents so each step paginates as its own block.
  const section = document.createElement("section");
  section.className = "worked-example page-flow";
  section.setAttribute("aria-labelledby", "worked-example-heading");
  const head = document.createElement("div");
  head.className = "example-head page-flow";
  const heading = document.createElement("h3");
  heading.className = "keyword-heading keep-next";
  heading.id = "worked-example-heading";
  heading.textContent = "Worked example";
  head.append(heading);
  section.append(head);
  if (!model) {
    const missing = document.createElement("p");
    missing.textContent = "A worked example has not been written for this trait.";
    head.append(missing);
  } else {
    const fields = document.createElement("div");
    fields.className = "example-inputs";
    const controls = model.inputs.map(({ key, label, value, min, max, step }) => {
      const field = document.createElement("label");
      const control = document.createElement("input");
      control.type = "number";
      control.required = true;
      control.min = min;
      if (max !== undefined) control.max = max;
      control.step = step;
      control.value = value;
      field.append(label, control);
      fields.append(field);
      return [key, control];
    });
    const scenario = document.createElement("p");
    scenario.className = "example-scenario";
    const results = document.createElement("div");
    results.className = "example-results page-flow";
    results.setAttribute("aria-live", "polite");
    const renderResults = () => {
      results.replaceChildren();
      if (controls.some(([, control]) => !control.validity.valid || !Number.isFinite(control.valueAsNumber))) {
        scenario.textContent = "";
        const invalid = document.createElement("p");
        invalid.textContent = "Enter a valid value in each example input.";
        results.append(invalid);
      } else {
        const values = Object.fromEntries(controls.map(([key, control]) => [key, control.valueAsNumber]));
        scenario.textContent = model.scenario(values);
        let group;
        for (const row of model.rows) {
          if (row.group !== group) {
            group = row.group;
            const name = document.createElement("h4");
            name.className = "keep-next";
            name.textContent = group;
            results.append(name);
          }
          const result = document.createElement("p");
          const output = document.createElement("strong");
          output.textContent = row.calculate(values);
          const formula = document.createElement("small");
          formula.textContent = row.formula;
          result.append(`${row.label}: `, output, formula);
          results.append(result);
        }
      }
      if (section.isConnected) paginateDetail();
    };
    fields.addEventListener("input", renderResults);
    fields.classList.add("keep-next");
    if (controls.length) head.append(fields);
    section.append(scenario, results);
    if (model.note) {
      const note = document.createElement("p");
      note.className = "example-note";
      note.textContent = model.note;
      section.append(note);
    }
    renderResults();
  }
  exampleTraitId = trait.id;
  examplePanel = section;
  return section;
}

function flowBlocks(root) {
  return [...root.children].flatMap((child) => (child.classList.contains("page-flow") ? flowBlocks(child) : [child]));
}

// Splits the selected trait's content into pages that fit the details panel, so it never scrolls.
function paginateDetail() {
  const container = elements.detail.querySelector(".detail-pages");
  const pager = elements.detail.querySelector(".detail-pager");
  if (!container || !pager) return;
  pager.hidden = false;
  const blocks = flowBlocks(container);
  container.classList.remove("oversized");
  for (const block of blocks) block.classList.remove("off-page");
  const available = container.clientHeight;
  const starts = [0];
  let pageTop = 0;
  for (let index = 1; index < blocks.length; index += 1) {
    const block = blocks[index];
    const marginBottom = parseFloat(getComputedStyle(block).marginBottom || "0");
    if (block.offsetTop + block.offsetHeight + marginBottom - pageTop <= available) continue;
    let start = index;
    while (start - 1 > starts.at(-1) && blocks[start - 1].classList.contains("keep-next")) start -= 1;
    starts.push(start);
    pageTop = blocks[start].offsetTop - parseFloat(getComputedStyle(blocks[start]).marginTop || "0");
  }
  const pageOf = (index) => starts.findLastIndex((start) => start <= index);
  let page = detailPage.traitId === selectedId ? detailPage.page : 0;
  const focused = blocks.findIndex((block) => block.contains(document.activeElement));
  if (focused >= 0) page = pageOf(focused);
  detailPage = { traitId: selectedId, page, blocks, pageOf, count: starts.length };
  showDetailPage(page);
}

function showDetailPage(page) {
  const container = elements.detail.querySelector(".detail-pages");
  const pager = elements.detail.querySelector(".detail-pager");
  if (!container || !pager) return;
  const { blocks, pageOf, count } = detailPage;
  page = Math.min(Math.max(page, 0), count - 1);
  detailPage.page = page;
  pager.hidden = count < 2;
  pager.querySelector(".pager-status").textContent = `Page ${page + 1} of ${count}`;
  pager.querySelector(".pager-prev").disabled = page === 0;
  pager.querySelector(".pager-next").disabled = page === count - 1;
  container.classList.remove("oversized");
  blocks.forEach((block, index) => block.classList.toggle("off-page", pageOf(index) !== page));
  if (container.scrollHeight > container.clientHeight + 1) container.classList.add("oversized");
  container.scrollTop = 0;
}

function makePager() {
  const pager = document.createElement("nav");
  pager.className = "detail-pager";
  pager.setAttribute("aria-label", "Trait details pages");
  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "pager-button pager-prev";
  prev.textContent = "‹ Prev";
  prev.setAttribute("aria-label", "Previous page");
  const status = document.createElement("span");
  status.className = "pager-status";
  status.setAttribute("aria-live", "polite");
  const next = document.createElement("button");
  next.type = "button";
  next.className = "pager-button pager-next";
  next.textContent = "Next ›";
  next.setAttribute("aria-label", "Next page");
  prev.addEventListener("click", () => showDetailPage(detailPage.page - 1));
  next.addEventListener("click", () => showDetailPage(detailPage.page + 1));
  pager.append(prev, status, next);
  return pager;
}

function renderDetail() {
  const trait = traits.find((item) => item.id === selectedId);
  elements.detail.replaceChildren();
  if (!trait) {
    elements.detailIndex.textContent = "—";
    const empty = document.createElement("div");
    empty.className = "detail-empty";
    const glyph = document.createElement("span");
    glyph.className = "empty-glyph";
    glyph.textContent = "✦";
    glyph.setAttribute("aria-hidden", "true");
    const heading = document.createElement("h2");
    heading.textContent = "Select a trait";
    const copy = document.createElement("p");
    copy.textContent = "Choose any trait in the compendium to read its effect and add it to your character.";
    empty.append(glyph, heading, copy);
    elements.detail.append(empty);
    return;
  }

  const index = traits.indexOf(trait) + 1;
  elements.detailIndex.textContent = `${String(index).padStart(3, "0")} / ${traits.length}`;
  const origin = document.createElement("div");
  origin.className = "detail-origin";
  origin.textContent = `${trait.className} · Tier ${trait.tier}`;
  const title = document.createElement("h2");
  title.className = "detail-title";
  title.textContent = trait.name;
  const badges = document.createElement("div");
  badges.className = "detail-badges";
  badges.append(makeTag(trait.type, `type-pill ${typeClass(trait.type)}`));
  const cost = document.createElement("span");
  cost.className = "detail-cost";
  cost.textContent = formatCost(trait.cost);
  if (!Number.isFinite(trait.cost)) cost.classList.add("unavailable");
  badges.append(cost);
  const description = document.createElement("p");
  description.className = "detail-description";
  description.textContent = trait.description || "Description not available in the supplied screenshots.";
  const head = document.createElement("div");
  head.className = "detail-head";
  head.append(origin, title, badges);
  const pages = document.createElement("div");
  pages.className = "detail-pages";
  pages.append(description);
  elements.detail.append(head, pages);

  if (trait.keywords?.length) {
    const keywordSection = document.createElement("div");
    keywordSection.className = "keyword-section";
    const label = document.createElement("div");
    label.className = "keyword-heading";
    label.textContent = "Keywords";
    const keywords = document.createElement("div");
    keywords.className = "keyword-list";
    const tooltips = [];
    const showDefinition = (active) => {
      for (const tooltip of tooltips) tooltip.hidden = tooltip !== active;
      if (!active) return;
      active.classList.remove("above");
      if (active.getBoundingClientRect().bottom > pages.getBoundingClientRect().bottom) active.classList.add("above");
    };
    for (const [index, keyword] of trait.keywords.entries()) {
      const tooltip = document.createElement("div");
      tooltip.id = `keyword-definition-${index}`;
      tooltip.className = "keyword-tooltip";
      tooltip.setAttribute("role", "tooltip");
      tooltip.textContent = keywordDefinitions.get(keyword);
      tooltip.hidden = true;
      tooltips.push(tooltip);

      const tag = document.createElement("button");
      tag.type = "button";
      tag.className = "keyword-chip";
      tag.textContent = keyword;
      tag.setAttribute("aria-label", `Filter by keyword ${keyword}`);
      tag.setAttribute("aria-describedby", tooltip.id);
      tag.addEventListener("pointerenter", () => showDefinition(tooltip));
      tag.addEventListener("focus", () => showDefinition(tooltip));
      tag.addEventListener("click", () => {
        elements.keywordFilter.value = keyword;
        renderCatalog();
        showDefinition(tooltip);
      });
      keywords.append(tag);
    }
    keywordSection.addEventListener("pointerleave", () => {
      const focused = document.activeElement.getAttribute("aria-describedby");
      showDefinition(tooltips.find((tooltip) => tooltip.id === focused && !tooltip.hidden));
    });
    keywordSection.addEventListener("focusout", (event) => {
      if (!keywordSection.contains(event.relatedTarget)) showDefinition();
    });
    keywordSection.append(label, keywords, ...tooltips);
    pages.append(keywordSection);
  }
  pages.append(renderWorkedExample(trait));

  const assigned = isEquipped(trait.id);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "assign-button";
  if (assigned) {
    button.textContent = "Remove from character";
    button.addEventListener("click", () => removeTrait(trait));
  } else {
    const full = loadout[trait.type].length >= SLOT_LIMITS[trait.type];
    button.textContent = full ? `${trait.type} slots full` : "Assign to character";
    button.disabled = full;
    button.addEventListener("click", () => assignTrait(trait));
  }
  elements.detail.append(makePager(), button);
  paginateDetail();
}

function renderLoadout() {
  elements.loadout.replaceChildren();
  elements.loadoutSummary.textContent = `${equippedCount()} / 6 equipped`;
  for (const type of TYPES) {
    for (let slot = 0; slot < SLOT_LIMITS[type]; slot += 1) {
      const id = loadout[type][slot];
      const trait = traits.find((item) => item.id === id);
      const row = document.createElement("div");
      row.className = `slot-row${trait ? " filled" : ""}${trait && trait.id === selectedId ? " selected" : ""}`;
      row.title = trait ? `${type}: ${trait.name} (${trait.className})` : `${type}: empty`;
      const label = document.createElement("span");
      label.className = `slot-label ${typeClass(type)}`;
      label.textContent = type;
      const name = document.createElement("span");
      name.className = trait ? "slot-name" : "slot-empty";
      name.textContent = trait ? trait.name : "Empty";
      const origin = document.createElement("span");
      origin.className = "slot-class";
      origin.textContent = trait ? trait.className : "";
      row.append(label, name, origin);
      if (trait) {
        const open = document.createElement("button");
        open.type = "button";
        open.className = "slot-open";
        open.setAttribute("aria-label", `Show details for ${trait.name}`);
        open.setAttribute("aria-pressed", String(trait.id === selectedId));
        open.addEventListener("click", () => {
          selectedId = trait.id;
          render();
          elements.grid.querySelector(".trait-card[aria-pressed='true']")?.scrollIntoView({ block: "nearest" });
        });
        row.prepend(open);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-slot";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${trait.name} from character`);
        remove.addEventListener("click", () => removeTrait(trait));
        row.append(remove);
      }
      elements.loadout.append(row);
    }
  }
}

function assignTrait(trait) {
  if (isEquipped(trait.id)) return;
  if (loadout[trait.type].length >= SLOT_LIMITS[trait.type]) {
    showToast(`All ${trait.type.toLowerCase()} slots are full. Remove one before assigning another.`);
    return;
  }
  loadout[trait.type].push(trait.id);
  saveLoadout();
  render();
  showToast(`${trait.name} added to your character.`);
}

function removeTrait(trait) {
  loadout[trait.type] = loadout[trait.type].filter((id) => id !== trait.id);
  saveLoadout();
  render();
  showToast(`${trait.name} removed from your character.`);
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2400);
}

function populateFilters() {
  const keywords = [...keywordDefinitions.keys()].sort((a, b) => a.localeCompare(b));
  elements.keywordFilter.replaceChildren(new Option("All keywords", ""));
  for (const keyword of keywords) elements.keywordFilter.add(new Option(keyword, keyword));
}

function renderCatalog() {
  const filterActive = hasFilters();
  elements.activeClass.textContent = filterActive ? "All classes" : activeClass || "All classes";
  elements.title.textContent = filterActive
    ? "Search results"
    : activeClass ? `${activeClass} traits` : "Trait compendium";
  renderClasses();
  renderTraits();
}

function render() {
  renderCatalog();
  renderDetail();
  renderLoadout();
}

async function start() {
  try {
    const response = await fetch("./traits.json");
    if (!response.ok) throw new Error(`Trait database request failed (${response.status}).`);
    const data = await response.json();
    if (!Array.isArray(data?.traits) || !data.keywordDefinitions
        || typeof data.keywordDefinitions !== "object" || Array.isArray(data.keywordDefinitions)) {
      throw new Error("Trait database must contain traits and a keyword definition map.");
    }
    keywordDefinitions = new Map(Object.entries(data.keywordDefinitions));
    traits = data.traits.map((trait) => ({
      ...trait,
      cost: trait.cost == null ? null : Number(trait.cost),
      tier: Number(trait.tier),
    }));
    for (const trait of traits) {
      if (!Array.isArray(trait.keywords)) throw new Error(`Invalid keyword list for ${trait.id}.`);
      for (const keyword of trait.keywords) {
        const definition = keywordDefinitions.get(keyword);
        if (typeof definition !== "string" || !definition.trim()) {
          throw new Error(`Missing definition for keyword "${keyword}" on ${trait.id}.`);
        }
      }
    }
    classes = [...new Set(traits.map((trait) => trait.className))].sort((a, b) => a.localeCompare(b));
    activeClass = classes[0] || "";
    readLoadout();
    elements.traitCount.textContent = `${traits.length} traits · ${classes.length} classes`;
    populateFilters();
    render();
  } catch (error) {
    console.error("Could not load the trait compendium.", error);
    elements.traitCount.textContent = "DATABASE ERROR";
    elements.grid.replaceChildren();
    const message = document.createElement("div");
    message.className = "empty-results";
    message.textContent = "The trait database could not be loaded. Serve this folder over localhost and check that traits.json is available.";
    elements.grid.append(message);
  }
}

elements.textFilter.addEventListener("input", render);
elements.keywordFilter.addEventListener("change", render);
elements.typeFilter.addEventListener("change", render);
elements.clear.addEventListener("click", () => {
  elements.textFilter.value = "";
  elements.keywordFilter.value = "";
  elements.typeFilter.value = "";
  render();
});
elements.reset.addEventListener("click", () => {
  loadout = Object.fromEntries(TYPES.map((type) => [type, []]));
  saveLoadout();
  render();
  showToast("Character build cleared.");
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    const tooltip = elements.detail.querySelector(".keyword-tooltip:not([hidden])");
    if (tooltip) tooltip.hidden = true;
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    elements.textFilter.focus();
  }
});

new ResizeObserver(() => paginateDetail()).observe(document.querySelector(".right-rail"));

start();
