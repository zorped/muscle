// Routine builder: list + templates, routine editor with day tabs, items, coverage map.
import { h, icon, toast, confirmSheet, exImg } from '../ui.js';
import { db, muscleName, MUSCLE_ORDER } from '../data.js';
import * as store from '../store.js';
import { TEMPLATES, buildTemplate } from '../templates.js';
import { go, setMap, miniMap, setAddTarget, renderAddBar, app } from '../shared.js';

function counts(r) {
  const n = r.days.reduce((a, d) => a + d.items.length, 0);
  return `${r.days.length} day${r.days.length === 1 ? '' : 's'} · ${n} exercise${n === 1 ? '' : 's'}`;
}

export function syncNote() {
  const s = store.getStatus();
  const txt = { saved: 'Synced', saving: 'Saving…', offline: 'Offline — saved on this device, will sync', local: 'Saved on this device', static: 'Saved on this device', loading: 'Loading…' }[s] || '';
  return h('p.sync-note', { dataset: { status: s } }, icon(s === 'offline' ? 'cloudOff' : 'cloud'), txt);
}

export function renderRoutines(root) {
  setMap({});
  const rs = store.routines();
  root.append(
    h('header.page-head', h('h1', 'Routines'), syncNote()),
    rs.length
      ? h('ul.r-list', rs.map((r) => h('li', h('a.r-card', { href: `#/routines/${r.id}` },
        h('span.r-card-txt', h('span.r-name', r.name), h('span.r-meta', counts(r))),
        h('span.r-days', r.days.map((d) => h('span.mini-pill', d.name)))))))
      : h('div.empty', h('p', 'No routines yet. Start from a template below or build your own.')),
    h('button.btn.btn-primary.btn-block', {
      type: 'button',
      on: {
        click: () => {
          const r = store.createRoutine('New routine');
          app.focusTitle = true;
          go(`#/routines/${r.id}/${r.days[0].id}`);
        },
      },
    }, icon('plus'), 'New routine'),
    h('section.templates',
      h('h2.sec-title', 'Start from a template', h('span.sec-sub', 'built from staple exercises — edit anything after')),
      h('div.t-grid', TEMPLATES.map((t) => {
        const days = buildTemplate(t.key);
        return h('button.t-card', {
          type: 'button',
          on: {
            click: () => {
              const r = store.createRoutine(t.name, days);
              toast(`Created “${t.name}”`);
              go(`#/routines/${r.id}/${r.days[0].id}`);
            },
          },
        },
        h('span.t-name', t.name),
        h('span.t-blurb', t.blurb),
        h('span.t-days', days.map((d) => h('span.mini-pill', `${d.name} · ${d.items.length}`))));
      }))),
  );
}

/** Muscles hit by a list of items: primary set, secondary set, and primary sets per muscle. */
function coverage(items) {
  const pri = new Set();
  const sec = new Set();
  const emph = new Set();
  const sets = new Map();
  for (const it of items) {
    const e = db.exById.get(it.exerciseId);
    if (!e) continue;
    for (const m of e.primary) { pri.add(m); sets.set(m, (sets.get(m) || 0) + (Number(it.sets) || 0)); }
    for (const m of e.secondary || []) sec.add(m);
    for (const p of e.emphasis || []) emph.add(p);
  }
  for (const m of pri) sec.delete(m);
  return { pri, sec, emph, sets };
}

/** Parts of the given (trained) muscles that no exercise specifically biases. */
function untargetedParts(muscles, emph) {
  const out = [];
  for (const m of MUSCLE_ORDER) {
    if (!muscles.has(m)) continue;
    for (const p of db.muscleById.get(m)?.parts || []) if (!emph.has(p.id)) out.push({ ...p, muscle: m });
  }
  return out;
}
const partLinks = (list) => list.map((p, i) => [i ? ', ' : '', h('a', { href: `#/m/${p.muscle}/${p.id}` }, p.name)]);

async function shareRoutine(r) {
  const url = `${location.origin}${location.pathname}#/import?r=${store.encodeRoutine(r)}`;
  if (navigator.share) {
    try { await navigator.share({ title: `${r.name} · Muscle`, url }); return; } catch (err) { if (err?.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Share link copied — open on another device to import');
  } catch {
    prompt('Copy this link to open on another device:', url);
  }
}

export function renderImport(root, q) {
  const decoded = store.decodeRoutine(q.get('r'));
  if (!decoded) {
    setMap({});
    root.append(
      h('a.back-link', { href: '#/routines' }, icon('back'), 'Routines'),
      h('div.empty', h('h1', 'Invalid routine link'), h('p', 'This share link looks incomplete or corrupted. Ask the sender to copy it again.')));
    return;
  }
  const days = decoded.days.map((d) => ({
    name: d.name,
    items: d.items.filter((it) => db.exById.has(it.exerciseId)),
  }));
  const allItems = days.flatMap((d) => d.items);
  const cov = coverage(allItems);
  const covState = { primary: [...cov.pri], secondary: [...cov.sec], emphasis: [...cov.emph], partGaps: true };
  setMap(covState);
  const totalEx = allItems.length;

  root.append(
    h('a.back-link', { href: '#/routines' }, icon('back'), 'Routines'),
    h('header.page-head',
      h('div.eyebrow', 'Shared routine'),
      h('h1', decoded.name),
      h('p.muted', `${days.length} day${days.length === 1 ? '' : 's'} · ${totalEx} exercise${totalEx === 1 ? '' : 's'}`)),
    h('div.coverage',
      miniMap(covState, 'only-narrow cov-map'),
      h('div.cov-txt',
        h('div.legend', h('span.lg.lg-pri', 'Trained'), h('span.lg.lg-mid', 'Part not targeted'), h('span.lg.lg-sec', 'Secondary')),
        h('p.muted', 'Import a copy to your routines on this device.'))),
    h('div.imp-actions',
      h('button.btn.btn-primary', {
        type: 'button',
        on: {
          click: () => {
            const r = store.createRoutine(decoded.name, days);
            toast(`Imported “${r.name}”`);
            go(`#/routines/${r.id}/${r.days[0].id}`, { replace: true, rerender: true });
          },
        },
      }, icon('plus'), 'Import routine'),
      h('a.btn', { href: '#/routines' }, 'Cancel')),
    h('div.imp-days', days.map((d) => h('section.day',
      h('h2.sec-title', d.name, h('span.sec-count', String(d.items.length))),
      d.items.length
        ? h('ol.imp-list', d.items.map((it, idx) => {
          const ex = db.exById.get(it.exerciseId);
          return h('li', h('span.item-n', String(idx + 1)), h('a', { href: `#/x/${encodeURIComponent(ex.id)}` }, ex.name), h('span.muted', `${it.sets}×${it.reps}`));
        }))
        : h('p.muted', 'No exercises')))),
  );
}

export function renderRoutine(root, rid, did) {
  const r = store.getRoutine(rid);
  if (!r) {
    setMap({});
    root.append(h('a.back-link', { href: '#/routines' }, icon('back'), 'Routines'),
      h('div.empty', h('p', store.getStatus() === 'loading' ? 'Loading…' : 'This routine doesn’t exist (it may have been deleted).')));
    return;
  }
  const day = store.getDay(r, did) || r.days[0];
  const rerender = () => app.rerender();
  const switchDay = (d) => go(`#/routines/${r.id}/${d.id}`, { replace: true, rerender: true });

  const title = h('input.title-input', { value: r.name, 'aria-label': 'Routine name', maxlength: 60, enterkeyhint: 'done' });
  title.addEventListener('change', () => { const v = title.value.trim() || 'Untitled routine'; title.value = v; store.renameRoutine(r.id, v); });
  title.addEventListener('keydown', (e) => { if (e.key === 'Enter') title.blur(); });

  const tabs = h('div.day-tabs', { role: 'tablist', 'aria-label': 'Days' },
    r.days.map((d) => h('button.day-tab', {
      type: 'button', role: 'tab', 'aria-selected': String(d.id === day?.id), on: { click: () => switchDay(d) },
    }, d.name, h('span.chip-count', String(d.items.length)))),
    h('button.day-tab.day-add', {
      type: 'button',
      on: { click: () => { const nd = store.addDay(r.id, `Day ${r.days.length + 1}`); app.focusDayName = true; switchDay(nd); } },
    }, icon('plus'), 'Day'));

  root.append(
    h('a.back-link', { href: '#/routines' }, icon('back'), 'Routines'),
    h('div.r-title', title,
      h('button.icon-btn', {
        type: 'button', 'aria-label': 'Share routine link', title: 'Share routine link',
        on: { click: () => shareRoutine(r) },
      }, icon('share')),
      h('button.icon-btn', {
        type: 'button', 'aria-label': 'Delete routine',
        on: { click: () => confirmSheet('Delete routine?', `“${r.name}” and its ${r.days.length} day(s) will be removed.`, 'Delete', () => { store.deleteRoutine(r.id); setAddTarget(null); go('#/routines'); toast('Routine deleted'); }) },
      }, icon('trash'))),
    h('div.r-sub', h('span.muted', counts(r)), syncNote()),
    tabs,
  );

  if (!day) {
    setMap({});
    root.append(h('div.empty', h('p', 'No days yet — add one above.')));
    return;
  }

  const cov = coverage(day.items);
  const covState = { primary: [...cov.pri], secondary: [...cov.sec], emphasis: [...cov.emph], partGaps: true };
  setMap(covState);
  const dayGaps = untargetedParts(cov.pri, cov.emph);

  const dayName = h('input.day-name', { value: day.name, 'aria-label': 'Day name', maxlength: 40, enterkeyhint: 'done' });
  dayName.addEventListener('change', () => { const v = dayName.value.trim() || 'Day'; dayName.value = v; store.renameDay(r.id, day.id, v); rerender(); });
  dayName.addEventListener('keydown', (e) => { if (e.key === 'Enter') dayName.blur(); });

  const items = h('ol.items', day.items.map((it, idx) => itemRow(r, day, it, idx)));
  const hits = MUSCLE_ORDER.filter((m) => cov.pri.has(m));
  const allPri = new Set(r.days.flatMap((d) => [...coverage(d.items).pri]));
  const allEmph = new Set(r.days.flatMap((d) => [...coverage(d.items).emph]));
  const routineGaps = untargetedParts(allPri, allEmph);
  const gaps = MUSCLE_ORDER.filter((m) => !allPri.has(m) && m !== 'neck');

  root.append(h('section.day', { 'aria-label': `${day.name} day` },
    h('div.day-head', dayName,
      h('button.icon-btn', {
        type: 'button', 'aria-label': `Delete day ${day.name}`,
        on: {
          click: () => {
            const del = () => { const snap = store.snapshot(); store.deleteDay(r.id, day.id); renderAddBar(); go(`#/routines/${r.id}`, { replace: true, rerender: true }); toast(`Deleted ${day.name}`, { label: 'Undo', run: () => { store.restore(snap); renderAddBar(); rerender(); } }); };
            if (day.items.length) confirmSheet(`Delete ${day.name}?`, `Its ${day.items.length} exercise(s) will be removed from this routine.`, 'Delete day', del); else del();
          },
        },
      }, icon('trash'))),
    h('div.coverage',
      miniMap(covState, 'only-narrow cov-map'),
      h('div.cov-txt',
        h('div.legend', h('span.lg.lg-pri', 'Trained'), h('span.lg.lg-mid', 'Part not targeted'), h('span.lg.lg-sec', 'Secondary'), h('span.lg.lg-none', 'Not hit')),
        hits.length
          ? h('ul.vol', { 'aria-label': 'Primary sets per muscle' }, hits.map((m) => h('li', h('a', { href: `#/m/${m}` }, muscleName(m)), h('span', `${cov.sets.get(m)} sets`))))
          : h('p.muted', 'Add exercises to see which muscles this day hits.'),
        dayGaps.length ? h('p.part-gaps', h('span.muted', 'No exercise targets: '), partLinks(dayGaps)) : null)),
    day.items.length ? items : h('div.empty.empty-day', h('p', 'No exercises on this day yet.')),
    h('button.btn.btn-primary.btn-block.add-ex', {
      type: 'button',
      on: { click: () => { setAddTarget(r.id, day.id); go('#/'); } },
    }, icon('plus'), 'Add exercises'),
  ));
  if (r.days.some((d) => d.items.length)) {
    root.append(h('section.gaps',
      h('h2.sec-title', 'Routine coverage'),
      gaps.length
        ? h('p', h('span.muted', 'Not trained as a primary muscle on any day: '), gaps.map((m, i) => [i ? ', ' : '', h('a', { href: `#/m/${m}` }, muscleName(m))]))
        : h('p', 'Every major muscle is trained as a primary on some day.'),
      routineGaps.length ? h('p', h('span.muted', 'Parts no day specifically targets: '), partLinks(routineGaps)) : null));
  }

  if (app.focusTitle) { app.focusTitle = false; requestAnimationFrame(() => { title.focus(); title.select(); }); }
  if (app.focusDayName) { app.focusDayName = false; requestAnimationFrame(() => { dayName.focus(); dayName.select(); }); }
}

function itemRow(r, day, it, idx) {
  const e = db.exById.get(it.exerciseId);
  const name = e ? e.name : `Unknown exercise (${it.exerciseId})`;
  const setsOut = h('output.sets-val', { 'aria-live': 'polite' }, String(it.sets));
  const setSets = (n) => {
    n = Math.max(1, Math.min(12, n));
    it.sets = n;
    setsOut.textContent = String(n);
    store.updateItem(r.id, day.id, it.id, { sets: n });
    // Volume summary depends on sets; repaint quietly.
    app.rerender({ keepFocus: true });
  };
  const reps = h('input.reps', { value: it.reps, 'aria-label': `Reps for ${name}`, maxlength: 16, enterkeyhint: 'done' });
  reps.addEventListener('change', () => { const v = reps.value.trim() || '8–12'; reps.value = v; store.updateItem(r.id, day.id, it.id, { reps: v }); });
  reps.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') reps.blur(); });
  const move = (delta, key) => { store.moveItem(r.id, day.id, it.id, delta); app.rerender({ focusKey: `${it.id}:${key}` }); };
  const last = idx === day.items.length - 1;
  return h('li.item', { dataset: { item: it.id, ex: it.exerciseId } },
    h('a.item-main', { href: `#/x/${encodeURIComponent(it.exerciseId)}` },
      h('span.item-n', String(idx + 1)),
      h('span.thumb.thumb-sm', e ? exImg(e.images?.[1] || e.images?.[0] || '', '') : null),
      h('span.item-txt', h('span.ex-name', name), h('span.ex-meta', e ? e.primary.map(muscleName).join(', ') : ''))),
    h('div.item-ctl',
      h('div.stepper',
        h('button.step', { type: 'button', 'aria-label': `Fewer sets of ${name}`, dataset: { fk: `${it.id}:minus` }, on: { click: () => setSets(it.sets - 1) } }, '−'),
        setsOut,
        h('button.step', { type: 'button', 'aria-label': `More sets of ${name}`, dataset: { fk: `${it.id}:plus` }, on: { click: () => setSets(it.sets + 1) } }, '+')),
      h('span.times', { 'aria-hidden': 'true' }, h('span.times-word', 'sets '), '×'),
      reps,
      h('div.item-move',
        h('button.icon-btn.icon-btn-sm', { type: 'button', 'aria-label': `Move ${name} up`, disabled: idx === 0, dataset: { fk: `${it.id}:up` }, on: { click: () => move(-1, 'up') } }, icon('up')),
        h('button.icon-btn.icon-btn-sm', { type: 'button', 'aria-label': `Move ${name} down`, disabled: last, dataset: { fk: `${it.id}:down` }, on: { click: () => move(1, 'down') } }, icon('down')),
        h('button.icon-btn.icon-btn-sm.item-del', {
          type: 'button', 'aria-label': `Remove ${name}`,
          on: {
            click: () => {
              const snap = store.snapshot();
              store.removeItem(r.id, day.id, it.id);
              app.rerender();
              toast(`Removed ${name}`, { label: 'Undo', run: () => { store.restore(snap); app.rerender(); } });
            },
          },
        }, icon('close')))));
}
