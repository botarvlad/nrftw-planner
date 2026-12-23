import { hasActiveFilters } from "../domain/trait-filter.js";

// Search, keyword and type controls. The store owns the values; controls are kept in sync with it.
export function createFilters({ text, keyword, type, clear }, { actions }) {
  let keywordOptionsFor;

  text.addEventListener("input", () => actions.setFilters({ text: text.value }));
  keyword.addEventListener("change", () => actions.setFilters({ keyword: keyword.value }));
  type.addEventListener("change", () => actions.setFilters({ type: type.value }));
  clear.addEventListener("click", () => actions.clearFilters());

  return {
    select: (state) => [state.keywords, state.filters],
    render({ keywords, filters }) {
      if (keywordOptionsFor !== keywords) {
        keyword.replaceChildren(new Option("All keywords", ""), ...keywords.map((name) => new Option(name, name)));
        keywordOptionsFor = keywords;
      }
      if (text.value !== filters.text) text.value = filters.text;
      keyword.value = filters.keyword;
      type.value = filters.type;
      clear.hidden = !hasActiveFilters(filters);
    },
    focusSearch: () => text.focus(),
  };
}
