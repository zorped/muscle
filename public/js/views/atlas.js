// Interactive 3D Muscle Atlas view (Three.js PBR + real Z-Anatomy GLB, Split-View,
// searchable muscle browser, exercise 3D highlighting, and single/bilateral muscle peeling).
import { h, icon } from '../ui.js';
import { db, muscleName } from '../data.js';
import { go } from '../shared.js';
import { createAtlas3D } from '../atlas3d.js';

const REGIONS = [
  ['all', 'All'],
  ['chest', 'Chest'],
  ['shoulders', 'Shoulders'],
  ['back', 'Back'],
  ['arms', 'Arms'],
  ['core', 'Core'],
  ['legs', 'Legs'],
  ['deep', 'Deep'],
];

const REGION_LABEL = {
  chest: 'Chest',
  shoulders: 'Shoulders',
  back: 'Back',
  neck: 'Neck',
  arms: 'Arms & forearms',
  core: 'Core & hips',
  legs: 'Glutes & legs',
  tendon: 'Tendons & fascia',
};

const REGION_ORDER = ['chest', 'shoulders', 'back', 'neck', 'arms', 'core', 'legs', 'tendon'];

export function renderAtlas(root, arg1, arg2) {
  let atlas = null;
  let disposed = false;

  // Parse route: #/atlas | #/atlas/<muscle>[/<part>] | #/atlas/x/<exerciseId>
  let activeExercise = null;
  let currentMuscle = null;
  let currentPart = null;
  let selectedEntry = null;
  let panelTab = 'browse'; // 'details' | 'browse'
  let browseQuery = '';
  let browseRegion = 'all';

  if (arg1 === 'x' && arg2 && db.exById.has(arg2)) {
    activeExercise = db.exById.get(arg2);
    panelTab = 'details';
  } else if (arg1 && db.muscleById.has(arg1)) {
    currentMuscle = arg1;
    currentPart = arg2 && db.partById.has(arg2) ? arg2 : null;
    panelTab = 'details';
  } else if (arg1 && db.partById.has(arg1)) {
    const p = db.partById.get(arg1);
    currentMuscle = p.muscle;
    currentPart = p.id;
    panelTab = 'details';
  }

  const canvas = h('canvas.atlas-canvas', { 'aria-label': 'Interactive 3D anatomical muscle atlas' });
  const hoverPill = h('div.atlas-hover', { hidden: true });
  const splitBadge = h('div.atlas-split-badge', { hidden: true },
    h('span', 'Deep layer'),
    h('span.atlas-split-sep', '·'),
    h('span', 'Superficial'));
  const loading = h('div.atlas-loading', h('span', 'Loading 3D anatomy atlas…'));

  const zoomCtl = h('div.atlas-zoom', { role: 'group', 'aria-label': 'Zoom controls' },
    h('button.atlas-zbtn.atlas-zoom-in', {
      type: 'button', 'aria-label': 'Zoom in', title: 'Zoom in',
      on: { click: () => atlas?.zoomBy(0.76) },
    }, icon('plus')),
    h('button.atlas-zbtn.atlas-zoom-out', {
      type: 'button', 'aria-label': 'Zoom out', title: 'Zoom out',
      on: { click: () => atlas?.zoomBy(1.30) },
    }, icon('minus')),
    h('button.atlas-zbtn.atlas-zoom-focus', {
      type: 'button', 'aria-label': 'Focus selection', title: 'Focus selection / reset',
      on: {
        click: () => {
          if (!atlas) return;
          if (selectedEntry || currentMuscle || activeExercise) atlas.focusHighlighted();
          else atlas.setCamera('reset');
        },
      },
    }, icon('focus')),
  );

  const stage = h('div.atlas-stage', canvas, hoverPill, splitBadge, zoomCtl, loading);

  const layerSeg = h('div.seg.seg-sm', { role: 'group', 'aria-label': 'Anatomy layer' });
  const camGroup = h('div.atlas-cams', { role: 'group', 'aria-label': 'Camera view' });
  const restoreBtn = h('button.btn.btn-sm.atlas-restore', { type: 'button', hidden: true });
  const inspector = h('aside.atlas-panel', { 'aria-live': 'polite' });

  // Persistent Muscle Browser DOM (so typing in search never drops focus!)
  const browseInput = h('input.atlas-search-input', {
    type: 'search',
    placeholder: 'Search muscles (e.g. serratus, brachialis, pec)…',
    'aria-label': 'Search 3D atlas muscles',
    autocomplete: 'off',
  });
  const browseRegionBar = h('div.atlas-region-chips', { role: 'group', 'aria-label': 'Filter by region' });
  const browseList = h('div.atlas-browser-list');
  const browserBox = h('div.atlas-browser',
    h('div.atlas-search-wrap', icon('search'), browseInput),
    browseRegionBar,
    browseList,
  );

  browseInput.addEventListener('input', () => {
    browseQuery = browseInput.value.trim().toLowerCase();
    paintBrowserList();
  });

  function hasSelection() {
    return !!(selectedEntry || currentMuscle || activeExercise);
  }

  function exercisePayload(ex) {
    if (!ex) return null;
    const emph = (ex.emphasis || []).filter((p) => db.partById.has(p));
    return { id: ex.id, name: ex.name, primary: ex.primary || [], secondary: ex.secondary || [], emphasis: emph };
  }

  function paintToolbar() {
    const curLayer = atlas?.state.layer || 'all';
    layerSeg.replaceChildren(...[
      ['all', 'All', 'Show all superficial & deep muscles'],
      ['split', 'Split', 'Half-body split: Deep (left) vs Superficial (right)'],
      ['deep', 'Deep', 'Peel superficial layer to reveal deep muscles'],
      ['skeleton', 'Skeleton', 'Isolate highlighted muscle(s) on the skeleton'],
    ].map(([v, label, tip]) => h('button.seg-btn', {
      type: 'button',
      title: tip,
      dataset: { layer: v },
      'aria-pressed': String(curLayer === v),
      on: {
        click: () => {
          if (!atlas) return;
          atlas.setState({ layer: v });
          paintToolbar();
          paintInspector();
        },
      },
    }, label)));

    splitBadge.hidden = curLayer !== 'split';

    camGroup.replaceChildren(...[
      ['front', 'Front'],
      ['back', 'Back'],
      ['side', 'Side'],
      ['reset', 'Reset'],
    ].map(([v, label]) => h('button.chip.chip-sm', {
      type: 'button',
      dataset: { cam: v },
      on: { click: () => atlas?.setCamera(v) },
    }, label)));

    const peeledCount = atlas?.state.peeled.size || 0;
    restoreBtn.hidden = peeledCount === 0;
    restoreBtn.textContent = `Restore peeled (${peeledCount})`;
  }

  restoreBtn.addEventListener('click', () => {
    atlas?.restorePeeled();
    paintToolbar();
    paintInspector();
  });

  function selectExercise(ex, { focus = true, updateUrl = true } = {}) {
    activeExercise = ex;
    selectedEntry = null;
    currentMuscle = null;
    currentPart = null;
    panelTab = 'details';

    const payload = exercisePayload(ex);
    const primaryMuscle = ex?.primary?.[0] ? db.muscleById.get(ex.primary[0]) : null;
    const side = primaryMuscle?.view?.[0] || null;
    atlas?.setState({ exercise: payload, selectedKey: null, muscle: null, part: null }, { focus, side });

    if (updateUrl && ex) {
      const targetHash = `#/atlas/x/${encodeURIComponent(ex.id)}`;
      if (location.hash !== targetHash) go(targetHash, { replace: true });
    }
    paintToolbar();
    paintInspector();
  }

  function selectTarget({ key = null, muscle = null, part = null, layer = null, keepExercise = false, focus = true, updateUrl = true } = {}) {
    if (!keepExercise) activeExercise = null;
    selectedEntry = key && atlas ? atlas.entries.find((e) => e.key === key) || null : null;
    if (selectedEntry) {
      currentMuscle = selectedEntry.muscle;
      currentPart = selectedEntry.part;
    } else {
      currentMuscle = muscle;
      currentPart = part;
      if (atlas && part) {
        selectedEntry = atlas.entries.find((e) => e.part === part) || null;
      } else if (atlas && muscle) {
        const matches = atlas.entries.filter((e) => e.muscle === muscle);
        selectedEntry = matches.length === 1 ? matches[0] : null;
      }
    }

    const patch = { exercise: null, selectedKey: key, muscle: currentMuscle, part: currentPart };
    if (layer) {
      patch.layer = layer;
    } else if (selectedEntry?.layer === 'deep' && atlas?.state.layer === 'all') {
      // Deep muscle picked from chips/browser: switch to Deep so both sides are fully exposed!
      patch.layer = 'deep';
    } else if (selectedEntry?.layer === 'superficial' && atlas?.state.layer === 'deep') {
      // Superficial muscle picked while in Deep mode: bring superficial layer back into view!
      patch.layer = 'all';
    }

    if (selectedEntry && atlas) {
      atlas.state.peeled.delete(selectedEntry.key);
      atlas.state.peeled.delete(`${selectedEntry.key}:L`);
      atlas.state.peeled.delete(`${selectedEntry.key}:R`);
    }

    const side = (currentPart && db.partById.get(currentPart)?.view?.[0])
      || (currentMuscle && db.muscleById.get(currentMuscle)?.view?.[0])
      || (selectedEntry ? (selectedEntry.frontZ < -0.015 ? 'back' : 'front') : null);

    if (selectedEntry || currentMuscle) panelTab = 'details';
    else panelTab = 'browse';

    atlas?.setState(patch, { focus, side });
    if (updateUrl) {
      const targetHash = currentMuscle ? `#/atlas/${currentMuscle}${currentPart ? `/${currentPart}` : ''}` : '#/atlas';
      if (location.hash !== targetHash) go(targetHash, { replace: true });
    }
    paintToolbar();
    paintInspector();
  }

  function paintBrowserRegions() {
    browseRegionBar.replaceChildren(...REGIONS.map(([id, label]) => h('button.chip.chip-sm', {
      type: 'button',
      dataset: { region: id },
      'aria-pressed': String(browseRegion === id),
      on: {
        click: () => {
          browseRegion = id;
          paintBrowserRegions();
          paintBrowserList();
        },
      },
    }, label)));
  }

  function paintBrowserList() {
    if (!atlas) {
      browseList.replaceChildren(h('p.muted.atlas-browser-empty', 'Loading muscles…'));
      return;
    }
    const items = atlas.entries.filter((e) => e.kind === 'muscle' || e.kind === 'tendon');
    const q = browseQuery;
    const filtered = items.filter((e) => {
      if (browseRegion === 'deep' && e.layer !== 'deep') return false;
      if (browseRegion !== 'all' && browseRegion !== 'deep' && e.region !== browseRegion) return false;
      if (!q) return true;
      const mName = e.muscle ? muscleName(e.muscle) : '';
      const hay = `${e.name} ${e.anatomical || ''} ${mName} ${e.region || ''} ${e.layer || ''} ${e.note || ''}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    if (!filtered.length) {
      browseList.replaceChildren(h('p.muted.atlas-browser-empty', `No muscles match “${browseInput.value.trim()}”.`));
      return;
    }

    // Group cleanly by anatomical region
    const byRegion = new Map();
    for (const e of filtered) {
      const r = e.region || 'tendon';
      if (!byRegion.has(r)) byRegion.set(r, []);
      byRegion.get(r).push(e);
    }

    const groups = [];
    for (const r of REGION_ORDER) {
      const list = byRegion.get(r);
      if (!list?.length) continue;
      groups.push(
        h('div.atlas-group',
          h('span.region-name', REGION_LABEL[r] || r),
          h('div.atlas-items', list.map((e) => {
            const isSel = selectedEntry?.key === e.key;
            const isPeeled = atlas.state.peeled.has(e.key) || atlas.state.peeled.has(`${e.key}:L`) || atlas.state.peeled.has(`${e.key}:R`);
            return h('button.atlas-item', {
              type: 'button',
              dataset: { key: e.key },
              class: `${isSel ? 'is-active' : ''} ${isPeeled ? 'is-peeled' : ''}`.trim(),
              on: {
                click: () => selectTarget({
                  key: e.key,
                  muscle: e.muscle,
                  part: e.part,
                  layer: e.layer === 'deep' && atlas.state.layer === 'all' ? 'deep' : null,
                  focus: true,
                }),
              },
            },
              h('span.atlas-item-main',
                h('span.atlas-item-name', e.name),
                e.anatomical && e.anatomical.toLowerCase() !== e.name.toLowerCase()
                  ? h('span.atlas-item-sub', e.anatomical) : null),
              e.layer === 'deep' ? h('span.tag.atlas-tag-deep', 'Deep') : null,
              isPeeled ? h('span.tag', 'Peeled') : null);
          }))),
      );
    }
    browseList.replaceChildren(...groups);
  }

  function renderPanelSwitcher() {
    if (!hasSelection()) return null;
    const label = activeExercise && !selectedEntry && !currentMuscle ? 'Exercise' : 'Selected';
    const count = atlas ? atlas.entries.filter((e) => e.kind === 'muscle' || e.kind === 'tendon').length : 46;
    return h('div.seg.seg-sm.atlas-panel-tabs', { role: 'tablist', 'aria-label': 'Atlas panel' },
      h('button.seg-btn', {
        type: 'button', role: 'tab', 'aria-pressed': String(panelTab === 'details'),
        on: { click: () => { panelTab = 'details'; paintInspector(); } },
      }, label),
      h('button.seg-btn', {
        type: 'button', role: 'tab', 'aria-pressed': String(panelTab === 'browse'),
        on: { click: () => { panelTab = 'browse'; paintInspector(); } },
      }, `Browse (${count})`),
    );
  }

  function renderExerciseCard(ex) {
    const emph = (ex.emphasis || []).filter((p) => db.partById.has(p));
    const curLayer = atlas?.state.layer || 'all';
    return h('div.atlas-card.atlas-ex-card',
      h('div.atlas-card-head',
        h('div',
          h('div.eyebrow', 'Exercise 3D map'),
          h('h2', ex.name)),
        h('button.icon-btn.icon-btn-sm', {
          type: 'button', 'aria-label': 'Clear exercise', title: 'Clear exercise',
          on: { click: () => selectTarget({ key: null, muscle: null, part: null, focus: false }) },
        }, icon('close'))),
      h('div.atlas-actions',
        h('a.btn.btn-sm.btn-primary', { href: `#/x/${encodeURIComponent(ex.id)}` }, '← Exercise guide'),
        h('button.btn.btn-sm', {
          type: 'button',
          on: {
            click: () => {
              atlas?.setState({ layer: curLayer === 'skeleton' ? 'all' : 'skeleton' });
              paintToolbar();
              paintInspector();
            },
          },
        }, curLayer === 'skeleton' ? 'Show all muscles' : 'Isolate on skeleton')),
      h('div.atlas-ex-legend',
        emph.length ? h('div.atlas-ex-row',
          h('span.atlas-dot.atlas-dot-emph'),
          h('div.atlas-ex-body',
            h('span.region-name', 'Biases (strongest load)'),
            h('div.chips', emph.map((pid) => {
              const pt = db.partById.get(pid);
              return h('button.chip.chip-sm.chip-pri', {
                type: 'button',
                on: { click: () => selectTarget({ muscle: pt.muscle, part: pt.id, keepExercise: true, focus: true, updateUrl: false }) },
              }, pt.name);
            })))) : null,
        ex.primary?.length ? h('div.atlas-ex-row',
          h('span.atlas-dot', { class: emph.length ? 'atlas-dot-pri' : 'atlas-dot-emph' }),
          h('div.atlas-ex-body',
            h('span.region-name', 'Primary movers'),
            h('div.chips', ex.primary.map((mid) => h('button.chip.chip-sm', {
              type: 'button',
              class: emph.length ? 'chip-mid' : 'chip-pri',
              on: { click: () => selectTarget({ muscle: mid, part: null, keepExercise: true, focus: true, updateUrl: false }) },
            }, muscleName(mid)))))) : null,
        ex.secondary?.length ? h('div.atlas-ex-row',
          h('span.atlas-dot.atlas-dot-sec'),
          h('div.atlas-ex-body',
            h('span.region-name', 'Secondary / synergists'),
            h('div.chips', ex.secondary.map((mid) => h('button.chip.chip-sm.chip-sec', {
              type: 'button',
              on: { click: () => selectTarget({ muscle: mid, part: null, keepExercise: true, focus: true, updateUrl: false }) },
            }, muscleName(mid)))))) : null),
      h('p.muted.atlas-hint-sm', 'Tap any highlighted muscle on the 3D body to inspect its anatomy, or switch to Split / Skeleton to see deep synergists and attachments.'));
  }

  function renderMuscleCard() {
    const m = currentMuscle ? db.muscleById.get(currentMuscle) : null;
    const p = currentPart ? db.partById.get(currentPart) : null;
    const entry = selectedEntry;
    const title = entry ? entry.name : (p ? p.name : m.name);
    const anat = entry ? entry.anatomical : (p ? p.anatomical : m.anatomical);
    const layerLabel = entry?.layer === 'deep'
      ? 'Deep muscle'
      : (entry?.kind === 'tendon' ? 'Tendon & fascia' : (entry?.layer === 'superficial' ? 'Superficial muscle' : 'Anatomy'));
    const parts = m?.parts || [];
    const exHref = m ? `#/m/${m.id}${p ? `/${p.id}` : ''}` : null;
    const opps = (m?.antagonists || []).filter((id) => id !== m.id && db.muscleById.has(id));
    const curLayer = atlas?.state.layer || 'all';

    return h('div.atlas-card',
      activeExercise ? h('button.back-link.atlas-back-ex', {
        type: 'button',
        on: { click: () => selectExercise(activeExercise, { focus: true, updateUrl: true }) },
      }, icon('back'), `Back to ${activeExercise.name}`) : null,
      h('div.atlas-card-head',
        h('div',
          h('div.eyebrow', layerLabel, m ? ` · ${m.name}` : ''),
          h('h2', title),
          anat ? h('p.anat', anat) : null),
        h('button.icon-btn.icon-btn-sm', {
          type: 'button', 'aria-label': 'Clear selection', title: 'Clear selection',
          on: { click: () => selectTarget({ key: null, muscle: null, part: null, focus: false }) },
        }, icon('close'))),
      h('div.atlas-actions',
        exHref ? h('a.btn.btn-sm.btn-primary', { href: exHref }, 'Exercises & guide →') : null,
        entry && (entry.kind === 'muscle' || entry.kind === 'tendon') ? h('button.btn.btn-sm', {
          type: 'button',
          on: {
            click: () => {
              atlas?.peel(entry.key, 'both');
              selectedEntry = null;
              currentMuscle = null;
              currentPart = null;
              panelTab = 'browse';
              paintToolbar();
              paintInspector();
            },
          },
        }, icon('eyeOff'), 'Peel') : null,
        entry?.hasSides && !atlas?.state.peeled.has(`${entry.key}:R`) ? h('button.btn.btn-sm.atlas-peel-one', {
          type: 'button',
          title: 'Peel one side to compare superficial vs deep underneath',
          on: {
            click: () => {
              atlas?.peel(entry.key, 'R');
              paintToolbar();
              paintInspector();
            },
          },
        }, 'Peel 1 side') : null,
        (m || entry) ? h('button.btn.btn-sm', {
          type: 'button',
          on: {
            click: () => {
              atlas?.setState({ layer: curLayer === 'skeleton' ? 'all' : 'skeleton' });
              paintToolbar();
              paintInspector();
            },
          },
        }, curLayer === 'skeleton' ? 'Show all' : 'On skeleton') : null),
      parts.length ? h('div.atlas-parts',
        h('span.region-name', `Parts of ${m.name.toLowerCase()}`),
        h('div.chips', [null, ...parts].map((pt) => h('button.chip.chip-sm', {
          type: 'button',
          'aria-pressed': String((pt?.id || null) === (p?.id || null)),
          on: { click: () => selectTarget({ muscle: m.id, part: pt?.id || null, focus: true }) },
        }, pt ? pt.name : `All ${m.name.toLowerCase()}`)))) : null,
      h('div.atlas-bio',
        entry?.note ? h('p', entry.note) : null,
        p?.blurb ? h('p', h('strong', `${p.name}: `), p.blurb) : null,
        m?.attachments ? h('p', h('strong', 'Attachments: '), m.attachments) : null,
        m?.action ? h('p', h('strong', 'Action: '), m.action) : null,
        m?.stretch ? h('p', h('strong', 'Stretch & tension: '), m.stretch) : null,
        m?.landmarks ? h('p', h('strong', 'Typical volume: '), `${m.landmarks.sets} · ${m.landmarks.freq} · ${m.landmarks.reps}`) : null,
        opps.length ? h('div.bio-opp', h('span.muted', 'Opposing: '),
          h('div.chips', opps.map((oid) => h('button.chip.chip-sm', {
            type: 'button',
            on: { click: () => selectTarget({ muscle: oid, part: null, focus: true }) },
          }, muscleName(oid))))) : null));
  }

  function paintInspector() {
    paintBrowserRegions();
    paintBrowserList();

    const switcher = renderPanelSwitcher();
    if (!hasSelection() || panelTab === 'browse') {
      const intro = !hasSelection() ? h('div.atlas-intro-head',
        h('div.eyebrow', 'Clinical 3D Anatomy'),
        h('h2', 'Tap or browse any muscle'),
        h('p.muted.atlas-hint-sm', 'Drag to orbit · scroll or pinch to zoom · double-tap a muscle to focus · Shift+drag to pan.')) : null;
      inspector.replaceChildren(
        h('div.atlas-panel-wrap', switcher, h('div.atlas-intro', intro, browserBox)),
      );
      return;
    }

    const card = (activeExercise && !selectedEntry && !currentMuscle)
      ? renderExerciseCard(activeExercise)
      : renderMuscleCard();
    inspector.replaceChildren(h('div.atlas-panel-wrap', switcher, card));
  }

  paintToolbar();
  paintInspector();

  const mapHref = activeExercise
    ? `#/x/${encodeURIComponent(activeExercise.id)}`
    : (currentMuscle ? `#/m/${currentMuscle}${currentPart ? `/${currentPart}` : ''}` : '#/');

  root.append(
    h('header.atlas-head',
      h('div.atlas-head-row',
        h('h1', '3D Muscle Atlas'),
        h('a.btn.btn-sm', { href: mapHref }, activeExercise ? 'Exercise page' : '2D Map')),
      h('div.atlas-bar', layerSeg, camGroup, restoreBtn)),
    h('div.atlas-grid', stage, inspector),
    h('p.foot-note.muted', '3D muscles & skeleton: Z-Anatomy (CC BY-SA 4.0), derived from BodyParts3D, © DBCLS. Powered by Three.js.'),
  );

  createAtlas3D(canvas, {
    onPick: (hit) => {
      if (!hit) {
        if (activeExercise && (selectedEntry || currentMuscle)) {
          selectExercise(activeExercise, { focus: false, updateUrl: true });
        } else {
          selectTarget({ key: null, muscle: null, part: null, focus: false });
        }
      } else {
        selectTarget({
          key: hit.key,
          muscle: hit.muscle,
          part: hit.part,
          keepExercise: !!activeExercise,
          focus: false,
          updateUrl: !activeExercise,
        });
      }
    },
    onHover: (hit) => {
      if (!hit) { hoverPill.hidden = true; return; }
      hoverPill.hidden = false;
      const sideTxt = hit.side === 'L' ? ' · L' : (hit.side === 'R' ? ' · R' : '');
      hoverPill.textContent = `${hit.name}${hit.layer === 'deep' ? ' · deep' : ''}${sideTxt}`;
    },
  }).then((inst) => {
    if (disposed) { inst.destroy(); return; }
    atlas = inst;
    loading.remove();
    window.__atlas3d = atlas; // debug/test inspection handle
    if (activeExercise) {
      selectExercise(activeExercise, { focus: true, updateUrl: false });
    } else if (currentMuscle || currentPart) {
      selectTarget({ muscle: currentMuscle, part: currentPart, focus: true, updateUrl: false });
    } else {
      paintToolbar();
      paintInspector();
    }
  }).catch((err) => {
    if (disposed) return;
    loading.replaceChildren(
      h('p.muted', `Couldn’t start 3D Atlas: ${err.message || err}`),
      h('a.btn.btn-sm', { href: '#/' }, 'Use 2D body map'),
    );
  });

  return {
    cleanup() {
      disposed = true;
      if (window.__atlas3d === atlas) delete window.__atlas3d;
      atlas?.destroy();
      atlas = null;
    },
  };
}
