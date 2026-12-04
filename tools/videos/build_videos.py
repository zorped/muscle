#!/usr/bin/env python3
"""Step 4: turn decisions.tsv (+ shorts.tsv) into public/data/videos.json.
 * title + channel come from YouTube oEmbed (the video's real values); a video that is missing, private/members-only,
   non-embeddable, or from a channel not in channels.json is rejected.
 * `vertical` is read from YouTube's own portrait thumbnail asset (see ytmeta.py): true = portrait; written only when true
   (absent = landscape).
 * shorts.tsv -> optional "more": [...] (max 5, in file order = most relevant first, only channels flagged more_ok).
Needs internet only.  Usage: build_videos.py [--out PATH]"""
import json, os, sys, urllib.request, urllib.error, concurrent.futures as cf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ytmeta
ROOT = os.path.join(HERE, '..', '..')
EXJ = os.environ.get('EXERCISES', os.path.join(ROOT, 'public', 'data', 'exercises.json'))
OUT = sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else os.path.join(ROOT, 'public', 'data', 'videos.json')
MORE_CHANNELS = {'DEMIC'}          # channels allowed in "more" (the owner's Shorts mode)
MORE_MAX = 5
allowed = {c['name'] for c in json.load(open(os.path.join(HERE, 'channels.json')))['channels']}
ids = {e['id'] for e in json.load(open(EXJ))}
cache = {}

def oembed(v):
    u = f'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={v}&format=json'
    for _ in range(3):
        try: return json.load(urllib.request.urlopen(u, timeout=20))
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404): return {'_status': e.code}
        except Exception: pass
    return {'_status': 'error'}

def vert(v):
    return cache[v] if v in cache else ytmeta.is_vertical(v)

def rows(fn):
    return [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, fn)) if l.strip() and not l.startswith('#')]
prim, more = rows('decisions.tsv'), rows('shorts.tsv')
allv = sorted({r[1] for r in prim} | {r[1] for r in more})
with cf.ThreadPoolExecutor(8) as p:
    oe = dict(zip(allv, p.map(oembed, allv)))
    dm = dict(zip(allv, p.map(vert, allv)))

bad = []
def entry(eid, vid, match, start, more_ok=False):
    m, d = oe[vid], dm[vid]
    if eid not in ids: bad.append((eid, 'unknown exercise id')); return None
    if match not in ('exact', 'close'): bad.append((eid, 'bad match')); return None
    if '_status' in m: bad.append((eid, f'{vid} oEmbed {m["_status"]}')); return None
    if d is None: bad.append((eid, f'{vid} could not determine orientation')); return None
    if m['author_name'] not in allowed: bad.append((eid, f'{vid} channel not allowed: {m["author_name"]}')); return None
    if more_ok and m['author_name'] not in MORE_CHANNELS: bad.append((eid, f'{vid} not allowed in more: {m["author_name"]}')); return None
    e = {'videoId': vid, 'title': m['title'], 'channel': m['author_name'], 'start': int(start), 'match': match}
    if d: e['vertical'] = True
    return e
out = {}
for r in prim:
    e = entry(r[0], r[1], r[2], r[3])
    if e: out[r[0]] = e
for r in more:
    if r[0] not in out: bad.append((r[0], 'shorts row without a primary video')); continue
    lst = out[r[0]].setdefault('more', [])
    if len(lst) >= MORE_MAX or any(x['videoId'] == r[1] for x in lst) or r[1] == out[r[0]]['videoId']: continue
    e = entry(r[0], r[1], r[2], r[3], more_ok=True)
    if e: lst.append(e)
for b in bad: print('SKIPPED', *b, file=sys.stderr)
json.dump(out, open(OUT, 'w'), indent=1, ensure_ascii=False)
nm = sum(1 for e in out.values() if e.get('more')); nv = sum(1 for e in out.values() if e.get('vertical'))
print(f'wrote {len(out)} entries ({nm} with more, {nv} vertical primaries) to {OUT}; skipped {len(bad)}')
sys.exit(1 if bad else 0)
