// Paste into the devtools console, or run via Playwright's page.evaluate(), on the running app.
// Returns layout metrics; `ok` is true when every invariant holds at the current viewport.
(() => {
  const doc = document.documentElement;
  const slots = [...document.querySelectorAll(".slot-row")];
  const slotTops = new Set(slots.map((slot) => Math.round(slot.getBoundingClientRect().top)));
  const pages = document.querySelector(".detail-pages");
  const visible = pages ? [...pages.querySelectorAll(":scope *")].filter((el) => !el.closest(".off-page") && el.offsetParent) : [];
  const pagesBox = pages?.getBoundingClientRect();
  const clipped = pagesBox && !pages.classList.contains("oversized")
    ? visible.filter((el) => el.getBoundingClientRect().bottom > pagesBox.bottom + 1).map((el) => el.className || el.tagName)
    : [];
  const result = {
    viewport: `${innerWidth}x${innerHeight}`,
    windowScrolls: doc.scrollHeight > innerHeight + 1 || doc.scrollWidth > innerWidth + 1,
    slotCount: slots.length,
    slotsOnOneRow: slotTops.size <= 1,
    detailClipped: clipped.slice(0, 5),
    pager: document.querySelector(".detail-pager:not([hidden])")?.textContent.trim() || "none",
  };
  result.ok = !result.windowScrolls && result.slotsOnOneRow && result.slotCount === 6 && clipped.length === 0;
  return result;
})();
