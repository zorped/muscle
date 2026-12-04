// Interactive 3D Muscle Atlas view (real Z-Anatomy muscles + skeleton with layer peeling & direct picking).
import { h, icon } from '../ui.js';
import { db, muscleName } from '../data.js';
import { go } from '../shared.js';
import { createAtlas3D } from '../atlas3d.js';

const QUICK_PICKS = [
  { label: 'Upper chest', muscle: 'chest', part: 'upper-chest' },
  { label: 'Lats', muscle: 'lats' },
  { label: 'Side delts', muscle: 'side-delts' },
  { label: 'Brachialis (deep)', key: 'brachialis', layer: 'deep' },
  { label: 'Rotator cuff (deep)', key: 'rotator-cuff', layer: 'deep' },
  { label: 'Soleus (deep)', key: 'soleus', layer: 'deep' },
  { label: 'Vastus intermedius', key: 'vastus-intermedius', layer: 'deep' },
];

export function renderAtlas(root, muscleId, partId) {
  let atlas = null;
  let disposed = false;
  let selectedEntry = null;
  let currentMuscle = muscleId && db.muscleById.has(muscleId) ? muscleId : null;
  let currentPart = partId && db.partById.has(partId) ? partId : null;
  if (!currentMuscle && muscleId && db.partById.has(muscleId)) {
    const p = db.partById.get(muscleId);
    currentMuscle = p.muscle;
    currentPart = p.id;
  }

  const canvas = h('canvas.atlas-canvas', { 'aria-label': 'Interactive 3D anatomical muscle atlas' });
  const hoverPill = h('div.atlas-hover', { hidden: true });
  const loading = h('div.atlas-loading', h('span', 'Loading 3D anatomy atlas…'));
  const stage = h('div.atlas-stage', canvas, hoverPill, loading);

  const layerSeg = h('div.seg.seg-sm', { role: 'group', 'aria-label': 'Anatomy layer' });
  const camGroup = h('div.atlas-cams', { role: 'group', 'aria-label': 'Camera view' });
  const restoreBtn = h('button.btn.btn-sm.atlas-restore', { type: 'button', hidden: true });
  const inspector = h('aside.atlas-panel', { 'aria-live': 'polite' });

  function paintToolbar() {
    const curLayer = atlas?.state.layer || 'all';
    layerSeg.replaceChildren(...[
      ['all', 'All'],
      ['deep', 'Deep'],
      ['skeleton', 'Skeleton'],
    ].map(([v, label]) => h('button.seg-btn', {
      type: 'button',
      dataset: { layer: v },
      'aria-pressed': String(curLayer === v),
      on: { click: () => { if (!atlas) return; atlas.setState({ layer: v }); paintToolbar(); paintInspector(); } },
    }, label)));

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

  function selectTarget({ key = null, muscle = null, part = null, layer = null, focus = true, updateUrl = true } = {}) {
    selectedEntry = key && atlas ? atlas.entries.find((e) => e.key === key) || null : null;
    if (selectedEntry) {
      currentMuscle = selectedEntry.muscle;
      currentPart = selectedEntry.part;
    } else {
      currentMuscle = muscle;
      currentPart = part;
      if (atlas && (muscle || part)) {
        selectedEntry = atlas.entries.find((e) => (part && e.part === part) || (!part && e.muscle === muscle)) || null;
      }
    }
    const patch = { selectedKey: key, muscle: currentMuscle, part: currentPart };
    if (layer) patch.layer = layer;
    // If picking a deep muscle while in 'all' mode via deep link/chip, keep layer or auto-reveal if hidden
    if (selectedEntry && atlas?.state.peeled.has(selectedEntry.key)) atlas.state.peeled.delete(selectedEntry.key);
    const side = (currentPart && db.partById.get(currentPart)?.view?.[0])
      || (currentMuscle && db.muscleById.get(currentMuscle)?.view?.[0])
      || null;
    atlas?.setState(patch, { focus, side });
    if (updateUrl) {
      const targetHash = currentMuscle ? `#/atlas/${currentMuscle}${currentPart ? `/${currentPart}` : ''}` : '#/atlas';
      if (location.hash !== targetHash) go(targetHash, { replace: true });
    }
    paintToolbar();
    paintInspector();
  }

  function paintInspector() {
    const m = currentMuscle ? db.muscleById.get(currentMuscle) : null;
    const p = currentPart ? db.partById.get(currentPart) : null;
    const entry = selectedEntry;

    if (!entry && !m) {
      inspector.replaceChildren(
        h('div.atlas-intro',
          h('div.eyebrow', 'Interactive 3D Atlas'),
          h('h2', 'Tap any muscle to inspect'),
          h('p.muted', 'Drag to rotate · scroll or pinch to zoom · Shift+drag or two-finger drag to pan vertically.'),
          h('div.atlas-tips',
            h('p', h('strong', 'Deep layer: '), 'Peels outer muscles away to expose brachialis, soleus, rhomboids, rotator cuff, glute medius & vastus intermedius.'),
            h('p', h('strong', 'Skeleton mode: '), 'Isolates the selected muscle right on the bones so you can see where it attaches.')),
          h('div.atlas-quick',
            h('span.region-name', 'Try inspecting'),
            h('div.chips', QUICK_PICKS.map((q) => h('button.chip.chip-sm', {
              type: 'button',
              on: { click: () => selectTarget({ key: q.key || null, muscle: q.muscle || null, part: q.part || null, layer: q.layer || 'all', focus: true }) },
            }, q.label))))),
      );
      return;
    }

    const title = entry ? entry.name : (p ? p.name : m.name);
    const anat = entry ? entry.anatomical : (p ? p.anatomical : m.anatomical);
    const layerLabel = entry?.layer === 'deep' ? 'Deep muscle' : (entry?.layer === 'superficial' ? 'Superficial muscle' : 'Anatomy');
    const parts = m?.parts || [];
    const exHref = m ? `#/m/${m.id}${p ? `/${p.id}` : ''}` : null;

    inspector.replaceChildren(
      h('div.atlas-card',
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
          entry && entry.kind === 'muscle' ? h('button.btn.btn-sm', {
            type: 'button',
            on: {
              click: () => {
                atlas?.peel(entry.key);
                selectedEntry = null;
                currentMuscle = null;
                currentPart = null;
                paintToolbar();
                paintInspector();
              },
            },
          }, icon('eyeOff'), 'Peel') : null,
          m ? h('button.btn.btn-sm', {
            type: 'button',
            on: {
              click: () => {
                const nextLayer = atlas?.state.layer === 'skeleton' ? 'all' : 'skeleton';
                atlas?.setState({ layer: nextLayer });
                paintToolbar();
                paintInspector();
              },
            },
          }, atlas?.state.layer === 'skeleton' ? 'Show all' : 'On skeleton') : null),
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
          m?.antagonists?.length ? h('div.bio-opp', h('span.muted', 'Opposing: '),
            h('div.chips', m.antagonists.filter((id) => id !== m.id && db.muscleById.has(id)).map((oid) => h('button.chip.chip-sm', {
              type: 'button',
              on: { click: () => selectTarget({ muscle: oid, part: null, focus: true }) },
            }, muscleName(oid))))) : null)),
    );
  }

  paintToolbar();
  paintInspector();

  root.append(
    h('header.atlas-head',
      h('div.atlas-head-row',
        h('h1', '3D Muscle Atlas'),
        h('a.btn.btn-sm', { href: currentMuscle ? `#/m/${currentMuscle}${currentPart ? `/${currentPart}` : ''}` : '#/' }, '2D Map')),
      h('div.atlas-bar', layerSeg, camGroup, restoreBtn)),
    h('div.atlas-grid', stage, inspector),
    h('p.foot-note.muted', '3D muscles & skeleton: Z-Anatomy (CC BY-SA 4.0), derived from BodyParts3D, © DBCLS.'),
  );

  createAtlas3D(canvas, {
    onPick: (hit) => {
      if (!hit) {
        selectTarget({ key: null, muscle: null, part: null, focus: false });
      } else {
        selectTarget({ key: hit.key, muscle: hit.muscle, part: hit.part, focus: false });
      }
    },
    onHover: (hit) => {
      if (!hit) { hoverPill.hidden = true; return; }
      hoverPill.hidden = false;
      hoverPill.textContent = `${hit.name}${hit.layer === 'deep' ? ' · deep' : ''}`;
    },
  }).then((inst) => {
    if (disposed) { inst.destroy(); return; }
    atlas = inst;
    loading.remove();
    window.__atlas3d = atlas; // debug/test inspection handle
    if (currentMuscle || currentPart) {
      selectTarget({ muscle: currentMuscle, part: currentPart, focus: true, updateUrl: false });
    } else {
      paintToolbar();
      paintInspector();
    }
  }).catch((err) => {
    if (disposed) return;
    loading.replaceChildren(h('p.muted', `Couldn’t start 3D Atlas: ${err.message || err}`),
      h('a.btn.btn-sm', { href: '#/' }, 'Use 2D body map'));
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
