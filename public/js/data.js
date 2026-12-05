// Loads muscles.json + exercises.json and builds lookup indexes.

export const MUSCLE_ORDER = ['chest', 'front-delts', 'side-delts', 'rear-delts', 'traps', 'lats', 'mid-back', 'lower-back',
  'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves', 'neck'];

export const EQUIPMENT_LABEL = {
  barbell: 'Barbell', dumbbell: 'Dumbbell', cable: 'Cable', machine: 'Machine', bodyweight: 'Bodyweight',
  'ez-bar': 'EZ bar', kettlebell: 'Kettlebell', bands: 'Bands', other: 'Other',
};
export const EQUIPMENT_ORDER = Object.keys(EQUIPMENT_LABEL);
export const REGION_LABEL = { chest: 'Chest', shoulders: 'Shoulders', back: 'Back', arms: 'Arms', core: 'Core', legs: 'Legs' };
export const REGION_ORDER = ['chest', 'shoulders', 'back', 'arms', 'core', 'legs'];

export const db = {
  muscles: [], muscleById: new Map(), exercises: [], exById: new Map(),
  byPrimary: new Map(), bySecondary: new Map(), names: {},
  partById: new Map(), // part id -> { ...part, muscle }
  byEmphasis: new Map(), // part id -> exercises that bias it
  videos: {}, // exercise id -> { videoId, title, channel, start, match } (optional file; {} if missing)
};

/** Optional demo-video index. Missing, partial or broken files just mean "no videos". */
export async function loadVideos() {
  try {
    const r = await fetch('data/videos.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const v = await r.json();
    db.videos = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    db.videos = {};
  }
  return db.videos;
}

const validId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id);
function normVideo(v) {
  if (!v || !validId(v.videoId)) return null;
  const duration = Number(v.duration) || 0;
  return {
    videoId: v.videoId,
    title: typeof v.title === 'string' ? v.title : '',
    channel: typeof v.channel === 'string' ? v.channel : '',
    start: Math.max(0, Math.floor(Number(v.start) || 0)),
    match: v.match === 'close' ? 'close' : 'exact',
    vertical: v.vertical === true,
    // Demos are mostly 9–20 s clips: loop them so the movement keeps repeating between sets. A long video
    // can opt out with "loop": false, or is skipped automatically if the data ever carries a duration > 90 s.
    loop: v.loop === false ? false : !(duration > 90),
  };
}

/** A usable main video entry for an exercise, or null (validates ids so bad rows can't build bad URLs). */
export function videoFor(exId) {
  return normVideo(db.videos[exId]);
}

/** The entry's Shorts (`more`, up to 5 valid, de-duplicated against the main video). */
export function shortsFor(exId) {
  const entry = db.videos[exId];
  const more = entry && Array.isArray(entry.more) ? entry.more : [];
  const seen = new Set([entry?.videoId]);
  const out = [];
  for (const m of more) {
    const v = normVideo(m);
    if (v && !seen.has(v.videoId) && out.length < 5) { seen.add(v.videoId); out.push(v); }
  }
  return out;
}

/** Verified Chris Bumstead (CBUM) short workout clips (`cbum`, up to 3 valid). */
export function cbumFor(exId) {
  const entry = db.videos[exId];
  const list = entry && Array.isArray(entry.cbum) ? entry.cbum : [];
  const seen = new Set();
  const out = [];
  for (const m of list) {
    const v = normVideo(m);
    if (v && !seen.has(v.videoId) && out.length < 3) { seen.add(v.videoId); out.push(v); }
  }
  return out;
}

export const hasVideo = (exId) => !!videoFor(exId) || cbumFor(exId).length > 0 || shortsFor(exId).length > 0;

async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

export async function loadData() {
  const [muscles, exercises] = await Promise.all([getJSON('data/muscles.json'), getJSON('data/exercises.json')]);
  const ord = (id) => { const i = MUSCLE_ORDER.indexOf(id); return i < 0 ? 99 : i; };
  db.muscles = muscles.slice().sort((a, b) => ord(a.id) - ord(b.id));
  db.muscleById = new Map(db.muscles.map((m) => [m.id, m]));
  db.names = Object.fromEntries(db.muscles.map((m) => [m.id, m.name]));
  db.partById = new Map();
  for (const m of db.muscles) {
    m.parts = Array.isArray(m.parts) ? m.parts : [];
    for (const p of m.parts) { db.partById.set(p.id, { ...p, muscle: m.id }); db.names[p.id] = p.name; }
  }
  db.exercises = exercises;
  db.exById = new Map(exercises.map((e) => [e.id, e]));
  db.byPrimary = new Map(db.muscles.map((m) => [m.id, []]));
  db.bySecondary = new Map(db.muscles.map((m) => [m.id, []]));
  db.byEmphasis = new Map([...db.partById.keys()].map((p) => [p, []]));
  for (const e of exercises) {
    e._name = e.name.toLowerCase();
    e.emphasis = Array.isArray(e.emphasis) ? e.emphasis : [];
    e.avoid = Array.isArray(e.avoid) ? e.avoid : [];
    const priNames = (e.primary || []).map((m) => db.names[m] || m);
    const secNames = (e.secondary || []).map((m) => db.names[m] || m);
    const partNames = e.emphasis.map((p) => db.partById.get(p)?.name || p);
    const regions = [...new Set((e.primary || []).map((m) => db.muscleById.get(m)?.region).filter(Boolean))];
    e._pri = [...priNames, ...(e.primary || []), ...partNames, ...e.emphasis, ...regions].join(' ').toLowerCase();
    e._sec = [...secNames, ...(e.secondary || [])].join(' ').toLowerCase();
    e._meta = [EQUIPMENT_LABEL[e.equipment] || e.equipment, e.equipment, e.type].join(' ').toLowerCase();
    for (const m of e.primary || []) db.byPrimary.get(m)?.push(e);
    for (const m of e.secondary || []) db.bySecondary.get(m)?.push(e);
    for (const p of e.emphasis) db.byEmphasis.get(p)?.push(e);
  }
  const byRank = (a, b) => (b.staple - a.staple) || ((a.rank ?? 999) - (b.rank ?? 999)) || a.name.localeCompare(b.name);
  for (const list of db.byPrimary.values()) list.sort(byRank);
  for (const list of db.bySecondary.values()) list.sort(byRank);
  for (const list of db.byEmphasis.values()) list.sort(byRank);
}

export const muscleName = (id) => db.names[id] || id;

/** Exercises whose primary includes the muscle: staples (by rank) then the rest (by rank). */
export function exercisesFor(muscleId, { equipment = [], type = '' } = {}) {
  const eq = new Set(equipment);
  return (db.byPrimary.get(muscleId) || []).filter((e) => (!eq.size || eq.has(e.equipment)) && (!type || e.type === type));
}

export function secondaryFor(muscleId, { equipment = [], type = '' } = {}) {
  const eq = new Set(equipment);
  return (db.bySecondary.get(muscleId) || []).filter((e) => (!eq.size || eq.has(e.equipment)) && (!type || e.type === type));
}

/** Exercises that bias a part (emphasis), staples first then rank, with the same filters. */
export function emphasisFor(partId, { equipment = [], type = '' } = {}) {
  const eq = new Set(equipment);
  return (db.byEmphasis.get(partId) || []).filter((e) => (!eq.size || eq.has(e.equipment)) && (!type || e.type === type));
}

export const partsOf = (muscleId) => db.muscleById.get(muscleId)?.parts || [];

// Common gym shorthand / synonym expansions (token -> tokens that must all match OR group of alternatives).
const ALIASES = {
  rdl: [['romanian', 'deadlift']],
  sldl: [['stiff-legged']],
  ohp: [['overhead', 'press'], ['military', 'press'], ['shoulder', 'press']],
  db: [['dumbbell']],
  bb: [['barbell']],
  kb: [['kettlebell']],
  ez: [['ez-bar']],
  bw: [['bodyweight']],
  pec: [['chest']],
  pecs: [['chest']],
  delt: [['delts']],
  shoulder: [['shoulders']],
  bicep: [['biceps']],
  bi: [['biceps']],
  bis: [['biceps']],
  tricep: [['triceps']],
  tri: [['triceps']],
  tris: [['triceps']],
  quad: [['quads']],
  ham: [['hamstrings']],
  hams: [['hamstrings']],
  hammy: [['hamstrings']],
  hammies: [['hamstrings']],
  glute: [['glutes']],
  calf: [['calves']],
  lat: [['lats']],
  trap: [['traps']],
  ab: [['abs']],
  oblique: [['obliques']],
  forearm: [['forearms']],
  adductor: [['adductors']],
  abductor: [['abductors']],
  vmo: [['vastus', 'medialis']],
  gastroc: [['gastrocnemius']],
  bss: [['rear-foot-elevated', 'split', 'squat']],
  bulgarian: [['rear-foot-elevated', 'split', 'squat'], ['split', 'squat']],
  rfess: [['rear-foot-elevated', 'split', 'squat']],
  skullcrushers: [['skullcrusher']],
  flye: [['fly']],
  flyes: [['fly']],
  flies: [['fly']],
  pushup: [['push-up']],
  pushups: [['push-up']],
  pullup: [['pull-up']],
  pullups: [['pull-up']],
  chinup: [['chin-up']],
  chinups: [['chin-up']],
  pulldowns: [['pulldown']],
  pushdowns: [['pushdown']],
  iso: [['isolation']],
  comp: [['compound']],
};

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function scoreToken(e, tok) {
  const n = e._name;
  if (n.includes(tok)) {
    let s = 3;
    if (n.startsWith(tok)) s += 4;
    if (new RegExp(`(^|[^a-z0-9])${escRe(tok)}`).test(n)) s += 2;
    return s;
  }
  if (e._pri.includes(tok)) return 2.2;
  if (e._meta.includes(tok)) return 1.8;
  if (e._sec.includes(tok)) return 0.9;
  return 0;
}

/** Smart search: matches names, muscles, parts, equipment & gym aliases, with optional filters. */
export function searchExercises(q, opts = {}) {
  const { equipment = [], type = '', limit = 60 } = typeof opts === 'number' ? { limit: opts } : opts;
  const eq = new Set(equipment);
  const tokens = (q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!tokens.length && !eq.size && !type) return [];
  const out = [];
  for (const e of db.exercises) {
    if (eq.size && !eq.has(e.equipment)) continue;
    if (type && e.type !== type) continue;
    let s = 0;
    let matched = true;
    for (const t of tokens) {
      let best = scoreToken(e, t);
      const alts = ALIASES[t];
      if (alts) {
        for (const phrase of alts) {
          const scores = phrase.map((p) => scoreToken(e, p));
          if (scores.every((x) => x > 0)) best = Math.max(best, scores.reduce((a, b) => a + b, 0) / scores.length + 0.5);
        }
      }
      if (best <= 0) { matched = false; break; }
      s += best;
    }
    if (!matched) continue;
    if (e.staple) s += 1.5;
    s -= (e.rank ?? 50) / 500;
    s -= e._name.length / 250;
    out.push([s, e]);
  }
  out.sort((a, b) => b[0] - a[0]);
  return out.slice(0, limit).map((x) => x[1]);
}

/** Biomechanically matched swaps for an exercise (same target/part, preferring other equipment). */
export function alternativesFor(ex, limit = 6) {
  if (!ex || !ex.primary?.length) return [];
  const p0 = ex.primary[0];
  const emph = new Set(ex.emphasis || []);
  const pool = new Map();
  for (const e of db.byPrimary.get(p0) || []) if (e.id !== ex.id) pool.set(e.id, e);
  for (const part of emph) for (const e of db.byEmphasis.get(part) || []) if (e.id !== ex.id) pool.set(e.id, e);

  const scored = [];
  for (const c of pool.values()) {
    const sharedParts = (c.emphasis || []).filter((p) => emph.has(p));
    let s = 0;
    if (sharedParts.length) s += 6;
    if (c.equipment !== ex.equipment) s += 4;
    if (c.type === ex.type) s += 2.5;
    if (c.primary[0] === p0) s += 2;
    if (c.staple) s += 2;
    s -= (c.rank ?? 30) / 80;
    let reason = EQUIPMENT_LABEL[c.equipment] || c.equipment;
    if (sharedParts.length) reason = `${db.partById.get(sharedParts[0])?.name || 'Same part'} · ${reason}`;
    else if (c.equipment !== ex.equipment) reason = `${c.type === 'compound' ? 'Compound' : 'Isolation'} · ${reason}`;
    else reason = `Same equipment · ${c.type === 'compound' ? 'Compound' : 'Isolation'}`;
    scored.push({ s, ex: c, reason });
  }
  scored.sort((a, b) => b.s - a.s);

  // Pick a diverse set of equipment first so a taken machine/bench always has alternatives.
  const picked = [];
  const eqCount = new Map();
  for (const item of scored) {
    const n = eqCount.get(item.ex.equipment) || 0;
    if (n >= 2) continue;
    picked.push(item);
    eqCount.set(item.ex.equipment, n + 1);
    if (picked.length >= limit) break;
  }
  if (picked.length < limit) {
    const seen = new Set(picked.map((x) => x.ex.id));
    for (const item of scored) {
      if (seen.has(item.ex.id)) continue;
      picked.push(item);
      if (picked.length >= limit) break;
    }
  }
  return picked.map(({ ex: c, reason }) => ({ ex: c, reason }));
}

/** "3–4 sets × 6–10 reps" -> { sets: 3, reps: "6–10" }; "3 sets × 30–45 s" -> reps "30–45 s". */
export function parsePrescription(p) {
  const res = { sets: 3, reps: '8–12' };
  if (!p) return res;
  const m = p.match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*sets?/i);
  if (m) res.sets = Number(m[1]);
  const parts = p.split(/×|\s+x\s+/i);
  if (parts.length > 1) {
    const r = parts.slice(1).join('×').replace(/\breps?\b/i, '').replace(/\s+/g, ' ').trim();
    if (r) res.reps = r;
  }
  return res;
}
