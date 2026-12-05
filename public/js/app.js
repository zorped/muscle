// Muscle — app shell, hash router, theme, main body map.
import { h, icon, toast } from './ui.js';
import { db, loadData, loadVideos } from './data.js';
import * as store from './store.js';
import { createBodyMap } from './bodymap.js';
import { app, go, wide, renderAddBar, getAddTarget } from './shared.js';
import { renderHome, renderMuscle, renderSearch } from './views/explore.js';
import { renderExercise } from './views/exercise.js';
import { renderRoutines, renderRoutine, renderImport } from './views/routines.js';
import { renderAtlas } from './views/atlas.js';

const $ = (s) => document.querySelector(s);
const content = $('#content');
const scrollMem = new Map();
let cleanup = null;
let currentKey = '';

// ---------- theme ----------
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  $('meta[name="theme-color"]').setAttribute('content', t === 'light' ? '#f4f2ee' : '#0d0f12');
  const b = $('#theme-btn');
  b.replaceChildren(icon(t === 'light' ? 'moon' : 'sun'));
  b.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
}
$('#theme-btn').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('muscle.theme', t); } catch { /* ignore */ }
  applyTheme(t);
});
applyTheme(document.documentElement.dataset.theme || 'dark');

// ---------- routing ----------
function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: new URLSearchParams(qs || '') };
}

function routeName(parts) {
  if (!parts.length) return 'home';
  return { m: 'muscle', x: 'exercise', search: 'search', import: 'import', atlas: 'atlas', routines: parts.length > 1 ? 'routine' : 'routines' }[parts[0]] || 'home';
}

function render({ keepFocus = false, focusKey = null } = {}) {
  const { parts, q } = parseHash();
  const name = routeName(parts);
  const key = location.hash || '#/';
  const sameView = key === currentKey;
  const fk = focusKey || (keepFocus ? document.activeElement?.dataset?.fk : null);
  const y = window.scrollY;
  if (!sameView && currentKey) scrollMem.set(currentKey, y);
  currentKey = key;

  cleanup?.();
  cleanup = null;
  document.body.dataset.route = name;
  for (const a of document.querySelectorAll('[data-nav]')) {
    const on = (a.dataset.nav === 'muscles' && ['home', 'muscle', 'exercise'].includes(name))
      || (a.dataset.nav === 'atlas' && name === 'atlas')
      || (a.dataset.nav === 'routines' && (name.startsWith('routine') || name === 'import'))
      || (a.dataset.nav === 'search' && name === 'search');
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  { const ti = $('#top-search-input'); if (ti && document.activeElement !== ti) ti.value = name === 'search' ? (q.get('q') || '') : ''; }

  const root = h('div.view', { class: `view-${name}` });
  // Views pass optional sections as `cond ? node : null`; native append() would print "null".
  root.append = (...kids) => Element.prototype.append.apply(root, kids.flat(Infinity).filter((k) => k != null && k !== false));
  let after = null;
  let res = null;
  switch (name) {
    case 'muscle': renderMuscle(root, parts[1], parts[2], q); syncMapView(parts[2] || parts[1]); break;
    case 'exercise': res = renderExercise(root, parts[1]); break;
    case 'search': after = renderSearch(root, q); break;
    case 'routines': renderRoutines(root); break;
    case 'routine': renderRoutine(root, parts[1], parts[2]); break;
    case 'import': renderImport(root, q); break;
    case 'atlas': res = renderAtlas(root, parts[1], parts[2]); break;
    default: renderHome(root);
  }
  if (res?.cleanup) cleanup = res.cleanup;
  content.replaceChildren(root);
  document.title = titleFor(name, parts);

  if (sameView) window.scrollTo(0, y);
  else if (app.fresh || !scrollMem.has(key)) window.scrollTo(0, 0);
  else window.scrollTo(0, scrollMem.get(key));

  if (fk) content.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
  else if (app.fresh && !sameView && name !== 'home') content.focus({ preventScroll: true });
  after?.();
  app.fresh = false;
}
app.rerender = (opts) => render(opts);

function titleFor(name, parts) {
  if (name === 'muscle') return `${parts[2] && db.names[parts[2]] ? `${db.names[parts[2]]} · ` : ''}${db.names[parts[1]] || 'Muscle'} · Muscle`;
  if (name === 'exercise') return `${db.exById.get(parts[1])?.name || 'Exercise'} · Muscle`;
  if (name === 'routine') return `${store.getRoutine(parts[1])?.name || 'Routine'} · Muscle`;
  if (name === 'routines') return 'Routines · Muscle';
  if (name === 'import') return 'Import routine · Muscle';
  if (name === 'atlas') {
    if (parts[1] === 'x' && parts[2]) return `${db.exById.get(parts[2])?.name || 'Exercise'} · 3D Atlas · Muscle`;
    return `${parts[1] && db.names[parts[1]] ? `${db.names[parts[1]]} · ` : ''}3D Atlas · Muscle`;
  }
  if (name === 'search') return 'Search · Muscle';
  return 'Muscle — body map & routines';
}

// Plain links count as "fresh" navigations (scroll to top); back/forward restores scroll.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) app.fresh = true;
});
window.addEventListener('hashchange', () => { app.navCount++; render(); });

// ---------- main map (phone: one view + flip; wide: both side by side) ----------
let mapView = 'front';
function setMapView(v) {
  mapView = v;
  $('#map-host .bm').dataset.show = v;
  for (const b of document.querySelectorAll('#map-flip [data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === v));
}
function syncMapView(muscle) {
  if (!app.map || !muscle) return;
  const vs = app.map.viewsWith(muscle);
  if (vs.length && !vs.includes(mapView)) setMapView(vs[0]);
}
function buildMap() {
  app.map = createBodyMap({
    interactive: true,
    names: db.names,
    // Touch / phone: a tap selects the whole muscle (parts are picked from chips on its page — they're
    // too small for a thumb). Mouse on the wide layout: parts are directly clickable; clicking the
    // selected part again goes back to the whole muscle.
    onSelect: (m, part) => {
      const { parts: cur } = parseHash();
      const precise = part && wide() && matchMedia('(pointer: fine)').matches;
      if (precise && !(cur[0] === 'm' && cur[1] === m && cur[2] === part)) go(`#/m/${m}/${part}`);
      else go(`#/m/${m}`);
    },
  });
  $('#map-host').replaceChildren(app.map.el);
  for (const b of document.querySelectorAll('#map-flip [data-v]')) b.addEventListener('click', () => setMapView(b.dataset.v));
  setMapView('front');
}

// ---------- header search (wide) ----------
const topInput = $('#top-search-input');
topInput.addEventListener('input', () => {
  const v = topInput.value;
  const viewInput = content.querySelector('.search-input');
  if (document.body.dataset.route === 'search' && viewInput) {
    viewInput.value = v;
    viewInput.dispatchEvent(new Event('input'));
  } else if (v.trim()) {
    go(`#/search?q=${encodeURIComponent(v.trim())}`);
  }
});
$('#top-search').addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) {
    e.preventDefault();
    if (wide()) topInput.focus(); else go('#/search');
  }
});

// ---------- sync indicator ----------
function paintSync() {
  const s = store.getStatus();
  const el = $('#sync');
  el.dataset.status = s;
  el.hidden = s === 'static';
  const label = { saved: 'All changes synced', saving: 'Saving…', offline: 'Offline — routines saved on this device; will sync when the server is reachable', local: 'Routines saved on this device', static: 'Routines saved on this device', loading: 'Loading routines…' }[s] || '';
  el.title = label;
  el.setAttribute('aria-label', label);
  el.replaceChildren(icon(s === 'offline' ? 'cloudOff' : 'cloud'), h('span.sync-txt', { 'aria-hidden': 'true' }, { saved: 'Synced', saving: 'Saving', offline: 'Offline', local: 'Local', static: '', loading: '' }[s] || ''));
  for (const n of content.querySelectorAll('.sync-note')) {
    n.dataset.status = s;
    n.lastChild.textContent = { saved: 'Synced', saving: 'Saving…', offline: 'Offline — saved on this device, will sync', local: 'Saved on this device', static: 'Saved on this device', loading: 'Loading…' }[s] || '';
    n.firstChild.replaceWith(icon(s === 'offline' ? 'cloudOff' : 'cloud'));
  }
}

// Keep "+" buttons honest while in add mode.
document.addEventListener('routine-added', () => {
  const t = getAddTarget();
  const ids = new Set(t ? t.d.items.map((i) => i.exerciseId) : []);
  for (const row of content.querySelectorAll('.ex-row')) {
    const b = row.querySelector('.add-btn');
    const on = ids.has(row.dataset.ex);
    if (b.classList.contains('is-added') !== on) { b.classList.toggle('is-added', on); b.replaceChildren(icon(on ? 'check' : 'plus')); }
  }
  if (t) for (const btn of content.querySelectorAll('.btn-add')) btn.lastChild.textContent = `Add to ${t.d.name}`;
});

// ---------- boot ----------
async function boot() {
  // Optional demo-video index: fetched in parallel, never blocks or breaks startup.
  let videosIn = false;
  const videos = loadVideos().then(() => { videosIn = true; });
  try {
    await loadData();
    await Promise.race([videos, new Promise((r) => setTimeout(r, 400))]);
  } catch (err) {
    content.replaceChildren(h('div.empty.boot-error', h('h1', 'Couldn’t load exercise data'), h('p.muted', String(err.message || err)),
      h('button.btn.btn-primary', { type: 'button', on: { click: () => location.reload() } }, 'Retry')));
    return;
  }
  buildMap();
  store.subscribe(paintSync);
  const ready = store.initStore();
  renderAddBar();
  render();
  document.body.classList.add('ready');
  if (!videosIn) {
    // Arrived late (slow wifi): repaint screens that show video badges/players, unless the user is typing.
    videos.then(() => {
      const r = document.body.dataset.route;
      const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
      if (Object.keys(db.videos).length && ['exercise', 'muscle', 'search'].includes(r) && !typing) render({ keepFocus: true });
    });
  }
  await ready;
  renderAddBar();
  paintSync();
  // Server copy may differ from the cached one: refresh routine screens (not mid-typing).
  if (document.body.dataset.route.startsWith('routine') && !content.contains(document.activeElement)) render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* ignore */ });
  }
}
boot().catch((e) => { console.error(e); toast('Something went wrong'); });
