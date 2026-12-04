#!/usr/bin/env python3
"""Step 5 (@officialdemic shorts): rule-based draft of shorts.tsv (the `more` entries) from uploads/officialdemic.tsv.
Each rule = (title regex, [(exercise_id, match)]).  Titles that are about a whole workout / routine / list of exercises
are excluded; a short only gets attached to an exercise when its title is clearly about that exercise (technique tip,
common mistake, variation of it).  Implement was checked on thumbnails for the doubtful ones (rear delt fly = dumbbell,
lying triceps extension = EZ bar, chest-supported row = dumbbell, incline bench = barbell, leg-curl stance = lying curl).
Usage: shorts_rules.py > shorts.tsv   (then review by hand; max 5 per exercise, most relevant first)"""
import os, re, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
EXJ = os.environ.get('EXERCISES', os.path.join(HERE, '..', '..', 'public', 'data', 'exercises.json'))
EXCL = re.compile(r'workout|routine|stretch|mobility|at home|no gym|chair|wall |pillow|exercises for|best exercises|\bmoves\b|replace gym|forearm|download our app|3d shoulders|different muscle|one machine|which muscle|foot position|target:|pose|romanian vs|learn the difference|master these 5|\\d+x\\d+|glutes or quads|glutes vs|difference between squats|3 types', re.I)
E = lambda *a: list(a)
R = [
 (r'bench press|benching', None),  # handled below (needs negative lookups)
]
def rules():
    t = []
    def add(rx, *ids, neg=None): t.append((re.compile(rx, re.I), neg and re.compile(neg, re.I), ids))
    add(r'bench press|benching', ('Barbell_Bench_Press_-_Medium_Grip','exact'), neg=r'incline|smith|dumbbell|dips|close grip|decline')
    add(r'incline bench', ('Barbell_Incline_Bench_Press_-_Medium_Grip','exact'), neg=r'smith|dumbbell')
    add(r'smith.*incline|incline.*smith', ('Smith_Machine_Incline_Bench_Press','exact'))
    add(r'smith machine bench press', ('Smith_Machine_Bench_Press','exact'), neg=r'incline')
    add(r'dumbbell bench', ('Dumbbell_Bench_Press','exact'), neg=r'incline')
    add(r'cable (chest )?fly|cable fly|fly angle', ('Cable_Crossover','close'), ('Low_Cable_Crossover','close'))
    add(r'pec (deck|fly)', ('Butterfly','exact'))
    add(r'dumbbell fl', ('Dumbbell_Flyes','exact'))
    add(r'(?<!knee )push-?ups?', ('Pushups','exact'), neg=r'knee|pike|archer|one-arm|progression|styles|challenge|plank|jack')
    add(r'(?<!australian )pull-?ups?', ('Pullups','exact'), neg=r'australian')
    add(r'australian', ('Inverted_Row','exact'))
    add(r'pulldown', ('Wide-Grip_Lat_Pulldown','close'), neg=r'pushdown')
    add(r'cable pullover|lat pullover', ('Straight-Arm_Pulldown','close'))
    add(r'dumbbell pullover', ('Bent-Arm_Dumbbell_Pullover','exact'))
    add(r'seated cable row|cable row|best way to do seated', ('Seated_Cable_Rows','exact'), neg=r'landmine')
    add(r'barbell row|bent over row', ('Bent_Over_Barbell_Row','exact'))
    add(r'bent over row', ('Reverse_Grip_Bent-Over_Rows','close'))
    add(r'smith machine row', ('Smith_Machine_Bent_Over_Row','exact'))
    add(r'chest fly|chest flys|flyes? mistakes', ('Dumbbell_Flyes','close'), neg=r'cable|pec|machine|dumbbell fl')
    add(r'hyperextension', ('Hyperextensions_Back_Extensions','exact'))
    add(r'overhead extensions', ('Standing_Dumbbell_Triceps_Extension','close'))
    add(r'deadlift with perfect form', ('Barbell_Deadlift','exact'))
    add(r'stop rowing wrong|doing rows right|clean rows', ('Seated_Cable_Rows','close'))
    add(r't-bar', ('T-Bar_Row_with_Handle','exact'))
    add(r'landmine row', ('T-Bar_Row_with_Handle','close'))
    add(r'chest supported row', ('Dumbbell_Incline_Row','exact'), ('Incline_Bench_Pull','close'))
    add(r'dumbbell row', ('One-Arm_Dumbbell_Row','close'))
    add(r'face ?pull', ('Face_Pull','exact'))
    add(r'rear delt fly', ('Reverse_Flyes','exact'))
    add(r'lateral raise', ('Side_Lateral_Raise','exact'))
    add(r'smith.*shoulder press|smith shoulder', ('Smith_Machine_Overhead_Shoulder_Press','exact'))
    add(r'seated dumbbell shoulder press', ('Seated_Dumbbell_Press','exact'), ('Dumbbell_Shoulder_Press','exact'))
    add(r'shoulder press', ('Dumbbell_Shoulder_Press','close'), neg=r'smith|seated dumbbell|cable|machine')
    add(r'overhead press', ('Standing_Military_Press','close'))
    add(r'upright row', ('Standing_Dumbbell_Upright_Row','exact'))
    add(r'concentration curl', ('Concentration_Curls','exact'))
    add(r'preacher curl', ('Preacher_Curl','close'))
    add(r'biceps? curls?|curls wrong', ('Dumbbell_Bicep_Curl','close'), neg=r'concentration|preacher|cable|variation|different')
    add(r'cable curl', ('Standing_Biceps_Cable_Curl','close'))
    add(r'pushdown', ('Triceps_Pushdown','close'))
    add(r'skull ?crusher|lying triceps', ('EZ-Bar_Skullcrusher','exact'), ('Lying_Dumbbell_Tricep_Extension','close'))
    add(r'triceps? kickback', ('Tricep_Dumbbell_Kickback','exact'))
    add(r'cable kickback', ('One-Legged_Cable_Kickback','exact'))
    add(r'overhead cable tricep|cable triceps extension', ('Triceps_Overhead_Extension_with_Rope','close'))
    add(r'bench dips?', ('Bench_Dips','exact'))
    add(r'barbell squat|your squats|squat form|perfect squat|squatting wrong|squat stance', ('Barbell_Squat','close'), neg=r'smith|sumo|dumbbell')
    add(r'smith.*squat|smith squat', ('Smith_Machine_Squat','exact'))
    add(r'front squat', ('Front_Barbell_Squat','exact'))
    add(r'hack squat', ('Hack_Squat','close'))
    add(r'dumbbell sumo', ('Plie_Dumbbell_Squat','exact'))
    add(r'sumo squats? wrong', ('Plie_Dumbbell_Squat','close'))
    add(r'leg press', ('Leg_Press','exact'))
    add(r'leg extension', ('Leg_Extensions','exact'))
    add(r'leg curl', ('Lying_Leg_Curls','close'))
    add(r'\brdl\b|romanian', ('Romanian_Deadlift','exact'), neg=r'foot position|squat')
    add(r'right way to deadlift', ('Barbell_Deadlift','exact'))
    add(r'hip thrust|thrust tips', ('Barbell_Hip_Thrust','close'), neg=r'foot position explained')
    add(r'donkey kick', ('Glute_Kickback','exact'))
    add(r'lunge', ('Dumbbell_Lunges','exact'), neg=r'split|chair|wall')
    add(r'split squat', ('Split_Squat_with_Dumbbells','close'))
    add(r'kneeling cable crunch', ('Cable_Crunch','exact'), ('Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists','close'))
    add(r'ab roller', ('Ab_Roller','exact'))
    add(r'crunch technique', ('Crunches','exact'))
    add(r'plank', ('Plank','exact'), neg=r'jack|stand')
    return t
RULES = rules()
GOOD = re.compile(r'perfect|right way|correct|proper|how to|form|technique|done right|right\b|tutorial|best way|guide', re.I)
BAD = re.compile(r'mistake|wrong|stop|avoid|fix', re.I)
rows = {}
seen_titles = set()
for l in open(os.path.join(HERE, 'uploads', 'officialdemic.tsv')):
    p = l.rstrip('\n').split('\t')
    if len(p) < 2: continue
    vid, title = p[0], p[1]
    if EXCL.search(title): continue
    key = re.sub(r'[^a-z]', '', title.lower().replace('#shorts', ''))[:28]
    for rx, neg, ids in RULES:
        if rx.search(title) and not (neg and neg.search(title)):
            for eid, m in ids:
                if (eid, key) in seen_titles: continue   # same title re-uploaded several times: keep the first id only
                seen_titles.add((eid, key))
                score = (0 if m == 'exact' else 1, 0 if GOOD.search(title) else (1 if BAD.search(title) else 2), len(title))
                rows.setdefault(eid, []).append((score, vid, m, title))
ids = {e['id'] for e in json.load(open(EXJ))}
print('# exercise_id\tvideoId\tmatch\t(title, for humans)')
for eid, v in rows.items():
    assert eid in ids, eid
    for sc, vid, m, t in sorted(v)[:int(os.environ.get('CAP', '5'))]:
        print(f'{eid}\t{vid}\t{m}\t{t[:80]}')
