// Cross-view helpers: navigation, the main map, exercise rows, add-to-routine flow.
import { h, icon, toast, sheet, exImg } from './ui.js';
import { db, EQUIPMENT_LABEL, parsePrescription, muscleName, hasVideo } from './data.js';
import * as store from './store.js';
import { createBodyMap } from './bodymap.js';

export const app = { map: null, fresh: false, navCount: 0 }; // navCount: in-app hash navigations this session

/** Navigate (pushes history). replace=true for filter/search tweaks that shouldn't add entries. */
export function go(hash, { replace = false, rerender = false } = {}) {
  if (replace) {
    history.replaceState(history.state, '', hash);
    if (rerender) { app.fresh = true; app.rerender(); }
    return;
  }
  app.fresh = true;
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

export const wide = () => matchMedia('(min-width: 960px)').matches;

/** Drive the big (left/home) map. */
export function setMap(state) { app.map?.set(state); }

// ---- add-to-routine target ("Adding to Push") ----
const TKEY = 'muscle.addTarget';
export function getAddTarget() {
  try {
    const t = JSON.parse(sessionStorage.getItem(TKEY) || 'null');
    if (!t) return null;
    const r = store.getRoutine(t.rid);
    const d = store.getDay(r, t.did);
    return r && d ? { r, d } : null;
  } catch { return null; }
}
export function setAddTarget(rid, did) {
  try { if (rid) sessionStorage.setItem(TKEY, JSON.stringify({ rid, did })); else sessionStorage.removeItem(TKEY); } catch { /* ignore */ }
  renderAddBar();
}
export function renderAddBar() {
  const bar = document.getElementById('addbar');
  const t = getAddTarget();
  document.body.classList.toggle('adding', !!t);
  if (!t) { bar.hidden = true; bar.replaceChildren(); return; }
  bar.hidden = false;
  bar.replaceChildren(
    h('div.addbar-txt', icon('plus'), h('span', 'Adding to ', h('strong', t.d.name), h('span.muted', ` · ${t.r.name}`), ` (${t.d.items.length})`)),
    h('button.btn.btn-sm.btn-primary', {
      type: 'button',
      on: { click: () => { setAddTarget(null); go(`#/routines/${t.r.id}/${t.d.id}`); } },
    }, 'Done'),
  );
}

function doAdd(rid, did, ex) {
  const before = store.snapshot();
  store.addItem(rid, did, ex.id, parsePrescription(ex.prescription));
  const r = store.getRoutine(rid);
  const d = store.getDay(r, did);
  renderAddBar();
  document.dispatchEvent(new CustomEvent('routine-added', { detail: { exerciseId: ex.id } }));
  toast(`Added to ${d.name} · ${r.name}`, { label: 'Undo', run: () => { store.restore(before); renderAddBar(); document.dispatchEvent(new CustomEvent('routine-added')); } });
}

/** Entry point for every "+" button. */
export function addExercise(ex) {
  const t = getAddTarget();
  if (t) { doAdd(t.r.id, t.d.id, ex); return; }
  sheet('Add to routine', (body, close) => {
    body.append(h('p.sheet-sub', ex.name));
    const rs = store.routines();
    for (const r of rs) {
      body.append(h('div.pick-routine',
        h('div.pick-name', r.name),
        h('div.pick-days', r.days.map((d) => {
          const has = d.items.some((i) => i.exerciseId === ex.id);
          return h('button.chip.chip-lg', {
            type: 'button',
            'data-day': d.id,
            on: { click: () => { close(); doAdd(r.id, d.id, ex); } },
          }, d.name, h('span.chip-count', has ? '✓' : String(d.items.length)));
        }))));
    }
    body.append(h('button.btn.btn-block', {
      type: 'button',
      on: {
        click: () => {
          close();
          const r = store.createRoutine(rs.length ? `Routine ${rs.length + 1}` : 'My routine');
          doAdd(r.id, r.days[0].id, ex);
        },
      },
    }, icon('plus'), rs.length ? 'New routine' : 'Create my first routine'));
  });
}

export function exMeta(e) {
  const rx = parsePrescription(e.prescription);
  return `${EQUIPMENT_LABEL[e.equipment] || e.equipment} · ${e.type === 'compound' ? 'Compound' : 'Isolation'} · ${rx.sets}×${rx.reps}`;
}

/** A list row: thumbnail + name + meta, and a 44px add button. */
export function exerciseRow(e, { showMuscle = false, showStaple = false, partsOf = null, exceptPart = null } = {}) {
  const inTarget = getAddTarget()?.d.items.some((i) => i.exerciseId === e.id);
  // Which parts of the muscle being viewed this exercise biases ("Upper chest" tag).
  const tags = partsOf ? (e.emphasis || []).filter((p) => p !== exceptPart && db.partById.get(p)?.muscle === partsOf) : [];
  return h('li.ex-row', { dataset: { ex: e.id, eq: e.equipment, type: e.type } },
    h('a.ex-link', { href: `#/x/${encodeURIComponent(e.id)}` },
      h('span.thumb', exImg(e.images?.[1] || e.images?.[0] || '', '')),
      h('span.ex-txt',
        h('span.ex-name', e.name,
          hasVideo(e.id) ? h('span.has-video', { title: 'Has a demo video', 'aria-label': '(has a demo video)', role: 'img' }, icon('play')) : null,
          showStaple && e.staple ? h('span.tag.tag-staple', 'Staple') : null,
          tags.map((p) => h('span.tag.tag-part', db.partById.get(p).name))),
        h('span.ex-meta', showMuscle ? `${e.primary.map(muscleName).join(', ')} · ` : '', exMeta(e)))),
    h('button.add-btn', {
      type: 'button',
      class: inTarget ? 'is-added' : '',
      'aria-label': `Add ${e.name} to routine`,
      on: { click: (ev) => { ev.preventDefault(); addExercise(e); } },
    }, icon(inTarget ? 'check' : 'plus')));
}

export function exerciseList(list, opts) {
  return h('ul.ex-list', list.map((e) => exerciseRow(e, opts)));
}

/** Small non-interactive map (both views) with primary/secondary intensities. */
export function miniMap(state, cls = '') {
  const m = createBodyMap({ interactive: false, caption: false, className: `bm--mini ${cls}` });
  m.set(state);
  return m.el;
}


export { db };
