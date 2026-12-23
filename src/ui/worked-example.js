import { h } from "./dom.js";

// Worked-example panel: editable inputs, scenario and formula rows for one trait.
// The panel is cached per trait so typed input values survive re-renders.
export function createWorkedExample(examples, { onLayoutChange }) {
  let cachedTraitId = "";
  let cachedPanel;

  function inputField({ label, value, min, max, step }) {
    const control = h("input", { type: "number", required: true, min, max, step, value });
    return { field: h("label", {}, label, control), control };
  }

  function build(trait) {
    const model = examples.build(trait);
    const heading = h("h3", { className: "keyword-heading keep-next", id: "worked-example-heading", text: "Worked example" });
    const head = h("div", { className: "example-head page-flow" }, heading);
    // The section and results use display: contents so each step paginates as its own block.
    const section = h("section", { className: "worked-example page-flow", attrs: { "aria-labelledby": "worked-example-heading" } }, head);
    if (!model) {
      head.append(h("p", { text: "A worked example has not been written for this trait." }));
      return section;
    }

    const inputs = model.inputs.map((input) => ({ key: input.key, ...inputField(input) }));
    const fields = h("div", { className: "example-inputs" }, inputs.map(({ field }) => field));
    const scenario = h("p", { className: "example-scenario" });
    const results = h("div", { className: "example-results page-flow", attrs: { "aria-live": "polite" } });

    const renderResults = () => {
      const valid = inputs.every(({ control }) => control.validity.valid && Number.isFinite(control.valueAsNumber));
      if (!valid) {
        scenario.textContent = "";
        results.replaceChildren(h("p", { text: "Enter a valid value in each example input." }));
      } else {
        const values = Object.fromEntries(inputs.map(({ key, control }) => [key, control.valueAsNumber]));
        scenario.textContent = model.scenario(values);
        const rows = [];
        let group;
        for (const row of model.rows) {
          if (row.group !== group) {
            group = row.group;
            rows.push(h("h4", { className: "keep-next", text: group }));
          }
          rows.push(h("p", {}, `${row.label}: `, h("strong", { text: row.calculate(values) }), h("small", { text: row.formula })));
        }
        results.replaceChildren(...rows);
      }
      if (section.isConnected) onLayoutChange();
    };

    fields.addEventListener("input", renderResults);
    fields.classList.add("keep-next");
    if (inputs.length) head.append(fields);
    section.append(scenario, results);
    if (model.note) section.append(h("p", { className: "example-note", text: model.note }));
    renderResults();
    return section;
  }

  return function render(trait) {
    if (cachedTraitId !== trait.id) {
      cachedPanel = build(trait);
      cachedTraitId = trait.id;
    }
    return cachedPanel;
  };
}
