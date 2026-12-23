import { h } from "./dom.js";

export function createClassList({ list, count }, { actions }) {
  const classButton = (label, size, active, onClick) => h(
    "button",
    { type: "button", className: `class-button${active ? " active" : ""}`, on: { click: onClick } },
    label,
    h("span", { className: "class-size", text: size }),
  );

  return {
    select: (state) => [state.traits, state.classes, state.activeClass],
    render({ traits, classes, activeClass }) {
      count.textContent = String(classes.length);
      list.replaceChildren(
        classButton("All classes", traits.length, activeClass === "", () => actions.selectClass("")),
        ...classes.map((name) => classButton(
          name,
          traits.filter((trait) => trait.className === name).length,
          activeClass === name,
          () => actions.selectClass(name),
        )),
      );
    },
  };
}
