// Returns notify(message): shows a transient status message in the toast region.
export function createToast(node, duration = 2400) {
  let timer;
  return (message) => {
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => node.classList.remove("show"), duration);
  };
}
