// Starter routines, assembled at runtime from the staple exercises in exercises.json
// (so they always reference real ids). Each slot = "the best unused staple for this muscle".
import { db, parsePrescription } from './data.js';

export const TEMPLATES = [
  {
    key: 'ppl', name: 'Push / Pull / Legs', blurb: '3 days · repeat once or twice a week',
    days: [
      { name: 'Push', slots: ['chest', 'chest:upper-chest', 'front-delts', 'side-delts', 'triceps', 'triceps:triceps-long-head'] },
      { name: 'Pull', slots: ['lats', 'mid-back', 'lats', 'rear-delts', 'biceps', 'biceps:brachialis'] },
      { name: 'Legs', slots: ['quads', 'hamstrings', 'glutes', 'quads:vastus-medialis', 'calves', 'abs:lower-abs'] },
    ],
  },
  {
    key: 'ul', name: 'Upper / Lower', blurb: '4 days · two upper, two lower',
    days: [
      { name: 'Upper A', slots: ['chest', 'mid-back', 'front-delts', 'lats', 'biceps', 'triceps'] },
      { name: 'Lower A', slots: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
      { name: 'Upper B', slots: ['lats', 'chest:upper-chest', 'mid-back', 'side-delts', 'rear-delts', 'triceps', 'biceps'] },
      { name: 'Lower B', slots: ['hamstrings', 'quads', 'glutes', 'adductors', 'calves:soleus', 'obliques'] },
    ],
  },
  {
    key: 'fb', name: 'Full body', blurb: '2 alternating days · great for 2–3×/week',
    days: [
      { name: 'Full body A', slots: ['quads', 'chest', 'lats', 'side-delts', 'hamstrings', 'abs'] },
      { name: 'Full body B', slots: ['glutes', 'front-delts', 'mid-back', 'biceps', 'triceps', 'calves'] },
    ],
  },
];

// Slot syntax: "muscle" or "muscle:part" (prefer an exercise that biases that part).
function pick(slot, used) {
  const [muscle, part] = slot.split(':');
  const list = db.byPrimary.get(muscle) || [];
  const biased = part ? list.filter((e) => e.emphasis?.includes(part)) : [];
  // Prefer (part-biasing) staples whose *first* primary is this muscle, then any staple, then anything.
  const tiers = [
    biased.filter((e) => e.staple),
    biased,
    list.filter((e) => e.staple && e.primary[0] === muscle),
    list.filter((e) => e.staple),
    list,
  ];
  for (const t of tiers) { const e = t.find((x) => !used.has(x.id)); if (e) return e; }
  return null;
}

/** Returns [{ name, items: [{ exerciseId, sets, reps }] }] for the store. */
export function buildTemplate(key) {
  const t = TEMPLATES.find((x) => x.key === key);
  const used = new Set();
  return t.days.map((d) => ({
    name: d.name,
    items: d.slots.flatMap((m) => {
      const e = pick(m, used);
      if (!e) return [];
      used.add(e.id); // mark immediately so a repeated slot (chest, chest) gets the next staple
      return [{ exerciseId: e.id, ...parsePrescription(e.prescription) }];
    }),
  }));
}
