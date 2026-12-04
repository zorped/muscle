// Screenshot tour of the app at phone (390×844) and laptop (1440×900) sizes, dark + light.
//   node tests/screens.mjs [baseUrl=http://127.0.0.1:8765] [outDir=tests/screenshots] [only=regex]
// Restores /api/routines to exactly its original contents afterwards (the tour creates template routines).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = process.argv[3] || path.join(path.dirname(new URL(import.meta.url).pathname), 'screenshots');
const ONLY = process.argv[4] ? new RegExp(process.argv[4]) : null;
fs.mkdirSync(OUT, { recursive: true });

const SIZES = { phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, laptop: { width: 1440, height: 900, deviceScaleFactor: 1 } };
const original = await (await fetch(`${BASE}/api/routines`)).json();
const errors = [];
const browser = await chromium.launch();
// Demo videos: test fixture with stubbed YouTube hosts (poster = a labelled placeholder, player = a stub).
// The box's headless browser can't reach YouTube (proxy), and the vertical/"more" cases may not be in the
// real data yet, so the tour always uses the fixture with stubbed YouTube hosts.
const realVideos = false;
const FIX_VIDEOS = fs.readFileSync(new URL('./fixtures/videos.json', import.meta.url), 'utf8');
const STUB_POSTER = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#3d4450"/><text x="240" y="185" font-family="sans-serif" font-size="22" text-anchor="middle" fill="#cfd4dc">video poster (test stub)</text></svg>';
console.log('videos: fixture + stubbed YouTube');

async function shoot(size, theme) {
  const { width, height, ...rest } = SIZES[size];
  const ctx = await browser.newContext({ viewport: { width, height }, ...rest, colorScheme: theme });
  await ctx.addInitScript((t) => { try { localStorage.setItem('muscle.theme', t); } catch {} }, theme);
  if (!realVideos) {
    await ctx.route('**/data/videos.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: FIX_VIDEOS }));
    await ctx.route('https://i.ytimg.com/**', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: STUB_POSTER }));
    await ctx.route('https://www.youtube-nocookie.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<body style="margin:0;background:#000;color:#aaa;font:16px sans-serif;display:grid;place-items:center;height:100vh">YouTube player (test stub)</body>' }));
  }
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/videos\.json/.test(m.location()?.url || '')) errors.push(`[${size}/${theme}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${size}/${theme}] pageerror ${e.message}`));
  const snap = async (name, opts = {}) => {
    const file = `${size}-${theme}-${name}.png`;
    if (ONLY && !ONLY.test(file)) return;
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, file), ...opts });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) errors.push(`[${file}] horizontal overflow ${overflow}px`);
    console.log('saved', file);
  };
  const go = async (hash) => { await page.goto(`${BASE}/${hash}`); await page.waitForSelector('body.ready'); await page.waitForTimeout(150); };

  await go('#/');
  await snap('01-map-front');
  if (size === 'phone') { await page.click('#map-flip [data-v="back"]'); await snap('02-map-back'); }

  await go('#/m/chest');
  await snap('03-muscle-chest');
  for (const p of ['upper-chest', 'mid-chest', 'lower-chest']) {
    await go(`#/m/chest/${p}`);
    await snap(`03-part-${p}`, { fullPage: size === 'phone' });
  }
  await go('#/m/triceps/triceps-long-head');
  await snap('04-part-triceps-long-head', { fullPage: size === 'phone' });
  await go('#/m/triceps/triceps-medial-head');
  await snap('04-part-triceps-medial-head-sparse', { fullPage: size === 'phone' });
  await go('#/m/quads/vastus-medialis');
  await snap('04-part-quads-vastus-medialis', { fullPage: size === 'phone' });
  await go('#/m/glutes?eq=dumbbell');
  await snap('04-muscle-glutes-dumbbell-filter', { fullPage: size === 'phone' });
  await go('#/m/abductors');
  await snap('04-muscle-abductors-sparse', { fullPage: size === 'phone' });

  await go('#/x/Barbell_Bench_Press_-_Medium_Grip');
  await page.waitForTimeout(400);
  await snap('05-exercise-bench', { fullPage: true });

  // Video mode: poster before tap, player after tap, close-match label
  await page.evaluate(() => { try { localStorage.removeItem('muscle.mediaMode'); } catch {} });
  await go('#/x/Barbell_Bench_Press_-_Medium_Grip');
  await page.waitForTimeout(400);
  await snap('05v-exercise-video-poster');
  if (await page.locator('.video-poster').count()) {
    await page.click('.video-poster');
    await page.waitForSelector('iframe.video-frame');
    await page.waitForTimeout(600);
    await snap('05v-exercise-video-playing');
  }
  await go('#/x/Barbell_Curl');
  await page.waitForTimeout(400);
  await snap('05w-demo-with-shorts-toggle');
  await page.click('.media-modes [data-mode="shorts"]');
  await page.waitForTimeout(500);
  await snap('05w-shorts-poster', { fullPage: size === 'phone' });
  await page.click('.vid-next');
  await page.click('.video-poster');
  await page.waitForSelector('iframe.video-frame');
  await page.waitForTimeout(500);
  await snap('05w-shorts-playing-2-of-3');
  await page.evaluate(() => { try { localStorage.removeItem('muscle.mediaMode'); } catch {} });
  await go('#/x/Dumbbell_Flyes');
  await page.waitForTimeout(400);
  await snap('05x-no-video-photos-fallback', { fullPage: size === 'phone' });
  await go('#/search?q=bench%20press');
  await snap('05v-list-video-indicator');

  await go('#/x/Incline_Dumbbell_Press');
  await page.waitForTimeout(400);
  await snap('05c-exercise-incline-emphasis', { fullPage: true });

  await go('#/x/Dumbbell_Scaption');
  await page.waitForTimeout(400);
  await snap('05b-exercise-no-cues', { fullPage: true });

  await go('#/search?q=row');
  await snap('06-search-row');

  // Routine builder: create Push/Pull/Legs from the template, open the Push day.
  await go('#/routines');
  await snap('07-routines-list');
  await page.click('.t-card >> nth=0');
  await page.waitForSelector('.items .item');
  await page.waitForTimeout(400);
  await snap('08-routine-push-day');
  await snap('08b-routine-push-day-full', { fullPage: true });

  // "Add exercises" mode: pick a muscle, tap + on a row.
  await page.click('.add-ex');
  await page.waitForSelector('#addbar:not([hidden])');
  await go('#/m/biceps');
  await page.click('.ex-row .add-btn >> nth=0');
  await page.waitForSelector('.ex-row .add-btn.is-added');
  await page.waitForTimeout(300);
  await snap('09-add-mode-biceps');
  await ctx.close();
}

// The owner's ~1000px laptop window, light theme: two-pane layout with a narrow content column.
async function midWidth() {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 }, colorScheme: 'light' });
  await ctx.addInitScript(() => { try { localStorage.setItem('muscle.theme', 'light'); } catch {} });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[1000] pageerror ${e.message}`));
  await page.goto(`${BASE}/#/routines`);
  await page.waitForSelector('body.ready');
  await page.click('.t-card >> nth=0');
  await page.waitForSelector('.items .item');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'w1000-light-08-routine-push-day.png') });
  await page.screenshot({ path: path.join(OUT, 'w1000-light-08b-routine-push-day-full.png'), fullPage: true });
  await page.goto(`${BASE}/#/m/chest/upper-chest`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'w1000-light-03-part-upper-chest.png') });
  console.log('saved w1000 shots');
  await ctx.close();
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
  for (const size of ['phone', 'laptop']) for (const theme of ['dark', 'light']) await shoot(size, theme);
  await midWidth();
} finally {
  await browser.close();
  // Put the owner's routines back exactly as they were, and check.
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 700));
    await fetch(`${BASE}/api/routines`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(original) });
    await new Promise((r) => setTimeout(r, 300));
    if (same(await (await fetch(`${BASE}/api/routines`)).json(), original)) break;
  }
  const restored = same(await (await fetch(`${BASE}/api/routines`)).json(), original);
  console.log(restored ? `routines restored exactly (${original.routines.length})` : 'WARNING: routines NOT restored');
  if (!restored) errors.push('routines not restored');
}
console.log(errors.length ? `PROBLEMS:\n${errors.join('\n')}` : 'no console errors, no horizontal overflow');
