/* PWA glue for the Storybook manager page: registers the service worker (production builds only),
   shows a non-blocking "New version available" prompt, and offers an "Install app" button.
   Loaded from .storybook/manager-head.html. See docs/pwa.md.

   Escape hatches (no rebuild needed):
   - open the site with ?nosw=1 to unregister the service worker and delete its caches, and
     keep it off until ?nosw=0.
   - the dev server (pnpm storybook) never registers it, and removes one left over from a prod build.
*/
(function () {
  'use strict';

  var scriptUrl = document.currentScript && document.currentScript.src;
  var base = new URL('./', scriptUrl || location.href); // directory that holds sw.js (the deploy base)
  var swEnabled = !!document.querySelector('meta[name="pwa-sw"][content="register"]');
  var NOSW_KEY = 'pwa:nosw';

  function safeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  function safeDel(k) { try { window.localStorage.removeItem(k); } catch (e) { /* storage blocked */ } }

  // The Storybook manager lives in the top window; ignore the preview iframe and docs embeds.
  if (window.top !== window.self) return;

  var q = new URLSearchParams(location.search);
  if (q.get('nosw') === '1') safeSet(NOSW_KEY, '1');
  if (q.get('nosw') === '0') safeDel(NOSW_KEY);
  var disabled = safeGet(NOSW_KEY) === '1';

  function unregisterAll() {
    if (!('serviceWorker' in navigator)) return Promise.resolve();
    return navigator.serviceWorker.getRegistrations().then(function (regs) {
      return Promise.all(regs.filter(function (r) { return r.scope === base.href; }).map(function (r) { return r.unregister(); }));
    }).then(function () {
      return deleteCaches().then(function () {
        // The worker that still controls this page can write a cache after the first pass: sweep again.
        setTimeout(deleteCaches, 3000);
      });
    });
  }

  function deleteCaches() {
    if (!window.caches) return Promise.resolve();
    return caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf('msb-') === 0; }).map(function (k) { return caches.delete(k); }));
    });
  }

  // ---------------------------------------------------------------- UI

  var ui;
  function ensureUi() {
    if (ui) return ui;
    var style = document.createElement('style');
    style.textContent =
      '.pwa-ui{--pwa-bg:#f7f2fa;--pwa-fg:#1d1b20;--pwa-accent:#6750a4;--pwa-on-accent:#fff;position:fixed;z-index:2147483000;right:16px;bottom:16px;left:16px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;font:14px/1.4 "Nunito Sans",system-ui,sans-serif}' +
      '@media (prefers-color-scheme:dark){.pwa-ui{--pwa-bg:#2b2930;--pwa-fg:#e6e0e9;--pwa-accent:#d0bcff;--pwa-on-accent:#381e72}}' +
      '.pwa-card{pointer-events:auto;display:flex;align-items:center;gap:12px;max-width:420px;padding:12px 12px 12px 16px;border-radius:16px;background:var(--pwa-bg);color:var(--pwa-fg);box-shadow:0 2px 8px rgba(0,0,0,.28);border:1px solid rgba(127,127,127,.3)}' +
      '.pwa-card p{margin:0;flex:1}' +
      '.pwa-card button{font:inherit;font-weight:700;cursor:pointer;border-radius:999px;border:0;min-height:36px;padding:0 16px}' +
      '.pwa-card .pwa-primary{background:var(--pwa-accent);color:var(--pwa-on-accent)}' +
      '.pwa-card .pwa-quiet{background:transparent;color:var(--pwa-fg);border:1px solid rgba(127,127,127,.5)}' +
      '.pwa-card button:focus-visible{outline:3px solid var(--pwa-accent);outline-offset:2px}' +
      '@media (min-width:600px){.pwa-ui{left:auto}}';
    document.head.appendChild(style);
    ui = document.createElement('div');
    ui.className = 'pwa-ui';
    ui.setAttribute('role', 'region');
    ui.setAttribute('aria-label', 'App notifications');
    document.body.appendChild(ui);
    return ui;
  }

  function card(id, text, actions, live) {
    var host = ensureUi();
    var old = host.querySelector('#' + id);
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'pwa-card';
    el.id = id;
    if (live) el.setAttribute('role', 'status');
    var p = document.createElement('p');
    p.textContent = text;
    el.appendChild(p);
    actions.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.label;
      if (a.aria) b.setAttribute('aria-label', a.aria);
      b.className = a.primary ? 'pwa-primary' : 'pwa-quiet';
      b.addEventListener('click', function () { a.onClick(el); });
      el.appendChild(b);
    });
    host.appendChild(el);
    return el;
  }

  // ---------------------------------------------------------------- service worker + update flow

  var reloading = false;

  function promptUpdate(worker) {
    card('pwa-update', 'New version available.', [
      {label: 'Reload', primary: true, onClick: function () { worker.postMessage({type: 'SKIP_WAITING'}); }},
      {label: 'Later', aria: 'Later: dismiss the update notice', onClick: function (el) { el.remove(); }},
    ], true);
  }

  function watch(reg) {
    // A worker may already be waiting (update found while the tab was closed or in the background).
    if (reg.waiting && navigator.serviceWorker.controller) promptUpdate(reg.waiting);
    function track(w) {
      if (!w) return;
      w.addEventListener('statechange', function () {
        // "installed" with an active controller means this is an update, not the first install.
        if (w.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(w);
      });
    }
    // A worker can already be installing when we get here (update started before the page loaded):
    // `updatefound` will not fire again for it.
    if (reg.installing) track(reg.installing);
    reg.addEventListener('updatefound', function () { track(reg.installing); });
    // Check again whenever the tab becomes visible: long-lived tabs would otherwise never see a deploy.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') reg.update().catch(function () {});
    });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      // Reload only after the user pressed Reload (the new worker took control because of that).
      if (reloading || !updateRequested) return;
      reloading = true;
      location.reload();
    });
  }
  var updateRequested = false;
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#pwa-update .pwa-primary')) updateRequested = true;
  }, true);

  if ('serviceWorker' in navigator) {
    if (q.get('nosw') === '1') {
      unregisterAll().then(function () { console.info('[pwa] service worker and caches removed (nosw=1)'); });
    } else if (!swEnabled || disabled) {
      // Dev server or opted out: make sure nothing stale keeps serving old files.
      unregisterAll();
    } else {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register(new URL('sw.js', base).href, {scope: base.pathname}).then(watch).catch(function (err) {
          console.warn('[pwa] service worker registration failed', err);
        });
      });
    }
  }

  // ---------------------------------------------------------------- install affordance

  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.navigator.standalone === true;
  var deferred = null;

  function showInstall() {
    if (standalone || !deferred) return;
    card('pwa-install', 'Install this app for quick, offline-capable access.', [
      {label: 'Install app', primary: true, onClick: function (el) {
        var ev = deferred;
        deferred = null;
        el.remove();
        ev.prompt();
        ev.userChoice.catch(function () {});
      }},
      {label: 'Not now', aria: 'Not now: dismiss the install suggestion', onClick: function (el) { el.remove(); safeSet('pwa:install-dismissed', String(Date.now())); }},
    ], false);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); // keep the browser mini-infobar away; our button is the affordance
    deferred = e;
    var dismissed = Number(safeGet('pwa:install-dismissed') || 0);
    if (Date.now() - dismissed < 7 * 24 * 3600 * 1000) return;
    if (document.body) showInstall(); else document.addEventListener('DOMContentLoaded', showInstall);
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    var el = document.getElementById('pwa-install');
    if (el) el.remove();
  });

  // iOS Safari never fires beforeinstallprompt: show a one-time "Add to Home Screen" hint instead.
  function isIosSafari() {
    var ua = navigator.userAgent;
    var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  }
  window.addEventListener('load', function () {
    if (standalone || !isIosSafari() || safeGet('pwa:ios-hint') === '1') return;
    card('pwa-ios-hint', 'To install: tap Share, then Add to Home Screen.', [
      {label: 'Got it', primary: true, onClick: function (el) { el.remove(); safeSet('pwa:ios-hint', '1'); }},
    ], false);
  });
})();
