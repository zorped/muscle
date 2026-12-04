#!/usr/bin/env python3
"""Build public/data/exercises.json, public/data/muscles.json and public/img/ex/* from
vendor/free-exercise-db.  Re-runnable; image conversion is skipped for files already built
(use --force-images to redo).  Needs Pillow (with WebP) for images.

    python3 tools/build_data.py [--no-images] [--force-images]
"""
import argparse
import glob
import json
import os
import re
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import exdata as X  # noqa: E402
import knowledge as K  # noqa: E402

SRC = os.path.join(ROOT, "vendor", "free-exercise-db", "exercises")
OUT_DATA = os.path.join(ROOT, "public", "data")
OUT_IMG = os.path.join(ROOT, "public", "img", "ex")
MAX_EDGE = 800
WEBP_Q = 72

SRC_MUSCLE = {
    "chest": "chest", "triceps": "triceps", "biceps": "biceps", "forearms": "forearms", "lats": "lats",
    "traps": "traps", "calves": "calves", "glutes": "glutes", "hamstrings": "hamstrings",
    "adductors": "adductors", "abductors": "abductors", "neck": "neck", "lower back": "lower-back",
    "middle back": "mid-back", "quadriceps": "quads", "abdominals": "abs",
}
EQUIP = {"barbell": "barbell", "dumbbell": "dumbbell", "cable": "cable", "machine": "machine",
         "body only": "bodyweight", "e-z curl bar": "ez-bar", "kettlebells": "kettlebell",
         "bands": "bands", "other": "other", None: "other"}
ISO_RE = re.compile(r"Fl(y|ye|yes)\b|Crossover|Curl|Pushdown|Kickback|Calf|Wrist|Shrug|Lateral_Raise|"
                    r"Front_.*Raise|Pallof|Leg_Extension|Adduct|Abduct|Pinch|Neck", re.I)

LEVEL_ORDER = {"beginner": 0, "intermediate": 1, "expert": 2}
EQUIP_PREF = ["barbell", "dumbbell", "machine", "cable", "ez-bar", "bodyweight", "kettlebell", "bands", "other"]


# ------------------------------------------------------------------ muscle mapping
def delt_primary(i):
    if re.search(r"Rear|Reverse_Fl|Reverse_Machine|Face_Pull|Pull_Apart", i):
        return "rear-delts"
    if re.search(r"Lateral|Upright", i):
        return "side-delts"
    return "front-delts"


def map_muscles(src, i):
    prim_src = src["primaryMuscles"]
    primary = []
    for m in prim_src:
        if m == "shoulders":
            primary.append(delt_primary(i))
        else:
            primary.append(SRC_MUSCLE[m])
    p0 = primary[0]
    secondary = []
    if p0 == "front-delts":
        secondary.append("side-delts")
    for m in src["secondaryMuscles"]:
        if m == "shoulders":
            if p0 in ("chest", "triceps", "abs", "front-delts"):
                c = "front-delts"
            elif p0 in ("lats", "mid-back", "traps", "biceps", "rear-delts"):
                c = "rear-delts"
            elif p0 == "side-delts":
                c = "front-delts"
            else:
                continue  # legs/glutes: shoulder involvement is just holding the load
        else:
            c = SRC_MUSCLE[m]
        secondary.append(c)
    primary = list(dict.fromkeys(primary))[:2]
    secondary = [m for m in dict.fromkeys(secondary) if m not in primary][:5]
    return primary, secondary


# ------------------------------------------------------------------ text helpers
def clean_name(n):
    n = re.sub(r"\s+-\s+(Medium|Wide|Close|Narrow) Grip$", "", n)
    n = n.replace("Leverage ", "Machine ").replace(" Bicep ", " Biceps ").replace("Tricep ", "Triceps ")
    n = n.replace("Calf-Machine", "Calf-Machine").strip()
    return n


def prescription(rec):
    i, p0, typ, eq = rec["id"], rec["primary"][0], rec["type"], rec["equipment"]
    if re.search(r"Deadlift|Rack_Pull|Good_Morning", i) and typ == "compound" and eq == "barbell":
        return "3–4 sets × 5–8 reps"
    if p0 == "calves":
        return "3–4 sets × 10–20 reps"
    if p0 == "forearms":
        return "3 sets × 12–20 reps"
    if p0 == "neck":
        return "2–3 sets × 12–15 reps"
    if p0 in ("abs", "obliques"):
        return "3 sets × 10–15 reps" if eq in ("cable", "machine", "dumbbell", "barbell") else "3 sets × 12–20 reps"
    if p0 == "traps":
        return "3–4 sets × 8–12 reps"
    if eq == "bodyweight":
        return "3–4 sets × 6–12 reps" if re.search(r"Pull|Chin|Dip", i) else "3 sets × 8–15 reps"
    if typ == "compound":
        return "3–4 sets × 6–10 reps" if eq == "barbell" else "3 sets × 8–12 reps"
    return "3 sets × 10–15 reps"


def family_cues(i):
    for rx, cues in X.FAMILY_CUE_RULES:
        if re.search(rx, i):
            return list(cues)
    return []


def family_avoid(i):
    for rx, avoid in K.FAMILY_AVOID_RULES:
        if re.search(rx, i):
            return list(avoid)
    return []


# ------------------------------------------------------------------ image conversion
def convert_one(args):
    src, dst, force = args
    if not force and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        return 0
    from PIL import Image
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with Image.open(src) as im:
        im = im.convert("RGB")
        im.thumbnail((MAX_EDGE, MAX_EDGE), Image.LANCZOS)
        im.save(dst, "WEBP", quality=WEBP_Q, method=6)
    return 1


# ------------------------------------------------------------------ main
def select():
    allsrc = {}
    for f in sorted(glob.glob(os.path.join(SRC, "*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        allsrc[d["id"]] = d
    chosen = {}
    for i, d in allsrc.items():
        if i in X.EXCLUDE:
            continue
        if i in X.FORCE_KEEP:
            chosen[i] = d
            continue
        if d["category"] not in X.SOURCE_CATEGORIES or d["equipment"] not in X.SOURCE_EQUIPMENT:
            continue
        if X.DROP_RE.search(i):
            continue
        chosen[i] = d
    for i in X.EXTRAS:
        chosen[i] = allsrc[i]
    for i in list(chosen):
        if i in X.EXCLUDE:
            del chosen[i]
    return chosen


def build():
    chosen = select()
    staple_rank = {}
    for m, ids in X.STAPLES.items():
        for n, i in enumerate(ids):
            if i not in chosen:
                sys.exit("staple not in selection: " + i)
            if i in staple_rank:
                sys.exit("staple listed twice: " + i)
            staple_rank[i] = (m, n)

    recs = []
    for i, d in chosen.items():
        ovr = X.OVR.get(i, {})
        primary, secondary = map_muscles(d, i)
        primary = ovr.get("primary", primary)
        secondary = [m for m in ovr.get("secondary", secondary) if m not in primary]
        eq = ovr.get("equipment") or X.EXTRAS.get(i) or EQUIP[d["equipment"]]
        if "equipment" not in ovr and i not in X.EXTRAS:
            if re.search(r"Smith", i):
                eq = "machine"
            elif re.search(r"EZ|E-Z", d["name"]):
                eq = "ez-bar"
        if "type" in ovr:
            typ = ovr["type"]
        elif ISO_RE.search(i):
            typ = "isolation"
        else:
            typ = d.get("mechanic") or "compound"
        rec = {
            "id": i,
            "name": ovr.get("name") or X.NAMES.get(i) or clean_name(d["name"]),
            "primary": primary,
            "secondary": secondary,
            "emphasis": list(X.EMPH.get(i, [])),
            "equipment": eq,
            "type": typ,
            "level": d["level"],
            "staple": i in staple_rank,
            "rank": 0,
            "prescription": "",
            "cues": [],
            "avoid": [],
            "steps": ovr.get("steps") or [s.strip() for s in d["instructions"] if s.strip()],
            "images": ["img/ex/%s/%d.webp" % (i, n) for n in range(len(d["images"]))],
        }
        rec["prescription"] = ovr.get("prescription") or prescription(rec)
        if i in X.CUES:
            rec["cues"] = list(X.CUES[i])
        elif i in K.MISSING_CUES:
            rec["cues"] = list(K.MISSING_CUES[i])
        else:
            rec["cues"] = family_cues(i)
        rec["avoid"] = list(K.AVOID[i]) if i in K.AVOID else family_avoid(i)
        parent = {p[0]: m for m, ps in X.PARTS.items() for p in ps}
        for part in rec["emphasis"]:
            if parent[part] not in rec["primary"] + rec["secondary"]:
                sys.exit("%s: emphasis %s not under its primary/secondary muscles" % (i, part))
        if i in staple_rank:
            m = staple_rank[i][0]
            if rec["primary"][0] != m:
                sys.exit("staple %s listed for %s but primary[0] is %s" % (i, m, rec["primary"][0]))
            if i not in X.CUES:
                sys.exit("staple without hand-written cues: " + i)
        recs.append(rec)

    # rank within primary[0]: staples (hand order) first, then easier/compound/barbell-first
    groups = {}
    for r in recs:
        groups.setdefault(r["primary"][0], []).append(r)
    for m, lst in groups.items():
        def key(r):
            if r["staple"]:
                return (0, staple_rank[r["id"]][1], "", 0, 0, "")
            return (1, 0, "", LEVEL_ORDER[r["level"]], (r["type"] != "compound", EQUIP_PREF.index(r["equipment"])), r["name"])
        lst.sort(key=lambda r: (key(r)[0], key(r)[1], key(r)[3], key(r)[4], key(r)[5]))
        for n, r in enumerate(lst, 1):
            r["rank"] = n
    order = {m: n for n, m in enumerate(X.MUSCLES)}
    recs.sort(key=lambda r: (order[r["primary"][0]], r["rank"]))
    return recs


MUSCLE_META = [
    ("neck", "Neck", "Splenius, SCM and deep neck flexors/extensors", "shoulders", "pull", ["front", "back"],
     "Flexes, extends and rotates the head and stabilises the cervical spine. Trained with controlled resisted nods and isometric holds, never jerky loading.",
     "Start very light and stop at any pinching or tingling; thicker, stronger necks are built slowly over months."),
    ("traps", "Traps", "Trapezius", "back", "pull", ["back", "front"],
     "Elevate, retract and rotate the shoulder blades and support the neck. Shrugs hit the upper fibres; rows and face pulls hit the middle and lower.",
     "Shrug straight up and hold the top for a beat; rolling the shoulders adds nothing but wear."),
    ("front-delts", "Front Delts", "Anterior deltoid", "shoulders", "push", ["front"],
     "Raise the arm forward and drive overhead pressing. They already get a lot of work from every bench and overhead press.",
     "Most people need little direct front-delt work; prioritise an overhead press and let benching cover the rest."),
    ("side-delts", "Side Delts", "Lateral deltoid", "shoulders", "push", ["front", "back"],
     "Raise the arm out to the side and give the shoulders their width. Best trained with lateral raises and upright-style pulls.",
     "Use lighter weight than your ego wants and lead with the elbows; cables keep tension at the bottom of the rep."),
    ("rear-delts", "Rear Delts", "Posterior deltoid", "shoulders", "pull", ["back"],
     "Pull the arm back and out, balancing the pressing-heavy front of the shoulder. Trained with reverse flyes, face pulls and wide rows.",
     "Hit them with high reps and a squeeze; they respond well to frequent, lighter work."),
    ("chest", "Chest", "Pectoralis major", "chest", "push", ["front"],
     "Bring the arms across and press them forward. Presses build mass, flyes and cable work add stretch and squeeze; incline angles shift emphasis to the upper chest and decline angles to the lower.",
     "Pin your shoulder blades back and down on every press; it protects the shoulders and keeps the load on the pecs."),
    ("lats", "Lats", "Latissimus dorsi", "back", "pull", ["back"],
     "Pull the upper arm down and back, giving the back its width. Vertical pulls like pull-ups and pulldowns are the main tools.",
     "Think about driving the elbows down to your hips instead of pulling the hands to your chest."),
    ("mid-back", "Mid Back", "Rhomboids, mid and lower trapezius", "back", "pull", ["back"],
     "Pull the shoulder blades together and add thickness to the back. Trained with horizontal pulls: barbell, dumbbell, cable and machine rows.",
     "Finish every row with a deliberate shoulder-blade squeeze, and don't turn it into a hip heave."),
    ("lower-back", "Lower Back", "Erector spinae", "back", "pull", ["back"],
     "Hold the spine rigid under load and extend the torso. Trained by hinges such as deadlifts and good mornings, plus back extensions.",
     "Keep the spine neutral and add weight slowly; hinge from the hips rather than rounding or over-arching."),
    ("biceps", "Biceps", "Biceps brachii, brachialis", "arms", "pull", ["front"],
     "Bend the elbow and turn the palm up. Curls in different positions, plus every row and pull-up, build them.",
     "Vary the arm position (incline for the stretch, preacher for the squeeze) and keep the elbows still."),
    ("triceps", "Triceps", "Triceps brachii", "arms", "push", ["back"],
     "Straighten the elbow and make up about two thirds of upper-arm size. Pressing and overhead extensions train all three heads.",
     "Overhead extensions load the long head in a stretch and are worth including alongside pushdowns."),
    ("forearms", "Forearms", "Wrist flexors, extensors, brachioradialis", "arms", "pull", ["front", "back"],
     "Move the wrist and fingers and drive your grip. Heavy pulling trains them, and wrist curls and reverse curls add direct work.",
     "Two or three short sets at the end of an arm day is plenty; use slow reps through a full range."),
    ("abs", "Abs", "Rectus abdominis", "core", "core", ["front"],
     "Flex the spine and brace the trunk against extension. Trained by crunch and leg-raise patterns, planks and rollouts.",
     "Exhale and curl the ribs toward the pelvis; heavy weighted cable crunches progress better than endless reps."),
    ("obliques", "Obliques", "Internal and external obliques", "core", "core", ["front"],
     "Rotate and side-bend the trunk and resist unwanted twisting. Trained by chops, twists, side bends and anti-rotation presses.",
     "Anti-rotation work like Pallof presses and side planks builds strong, useful obliques without bending the spine."),
    ("glutes", "Glutes", "Gluteus maximus", "legs", "legs", ["back"],
     "Extend and rotate the hip and power every stand-up and sprint. Hip thrusts, bridges, hinges and deep lunges train them.",
     "Finish each rep with a hard squeeze and ribs down; don't turn glute work into low-back arching."),
    ("abductors", "Abductors", "Gluteus medius and minimus, TFL", "legs", "legs", ["back"],
     "Move the leg out to the side and keep the pelvis level when you stand on one leg. Machine abduction and banded walks train them.",
     "Use controlled reps with a pause when fully open; the band or machine should feel like it's working the outer hip, not the lower back."),
    ("adductors", "Adductors", "Adductor magnus, longus and brevis", "legs", "legs", ["front"],
     "Pull the thighs together and help extend the hip. The adductor machine isolates them and deep, wide squats train them hard.",
     "Don't skip the stretched position on squats and lunges; the adductors get a lot of work there."),
    ("quads", "Quads", "Quadriceps femoris", "legs", "legs", ["front"],
     "Extend the knee and flex the hip; the main movers in every squat, press and lunge. Compounds build the base, leg extensions finish them.",
     "Squat to a depth you can control and let the knees travel over the toes; that's what loads the quads."),
    ("hamstrings", "Hamstrings", "Biceps femoris, semitendinosus, semimembranosus", "legs", "legs", ["back"],
     "Bend the knee and extend the hip. Hip-hinge lifts train them lengthened, leg curls train them at the knee; you need both.",
     "Include a hinge (Romanian deadlift) and a curl in the same week; they train different functions."),
    ("calves", "Calves", "Gastrocnemius and soleus", "legs", "legs", ["back", "front"],
     "Point the foot and drive walking, jumping and running. Straight-knee raises hit the gastrocnemius; bent-knee raises hit the soleus.",
     "Pause at the bottom stretch and the top squeeze; bouncing off the stretch cheats the muscle."),
]
MUSCLE_ORDER = ["neck", "traps", "front-delts", "side-delts", "rear-delts", "chest", "lats", "mid-back", "lower-back",
                "biceps", "triceps", "forearms", "abs", "obliques", "glutes", "abductors", "adductors", "quads",
                "hamstrings", "calves"]


def muscles_json():
    by = {m[0]: m for m in MUSCLE_META}
    assert set(by) == set(X.MUSCLES) and len(by) == 20
    out = []
    for mid in MUSCLE_ORDER:
        id_, name, anat, region, split, view, blurb, tip = by[mid]
        k = K.MUSCLE_KNOWLEDGE[mid]
        entry = {
            "id": id_, "name": name, "anatomical": anat, "region": region, "split": split,
            "view": view, "blurb": blurb, "tip": tip,
            "attachments": k["attachments"], "action": k["action"], "antagonists": k["antagonists"],
            "stretch": k["stretch"], "landmarks": k["landmarks"], "dos": k["dos"], "donts": k["donts"],
        }
        if mid in X.PARTS:
            entry["parts"] = [{"id": p[0], "name": p[1], "anatomical": p[2], "view": p[3], "blurb": p[4]}
                              for p in X.PARTS[mid]]
        out.append(entry)
    return out


def write_json(path, items):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in items) + "\n]\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-images", action="store_true")
    ap.add_argument("--force-images", action="store_true")
    a = ap.parse_args()
    if not os.path.isdir(SRC):
        sys.exit("missing %s - clone yuhonas/free-exercise-db into vendor/" % SRC)
    recs = build()
    write_json(os.path.join(OUT_DATA, "exercises.json"), recs)
    write_json(os.path.join(OUT_DATA, "muscles.json"), muscles_json())
    print("wrote %d exercises, 20 muscles" % len(recs))

    if not a.no_images:
        jobs = []
        for r in recs:
            for n, rel in enumerate(r["images"]):
                jobs.append((os.path.join(SRC, r["id"], "%d.jpg" % n),
                             os.path.join(ROOT, "public", rel), a.force_images))
        jobs = [(os.path.normpath(s), d, f) for s, d, f in jobs]
        with ProcessPoolExecutor() as ex:
            done = sum(ex.map(convert_one, jobs, chunksize=16))
        # drop image folders for exercises no longer kept
        keep = {r["id"] for r in recs}
        if os.path.isdir(OUT_IMG):
            for d in os.listdir(OUT_IMG):
                if d not in keep:
                    shutil.rmtree(os.path.join(OUT_IMG, d))
        print("images: %d converted, %d total" % (done, len(jobs)))

    here = os.path.join(HERE, "validate.py")
    if os.path.exists(here):
        os.execv(sys.executable, [sys.executable, here])


if __name__ == "__main__":
    main()
