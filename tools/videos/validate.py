#!/usr/bin/env python3
"""Re-check public/data/videos.json against YouTube (needs internet; run from the Mac, e.g.
   scp ubuntu:/home/krishna/scratch/Muscle/public/data/videos.json . && python3 validate.py --videos videos.json --exercises exercises.json).
Checks per entry (primary and each `more` item): shape/types, 11-char videoId, start>=0, match in {exact,close}, channel in
channels.json, optional `vertical` is a boolean; via oEmbed the video still exists, allows embedding and still has the recorded
title/channel; that `vertical` still equals the video's real orientation (real stream dimensions via yt-dlp, see ytmeta.py).
`more`: list of at most 5, only from the Shorts channel, no repeats, never the primary itself.
Exit code 1 if anything fails."""
import json, os, re, sys, urllib.request, urllib.error, concurrent.futures as cf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ytmeta
ROOT = os.path.join(HERE, '..', '..')
def arg(n, d): return sys.argv[sys.argv.index(n)+1] if n in sys.argv else d
VID = arg('--videos', os.path.join(ROOT, 'public', 'data', 'videos.json'))
EXJ = arg('--exercises', os.path.join(ROOT, 'public', 'data', 'exercises.json'))
MORE_CHANNELS = {'DEMIC'}; MORE_MAX = 5
V = json.load(open(VID)); ids = {e['id'] for e in json.load(open(EXJ))}
allowed = {c['name'] for c in json.load(open(os.path.join(HERE, 'channels.json')))['channels']}
BASE = {'videoId', 'title', 'channel', 'start', 'match'}
def oembed(v):
    u = f'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={v}&format=json'
    for _ in range(3):
        try: return json.load(urllib.request.urlopen(u, timeout=20))
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404): return {'_status': e.code}
        except Exception: pass
    return {'_status': 'error'}
def check_video(e, allowed_channels, extra_keys):
    p = []
    keys = set(e) - {'vertical'} - extra_keys
    if keys != BASE: p.append(f'keys {sorted(e)}')
    if not re.fullmatch(r'[A-Za-z0-9_-]{11}', str(e.get('videoId', ''))): p.append('bad videoId')
    if not isinstance(e.get('start'), int) or isinstance(e.get('start'), bool) or e['start'] < 0: p.append('bad start')
    if e.get('match') not in ('exact', 'close'): p.append('bad match')
    if 'vertical' in e and not isinstance(e['vertical'], bool): p.append('vertical not boolean')
    if e.get('channel') not in allowed: p.append(f'channel not in channels.json: {e.get("channel")}')
    elif e.get('channel') not in allowed_channels: p.append(f'channel not allowed here: {e.get("channel")}')
    m = oembed(e.get('videoId', ''))
    if '_status' in m: p.append(f'oEmbed {m["_status"]} (missing / embedding disabled)')
    else:
        if m['title'] != e.get('title'): p.append(f'title changed: {m["title"]!r}')
        if m['author_name'] != e.get('channel'): p.append(f'channel changed: {m["author_name"]!r}')
    if not p:
        if ytmeta._ytdlp() and not ytmeta.real_dims(e['videoId']): p.append('yt-dlp cannot read it (members-only / private / removed?)'); return p
        d = ytmeta.is_vertical(e["videoId"], live=True)
        if d is None: p.append('could not determine orientation')
        elif d != bool(e.get('vertical', False)): p.append(f'vertical flag wrong: video is {"portrait" if d else "landscape"}')
    return p
def check(item):
    k, e = item; p = []
    if k not in ids: p.append('not an exercise id')
    p += check_video(e, allowed, {'more'})
    mo = e.get('more')
    if mo is not None:
        if not isinstance(mo, list) or not 1 <= len(mo) <= MORE_MAX: p.append('more must be a list of 1..5')
        else:
            seen = {e.get('videoId')}
            for i, s in enumerate(mo):
                if not isinstance(s, dict): p.append(f'more[{i}] not an object'); continue
                if s.get('videoId') in seen: p.append(f'more[{i}] repeats a video')
                seen.add(s.get('videoId'))
                p += [f'more[{i}]: {x}' for x in check_video(s, MORE_CHANNELS, set())]
    return k, p
errs = []
with cf.ThreadPoolExecutor(8) as ex_:
    for k, p in ex_.map(check, V.items()):
        if p: errs.append((k, p)); print('FAIL', k, '; '.join(p))
nm = sum(1 for e in V.values() if e.get('more')); nv = sum(1 for e in V.values() if e.get('vertical'))
print(f'{len(V)} entries checked ({nm} with more, {nv} vertical primaries), {len(errs)} failing')
sys.exit(1 if errs else 0)
