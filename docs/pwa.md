# Progressive Web App

The published Storybook (https://jonyfs.github.io/material-design/) is installable and opens standalone on desktop and mobile. It also keeps working offline for everything you have already opened.

## What ships

| File (in `.storybook/public`, copied to the site root) | Purpose |
| --- | --- |
| `manifest.webmanifest` | Name, icons, shortcuts, screenshots, `display: standalone`. All URLs are relative, so the same file works at `/material-design/` and at `/`. |
| `sw.js` | Service worker (hand written, no dependencies). Placeholders are filled by `scripts/pwa-postbuild.mjs`. |
| `pwa-core.js` | Pure helpers (cache names, URL classification). Imported by `sw.js` and unit tested. |
| `pwa-register.js` | Registers the worker, shows the update prompt and the install button. |
| `offline.html` | Themed fallback page with a retry button. |
| `icons/`, `favicon.*` | Original icon set (source: `icons/icon.svg`, `icons/icon-maskable.svg`). |
| `screenshots/` | Narrow and wide screenshots for the richer install dialog. |

`.storybook/manager-head.html` and `.storybook/preview-head.html` add the manifest link, theme colours (light and dark), Apple web app tags, `viewport-fit=cover` and the icons to the manager and the preview iframe.

## Install criteria (checked against current docs)

- Chrome and Edge (per web.dev "Installation criteria"): HTTPS (localhost counts), manifest with `name` or `short_name`, 192 px and 512 px icons, `start_url`, `display` of `fullscreen`, `standalone`, `minimal-ui` or `window-controls-overlay`, `prefer_related_applications` absent or false, and an engagement heuristic (a click or tap plus about 30 seconds on the page) before `beforeinstallprompt` fires. That page lists no service worker requirement; we ship one anyway for offline use. `screenshots` (with `form_factor`) enable the richer install UI.
- Safari (iOS): no `beforeinstallprompt`; users use Share, then Add to Home Screen. The page shows that hint once and remembers the dismissal in `localStorage`. `apple-touch-icon` (180 px) and the `apple-mobile-web-app-*` tags are present.
- Firefox desktop does not install PWAs; the site still works normally there.

## Caching strategy

The cache version comes from the build: `scripts/pwa-postbuild.mjs` hashes every precached file (plus `GITHUB_SHA` when present) into a build id, so each deploy gets new cache names (`msb-shell-<id>`, `msb-assets-<id>`, `msb-pages-<id>`). On `activate` every other `msb-*` cache is deleted.

| Request | Strategy |
| --- | --- |
| Shell: `index.html`, `iframe.html`, `offline.html`, manifest, icons, manager bundles, the iframe entry chunk and its CSS | Precached on install (about 7 MB, mostly the manager runtime). Precache requests use `cache: 'reload'`, so every deploy makes each returning user download that ~7 MB once, in the background, before the update prompt appears. |
| `assets/*` (Vite content-hashed names) | Cache first, read from the current build's caches only. A name identifies its bytes, so a hit is always correct. |
| `sb-manager/*`, `sb-addons/*`, `sb-common-assets/*`, `pwa-register.js`, `pwa-core.js` | Network first (4 s timeout). These names do not change between builds but their bytes do, so cache first would pair an old runtime with a new `index.html`. The cached copy is only an offline fallback. |
| Fonts (`*.woff2`, including the ~4 MB Material Symbols font) | Not precached. Cache first at runtime in a separate cache (`msb-fonts-v1`), capped at 8 entries, oldest evicted. |
| `index.html`, `iframe.html?...` navigations | Network first, 4 s timeout, then cache (query ignored, one copy per path), then `offline.html`. |
| `index.json`, `manifests/*`, anything else in scope | Network first, 4 s timeout, then cache; a navigation to an uncached in-scope URL falls back to `offline.html`. |

All network-first requests use `cache: 'no-cache'` (revalidate), because Pages sends `Cache-Control: max-age=600` and a default fetch could otherwise return the previous build's `index.html` or `iframe.html` for ten minutes, paired with the wrong hashed chunks. Precache requests use `cache: 'reload'`. At the 4 s timeout: with a copy in the current build's cache the copy is returned (and refreshed when the network answers); with nothing cached the worker keeps waiting for the network instead of failing the request. A 5xx from the origin falls back to the current build's copy when there is one; the page is not told it got a copy. The refresh that runs after a cached answer is held open with `waitUntil`.
| `sw.js` | Never intercepted: always comes from the network so updates are noticed. |
| Cross-origin, non-GET, range requests, other paths | Not intercepted, never cached. |

Every cache lookup reads the current build's caches only (never `caches.match()`, which reads all caches), so a worker never serves another build's bytes.

Only complete `200` same-origin responses are stored (no `206`, no opaque, no redirects, no errors).

## Update flow

A new worker installs in the background and **waits**. `pwa-register.js` then shows "New version available. Reload" (role `status`, dismissible with Later). Reload sends `SKIP_WAITING`; the page reloads once the new worker controls it. Nothing reloads by itself. The page also asks for an update whenever the tab becomes visible.

## Scope and headers

GitHub Pages serves `sw.js` from the site base, so the default scope is that directory (`/material-design/`), which is exactly what we want. `Service-Worker-Allowed` cannot be set on Pages and is not needed because the worker never controls anything above its own directory. Pages sends `Cache-Control: max-age=600` on `sw.js`; browsers cap that for worker scripts at 24 hours and always bypass the HTTP cache for update checks by default, so the 10 minutes only matter for intermediaries.

## Development and escape hatches

- `pnpm storybook` never registers the worker (`managerHead` adds the registration flag in production builds only), and it unregisters one left behind by an earlier build on the same origin.
- Open any page with `?nosw=1` to unregister the worker, delete all `msb-*` caches and keep it off (stored in `localStorage`). `?nosw=0` turns it back on.
- DevTools, Application, Storage, Clear site data also resets everything.

## Risks

- **Mixed builds.** Guaranteed: while online, the HTML, the manager runtime and addons, and the hashed chunks it references all come from the network, so after a deploy a returning user gets one consistent build (the new one) even before pressing Reload; nothing is served from another build's cache. Not guaranteed: offline fallbacks are whatever the current worker cached, and `pwa-register.js` and the worker itself switch to the new build only after Reload. A tab left open across a deploy keeps its already loaded files until reloaded, which the update prompt is for.
- **Data cost.** Each deploy costs every returning user a ~7 MB background download (the precache is fetched with `cache: 'reload'`).
- **Storage.** About 11 MB precached plus visited chunks (the iframe entry alone is 1.8 MB) and up to 8 font files. Browsers may evict it under storage pressure; the site then simply loads from the network.
- **Offline coverage.** A story's chunk is cached when first opened, so offline works for what you have visited, not for unvisited stories. `index.json` is cached after first load, so the sidebar works offline.
- **Debugging confusion.** If a change "does not show", check the worker (`?nosw=1`) before debugging code.
- **Scope on shared hosts.** Another app on the same origin and path prefix would share scope. Pages project sites each own their own path, so this does not apply here.

## Regenerating

- Icons: edit the SVGs, then `pnpm icons` (headless Chrome, `CHROME_BIN` overrides the path; macOS `sips` is the fallback). Output is committed.
- Screenshots: `node scripts/capture-pwa-screenshots.mjs` against a running build (see the script header).
- The build (`pnpm build-storybook`) runs the postbuild step and fails if the manifest points at a missing file.
