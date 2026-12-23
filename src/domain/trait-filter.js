// Pure catalog filtering. Search, keyword and type filters span all classes;
// the selected class only narrows the list when no filter is active.

export const EMPTY_FILTERS = Object.freeze({ text: "", keyword: "", type: "" });

export const hasActiveFilters = (filters) => Boolean(filters.text.trim() || filters.keyword || filters.type);

export function filterTraits(traits, { filters, activeClass, keywordDefinitions }) {
  const classScoped = !hasActiveFilters(filters) && activeClass;
  const search = filters.text.trim().toLocaleLowerCase();
  return traits.filter((trait) => {
    if (classScoped && trait.className !== activeClass) return false;
    if (search) {
      const searchable = [
        trait.name, trait.className, trait.type, trait.description,
        ...trait.keywords.flatMap((keyword) => [keyword, keywordDefinitions.get(keyword)]),
      ].join(" ").toLocaleLowerCase();
      if (!searchable.includes(search)) return false;
    }
    if (filters.keyword && !trait.keywords.includes(filters.keyword)) return false;
    if (filters.type && trait.type !== filters.type) return false;
    return true;
  });
}
