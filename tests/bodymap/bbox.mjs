// Recompute src/bbox.json (bounding boxes of every source piece) in Chromium.
//   cd tests && node bodymap/bbox.mjs
// Only needed if src/raw.json changes; gen_body.py uses the boxes to classify pieces by position.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), 'src');
const raw = JSON.parse(fs.readFileSync(path.join(SRC, 'raw.json')));
const outline = JSON.parse(fs.readFileSync(path.join(SRC, 'outline.json')));
const b = await chromium.launch();
const p = await b.newPage();
const res = await p.evaluate(({ raw, outline }) => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  document.body.appendChild(svg);
  const bb = (d) => {
    const e = document.createElementNS(ns, 'path');
    e.setAttribute('d', d);
    svg.appendChild(e);
    const r = e.getBBox();
    return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10);
  };
  const out = {};
  for (const side of ['front', 'back']) {
    out[side] = { outline: bb(outline[side]), parts: {} };
    for (const part of raw[side]) for (const k in part.path) part.path[k].forEach((d, i) => { out[side].parts[`${part.slug}.${k}${i}`] = bb(d); });
  }
  return out;
}, { raw, outline });
fs.writeFileSync(path.join(SRC, 'bbox.json'), JSON.stringify(res));
await b.close();
console.log('wrote', path.join(SRC, 'bbox.json'));
