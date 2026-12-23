// Minimal observable store. State is replaced, never mutated, so views can compare by reference.
export function createStore(initialState) {
  let state = initialState;
  const listeners = new Set();

  return {
    getState: () => state,
    // Accepts a partial state or a function (state) => partial state.
    update(change) {
      const previous = state;
      state = { ...state, ...(typeof change === "function" ? change(state) : change) };
      for (const listener of listeners) listener(state, previous);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const sameValues = (a, b) => a.length === b.length && a.every((value, index) => Object.is(value, b[index]));

// Renders a view now and again whenever the values returned by view.select(state) change.
export function connect(store, view) {
  let selected;
  const update = (state) => {
    const next = view.select(state);
    if (selected && sameValues(selected, next)) return;
    selected = next;
    view.render(state);
  };
  update(store.getState());
  return store.subscribe(update);
}
