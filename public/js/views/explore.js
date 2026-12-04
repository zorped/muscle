// Home (muscle chips), muscle view and search view.
import { h, icon } from '../ui.js';
import { db, exercisesFor, secondaryFor, emphasisFor, searchExercises, muscleName, EQUIPMENT_LABEL, EQUIPMENT_ORDER, REGION_LABEL, REGION_ORDER } from '../data.js';
import { go, setMap, exerciseList, miniMap, app, wide } from '../shared.js';

const SPLIT_LABEL = { push: 'Push', pull: 'Pull', legs: 'Legs', core: 'Core' };

function muscleGuide(m) {
  if (!m.dos?.length && !m.donts?.length && !m.attachments) return null;
  const lm = m.landmarks;
  const opps = (m.antagonists || []).filter((id) => id !== m.id && db.muscleById.has(id));
  const summaryStats = lm ? h('span.guide-pill', `${lm.sets} · ${lm.freq}`) : null;
  return h('details.guide', { open: wide() },
    h('summary.guide-sum',
      icon('book'),
      h('span.guide-sum-txt', 'Coach’s guide', h('span.sec-sub', 'Do’s, Don’ts & anatomy')),
      summaryStats),
    h('div.guide-body',
      lm ? h('div.lm-grid',
        h('div.lm', h('span.lm-k', 'Weekly volume'), h('strong', lm.sets)),
        h('div.lm', h('span.lm-k', 'Frequency'), h('strong', lm.freq)),
        h('div.lm', h('span.lm-k', 'Rep range'), h('strong', lm.reps))) : null,
      (m.dos?.length || m.donts?.length) ? h('div.dd-grid',
        m.dos?.length ? h('div.dd.dd-do',
          h('h3.dd-head', icon('check'), 'Do'),
          h('ul.dd-list', m.dos.map((d) => h('li', d)))) : null,
        m.donts?.length ? h('div.dd.dd-dont',
          h('h3.dd-head', icon('avoid'), 'Don’t'),
          h('ul.dd-list', m.donts.map((d) => h('li', d)))) : null) : null,
      h('div.bio',
        m.attachments ? h('p', h('strong', 'Attachments: '), m.attachments) : null,
        m.action ? h('p', h('strong', 'Action: '), m.action) : null,
        m.stretch ? h('p', h('strong', 'Stretch & tension: '), m.stretch) : null,
        lm?.sfr ? h('p', h('strong', 'Programming: '), lm.sfr) : null,
        opps.length ? h('div.bio-opp', h('span.muted', 'Opposing muscles: '),
          h('div.chips', opps.map((oid) => h('a.chip.chip-sm', { href: `#/m/${oid}` }, muscleName(oid))))) : null)));
}

export function muscleChips(selected) {
  return h('div.region-list', REGION_ORDER.map((reg) => {
    const ms = db.muscles.filter((m) => m.region === reg);
    if (!ms.length) return null;
    return h('div.region',
      h('h3.region-name', REGION_LABEL[reg]),
      h('div.chips', ms.map((m) => h('a.chip', {
        href: `#/m/${m.id}`,
        'aria-current': m.id === selected ? 'true' : null,
        dataset: { muscle: m.id },
      }, m.name, m.parts?.length ? h('span.chip-parts', { title: `${m.parts.length} parts` }, `${m.parts.length} parts`) : null,
      h('span.chip-count', String(db.byPrimary.get(m.id)?.length || 0))))));
  }));
}

export function renderHome(root) {
  setMap({});
  root.append(
    h('header.page-head.home-head',
      h('h1', 'Pick a muscle'),
      h('p.muted', h('span.only-wide', 'Click a muscle on the chart'), h('span.only-narrow', 'Tap the chart'), ', or choose from the list.')),
    muscleChips(),
    h('p.foot-note.muted', `${db.exercises.length} exercises · ${db.muscles.length} muscles`),
  );
}

export function renderMuscle(root, id, partId, q) {
  const m = db.muscleById.get(id);
  if (!m) {
    // A bare part id (e.g. #/m/upper-chest) -> its parent muscle with that part selected.
    const p = db.partById.get(id);
    if (p) { go(`#/m/${p.muscle}/${p.id}`, { replace: true, rerender: true }); return; }
    root.append(h('p', 'Unknown muscle. ', h('a', { href: '#/' }, 'Back to the map')));
    return;
  }
  const parts = m.parts || [];
  const part = parts.find((p) => p.id === partId) || null;
  setMap({ selected: id, part: part?.id || null });

  const state = { eq: (q.get('eq') || '').split(',').filter(Boolean), type: q.get('type') || '' };
  const filt = () => ({ equipment: state.eq, type: state.type });
  const path = (pid) => `#/m/${id}${pid ? `/${pid}` : ''}`;
  const qs = () => {
    const p = new URLSearchParams();
    if (state.eq.length) p.set('eq', state.eq.join(','));
    if (state.type) p.set('type', state.type);
    const str = p.toString();
    return str ? `?${str}` : '';
  };
  const all = exercisesFor(id);
  const eqAvail = EQUIPMENT_ORDER.filter((k) => all.some((e) => e.equipment === k));

  const listHost = h('div.lists');
  const setQ = (next) => {
    Object.assign(state, next);
    go(`${path(part?.id)}${qs()}`, { replace: true });
    paintFilters(); paintLists();
  };

  const eqChips = h('div.chips.chips-scroll', { role: 'group', 'aria-label': 'Equipment' });
  const typeSeg = h('div.seg', { role: 'group', 'aria-label': 'Movement type' });
  function paintFilters() {
    eqChips.replaceChildren(...eqAvail.map((k) => h('button.chip', {
      type: 'button',
      dataset: { eq: k },
      'aria-pressed': String(state.eq.includes(k)),
      on: { click: () => setQ({ eq: state.eq.includes(k) ? state.eq.filter((x) => x !== k) : [...state.eq, k] }) },
    }, EQUIPMENT_LABEL[k])));
    typeSeg.replaceChildren(...[['', 'All'], ['compound', 'Compound'], ['isolation', 'Isolation']].map(([v, l]) => h('button.seg-btn', {
      type: 'button', 'aria-pressed': String(state.type === v), on: { click: () => setQ({ type: v }) },
    }, l)));
  }

  const lname = m.name.toLowerCase();
  function paintLists() {
    const f = filt();
    const filtered = state.eq.length || state.type;
    const clear = filtered ? h('button.btn.btn-sm', { type: 'button', on: { click: () => setQ({ eq: [], type: '' }) } }, 'Clear filters') : null;
    const list = exercisesFor(id, f);
    const sec = secondaryFor(id, f).filter((e) => !e.primary.includes(id));
    const opts = { partsOf: parts.length ? id : null, exceptPart: part?.id || null };
    const out = [];
    if (part) {
      const best = emphasisFor(part.id, f);
      const bestIds = new Set(best.map((e) => e.id));
      const rest = list.filter((e) => !bestIds.has(e.id));
      const pn = part.name;
      out.push(h('section.list-sec.best',
        h('h2.sec-title', `Best for ${pn.toLowerCase()}`, h('span.sec-count', String(best.length))),
        best.length ? exerciseList(best, opts) : null,
        best.length === 0 ? h('div.empty.empty-sm', h('p', filtered
          ? `Nothing that specifically biases the ${pn.toLowerCase()} matches these filters.`
          : `No exercise here is tagged as specifically biasing the ${pn.toLowerCase()} — use the cue above with the exercises below.`), clear) : null,
        best.length > 0 && best.length < 3 && !filtered ? h('p.sec-note', `Only ${best.length === 1 ? 'one exercise' : 'two exercises'} genuinely bias this part. The cue above shows how to shift the rest toward it.`) : null));
      if (rest.length) {
        out.push(h('section.list-sec',
          h('h2.sec-title', `Whole-${lname} exercises`, h('span.sec-count', String(rest.length))),
          h('p.sec-note', `These train the ${pn.toLowerCase()} along with the rest of the ${lname}.`),
          exerciseList(rest, opts)));
      }
    } else {
      const staples = list.filter((e) => e.staple);
      const rest = list.filter((e) => !e.staple);
      if (staples.length) out.push(h('section.list-sec', h('h2.sec-title', 'Staples', h('span.sec-sub', 'proven go-to movements, best first')), exerciseList(staples, opts)));
      if (rest.length) out.push(h('section.list-sec', h('h2.sec-title', staples.length ? 'More exercises' : 'Exercises', h('span.sec-count', String(rest.length))), exerciseList(rest, opts)));
      if (!list.length) out.push(h('div.empty', h('p', filtered ? 'Nothing matches these filters.' : 'No exercises yet for this muscle.'), clear));
    }
    // Sparse muscles (adductors, abductors, neck) have few primaries: show these open so the page isn't thin.
    if (sec.length) {
      out.push(h('details.list-sec.also', { open: all.length < 8 },
        h('summary.sec-title', 'Also works this muscle', h('span.sec-sub', 'as a secondary mover'), h('span.sec-count', String(sec.length))),
        exerciseList(sec.slice(0, 40), { showMuscle: true })));
    }
    listHost.replaceChildren(...out);
  }
  paintFilters();
  paintLists();

  const partNav = parts.length ? h('nav.part-nav', { 'aria-label': `Parts of the ${lname}` },
    h('div.chips', [null, ...parts].map((p) => h('a.chip.part-chip', {
      href: `${path(p?.id)}${qs()}`,
      'aria-current': (p?.id || null) === (part?.id || null) ? 'true' : null,
      dataset: { part: p?.id || '' },
      on: { click: (ev) => { ev.preventDefault(); go(`${path(p?.id)}${qs()}`, { replace: true, rerender: true }); } },
    }, p ? p.name : `All ${lname}`, p ? h('span.chip-count', String(db.byEmphasis.get(p.id)?.length || 0)) : null)))) : null;

  root.append(
    h('a.back-link.only-narrow', { href: '#/' }, icon('back'), 'All muscles'),
    h('header.m-head',
      h('div.m-head-txt',
        h('div.eyebrow', [...new Set([REGION_LABEL[m.region] || m.region, SPLIT_LABEL[m.split] || m.split])].join(' · ')),
        h('div.m-title-row',
          h('h1', m.name),
          h('a.chip.chip-sm.atlas-link', { href: `#/atlas/${id}${part ? `/${part.id}` : ''}`, title: `Inspect ${m.name} in 3D` }, icon('cube'), '3D')),
        h('p.anat', m.anatomical),
        parts.length ? h('p.parts-hint', `${parts.length} parts — pick one to see what biases it`) : null),
      miniMap({ selected: id, part: part?.id || null }, 'only-narrow m-head-map')),
    partNav,
    part
      ? h('section.part-card', h('div.eyebrow', `Part of the ${lname}`), h('h2', part.name), part.anatomical ? h('p.anat', part.anatomical) : null, part.blurb ? h('p.part-blurb', part.blurb) : null)
      : (m.blurb ? h('p.blurb', m.blurb) : null),
    m.tip && !part ? h('aside.tip', icon('bolt'), h('p', m.tip)) : null,
    !part ? muscleGuide(m) : null,
    h('div.filters', eqChips, typeSeg),
    listHost,
  );
}

export function renderSearch(root, q) {
  setMap({});
  const state = {
    q: q.get('q') || '',
    eq: (q.get('eq') || '').split(',').filter(Boolean),
    type: q.get('type') || '',
  };
  const qs = () => {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.eq.length) p.set('eq', state.eq.join(','));
    if (state.type) p.set('type', state.type);
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  const input = h('input.search-input', {
    type: 'search', placeholder: 'Search exercises, muscles or shorthand (rdl, ohp…)', 'aria-label': 'Search all exercises',
    value: state.q, autocomplete: 'off', enterkeyhint: 'search',
  });
  const eqAvail = EQUIPMENT_ORDER.filter((k) => db.exercises.some((e) => e.equipment === k));
  const eqChips = h('div.chips.chips-scroll', { role: 'group', 'aria-label': 'Equipment' });
  const typeSeg = h('div.seg', { role: 'group', 'aria-label': 'Movement type' });
  const out = h('div.search-out', { 'aria-live': 'polite' });

  const syncUrl = () => go(`#/search${qs()}`, { replace: true });
  const setFilter = (next) => {
    Object.assign(state, next);
    syncUrl();
    paintFilters();
    paint();
  };

  function paintFilters() {
    eqChips.replaceChildren(...eqAvail.map((k) => h('button.chip', {
      type: 'button',
      dataset: { eq: k },
      'aria-pressed': String(state.eq.includes(k)),
      on: { click: () => setFilter({ eq: state.eq.includes(k) ? state.eq.filter((x) => x !== k) : [...state.eq, k] }) },
    }, EQUIPMENT_LABEL[k])));
    typeSeg.replaceChildren(...[['', 'All'], ['compound', 'Compound'], ['isolation', 'Isolation']].map(([v, l]) => h('button.seg-btn', {
      type: 'button', 'aria-pressed': String(state.type === v), on: { click: () => setFilter({ type: v }) },
    }, l)));
  }

  const paint = () => {
    const term = state.q;
    const filtered = state.eq.length > 0 || !!state.type;
    if (!term && !filtered) {
      out.replaceChildren(h('p.muted.search-hint', 'Try a name, muscle, or gym shorthand — e.g. “rdl”, “ohp”, “upper chest”, “cable back”, “vmo”.'));
      return;
    }
    const res = searchExercises(term, { equipment: state.eq, type: state.type });
    const clear = filtered ? h('button.btn.btn-sm', { type: 'button', on: { click: () => setFilter({ eq: [], type: '' }) } }, 'Clear filters') : null;
    out.replaceChildren(
      h('p.muted.result-count', res.length
        ? `${res.length}${res.length === 60 ? '+' : ''} result${res.length === 1 ? '' : 's'}`
        : `No exercises match${term ? ` “${term}”` : ''}${filtered ? ' with these filters' : ''}.`),
      res.length ? exerciseList(res, { showMuscle: true, showStaple: true }) : (clear ? h('div.empty.empty-sm', clear) : null),
    );
  };
  let t;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      state.q = input.value.trim();
      syncUrl();
      const top = document.getElementById('top-search-input');
      if (top && top !== document.activeElement) top.value = state.q;
      paint();
    }, 90);
  });
  paintFilters();
  root.append(
    h('header.page-head', h('h1', 'Search')),
    h('div.search-box.only-narrow', icon('search'), input),
    h('div.filters', eqChips, typeSeg),
    out,
  );
  paint();
  return () => { if (app.fresh && !wide() && !input.value) input.focus({ preventScroll: true }); };
}
