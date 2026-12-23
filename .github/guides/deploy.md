# Deploy

The site is hosted on **GitHub Pages** from the `main` branch root: https://botarvlad.github.io/nrftw-planner/

## How it works

- There is no build. Pages serves `index.html`, `styles.css`, `data/traits.json` and the ES modules under `src/` as static files; the browser resolves the `import`s itself. GitHub Pages sends `.js` files as `text/javascript`, which module scripts require.
- `.nojekyll` (empty file) stops GitHub from running Jekyll over the repo.
- All asset paths are relative (`./traits.json`, `examples/x.js`), so the app works under the `/nrftw-planner/` sub-path. Never use root-absolute paths like `/traits.json`.
- User data (the build) lives in each visitor's `localStorage`; there is no server.

## Release checklist

1. `npm test` passes.
2. Layout verified (see the `verify-layout` skill).
3. `README.md`, the affected `.github/guides/*` and `CHANGELOG.md` are updated. Move the **Unreleased** entries under a dated heading when you release.
4. Commit with the repo's personal git identity, not the work one:
   ```sh
   git config user.email   # must be the personal address, not @btwro / bmwtechworks
   ```
5. `git push origin main`. Pages redeploys within a minute or two; check under **Actions → pages-build-deployment**.
6. Hard-refresh the live URL; browsers may cache the modules in `src/` and `data/traits.json`.

## One-time setup (already done)

Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`. Or:

```sh
gh api -X POST repos/botarvlad/nrftw-planner/pages -f "source[branch]=main" -f "source[path]=/"
```

## Not deployed

`Traits/` (about 1.4 GB of source screenshots) is in `.gitignore` and stays local.
