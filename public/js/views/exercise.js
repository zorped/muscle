// Exercise detail: media (demo video / start-end photos), prescription, cues, muscles map, steps.
import { h, icon, exImg } from '../ui.js';
import { db, EQUIPMENT_LABEL, muscleName, videoFor, shortsFor, cbumFor, alternativesFor, hasVideo } from '../data.js';
import { setMap, addExercise, miniMap, getAddTarget, app, go, exMeta } from '../shared.js';

const LEVEL = { beginner: 'Beginner', intermediate: 'Intermediate', expert: 'Advanced' };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function media(e) {
  const imgs = (e.images || []).slice(0, 2);
  const fig = h('figure.media', { 'data-pos': '0' });
  if (!imgs.length) { fig.append(h('div.media-empty', 'No photos')); return { el: fig, stop() {} }; }
  const frames = imgs.map((src, i) => exImg(src, `${e.name} — ${i ? 'end' : 'start'} position`, { eager: true, cls: `media-img media-img-${i}` }));
  const label = h('span.media-label', 'Start');
  const stage = h('button.media-stage', { type: 'button', 'aria-label': 'Flip between start and end position' }, frames, label);
  fig.append(stage);
  if (imgs.length < 2) return { el: fig, stop() {} };

  let pos = 0;
  let playing = !reduceMotion();
  let timer = null;
  const segBtns = ['Start', 'End'].map((l, i) => h('button.seg-btn', { type: 'button', 'aria-pressed': String(i === 0), on: { click: () => { pause(); show(i); } } }, l));
  const playBtn = h('button.icon-btn.media-play', { type: 'button', on: { click: () => (playing ? pause() : play()) } });
  const paintPlay = () => {
    playBtn.replaceChildren(icon(playing ? 'pause' : 'play'));
    playBtn.setAttribute('aria-label', playing ? 'Pause auto-flip' : 'Auto-flip between positions');
  };
  function show(i) {
    pos = i;
    fig.dataset.pos = String(i);
    label.textContent = i ? 'End' : 'Start';
    segBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  }
  function tick() { show(pos ? 0 : 1); }
  function play() { playing = true; clearInterval(timer); timer = setInterval(tick, 1300); paintPlay(); }
  function pause() { playing = false; clearInterval(timer); timer = null; paintPlay(); }
  stage.addEventListener('click', () => { pause(); tick(); });
  fig.append(h('div.media-ctl', h('div.seg.seg-sm', { role: 'group', 'aria-label': 'Position' }, segBtns), playBtn));
  paintPlay();
  // Start auto-flipping once both frames are decoded so the first flip doesn't show a blank.
  if (playing) {
    Promise.all(frames.map((f) => (f.complete ? 0 : new Promise((r) => { f.addEventListener('load', r, { once: true }); f.addEventListener('error', r, { once: true }); }))))
      .then(() => { if (playing && fig.isConnected) play(); });
  }
  return { el: fig, stop: () => clearInterval(timer) };
}

// ---------------------------------------------------------------------------------------------
// Demo videos. The ONLY place the app talks to an outside host: thumbnails come from i.ytimg.com and
// the player iframe (youtube-nocookie.com) is created only when the user taps play / next.
const MODE_KEY = 'muscle.mediaMode';
const YT_EMBED = 'https://www.youtube-nocookie.com/embed/';
export const ytEmbedUrl = (v) => `${YT_EMBED}${v.videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1${v.start ? `&start=${v.start}` : ''}${v.loop ? `&loop=1&playlist=${v.videoId}` : ''}`;
const ytWatchUrl = (v) => `https://www.youtube.com/watch?v=${v.videoId}${v.start ? `&t=${v.start}s` : ''}`;
const ytSearchUrl = (name) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise form`)}`;
const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

/**
 * One video source (the main demo, or the list of Shorts). The box takes the first video's shape
 * (portrait for Shorts, 3:2 otherwise) and keeps it for the whole mode, so tapping play or stepping
 * to the next short never moves the page. Nothing is embedded until a tap.
 */
function videoPane(e, vids, { fail, changed }) {
  const vertical = vids[0].vertical;
  const fig = h('figure.media.media-video', { class: vertical ? 'is-vertical' : '' });
  const stage = h('div.media-stage.video-stage', { class: vertical ? 'is-vertical' : '' });
  const hint = h('span.media-hint');
  let active = 0;
  let loaded = false;

  function poster(i) {
    const v = vids[i];
    const img = h('img.video-poster-img', { src: ytThumb(v.videoId), alt: '', loading: 'eager', decoding: 'async', width: 480, height: 360, referrerpolicy: 'no-referrer' });
    if (v.vertical !== vertical) img.classList.add('is-mismatch');
    img.addEventListener('load', () => {
      // YouTube answers unknown ids with a 120×90 grey placeholder instead of an error.
      if (img.naturalWidth <= 120) fail('unavailable'); else img.classList.add('is-loaded');
    });
    img.addEventListener('error', () => fail(navigator.onLine === false ? 'offline' : 'unavailable'));
    const btn = h('button.video-poster', { type: 'button', 'aria-label': `Play: ${v.title || e.name}` },
      img, h('span.video-play', { 'aria-hidden': 'true' }, icon('play')),
      v.match === 'close' ? h('span.media-label.media-label-warn', 'Similar variation') : null);
    btn.addEventListener('click', () => play(i));
    return btn;
  }
  function play(i) {
    if (navigator.onLine === false) { fail('offline'); return; }
    active = i;
    loaded = true;
    const v = vids[i];
    const frame = h('iframe.video-frame', {
      src: ytEmbedUrl(v),
      title: v.title ? `${v.title} (YouTube)` : `${e.name} demo (YouTube)`,
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      allowfullscreen: true,
      referrerpolicy: 'strict-origin-when-cross-origin',
      loading: 'eager',
    });
    frame.addEventListener('error', () => fail('unavailable'));
    stage.replaceChildren(frame);
    paint();
  }
  // Several videos: big prev/next buttons either side of a counter (thumb-friendly, one-handed).
  // If one is already playing, next/prev plays the next one straight away; otherwise it just shows its poster.
  function go(delta) {
    const i = (active + delta + vids.length) % vids.length;
    if (loaded) play(i);
    else { active = i; stage.replaceChildren(poster(i)); paint(); }
  }
  const counter = h('span.vid-count', { 'aria-live': 'polite' });
  const prevBtn = h('button.icon-btn.vid-step.vid-prev', { type: 'button', 'aria-label': 'Previous video', on: { click: () => go(-1) } }, icon('back'));
  const nextBtn = h('button.icon-btn.vid-step.vid-next', { type: 'button', 'aria-label': 'Next video', on: { click: () => go(1) } }, icon('back'));
  function paint() {
    const v = vids[active];
    const what = loaded ? `Playing${v.loop ? ' · loops' : ''}` : `Tap to play${v.start ? ` · from ${mmss(v.start)}` : ''}${v.loop ? ' · loops' : ''}`;
    if (vids.length > 1) counter.textContent = `${active + 1} / ${vids.length}`;
    hint.textContent = what;
    fig.dataset.active = v.videoId;
    changed(v);
  }
  stage.append(poster(0));
  // Prev/next sit in the bar above the video (visible without scrolling on a phone, where the portrait
  // box would push a bottom row under the sticky "Add" button). Same-height hint row below in every mode.
  const bar = vids.length > 1 ? h('div.vid-nav', prevBtn, counter, nextBtn) : null;
  fig.append(stage, h('div.media-ctl', hint));
  paint();
  return { el: fig, bar, video: () => vids[active], stop() { stage.querySelector('iframe')?.remove(); } };
}

/** Video sources in preference order. Add a mode (e.g. an anatomy animation) by appending
 *  { key, label(e), icon, available(e), render(e, ctx) -> { el, video?(), stop() } }. */
const MODES = [
  { key: 'demo', label: () => 'Demo', icon: 'video', available: (e) => !!videoFor(e.id), render: (e, ctx) => videoPane(e, [videoFor(e.id)], ctx) },
  { key: 'cbum', label: () => 'CBUM', icon: 'video', available: (e) => cbumFor(e.id).length > 0, render: (e, ctx) => videoPane(e, cbumFor(e.id), ctx) },
  {
    key: 'shorts',
    label: (e) => {
      const chans = [...new Set(shortsFor(e.id).map((v) => v.channel).filter(Boolean))];
      return chans.length === 1 && chans[0].length <= 14 ? `${chans[0]} shorts` : 'Shorts';
    },
    icon: 'video',
    available: (e) => shortsFor(e.id).length > 0,
    render: (e, ctx) => videoPane(e, shortsFor(e.id), ctx),
  },
];

/** Start/end photos + a YouTube search link: shown when there's no video, or offline / video failed. */
function photosFallback(e, note) {
  const m = media(e);
  const el = h('div.media-fallback', m.el, h('div.media-meta',
    note ? h('p.media-note', note) : null,
    h('p.video-fallback', note ? '' : 'No demo video for this one yet. ',
      h('a.video-search', { href: ytSearchUrl(e.name), target: '_blank', rel: 'noopener noreferrer' }, 'Search YouTube for a demo', icon('external')))));
  return { el, stop: m.stop };
}

function mediaBlock(e) {
  const modes = MODES.filter((m) => m.available(e));
  const block = h('div.media-block');
  if (!modes.length) {
    const fb = photosFallback(e, '');
    block.dataset.mode = 'photos';
    block.append(fb.el);
    return { el: block, stop: fb.stop };
  }
  let saved = null;
  try { saved = localStorage.getItem(MODE_KEY); } catch { /* ignore */ }
  let mode = modes.find((m) => m.key === saved) || modes[0];
  const slot = h('div.media-slot');
  const meta = h('div.media-meta');
  const tabs = modes.length > 1 ? h('div.seg.seg-sm.media-modes', { role: 'group', 'aria-label': 'Video source' }) : null;
  const barSlot = h('div.media-bar-extra');
  const bar = h('div.media-bar', tabs, barSlot);
  let cur = null;

  function paintMeta(v) {
    const kids = [h('p.video-attr',
      h('span.video-src', h('strong', v.channel || 'YouTube'), v.title ? ` · ${v.title}` : ''),
      h('a.video-link', { href: ytWatchUrl(v), target: '_blank', rel: 'noopener noreferrer' }, 'Open on YouTube', icon('external')))];
    if (v.match === 'close') kids.push(h('p.video-close', 'Shows a similar variation, not this exact exercise — use the form cues for this one.'));
    meta.replaceChildren(...kids);
  }
  function fallback(why) {
    // Never block the page: show the start/end photos, a quiet note and the search link.
    cur?.stop();
    block.dataset.mode = 'photos';
    barSlot.replaceChildren();
    cur = photosFallback(e, why === 'offline'
      ? 'You’re offline — showing photos. Videos will be back when you’re online.'
      : 'The video couldn’t load — showing photos instead.');
    slot.replaceChildren(cur.el);
    meta.replaceChildren();
  }
  function show(next, { persist = false } = {}) {
    cur?.stop();
    mode = next;
    if (persist) { try { localStorage.setItem(MODE_KEY, next.key); } catch { /* ignore */ } }
    tabs?.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === next.key)));
    if (navigator.onLine === false) { fallback('offline'); return; }
    block.dataset.mode = next.key;
    cur = null;
    cur = next.render(e, { changed: (v) => paintMeta(v), fail: fallback });
    slot.replaceChildren(cur.el);
    barSlot.replaceChildren(...(cur.bar ? [cur.bar] : []));
  }
  if (tabs) {
    for (const m of modes) {
      tabs.append(h('button.seg-btn', {
        type: 'button', dataset: { mode: m.key }, 'aria-pressed': 'false',
        on: { click: () => { if (m !== mode || block.dataset.mode === 'photos') show(m, { persist: true }); } },
      }, icon(m.icon), m.label(e)));
    }
  }
  block.append(bar, slot, meta);
  show(mode);
  return { el: block, stop: () => cur?.stop() };
}

function muscleLinks(ids, cls) {
  return h('div.chips', ids.map((m) => h(`a.chip.${cls}`, { href: `#/m/${m}` }, muscleName(m))));
}

function swapsSection(e) {
  const alts = alternativesFor(e, 6);
  if (!alts.length) return null;
  const target = getAddTarget();
  return h('section.swaps',
    h('h2.sec-title', icon('swap'), 'Swap / alternatives', h('span.sec-sub', 'same target, different equipment')),
    h('ul.ex-list', alts.map(({ ex, reason }) => {
      const inTarget = target?.d.items.some((i) => i.exerciseId === ex.id);
      return h('li.ex-row', { dataset: { ex: ex.id, eq: ex.equipment, type: ex.type } },
        h('a.ex-link', { href: `#/x/${encodeURIComponent(ex.id)}` },
          h('span.thumb', exImg(ex.images?.[1] || ex.images?.[0] || '', '')),
          h('span.ex-txt',
            h('span.ex-name', ex.name,
              hasVideo(ex.id) ? h('span.has-video', { title: 'Has a demo video', 'aria-label': '(has a demo video)', role: 'img' }, icon('play')) : null,
              h('span.tag.tag-swap', reason)),
            h('span.ex-meta', exMeta(ex)))),
        h('button.add-btn', {
          type: 'button',
          class: inTarget ? 'is-added' : '',
          'aria-label': `Add ${ex.name} to routine`,
          on: { click: (ev) => { ev.preventDefault(); addExercise(ex); } },
        }, icon(inTarget ? 'check' : 'plus')));
    })));
}

export function renderExercise(root, id) {
  const e = db.exById.get(id);
  if (!e) { root.append(h('p', 'Exercise not found. ', h('a', { href: '#/' }, 'Back to the map'))); return; }
  const emph = (e.emphasis || []).filter((p) => db.partById.has(p));
  const mapState = { primary: e.primary, secondary: e.secondary, emphasis: emph };
  setMap(mapState);
  const m = mediaBlock(e);
  const back = h('button.back-link', { type: 'button', on: { click: () => (app.navCount > 0 ? history.back() : go(`#/m/${e.primary[0]}`)) } }, icon('back'), 'Back');
  const target = getAddTarget();
  const addBtn = h('button.btn.btn-primary.btn-add', { type: 'button', on: { click: () => addExercise(e) } },
    icon('plus'), target ? `Add to ${target.d.name}` : 'Add to routine');

  root.append(
    back,
    h('header.x-head',
      h('div.x-title', h('h1', e.name),
        h('button.btn.btn-primary.btn-add.only-wide', { type: 'button', on: { click: () => addExercise(e) } }, icon('plus'), target ? `Add to ${target.d.name}` : 'Add to routine')),
      h('div.tags',
        h('span.tag', EQUIPMENT_LABEL[e.equipment] || e.equipment),
        h('span.tag', e.type === 'compound' ? 'Compound' : 'Isolation'),
        e.level ? h('span.tag', LEVEL[e.level] || e.level) : null,
        e.staple ? h('span.tag.tag-staple', 'Staple') : null)),
    h('div.x-main', m.el, h('div.x-side',
      h('div.rx', h('span.rx-label', 'Do'), h('strong.rx-val', e.prescription || '3 sets × 8–12 reps')),
      e.cues?.length ? h('section.cues', h('h2.sec-title', 'Form cues', h('span.sec-sub', 'Do')), h('ol.cue-list', e.cues.map((c) => h('li', c)))) : null,
      e.avoid?.length ? h('section.avoid', h('h2.sec-title.avoid-title', icon('avoid'), 'Common mistakes', h('span.sec-sub', 'Avoid')), h('ul.avoid-list', e.avoid.map((a) => h('li', a)))) : null)),
    h('section.worked',
      h('div.sec-head-row',
        h('h2.sec-title', 'Muscles worked'),
        e.primary[0] ? h('a.chip.chip-sm.atlas-link', { href: `#/atlas/x/${encodeURIComponent(e.id)}` }, icon('cube'), '3D') : null),
      h('div.worked-body',
        miniMap(mapState, 'worked-map'),
        h('div.worked-txt',
          emph.length ? h('div.wk', h('span.lg.lg-pri', 'Biases'), h('div.chips', emph.map((p) => {
            const part = db.partById.get(p);
            return h('a.chip.chip-pri', { href: `#/m/${part.muscle}/${p}` }, part.name);
          }))) : null,
          h('div.wk', h('span.lg', { class: emph.length ? 'lg-mid' : 'lg-pri' }, 'Primary'), muscleLinks(e.primary, emph.length ? 'chip-mid' : 'chip-pri')),
          e.secondary?.length ? h('div.wk', h('span.lg.lg-sec', 'Secondary'), muscleLinks(e.secondary, 'chip-sec')) : null))),
    e.steps?.length ? h('details.steps', { open: !e.cues?.length }, h('summary', 'Full instructions', h('span.sec-count', `${e.steps.length} steps`)), h('ol', e.steps.map((s) => h('li', s)))) : null,
    swapsSection(e),
    h('div.cta-bar.only-narrow', addBtn),
  );
  return { cleanup: m.stop };
}
