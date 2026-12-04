#!/usr/bin/env python3
"""Step 3: for exercises not yet in decisions.tsv, search YouTube (yt-dlp ytsearch, metadata only) for
'<exercise> <channel-name>' and print only results whose oEmbed author is in channels.json.
Usage: search_gaps.py > gaps.txt ; then add chosen ids to decisions.tsv by hand."""
import json, os, subprocess, urllib.request, concurrent.futures as cf
HERE = os.path.dirname(os.path.abspath(__file__))
EXJ = os.environ.get('EXERCISES', os.path.join(HERE, '..', '..', 'public', 'data', 'exercises.json'))
ex = {e['id']: e for e in json.load(open(EXJ))}
allowed = {c['name'] for c in json.load(open(os.path.join(HERE, 'channels.json')))['channels']}
done = {l.split('\t')[0] for l in open(os.path.join(HERE, 'decisions.tsv')) if not l.startswith('#')}
SUF = ['Bodybuilding.com','Renaissance Periodization','NASM','PureGym','OPEX Exercise Library','Catalyst Athletics Exercise Library','Functional Bodybuilding','ACE Fitness']
def search(a):
    i, s = a
    r = subprocess.run(['yt-dlp','--flat-playlist','--print','%(id)s|%(duration)s|%(title)s',f"ytsearch6:{ex[i]['name']} {s}"], capture_output=True, text=True)
    return i, [l.split('|', 2) for l in r.stdout.strip().split('\n') if l.count('|') >= 2]
def author(v):
    try: return v, json.load(urllib.request.urlopen(f'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={v}&format=json', timeout=20))['author_name']
    except Exception: return v, None
res = {}
with cf.ThreadPoolExecutor(10) as p:
    for i, rows in p.map(search, [(i, s) for i in ex if i not in done for s in SUF]):
        for r in rows: res.setdefault(i, {})[r[0]] = r
ids = {v for d in res.values() for v in d}
with cf.ThreadPoolExecutor(16) as p: auth = dict(p.map(author, ids))
for i, d in res.items():
    print('##', i, '|', ex[i]['name'])
    for v, r in d.items():
        if auth.get(v) in allowed: print('  ', v, auth[v], r[1], r[2][:80])
