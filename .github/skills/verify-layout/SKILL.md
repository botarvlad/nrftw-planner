---
name: verify-layout
description: Verifies the planner's layout invariants in a real browser across viewport sizes (no window scroll, build slots on one row, details pages not clipped). Use after any change to index.html, styles.css or rendering code in src/ui/ or src/main.js.
---

# Verify the layout

## 1. Serve the app

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000. Select a long trait (e.g. Guardian → Take the Weight), equip a couple of traits, and try one with keywords so tooltips can be checked.

## 2. Run the check at each viewport

[`layout-check.js`](./layout-check.js) is a self-contained expression. Run it in the devtools console, or with Playwright:

```js
const script = /* contents of layout-check.js */;
for (const [width, height] of [[1680, 1000], [1440, 900], [1280, 800], [1024, 700], [825, 515], [768, 1024], [390, 844]]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(400);           // let ResizeObserver re-paginate
  console.log(await page.evaluate(script)); // expect ok: true
}
```

Each result reports `windowScrolls`, `slotsOnOneRow`, `slotCount`, `detailClipped` (elements cut off on the current page) and the pager text. **Every viewport must return `ok: true`.** At very small heights, `.detail-pages.oversized` (inner scroll fallback) is accepted and skips the clipping check.

## 3. Manual checks

- Step through every details page with Next ›; nothing is cut off, and the assign button stays visible.
- Change a worked-example input; results update and focus stays on the same page.
- Hover or focus a keyword near the bottom; the tooltip flips above and is not clipped.
- Click a filled build slot; its details open and the card scrolls into view. × removes it.
- Tab through the page; the focus ring is visible on every control.
- Take a screenshot for any failure. Use `page.screenshot()` after resizing, because some embedded browsers return stale captures.

## 4. Report

List each viewport with pass/fail and the failing metric, then fix the smallest responsible rule (usually the media queries at the end of `styles.css`) and re-run. If breakpoints or layout structure changed, update the [architecture guide](../../guides/architecture.md).
