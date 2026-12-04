// Routine persistence: server (/api/routines) is the source of truth, localStorage is the cache and
// offline fallback. Every edit lands in localStorage synchronously and is marked dirty, then PUT
// (debounced). Failed PUTs are retried on the next edit, on load, when the browser comes back online,
// and on a backoff timer — edits are never dropped.
//
// Document: { version: 1, routines: Routine[] }
// Routine:  { id, name, createdAt, updatedAt, days: Day[] }       (timestamps: ms since epoch)
// Day:      { id, name, items: Item[] }
// Item:     { id, exerciseId, sets: number, reps: string }        (reps is free text: "6–10", "30–45 s")

const LS_DOC = 'muscle.routines.v1';
const LS_DIRTY = 'muscle.routines.dirty';
const LS_SYNCED = 'muscle.routines.syncedAt';
const API = 'api/routines';

const listeners = new Set();
let doc = { version: 1, routines: [] };
let status = 'loading'; // loading | saved | saving | offline | local | static
let hasServer = null;   // null = unknown, true = API available, false = static host (GitHub Pages)
let rev = 0;
let pushTimer = null;
let retryTimer = null;
let retryDelay = 5000;
let inflight = null;

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* quota / private mode */ } },
};

export const rid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function emit() { for (const f of listeners) f(doc, status); }
function setStatus(s) { if (s !== status) { status = s; emit(); } }
function writeLocal(dirty) {
  ls.set(LS_DOC, JSON.stringify(doc));
  if (dirty !== undefined) ls.set(LS_DIRTY, dirty ? '1' : '0');
}
const isDirty = () => ls.get(LS_DIRTY) === '1';

function valid(d) { return d && typeof d === 'object' && Array.isArray(d.routines); }

async function fetchT(url, opts = {}, ms = 8000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctl.signal, cache: 'no-store' }); } finally { clearTimeout(t); }
}

/** Merge unsynced local edits with whatever the server has (another device may have written). */
function merge(local, server) {
  const syncedAt = Number(ls.get(LS_SYNCED) || 0);
  const out = [];
  const sById = new Map(server.routines.map((r) => [r.id, r]));
  for (const r of local.routines) {
    const s = sById.get(r.id);
    out.push(s && (s.updatedAt || 0) > (r.updatedAt || 0) ? s : r);
    sById.delete(r.id);
  }
  // Routines only on the server: keep those created/changed elsewhere after our last sync;
  // older ones were deleted here while offline.
  for (const s of sById.values()) if ((s.updatedAt || s.createdAt || 0) > syncedAt) out.push(s);
  return { version: 1, routines: out };
}

function enterStaticMode() {
  hasServer = false;
  clearTimeout(pushTimer);
  clearTimeout(retryTimer);
  ls.set(LS_DIRTY, '0');
  setStatus('static');
}

async function pullIfClean() {
  if (hasServer !== true || isDirty() || inflight) return;
  try {
    const r = await fetchT(API, {}, 6000);
    if (!r.ok) return;
    const server = await r.json();
    if (!valid(server) || isDirty()) return;
    const next = JSON.stringify(server.routines);
    if (next !== JSON.stringify(doc.routines)) {
      doc = { version: 1, routines: server.routines };
      writeLocal(false);
      ls.set(LS_SYNCED, String(Date.now()));
      emit();
    }
  } catch { /* ignore transient offline */ }
}

export async function initStore() {
  const cached = ls.get(LS_DOC);
  if (cached) { try { const d = JSON.parse(cached); if (valid(d)) doc = d; } catch { /* ignore */ } }
  status = isDirty() ? 'offline' : 'local';
  emit();
  try {
    const r = await fetchT(API, {}, 6000);
    if (r.status === 404 || r.status === 405) {
      enterStaticMode();
      return;
    }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (ct && !ct.includes('json')) {
      enterStaticMode();
      return;
    }
    const server = await r.json();
    if (!valid(server)) throw new Error('bad document');
    hasServer = true;
    if (isDirty()) {
      doc = merge(doc, server);
      writeLocal(true);
      emit();
      await push();
    } else {
      doc = { version: 1, routines: server.routines };
      writeLocal(false);
      ls.set(LS_SYNCED, String(Date.now()));
      setStatus('saved');
      emit();
    }
  } catch (err) {
    if (err instanceof SyntaxError) {
      // Static hosts often return HTML with HTTP 200 on unknown routes.
      enterStaticMode();
      return;
    }
    setStatus(isDirty() ? 'offline' : 'local');
    if (isDirty()) scheduleRetry();
  }
  window.addEventListener('online', () => { if (hasServer !== false && isDirty()) push(); });
  document.addEventListener('visibilitychange', () => {
    if (hasServer === false) return;
    if (document.visibilityState === 'hidden' && isDirty()) {
      // Best effort flush when the tab is backgrounded (phone locked between sets).
      try { fetch(API, { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) }); } catch { /* ignore */ }
    } else if (document.visibilityState === 'visible') {
      if (isDirty()) push(); else pullIfClean();
    }
  });
}

function scheduleRetry() {
  if (hasServer === false) return;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => push(), retryDelay);
  retryDelay = Math.min(retryDelay * 2, 60000);
}

async function push() {
  clearTimeout(pushTimer);
  if (hasServer === false) { setStatus('static'); return; }
  if (inflight) { await inflight; if (!isDirty() || hasServer === false) return; }
  const sentRev = rev;
  setStatus('saving');
  inflight = (async () => {
    try {
      const r = await fetchT(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) });
      if (r.status === 404 || r.status === 405) { enterStaticMode(); return; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const body = await r.json().catch(() => ({}));
      if (body.ok === false) throw new Error('server refused');
      hasServer = true;
      ls.set(LS_SYNCED, String(Date.now()));
      retryDelay = 5000;
      clearTimeout(retryTimer);
      if (rev === sentRev) { ls.set(LS_DIRTY, '0'); setStatus('saved'); } else schedulePush();
    } catch {
      setStatus('offline');
      scheduleRetry();
    } finally { inflight = null; }
  })();
  return inflight;
}

function schedulePush() {
  if (hasServer === false) { setStatus('static'); return; }
  clearTimeout(pushTimer);
  pushTimer = setTimeout(push, 350);
}

/** Apply a mutation. fn receives the document; return value is passed through. */
export function mutate(fn, touchRoutineId) {
  const out = fn(doc);
  const now = Date.now();
  if (touchRoutineId) { const r = getRoutine(touchRoutineId); if (r) r.updatedAt = now; }
  rev++;
  writeLocal(hasServer !== false);
  emit();
  schedulePush();
  return out;
}

export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const getDoc = () => doc;
export const getStatus = () => status;
export const routines = () => doc.routines;
export const getRoutine = (id) => doc.routines.find((r) => r.id === id);
export const getDay = (r, did) => r?.days.find((d) => d.id === did);
export const snapshot = () => JSON.parse(JSON.stringify(doc.routines));
export const restore = (snap) => mutate((d) => { d.routines = snap; });

// ---- high-level operations ----
export function createRoutine(name, days = [{ name: 'Day 1', items: [] }]) {
  const now = Date.now();
  const r = {
    id: rid('r'), name, createdAt: now, updatedAt: now,
    days: days.map((d) => ({ id: rid('d'), name: d.name, items: (d.items || []).map((i) => ({ id: rid('i'), ...i })) })),
  };
  mutate((d) => { d.routines.unshift(r); });
  return r;
}
export const renameRoutine = (id, name) => mutate(() => { const r = getRoutine(id); if (r) r.name = name; }, id);
export const deleteRoutine = (id) => mutate((d) => { d.routines = d.routines.filter((r) => r.id !== id); });
export function addDay(id, name) {
  const day = { id: rid('d'), name, items: [] };
  mutate(() => getRoutine(id)?.days.push(day), id);
  return day;
}
export const renameDay = (id, did, name) => mutate(() => { const day = getDay(getRoutine(id), did); if (day) day.name = name; }, id);
export const deleteDay = (id, did) => mutate(() => { const r = getRoutine(id); if (r) r.days = r.days.filter((x) => x.id !== did); }, id);
export function addItem(id, did, exerciseId, { sets, reps }) {
  const item = { id: rid('i'), exerciseId, sets, reps };
  mutate(() => getDay(getRoutine(id), did)?.items.push(item), id);
  return item;
}
export const updateItem = (id, did, iid, patch) => mutate(() => {
  const it = getDay(getRoutine(id), did)?.items.find((x) => x.id === iid);
  if (it) Object.assign(it, patch);
}, id);
export const removeItem = (id, did, iid) => mutate(() => {
  const day = getDay(getRoutine(id), did);
  if (day) day.items = day.items.filter((x) => x.id !== iid);
}, id);
export const moveItem = (id, did, iid, delta) => mutate(() => {
  const day = getDay(getRoutine(id), did);
  if (!day) return;
  const i = day.items.findIndex((x) => x.id === iid);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= day.items.length) return;
  [day.items[i], day.items[j]] = [day.items[j], day.items[i]];
}, id);

// ---- shareable URL encoding (no backend needed on GitHub Pages) ----
function toB64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64Url(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Encode a routine into a compact URL-safe token. */
export function encodeRoutine(r) {
  const payload = {
    v: 1,
    n: String(r.name || 'Shared routine').slice(0, 60),
    d: (r.days || []).slice(0, 14).map((d) => [
      String(d.name || 'Day').slice(0, 40),
      (d.items || []).slice(0, 30).map((it) => [it.exerciseId, Number(it.sets) || 3, String(it.reps || '8–12').slice(0, 16)]),
    ]),
  };
  return toB64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

/** Decode a shared routine token into { name, days } or null if malformed. */
export function decodeRoutine(token) {
  if (!token || typeof token !== 'string' || token.length > 24000) return null;
  try {
    const raw = JSON.parse(new TextDecoder().decode(fromB64Url(token)));
    if (!raw || raw.v !== 1 || !Array.isArray(raw.d) || !raw.d.length) return null;
    const name = String(raw.n || 'Shared routine').trim().slice(0, 60) || 'Shared routine';
    const days = raw.d.slice(0, 14).map((d, idx) => {
      if (!Array.isArray(d)) return null;
      const dName = String(d[0] || `Day ${idx + 1}`).trim().slice(0, 40) || `Day ${idx + 1}`;
      const items = Array.isArray(d[1]) ? d[1].slice(0, 30).flatMap((it) => {
        if (!Array.isArray(it) || typeof it[0] !== 'string' || !it[0]) return [];
        const sets = Math.max(1, Math.min(12, Math.round(Number(it[1]) || 3)));
        const reps = String(it[2] || '8–12').trim().slice(0, 16) || '8–12';
        return [{ exerciseId: it[0], sets, reps }];
      }) : [];
      return { name: dName, items };
    }).filter(Boolean);
    return days.length ? { name, days } : null;
  } catch { return null; }
}
