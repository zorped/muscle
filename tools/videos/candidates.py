#!/usr/bin/env python3
"""Step 2: print, per exercise, the best title matches from the fetched uploads (fuzzy token overlap).
Usage: candidates.py START END   (index range into exercises.json)   -- a human then writes decisions.tsv."""
import json, re, glob, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
EXJ = os.environ.get('EXERCISES', os.path.join(HERE, '..', '..', 'public', 'data', 'exercises.json'))
SYN = {'flyes':'fly','flye':'fly','flies':'fly','curls':'curl','raises':'raise','rows':'row','pulldowns':'pulldown','skullcrushers':'skullcrusher','extensions':'extension','squats':'squat','lunges':'lunge','shrugs':'shrug','dips':'dip','crunches':'crunch','twists':'twist','facepull':'face','deadlifts':'deadlift','presses':'press','calves':'calf','kickbacks':'kickback','military':'press','bicep':'biceps','tricep':'triceps','ez-bar':'ez','leverage':'machine','legs':'leg','laterals':'lateral','abs':'ab','steps':'step','glutes':'glute'}
STOP = set('the a with and of to on for exercise bodybuilding.com how do your you tips tip better targeting muscle series growth most maximum technique guide form proper workout my at'.split())
def toks(s):
    s = re.sub(r'\s[-|]\s*[A-Za-z /&]+Exercises?\b.*', '', s); s = re.sub(r'\|.*', '', s); s = s.lower()
    s = re.sub(r'(push|pull|sit|step|chin)[ -]?ups?\b', lambda m: m.group(1)+'up', s)
    s = re.sub(r'stiff[ -]leg(ged)?', 'stifflegged', s); s = s.replace('-', ' ')
    out = set()
    for w in re.findall(r"[a-z0-9']+", s):
        w = SYN.get(w, w)
        if w in STOP or not w: continue
        if w.endswith('s') and len(w) > 3 and w not in ('press','biceps','triceps','glute'): w = w[:-1]
        out.add(w)
    return out
pool = []
for f in glob.glob(os.path.join(HERE, 'uploads', '*.tsv')):
    for l in open(f):
        p = l.rstrip('\n').split('\t')
        try: d = int(float(p[2]))
        except Exception: continue
        if 8 <= d <= 1000: pool.append((p[0], p[1], d, os.path.basename(f)[:-4]))
ex = json.load(open(EXJ))
a, b = int(sys.argv[1]), int(sys.argv[2])
for e in ex[a:b]:
    n = toks(e['name']); c = []
    for vid, t, d, ch in pool:
        tt = toks(t); i = len(n & tt)
        if tt and i >= max(1, min(2, len(n))): c.append((i/len(n)*.6 + i/len(tt)*.4, vid, t, d, ch))
    c.sort(key=lambda x: -x[0])
    print(f"## {e['id']} | {e['name']} | {e['equipment']} | staple={e['staple']}")
    for sc, vid, t, d, ch in c[:5]: print(f"   {sc:.2f} {vid} {ch} {d}s  {t[:90]}")
