import { h } from "./dom.js";

// Splits a panel's content into pages that fit its height, so the panel never scrolls.
//
// Markup contract inside `root`:
//   .detail-pages  the measured container; its children are flow blocks
//   .page-flow     a wrapper with display: contents whose children paginate individually
//   .keep-next     a block that moves to the next page together with the block after it
//   .off-page      added to blocks that are not on the current page
//   .oversized     fallback when one block is taller than the panel (scrolls internally)
export function createPager(root, { label }) {
  let current = { key: "", page: 0, blocks: [], pageOf: () => 0, count: 1 };
  let currentKey = "";
  const parts = () => ({ container: root.querySelector(".detail-pages"), pager: root.querySelector(".detail-pager") });
  const flowBlocks = (node) => [...node.children]
    .flatMap((child) => (child.classList.contains("page-flow") ? flowBlocks(child) : [child]));

  function show(page) {
    const { container, pager } = parts();
    if (!container || !pager) return;
    const { blocks, pageOf, count } = current;
    page = Math.min(Math.max(page, 0), count - 1);
    current.page = page;
    pager.hidden = count < 2;
    pager.querySelector(".pager-status").textContent = `Page ${page + 1} of ${count}`;
    pager.querySelector(".pager-prev").disabled = page === 0;
    pager.querySelector(".pager-next").disabled = page === count - 1;
    container.classList.remove("oversized");
    blocks.forEach((block, index) => block.classList.toggle("off-page", pageOf(index) !== page));
    if (container.scrollHeight > container.clientHeight + 1) container.classList.add("oversized");
    container.scrollTop = 0;
  }

  // `key` identifies the content (e.g. trait id) so the current page survives re-pagination.
  function paginate(key = currentKey) {
    currentKey = key;
    const { container, pager } = parts();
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
    let page = current.key === key ? current.page : 0;
    const focused = blocks.findIndex((block) => block.contains(document.activeElement));
    if (focused >= 0) page = pageOf(focused);
    current = { key, page, blocks, pageOf, count: starts.length };
    show(page);
  }

  function element() {
    return h("nav", { className: "detail-pager", attrs: { "aria-label": label } },
      h("button", {
        type: "button", className: "pager-button pager-prev", text: "‹ Prev",
        attrs: { "aria-label": "Previous page" }, on: { click: () => show(current.page - 1) },
      }),
      h("span", { className: "pager-status", attrs: { "aria-live": "polite" } }),
      h("button", {
        type: "button", className: "pager-button pager-next", text: "Next ›",
        attrs: { "aria-label": "Next page" }, on: { click: () => show(current.page + 1) },
      }));
  }

  return { element, paginate };
}
