// End-to-end smoke test against the real server + data.
//   cd tests && node smoke.mjs [baseUrl=http://127.0.0.1:8765]
// Flow: load → tap a muscle region → open an exercise → add it to a routine day → reload → still there
// (also from a fresh browser with no localStorage), offline PUT failure → edit kept locally → synced on
// next load, keyboard selection, no console errors, all 20 muscle ids and every part id as SVG regions,
// each of them actually hittable, the part flow (chest → upper chest leads with emphasised exercises),
// equipment filters really filtering every section, and list rows keeping a readable name width at
// every window width 360–1440 (step 40) with no horizontal overflow.
// Snapshots /api/routines first and restores it EXACTLY at the end (the owner's routines live there).
import { chromium } from 'playwright';

const BASE = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const API = `${BASE}/api/routines`;
const IDS = ['chest', 'front-delts', 'side-delts', 'rear-delts', 'traps', 'lats', 'mid-back', 'lower-back', 'biceps', 'triceps',
  'forearms', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves', 'neck'];

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok  ' : ' FAIL '} ${msg}`); if (!cond) failures++; };
const getDoc = async () => (await fetch(API, { cache: 'no-store' })).json();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MUSCLES = await (await fetch(`${BASE}/data/muscles.json`)).json();
const EXERCISES = await (await fetch(`${BASE}/data/exercises.json`)).json();
const PART_IDS = MUSCLES.flatMap((m) => (m.parts || []).map((p) => p.id));
const EX = new Map(EXERCISES.map((e) => [e.id, e]));

/** Find a viewport point whose topmost element belongs to `sel` (a .bm-m or .bm-p selector). */
async function hitPoint(page, scope, sel) {
  return page.evaluate(({ scope, sel }) => {
    const root = document.querySelector(scope);
    const want = [...root.querySelectorAll(sel)];
    for (const g of want) {
      if (!g.getClientRects().length) continue;
      for (const vis of g.querySelectorAll('.bm-vis')) {
        const r = vis.getBoundingClientRect();
        for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) {
          const x = r.left + (r.width * i) / 10;
          const y = r.top + (r.height * j) / 10;
          const el = document.elementFromPoint(x, y);
          if (el && want.some((w) => w.contains(el))) return { x, y };
        }
      }
    }
    return null;
  }, { scope, sel });
}

const original = await getDoc();
const originalIds = new Set(original.routines.map((r) => r.id));
const consoleErrors = [];
let expectNetErrors = false;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

// videos.json is optional: a 404 for it (file not produced yet) is expected, not an error.
const OPTIONAL = /\/data\/videos\.json/;
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\//;
const externalRequests = []; // [tag, url] for every request leaving the box
let externalAllowed = false; // only the video tests may load the YouTube player (and it is stubbed)
const STUB_POSTER = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#556"/><text x="240" y="190" font-size="28" text-anchor="middle" fill="#fff">test poster</text></svg>';
/** Never let tests touch the real YouTube: thumbnails get a placeholder, the player a stub page. */
async function stubYouTube(ctx, onEmbed = () => {}) {
  await ctx.route('https://i.ytimg.com/**', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: STUB_POSTER }));
  await ctx.route('https://www.youtube-nocookie.com/**', (r) => { onEmbed(r.request().url()); r.fulfill({ status: 200, contentType: 'text/html', body: '<p>player stub</p>' }); });
}

function watch(page, tag) {
  page.on('request', (r) => {
    const u = r.url();
    if (!LOCAL.test(u) && !u.startsWith('data:') && !u.startsWith('blob:')) externalRequests.push([tag, u, externalAllowed]);
  });
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (OPTIONAL.test(m.location()?.url || '')) return;
    if (expectNetErrors && /Failed to load resource|ERR_FAILED|api\/routines/i.test(m.text())) return;
    consoleErrors.push(`[${tag}] ${m.text()}`);
  });
  page.on('pageerror', (e) => consoleErrors.push(`[${tag}] pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400 && !OPTIONAL.test(r.url())) consoleErrors.push(`[${tag}] HTTP ${r.status()} ${r.url()}`); });
}

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await stubYouTube(ctx);
  const page = await ctx.newPage();
  watch(page, 'phone');

  // 1. load
  await page.goto(`${BASE}/#/`);
  await page.waitForSelector('body.ready', { timeout: 15000 });
  ok(true, 'app loaded');

  // 2. every muscle id is a region in the main SVG, with an accessible label
  const regions = await page.$$eval('#map-host .bm-m[data-muscle]', (gs) => gs.map((g) => ({ id: g.dataset.muscle, label: g.getAttribute('aria-label'), tab: g.getAttribute('tabindex') })));
  const present = new Set(regions.map((r) => r.id));
  const missing = IDS.filter((id) => !present.has(id));
  ok(missing.length === 0, `all 20 muscle ids exist as SVG regions${missing.length ? ` (missing: ${missing.join(', ')})` : ''}`);
  ok(regions.every((r) => r.label && r.tab === '0'), 'every region is focusable and labelled');
  ok([...present].every((id) => IDS.includes(id)), 'no unknown region ids');
  ok(PART_IDS.length >= 19, `data has muscle parts (${PART_IDS.length})`);
  const partsPresent = new Set(await page.$$eval('#map-host .bm-p[data-part]', (ps) => ps.map((p) => p.dataset.part).filter(Boolean)));
  const missingParts = PART_IDS.filter((p) => !partsPresent.has(p));
  ok(missingParts.length === 0, `every part id exists as an SVG sub-region${missingParts.length ? ` (missing: ${missingParts.join(', ')})` : ''}`);

  // 3. tap a muscle region (a point on the upper chest) on the phone-sized map → whole chest selected
  const pt = await hitPoint(page, '#map-host', '.bm-p[data-part="upper-chest"]');
  ok(!!pt, 'upper-chest region is hittable on the phone map');
  await page.touchscreen.tap(pt.x, pt.y);
  await page.waitForFunction(() => location.hash === '#/m/chest');
  await page.waitForSelector('.view-muscle .ex-row');
  ok((await page.textContent('#content h1')).trim().toLowerCase() === 'chest', 'tapping the chest region (phone) opens the whole-Chest view');
  ok(await page.locator('#map-host .bm-m[data-muscle="chest"] .bm-p.is-pri').count() >= 3, 'whole chest highlighted on the map');
  const staples = await page.locator('.list-sec').first().locator('.ex-row').count();
  ok(staples > 0, `chest lists staple exercises (${staples})`);

  // 3b. part flow: chest → Upper chest chip → list leads with exercises that emphasise it
  await page.locator('.part-chip[data-part="upper-chest"]').tap();
  await page.waitForFunction(() => location.hash === '#/m/chest/upper-chest');
  await page.waitForSelector('.part-card');
  const firstSec = await page.locator('.lists .list-sec').first();
  const bestTitle = (await firstSec.locator('.sec-title').innerText()).toLowerCase();
  const bestIds = await firstSec.locator('.ex-row').evaluateAll((rs) => rs.map((r) => r.dataset.ex));
  ok(/best for upper chest/.test(bestTitle) && bestIds.length > 0, `part view leads with "Best for upper chest" (${bestIds.length})`);
  ok(bestIds.every((id) => EX.get(id)?.emphasis?.includes('upper-chest')), 'every leading row emphasises the upper chest');
  const expectBest = EXERCISES.filter((e) => e.emphasis?.includes('upper-chest')).length;
  ok(bestIds.length === expectBest, `all ${expectBest} upper-chest exercises listed`);
  ok(await page.locator('.m-head-map .bm-p.is-pri[data-part="upper-chest"]').count() > 0
    && await page.locator('.m-head-map .bm-p.is-mid[data-part="mid-chest"]').count() > 0, 'part strong, sibling parts medium on the map');
  await page.reload();
  await page.waitForSelector('.part-card');
  ok((await page.locator('.part-card h2').innerText()).trim().toLowerCase() === 'upper chest', 'part selection survives reload (deep link)');
  // a part with only one emphasised exercise still renders usefully
  await page.goto(`${BASE}/#/m/triceps/triceps-medial-head`);
  await page.waitForSelector('.part-card');
  ok(await page.locator('.part-card .part-blurb').count() === 1 && await page.locator('.lists .list-sec').count() >= 2, 'sparse part shows blurb, its exercise(s) and the whole-muscle list');
  await page.goto(`${BASE}/#/m/chest`);
  await page.waitForSelector('.view-muscle .ex-row');

  // 4. open the first exercise
  const firstLink = page.locator('.ex-row .ex-link').first();
  const exName = (await firstLink.locator('.ex-name').evaluate((n) => n.firstChild.textContent)).trim(); // name without tags
  await firstLink.tap();
  await page.waitForFunction(() => location.hash.startsWith('#/x/'));
  const exId = decodeURIComponent((await page.evaluate(() => location.hash)).slice(4));
  await page.waitForSelector('.view-exercise');
  const h1 = (await page.textContent('#content h1')).trim();
  ok(h1 === exName, `exercise detail opened: ${exName}${h1 === exName ? '' : ` (h1="${h1}", hash=${await page.evaluate(() => location.hash)})`}`);
  // real data: a demo video (stubbed poster) if the exercise has one, otherwise start/end photos
  await page.waitForSelector('.media-block');
  if (await page.getAttribute('.media-block', 'data-mode') === 'photos') {
    await page.waitForFunction(() => [...document.querySelectorAll('.media-img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 });
    ok(await page.locator('.media-img').count() === 2, 'no video: start/end photos loaded');
  } else {
    await page.waitForSelector('.video-poster-img.is-loaded');
    ok(await page.locator('iframe').count() === 0 && await page.locator('.media-img').count() === 0, 'real videos.json: demo poster shown (no player yet, no photos)');
  }
  ok(await page.locator('.worked .bm-p.is-pri').count() > 0, 'primary muscle / emphasised part highlighted on the small map');
  const exData = EX.get(exId);
  if (exData?.emphasis?.length) ok(await page.locator(`.worked .bm-p.is-pri[data-part="${exData.emphasis[0]}"]`).count() > 0, `emphasised part (${exData.emphasis[0]}) is strongest on the small map`);

  // 5. add to a routine day (new routine through the sheet)
  await page.locator('.cta-bar .btn-add').tap();
  await page.waitForSelector('dialog.sheet[open]');
  await page.locator('dialog.sheet .btn-block').tap(); // "New routine" / "Create my first routine"
  await page.waitForSelector('#toast.show');
  ok(/Added to/.test(await page.textContent('#toast')), 'toast confirms the add');
  // wait until the debounced PUT has landed on the server
  let doc;
  for (let i = 0; i < 50; i++) {
    doc = await getDoc();
    if (doc.routines.some((r) => !originalIds.has(r.id))) break;
    await page.waitForTimeout(200);
  }
  const created = doc.routines.filter((r) => !originalIds.has(r.id));
  ok(created.length === 1, 'server has the new routine');
  const routine = created[0];
  ok(routine?.days?.[0]?.items?.[0]?.exerciseId === exId, 'server routine day contains the exercise');
  ok(typeof routine?.days?.[0]?.items?.[0]?.sets === 'number' && !!routine?.days?.[0]?.items?.[0]?.reps, 'item has sets × reps defaulted from the prescription');

  // 6. reload → routine still there
  await page.reload();
  await page.waitForSelector('body.ready');
  await page.goto(`${BASE}/#/routines/${routine.id}`);
  await page.waitForSelector('.items .item');
  ok((await page.locator('.items .item .ex-name').first().innerText()).trim() === exName, 'after reload the routine day still lists the exercise');
  ok(await page.locator('.coverage .vol li').count() > 0, 'day coverage summary rendered');

  // 7. fresh browser (no localStorage cache) still sees it → it really came from the server
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await stubYouTube(ctx2);
  const p2 = await ctx2.newPage();
  watch(p2, 'laptop');
  await p2.goto(`${BASE}/#/routines/${routine.id}`);
  await p2.waitForSelector('.items .item', { timeout: 10000 });
  ok((await p2.locator('.items .item .ex-name').first().innerText()).trim() === exName, 'fresh browser loads the routine from the server');
  ok(await p2.locator('#map-host .bm-p.is-pri').count() > 0, 'laptop map shows the day coverage');
  const notHittable = [];
  for (const id of IDS) if (!(await hitPoint(p2, '#map-host', `.bm-m[data-muscle="${id}"]`))) notHittable.push(id);
  for (const id of PART_IDS) if (!(await hitPoint(p2, '#map-host', `.bm-p[data-part="${id}"]`))) notHittable.push(id);
  ok(notHittable.length === 0, `every muscle and part has a clickable spot on the laptop map${notHittable.length ? ` (not: ${notHittable.join(', ')})` : ''}`);
  // laptop: clicking a part selects it directly; clicking it again goes back to the whole muscle
  const tp = await hitPoint(p2, '#map-host', '.bm-p[data-part="triceps-long-head"]');
  await p2.mouse.click(tp.x, tp.y);
  await p2.waitForFunction(() => location.hash === '#/m/triceps/triceps-long-head');
  ok(true, 'laptop click on a part selects that part');
  await p2.waitForSelector('.part-card');
  const tp2 = await hitPoint(p2, '#map-host', '.bm-p[data-part="triceps-long-head"]');
  await p2.mouse.click(tp2.x, tp2.y);
  await p2.waitForFunction(() => location.hash === '#/m/triceps');
  ok(true, 'clicking the selected part again returns to the whole muscle');
  await ctx2.close();

  // 8. offline: PUT fails → edit kept locally → pushed on next load
  expectNetErrors = true;
  await page.route('**/api/routines', (r) => (r.request().method() === 'PUT' ? r.abort('failed') : r.continue()));
  const setsBefore = Number(await page.locator('.sets-val').first().innerText());
  await page.locator('.item .step').nth(1).tap(); // "+" sets
  await page.waitForSelector('#sync[data-status="offline"]', { timeout: 10000 });
  ok(true, 'failed PUT shows offline status');
  await page.reload();
  await page.waitForSelector('.items .item');
  ok(Number(await page.locator('.sets-val').first().innerText()) === setsBefore + 1, 'edit survives reload while server writes fail (localStorage)');
  doc = await getDoc();
  ok(doc.routines.find((r) => r.id === routine.id).days[0].items[0].sets === setsBefore, 'server not yet updated while offline');
  await page.unroute('**/api/routines');
  await page.reload();
  await page.waitForSelector('#sync[data-status="saved"]', { timeout: 15000 });
  expectNetErrors = false;
  doc = await getDoc();
  ok(doc.routines.find((r) => r.id === routine.id).days[0].items[0].sets === setsBefore + 1, 'pending edit synced to the server on next load');

  // 9. keyboard: focus a region and press Enter
  await page.goto(`${BASE}/#/`);
  await page.waitForSelector('body.ready');
  await page.locator('#map-host .bm-view[data-view="front"] .bm-m[data-muscle="biceps"]').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#/m/biceps');
  await page.waitForSelector('.view-muscle');
  ok(true, 'keyboard Enter on a focused region selects it');

  // 10. back button returns to the map
  await page.goBack();
  await page.waitForFunction(() => location.hash === '#/' || location.hash === '');
  ok(await page.locator('#map-host .bm-m').first().isVisible(), 'back button returns to the map');

  // 10b. equipment filter really filters every section (the bug: chips toggled but lists didn't change)
  await page.goto(`${BASE}/#/m/glutes`);
  await page.waitForSelector('.view-muscle .ex-row');
  const openAll = () => page.evaluate(() => document.querySelectorAll('details.also').forEach((d) => { d.open = true; }));
  const rowsNow = () => page.$$eval('.lists .ex-row', (rs) => rs.map((r) => `${r.closest('.list-sec')?.querySelector('.sec-title')?.textContent.slice(0, 12)}|${r.dataset.ex}|${r.dataset.eq}`));
  await openAll();
  const before = await rowsNow();
  for (const eq of ['dumbbell', 'machine']) {
    await page.locator(`.filters .chip[data-eq="${eq}"]`).tap();
    await page.waitForFunction((q) => location.hash.includes(`eq=${q}`), eq);
    await openAll();
    const after = await rowsNow();
    const nPri = EXERCISES.filter((e) => e.equipment === eq && e.primary.includes('glutes')).length;
    const nSec = EXERCISES.filter((e) => e.equipment === eq && !e.primary.includes('glutes') && e.secondary.includes('glutes')).length;
    const expected = nPri + Math.min(nSec, 40); // the also-works section shows at most 40
    ok(after.length > 0 && after.join() !== before.join() && after.length < before.length, `${eq} filter changes the glutes list (${before.length} → ${after.length})`);
    ok(after.every((r) => r.endsWith(`|${eq}`)), `every visible row (staples, more, also-works) is ${eq}`);
    ok(after.length === expected, `${eq}: row count matches the data (${after.length} of ${expected})`);
    await page.locator(`.filters .chip[data-eq="${eq}"]`).tap(); // toggle off again
    await page.waitForFunction(() => !location.hash.includes('eq='));
  }
  await openAll();
  ok((await rowsNow()).join() === before.join(), 'clearing the equipment filter restores the full list');

  // 10c. list rows keep a readable name at every width (the routine-row squeeze bug)
  const sweep = [];
  const ctx3 = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  await stubYouTube(ctx3);
  const p3 = await ctx3.newPage();
  watch(p3, 'sweep');
  for (let w = 360; w <= 1440; w += 40) {
    await p3.setViewportSize({ width: w, height: 800 });
    for (const r of [`#/routines/${routine.id}`, '#/m/chest/upper-chest', '#/search?q=press', `#/x/${encodeURIComponent(exId)}`]) {
      await p3.goto(`${BASE}/${r}`);
      await p3.waitForSelector('body.ready');
      await p3.waitForTimeout(60);
      const res = await p3.evaluate(() => ({
        minName: Math.min(...[...document.querySelectorAll('#content .ex-name')].map((n) => n.getBoundingClientRect().width).filter((x) => x > 0), 9999),
        over: document.documentElement.scrollWidth - window.innerWidth,
      }));
      if (res.minName < 120 || res.over > 0) sweep.push(`${w}px ${r}: name ${Math.round(res.minName)}px, overflow ${res.over}px`);
    }
  }
  await ctx3.close();
  ok(sweep.length === 0, `row names ≥120px wide and no overflow at every width 360–1440${sweep.length ? `:\n    ${sweep.slice(0, 12).join('\n    ')}` : ''}`);

  // 10d. demo videos: Demo / Shorts sources (fixture videos.json; YouTube hosts stubbed, nothing real contacted)
  {
    const FIX = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('./fixtures/videos.json', import.meta.url), 'utf8'));
    const vctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const vp = await vctx.newPage();
    watch(vp, 'video');
    externalAllowed = true;
    let videosBody = JSON.stringify(FIX);
    let videosStatus = 200;
    const embedHits = [];
    let failPoster = false;
    await vctx.route('**/data/videos.json', (r) => r.fulfill({ status: videosStatus, contentType: 'application/json', body: videosBody }));
    await vctx.route('https://i.ytimg.com/**', (r) => (failPoster ? r.abort('failed') : r.fulfill({ status: 200, contentType: 'image/svg+xml', body: STUB_POSTER })));
    await vctx.route('https://www.youtube-nocookie.com/**', (r) => { embedHits.push(r.request().url()); r.fulfill({ status: 200, contentType: 'text/html', body: '<p>player stub</p>' }); });
    await vctx.route(/youtube\.com(?!-nocookie)/, (r) => r.abort());
    const embed = (id, start = 0) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1${start ? `&start=${start}` : ''}&loop=1&playlist=${id}`;
    const stageBox = async () => vp.locator('.media-video .media-stage').boundingBox();

    // (a) main demo only (empty "more"): no toggle, no photos option
    const bench = 'Barbell_Bench_Press_-_Medium_Grip';
    await vp.goto(`${BASE}/#/x/${bench}`);
    await vp.waitForSelector('.media-block');
    ok(await vp.locator('.media-modes').count() === 0 && await vp.getAttribute('.media-block', 'data-mode') === 'demo', 'main demo only: no toggle, shows the demo');
    ok(await vp.locator('[data-mode="photos"]').count() === 0 && await vp.locator('.media-img').count() === 0, 'no Photos option or stills when a video exists');
    await vp.waitForSelector('.video-poster-img.is-loaded');
    ok(embedHits.length === 0 && await vp.locator('iframe').count() === 0, 'poster shown, no request to the embed domain and no iframe before tapping');
    ok(/Renaissance Periodization/.test(await vp.textContent('.video-attr')), 'channel attribution shown');
    ok(await vp.getAttribute('.video-link', 'href') === `https://www.youtube.com/watch?v=${FIX[bench].videoId}&t=12s`, 'Open-on-YouTube link points at the video and start time');
    const b0 = await stageBox();
    await vp.locator('.video-poster').tap();
    await vp.waitForSelector('iframe.video-frame');
    const src = await vp.getAttribute('iframe.video-frame', 'src');
    ok(src === embed(FIX[bench].videoId, 12), `tap creates the privacy-enhanced, looping embed (${src})`);
    ok(await vp.getAttribute('iframe.video-frame', 'allowfullscreen') !== null && /fullscreen/.test(await vp.getAttribute('iframe.video-frame', 'allow')), 'iframe allows fullscreen');
    const b1 = await stageBox();
    ok(Math.abs(b1.height - b0.height) < 1 && Math.abs(b1.width - b0.width) < 1, `media box keeps its size when the player loads (${Math.round(b0.height)}px)`);
    ok(embedHits.length === 1, 'embed requested only after the tap');

    // (b) demo + shorts: toggle labelled from the data, shorts in a portrait box with prev/next
    const curl = FIX.Barbell_Curl;
    const shorts = curl.more.filter((v) => /^[\w-]{11}$/.test(v.videoId));
    await vp.goto(`${BASE}/#/x/Barbell_Curl`);
    await vp.waitForSelector('.media-modes');
    const labels = await vp.$$eval('.media-modes [data-mode]', (b) => b.map((x) => `${x.dataset.mode}:${x.textContent.trim()}`));
    ok(labels.join() === 'demo:Demo,shorts:Demic shorts', `toggle offers Demo · Demic shorts, no Photos (${labels.join()})`);
    ok(await vp.getAttribute('.media-block', 'data-mode') === 'demo', 'defaults to the main demo');
    await vp.locator('.media-modes [data-mode="shorts"]').tap();
    await vp.waitForSelector('.media-video.is-vertical .video-poster-img.is-loaded');
    const sb = await stageBox();
    ok(sb.height > sb.width * 1.5 && sb.height <= 844 * 0.63 + 1, `shorts get a portrait box that fits the phone (${Math.round(sb.width)}×${Math.round(sb.height)})`);
    ok((await vp.textContent('.vid-count')).trim() === `1 / ${shorts.length}`, `counter shows 1 / ${shorts.length} (invalid short dropped)`);
    const hits0 = embedHits.length;
    await vp.locator('.vid-next').tap();
    ok((await vp.textContent('.vid-count')).trim() === `2 / ${shorts.length}` && await vp.getAttribute('.media-video', 'data-active') === shorts[1].videoId, 'next shows the second short');
    ok(embedHits.length === hits0 && await vp.locator('iframe').count() === 0, 'stepping through posters loads no player');
    ok((await vp.textContent('.video-attr')).includes(shorts[1].title), 'attribution follows the short showing');
    await vp.locator('.video-poster').tap();
    await vp.waitForSelector('iframe.video-frame');
    ok(await vp.getAttribute('iframe.video-frame', 'src') === embed(shorts[1].videoId, shorts[1].start), 'tapping plays that short, looping, with its start time');
    await vp.locator('.vid-next').tap();
    await vp.waitForFunction((id) => document.querySelector('iframe.video-frame')?.src.includes(id), shorts[2].videoId);
    const sb2 = await stageBox();
    ok(embedHits.length === hits0 + 2 && Math.abs(sb2.height - sb.height) < 1 && Math.abs(sb2.width - sb.width) < 1, 'next while playing plays the next short in the same box (no jump)');
    ok(/similar variation/i.test(await vp.textContent('.media-meta')), '"close" short is labelled as a similar variation');
    await vp.locator('.vid-prev').tap(); // previous
    await vp.waitForFunction((id) => document.querySelector('iframe.video-frame')?.src.includes(id), shorts[1].videoId);
    ok(true, 'previous goes back');
    await vp.reload();
    await vp.waitForSelector('.media-block');
    ok(await vp.getAttribute('.media-block', 'data-mode') === 'shorts', 'chosen source remembered on this device');
    {
      const lp = await vctx.newPage();
      await lp.setViewportSize({ width: 1440, height: 900 });
      await lp.goto(`${BASE}/#/x/Barbell_Curl`);
      await lp.waitForSelector('.media-video.is-vertical');
      const cue = await lp.locator('.cue-list li').first().boundingBox();
      const box = await lp.locator('.media-video .media-stage').boundingBox();
      ok(cue && cue.y + cue.height < 900 && box.height <= 561, `laptop: portrait short beside the cues, cues stay on screen (cue at y=${Math.round(cue?.y)})`);
      await lp.close();
    }

    await vp.goto(`${BASE}/#/x/Incline_Dumbbell_Press`);
    await vp.waitForSelector('.video-close');
    ok(/similar variation/i.test(await vp.textContent('.video-close')) && await vp.locator('.media-label-warn').count() === 1, '"close" main demo is labelled as a similar variation');

    // (c) no valid video: photos + search fallback
    await vp.goto(`${BASE}/#/x/Dumbbell_Flyes`);
    await vp.waitForSelector('.media-block');
    const search = vp.locator('.video-search');
    ok(await vp.locator('.media-modes').count() === 0 && await vp.locator('.media-img').count() === 2 && await search.count() === 1, 'no (valid) video → start/end photos plus a YouTube search link');
    const flyName = (await vp.textContent('#content h1')).trim();
    ok((await search.getAttribute('href')).startsWith(`https://www.youtube.com/results?search_query=${encodeURIComponent(flyName)}`) && await search.getAttribute('target') === '_blank', 'fallback search opens YouTube search for the exercise name in a new tab');

    await vp.goto(`${BASE}/#/m/chest`);
    await vp.waitForSelector('.view-muscle .ex-row');
    const flagged = await vp.$$eval('.ex-row', (rs) => rs.filter((r) => r.querySelector('.has-video')).map((r) => r.dataset.ex));
    ok(flagged.includes(bench) && flagged.every((id) => FIX[id] && /^[\w-]{11}$/.test(FIX[id].videoId)), `video indicator on list rows only for exercises with a video (${flagged.length})`);

    failPoster = true;
    expectNetErrors = true; // the aborted poster and the offline phase log expected resource errors
    await vp.goto(`${BASE}/#/x/${bench}`);
    await vp.waitForSelector('.media-note');
    ok(await vp.getAttribute('.media-block', 'data-mode') === 'photos' && await vp.locator('.media-img').count() === 2 && await vp.locator('.video-search').count() === 1, 'thumbnail failure → photos, a quiet note and the search link');
    failPoster = false;

    await vctx.setOffline(true);
    await vp.evaluate(() => { location.hash = '#/x/Barbell_Curl'; });
    await vp.waitForSelector('.view-exercise .media-note');
    ok(await vp.getAttribute('.media-block', 'data-mode') === 'photos' && /offline/i.test(await vp.textContent('.media-note')) && await vp.locator('.media-img').count() === 2, 'offline → photos with an offline note');
    await vctx.setOffline(false);
    expectNetErrors = false;

    for (const [label, status, body] of [['absent (404)', 404, 'not found'], ['broken JSON', 200, '{"oops": ']]) {
      videosStatus = status; videosBody = body;
      await vp.goto(`${BASE}/?case=${status}#/x/${bench}`); // query forces a real reload (re-fetches videos.json)
      await vp.waitForSelector('.view-exercise .media-block');
      ok(await vp.locator('.media-modes').count() === 0 && await vp.locator('.video-search').count() === 1 && await vp.locator('.media-img').count() === 2, `videos.json ${label}: page works with photos and the search fallback`);
    }
    await vctx.close();
    externalAllowed = false;
  }

  // 10e. Phase 1 upgrades: RP Coach's guide (Do's/Don'ts), Exercise Avoid + Swaps, smart alias search + filters,
  // static GitHub Pages mode (no PUT retry spam), and URL routine share/import.
  {
    await page.goto(`${BASE}/#/m/chest`);
    await page.waitForSelector('.guide');
    await page.locator('.guide summary').tap();
    ok(await page.locator('.guide[open] .dd-do li').count() >= 3 && await page.locator('.guide[open] .dd-dont li').count() >= 3, 'muscle Coach’s guide shows Do’s and Don’ts');
    ok(await page.locator('.guide .lm').count() === 3 && /attachments/i.test(await page.textContent('.guide .bio')), 'muscle Coach’s guide shows volume landmarks and biomechanics');

    await page.goto(`${BASE}/#/x/Barbell_Bench_Press_-_Medium_Grip`);
    await page.waitForSelector('.avoid-list li');
    ok(await page.locator('.avoid-list li').count() >= 2, 'exercise page shows Common mistakes (Avoid)');
    const swapCount = await page.locator('.swaps .ex-row').count();
    ok(swapCount >= 4 && swapCount <= 6, `exercise page shows Swap / alternatives (${swapCount})`);

    // Smart alias search + equipment filter on Search
    await page.goto(`${BASE}/#/search?q=rdl`);
    await page.waitForSelector('.search-out .ex-row');
    const rdlNames = await page.$$eval('.search-out .ex-name', (ns) => ns.map((n) => n.textContent));
    ok(rdlNames.some((n) => /Romanian Deadlift/i.test(n)), 'alias search "rdl" finds Romanian Deadlift');
    await page.locator('.view-search .filters .chip[data-eq="dumbbell"]').tap();
    await page.waitForFunction(() => location.hash.includes('eq=dumbbell'));
    const rdlDb = await page.$$eval('.search-out .ex-row', (rs) => rs.map((r) => r.dataset.eq));
    ok(rdlDb.length > 0 && rdlDb.every((e) => e === 'dumbbell'), 'search equipment filter restricts results to dumbbell');

    // Static GitHub Pages mode + URL share/import round-trip (fresh context with 404 on api/routines)
    const sctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await stubYouTube(sctx);
    const sp = await sctx.newPage();
    let staticPuts = 0;
    await sctx.route('**/api/routines', (r) => {
      if (r.request().method() === 'PUT') staticPuts++;
      return r.fulfill({ status: 404, contentType: 'text/html', body: '<h1>404 Not Found</h1>' });
    });
    await sp.goto(`${BASE}/#/routines`);
    await sp.waitForSelector('body.ready');
    await sp.waitForFunction(() => document.querySelector('#sync')?.dataset.status === 'static');
    ok(await sp.locator('#sync').isHidden(), 'static host (404): hides top-bar cloud badge cleanly');
    await sp.locator('.t-card').first().tap();
    await sp.waitForSelector('.items .item');
    await sp.waitForTimeout(500);
    ok(staticPuts === 0 && (await sp.getAttribute('#sync', 'data-status')) === 'static', 'static host: editing routines sends zero PUT requests and stays in static mode');

    // Encode a routine and test #/import?r=... round-trip
    const shareUrl = await sp.evaluate(async () => {
      const st = await import('./js/store.js');
      const r = st.routines()[0];
      return `#/import?r=${st.encodeRoutine(r)}`;
    });
    await sp.goto(`${BASE}/${shareUrl}`);
    await sp.waitForSelector('.imp-actions .btn-primary');
    const beforeImp = await sp.evaluate(async () => (await import('./js/store.js')).routines().length);
    await sp.locator('.imp-actions .btn-primary').tap();
    await sp.waitForFunction(() => location.hash.startsWith('#/routines/'));
    const afterImp = await sp.evaluate(async () => (await import('./js/store.js')).routines().length);
    ok(afterImp === beforeImp + 1, 'shared routine URL imports cleanly into local routines');
    await sctx.close();

    // 10f. 3D Muscle Atlas (Three.js + GLB): deep links, Split/Deep/Skeleton layers, single & full peel,
    // muscle browser search, Exercise 3D highlighting, and no dangling Opposing label on obliques.
    await page.goto(`${BASE}/#/atlas/chest/upper-chest`);
    await page.waitForFunction(() => !!window.__atlas3d, null, { timeout: 20000 });
    ok((await page.textContent('.atlas-card h2')).trim() === 'Upper chest', '3D Atlas deep link selects Upper chest');
    await page.locator('[data-layer="split"]').tap();
    ok((await page.evaluate(() => window.__atlas3d.state.layer)) === 'split' && await page.locator('.atlas-split-badge').isVisible(), '3D Atlas switches to Split layer with label');
    await page.locator('[data-layer="deep"]').tap();
    ok((await page.evaluate(() => window.__atlas3d.state.layer)) === 'deep', '3D Atlas switches to Deep layer');
    await page.locator('.atlas-peel-one').tap();
    ok((await page.evaluate(() => window.__atlas3d.state.peeled.size)) === 1 && await page.locator('.atlas-restore').isVisible(), '3D Atlas peels 1 side and shows Restore button');
    await page.locator('.atlas-actions button', { hasText: /^Peel$/ }).tap();
    ok((await page.evaluate(() => window.__atlas3d.state.peeled.size)) === 1, '3D Atlas peels both sides cleanly');
    await page.locator('.atlas-restore').tap();
    ok((await page.evaluate(() => window.__atlas3d.state.peeled.size)) === 0 && await page.locator('.atlas-restore').isHidden(), '3D Atlas restores peeled muscles cleanly');

    // Muscle browser search finds deep muscles (e.g., Serratus anterior)
    await page.locator('.atlas-search-input').fill('serratus');
    await page.locator('.atlas-item[data-key="serratus"]').tap();
    ok((await page.textContent('.atlas-card h2')).trim() === 'Serratus anterior', '3D Atlas muscle browser searches and selects deep Serratus anterior');

    // Obliques card has no empty Opposing row
    await page.goto(`${BASE}/#/atlas/obliques`);
    await page.waitForFunction(() => !!window.__atlas3d, null, { timeout: 20000 });
    ok((await page.locator('.atlas-bio .bio-opp').count()) === 0, '3D Atlas obliques card omits empty Opposing row');

    // Exercise 3D highlighting from an exercise page
    await page.goto(`${BASE}/#/x/Barbell_Incline_Bench_Press_-_Medium_Grip`);
    await page.waitForSelector('.worked .atlas-link');
    await page.locator('.worked .atlas-link').tap();
    await page.waitForFunction(() => location.hash.startsWith('#/atlas/x/') && !!window.__atlas3d, null, { timeout: 20000 });
    ok(/Incline Bench/i.test(await page.textContent('.atlas-ex-card h2')) && (await page.locator('.atlas-ex-legend .atlas-ex-row').count()) === 3, 'Exercise 3D view highlights Biases, Primary & Secondary muscles');

    // Split calves in 3D Atlas: Gastroc medial, Gastroc lateral, and deep Soleus individually selectable
    await page.goto(`${BASE}/#/atlas/calves/gastrocnemius-medial`);
    await page.waitForFunction(() => !!window.__atlas3d, null, { timeout: 20000 });
    ok((await page.textContent('.atlas-card h2')).trim() === 'Gastroc (medial head)', '3D Atlas selects Gastroc (medial head) individually');
    await page.locator('.atlas-parts button', { hasText: 'Gastroc (lateral head)' }).tap();
    ok((await page.textContent('.atlas-card h2')).trim() === 'Gastroc (lateral head)', '3D Atlas switches to Gastroc (lateral head) individually');
    await page.locator('.atlas-parts button', { hasText: 'Soleus' }).tap();
    ok((await page.textContent('.atlas-card h2')).trim() === 'Soleus' && (await page.evaluate(() => window.__atlas3d.state.layer)) === 'deep', '3D Atlas selects Soleus and auto-switches to Deep layer');

    // CBUM video tab appears on calf exercises (Standing & Seated Calf Raise)
    await page.goto(`${BASE}/#/x/Seated_Calf_Raise`);
    await page.waitForSelector('.media-modes [data-mode="cbum"]');
    await page.locator('.media-modes [data-mode="cbum"]').tap();
    ok((await page.getAttribute('.media-block', 'data-mode')) === 'cbum' && /Chris Bumstead/i.test(await page.textContent('.video-attr')), 'Seated Calf Raise has CBUM video tab with Chris Bumstead clip');
  }

  // 11. nothing overflows horizontally at 360px
  await page.setViewportSize({ width: 360, height: 740 });
  const routes = ['#/', '#/atlas', '#/atlas/x/Barbell_Incline_Bench_Press_-_Medium_Grip', '#/m/side-delts', '#/m/abductors', '#/m/chest/lower-chest', '#/m/quads/vastus-lateralis', `#/x/${encodeURIComponent(exId)}`, '#/search?q=curl', '#/routines', `#/routines/${routine.id}`];
  const over = [];
  for (const r of routes) {
    await page.goto(`${BASE}/${r}`);
    await page.waitForSelector('body.ready');
    await page.waitForTimeout(150);
    const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (w > 0) over.push(`${r} (+${w}px)`);
  }
  ok(over.length === 0, `no horizontal overflow at 360px${over.length ? `: ${over.join(', ')}` : ''}`);
  await ctx.close();
} catch (e) {
  failures++;
  console.log(' FAIL  exception:', e.message);
} finally {
  // cleanup: put the routines document back exactly as it was before the run
  await browser.close();
  const now = await getDoc();
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 600));
    await fetch(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(original) });
    if (same(await getDoc(), original)) break;
  }
  ok(same(await getDoc(), original), `cleanup: routines restored exactly (${original.routines.length} kept, ${now.routines.length - original.routines.length} test routine(s) removed)`);
}

// Thumbnails (i.ytimg.com) are the only thing any page may fetch from outside; the player domain only in
// the video tests (after a tap, checked there). Everything else must stay on the box.
const strayExternal = externalRequests.filter(([, u, allowed]) => !(/^https:\/\/i\.ytimg\.com\//.test(u) || (allowed && /^https:\/\/www\.youtube-nocookie\.com\//.test(u))));
ok(strayExternal.length === 0, `no requests leave the box except (stubbed) video thumbnails and tapped embeds${strayExternal.length ? `: ${strayExternal.slice(0, 5).map((x) => x[1]).join(', ')}` : ''}`);
ok(consoleErrors.length === 0, `no console errors${consoleErrors.length ? `:\n    ${consoleErrors.join('\n    ')}` : ''}`);
console.log(failures ? `\nSMOKE TEST FAILED (${failures})` : '\nSMOKE TEST PASSED');
process.exit(failures ? 1 : 0);
