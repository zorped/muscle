"""Generate public/js/body-data.js (the body-map geometry) from react-native-body-highlighter data.

    python3 tests/bodymap/gen_body.py            # from the project root

Inputs (tests/bodymap/src/):
  raw.json      bodyFront/bodyBack arrays from react-native-body-highlighter v3.2.0 (MIT, (c) 2022
                ELABBASSI Hicham, see LICENSE-react-native-body-highlighter), dumped to JSON
  outline.json  front/back body outline paths from that package's SvgMaleWrapper
  bbox.json     per-piece bounding boxes, computed in Chromium by bbox.mjs (used to classify pieces
                by position instead of relying on the package's left/right index order)

Output format (ES module): VIEWS[view] = { viewBox, outline, clips: [d], parts: [[muscle, part, d, [clipIdx]]] }
  muscle = one of the 20 top-level ids, or null for non-muscle anatomy (head, hands, knees, ...)
  part   = sub-region id (e.g. "upper-chest") or null; "@hair" marks the hair shape
  clips  = indices into `clips`; several clips on one piece intersect (nested clip-path groups)

Splits that the source art does not have (chest heads, delt heads, upper/mid traps, biceps heads,
brachialis, triceps long/medial) are made with clip regions bounded by quadratic curves, so the seams
follow fibre direction instead of straight cuts.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(HERE, "src")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "public", "js", "body-data.js")

raw = json.load(open(os.path.join(SRC, "raw.json")))
outline = json.load(open(os.path.join(SRC, "outline.json")))
bbox = json.load(open(os.path.join(SRC, "bbox.json")))

MIRROR = {"front": 728.0, "back": 2166.9}  # x' = M - x mirrors left<->right in each view
CENTER = {v: m / 2 for v, m in MIRROR.items()}
GAP = 1.5  # half-width of a seam, in viewBox units (the art's own gaps are ~4-6)

clips = {"front": [], "back": []}
parts = {"front": [], "back": []}


def r(v):
    return round(v, 1)


def curve_region(p0, p1, p2, toward, gap=GAP, far=420):
    """Closed path covering the side of quadratic curve p0-p1-p2 that contains point `toward`.
    The curve is shifted by `gap` toward that side so neighbouring regions leave a thin seam."""
    dx, dy = p2[0] - p0[0], p2[1] - p0[1]
    L = math.hypot(dx, dy)
    n = (-dy / L, dx / L)
    if (toward[0] - p0[0]) * n[0] + (toward[1] - p0[1]) * n[1] < 0:
        n = (-n[0], -n[1])
    a, b, c = [(x + n[0] * gap, y + n[1] * gap) for x, y in (p0, p1, p2)]
    # extend the end tangents a bit so the region fully spans the muscle, then sweep to the far side
    e0 = (a[0] - dx / L * 40, a[1] - dy / L * 40)
    e2 = (c[0] + dx / L * 40, c[1] + dy / L * 40)
    f2 = (e2[0] + n[0] * far, e2[1] + n[1] * far)
    f0 = (e0[0] + n[0] * far, e0[1] + n[1] * far)
    pts = lambda p: f"{r(p[0])} {r(p[1])}"
    return f"M{pts(e0)}L{pts(a)}Q{pts(b)} {pts(c)}L{pts(e2)}L{pts(f2)}L{pts(f0)}Z"


def mirror_pt(view, p):
    return (MIRROR[view] - p[0], p[1])


def clip(view, p0, p1, p2, toward, side):
    """Register a clip region; `side` is 'L' (geometry as given, image-left piece) or 'R' (mirrored)."""
    if side == "R":
        p0, p1, p2, toward = (mirror_pt(view, p) for p in (p0, p1, p2, toward))
    clips[view].append(curve_region(p0, p1, p2, toward))
    return len(clips[view]) - 1


def add(view, muscle, part, d, clip_ids=()):
    parts[view].append([muscle, part, d, list(clip_ids)])


def side_of(view, box):
    cx = box[0] + box[2] / 2
    return "L" if cx < CENTER[view] else "R"


def lateral(view, box):
    """Distance of the piece's centre from the body midline (bigger = more lateral)."""
    return abs(box[0] + box[2] / 2 - CENTER[view])


def pieces(view, slug):
    out = []
    for p in raw[view]:
        if p["slug"] != slug:
            continue
        for k, ds in p["path"].items():
            for i, d in enumerate(ds):
                out.append((d, bbox[view]["parts"][f"{slug}.{k}{i}"]))
    return out


NEUTRAL = ["knees", "tibialis", "hands", "ankles", "feet", "head"]

# ============================== FRONT ==============================
V = "front"
for s in NEUTRAL:
    for d, _ in pieces(V, s):
        add(V, None, None, d)
for d, _ in pieces(V, "hair"):
    add(V, None, "@hair", d)

# Chest: three heads. Both seams start at the humeral insertion (the pec's upper-lateral corner by the
# armpit, ~(254,338)) and fan out medially: clavicular fibres up toward the clavicle, sternal fibres across
# to the sternum, lower/abdominal fibres sweeping down. Upper = clavicular, mid = sternal, lower = the
# lower sternocostal/abdominal crescent (which also takes the lateral edge below the insertion).
CH_A = ((257, 333), (305, 329), (368, 364))   # clavicular | sternal
CH_B = ((257, 333), (284, 414), (368, 410))   # sternal | lower
for d, box in pieces(V, "chest"):
    sd = side_of(V, box)
    add(V, "chest", "upper-chest", d, [clip(V, *CH_A, (310, 300), sd)])
    add(V, "chest", "mid-chest", d, [clip(V, *CH_A, (330, 390), sd), clip(V, *CH_B, (330, 360), sd)])
    add(V, "chest", "lower-chest", d, [clip(V, *CH_B, (300, 440), sd)])

# Deltoid (front view): anterior head medial, lateral head as the outer cap; curved seam.
DF = ((241, 294), (225, 345), (227, 406))
for d, box in pieces(V, "deltoids"):
    sd = side_of(V, box)
    add(V, "side-delts", None, d, [clip(V, *DF, (190, 350), sd)])
    add(V, "front-delts", None, d, [clip(V, *DF, (270, 350), sd)])

for d, _ in pieces(V, "trapezius"):
    add(V, "traps", None, d)
for d, _ in pieces(V, "neck"):
    add(V, "neck", None, d)
for d, _ in pieces(V, "obliques"):
    add(V, "obliques", None, d)
for d, _ in pieces(V, "adductors"):
    add(V, "adductors", None, d)

# Abs: the top two segments on each side are "upper abs", the rest "lower abs".
for sd in ("L", "R"):
    ps = sorted([p for p in pieces(V, "abs") if side_of(V, p[1]) == sd], key=lambda p: p[1][1])
    for i, (d, _) in enumerate(ps):
        add(V, "abs", "upper-abs" if i < 2 else "lower-abs", d)

# Biceps (front): long head lateral, short head medial; brachialis peeks out below-lateral.
BI_MID = ((219, 398), (207, 450), (192, 502))
BI_BRA = ((168, 452), (189, 468), (204, 506))
for d, box in pieces(V, "biceps"):
    sd = side_of(V, box)
    add(V, "biceps", "biceps-long-head", d, [clip(V, *BI_MID, (180, 440), sd), clip(V, *BI_BRA, (205, 440), sd)])
    add(V, "biceps", "biceps-short-head", d, [clip(V, *BI_MID, (225, 450), sd), clip(V, *BI_BRA, (215, 460), sd)])
    add(V, "biceps", "brachialis", d, [clip(V, *BI_BRA, (172, 500), sd)])

# Triceps strip on the inner arm (front view): long head above, medial head toward the elbow.
TR_F = ((203, 446), (223, 456), (247, 470))
for d, box in pieces(V, "triceps"):
    sd = side_of(V, box)
    add(V, "triceps", "triceps-long-head", d, [clip(V, *TR_F, (240, 400), sd)])
    add(V, "triceps", "triceps-medial-head", d, [clip(V, *TR_F, (208, 505), sd)])

# Forearm (front, palms forward): the big lateral piece is brachioradialis, the rest are flexors.
for sd in ("L", "R"):
    ps = sorted([p for p in pieces(V, "forearm") if side_of(V, p[1]) == sd], key=lambda p: -lateral(V, p[1]))
    for i, (d, _) in enumerate(ps):
        add(V, "forearms", "brachioradialis" if i == 0 else "forearm-flexors", d)

# Quads: widest = rectus femoris, lateral strip = vastus lateralis, inner teardrop = vastus medialis.
for d, box in pieces(V, "quadriceps"):
    w = box[2]
    add(V, "quads", "rectus-femoris" if w > 55 else ("vastus-lateralis" if w > 30 else "vastus-medialis"), d)

# Calves (front): the medial strip is the gastrocnemius' medial head, the lateral strip the soleus.
for sd in ("L", "R"):
    ps = sorted([p for p in pieces(V, "calves") if side_of(V, p[1]) == sd], key=lambda p: lateral(V, p[1]))
    for i, (d, _) in enumerate(ps):
        add(V, "calves", "gastrocnemius-medial" if i == 0 else "soleus", d)

# Authored: tensor fasciae latae (hip abductor) in the gap between oblique, sartorius and vastus lateralis.
TFL = [(265, 628), (272, 636), (271, 648), (262, 666), (250, 688), (249, 668), (253, 650), (258, 636)]


def tfl_path(pts):
    a, b, c, d_, e, f, g, h = pts
    return f"M{a[0]} {a[1]}Q{b[0]} {b[1]} {c[0]} {c[1]}Q{d_[0]} {d_[1]} {e[0]} {e[1]}Q{f[0]} {f[1]} {g[0]} {g[1]}Q{h[0]} {h[1]} {a[0]} {a[1]}Z"


add(V, "abductors", None, tfl_path(TFL))
add(V, "abductors", None, tfl_path([(r(MIRROR[V] - x), y) for x, y in TFL]))

# ============================== BACK ==============================
V = "back"
for s in NEUTRAL:
    for d, _ in pieces(V, s):
        add(V, None, None, d)
for d, _ in pieces(V, "hair"):
    add(V, None, "@hair", d)

# Skull-to-shoulder strap: upper part = neck extensors, lower flare = upper traps (curved seam).
NK = ((1035, 258), (1062, 266), (1090, 262))
for d, box in pieces(V, "neck"):
    sd = side_of(V, box)
    add(V, "neck", None, d, [clip(V, *NK, (1060, 230), sd)])
    add(V, "traps", None, d, [clip(V, *NK, (1060, 290), sd)])

# Trapezius: upper fibres above a seam that follows the scapular spine down to the midline; below = mid-back.
TP = ((994, 333), (1045, 345), (1092, 383))
for d, box in pieces(V, "trapezius"):
    sd = side_of(V, box)
    add(V, "traps", None, d, [clip(V, *TP, (1040, 300), sd)])
    add(V, "mid-back", None, d, [clip(V, *TP, (1040, 430), sd)])

# Deltoid (back view): posterior head medial, lateral head as the outer cap; curved seam.
DB = ((949, 297), (928, 342), (920, 414))
for d, box in pieces(V, "deltoids"):
    sd = side_of(V, box)
    add(V, "side-delts", None, d, [clip(V, *DB, (900, 350), sd)])
    add(V, "rear-delts", None, d, [clip(V, *DB, (975, 340), sd)])

for d, box in pieces(V, "upper-back"):
    add(V, "lats" if box[3] > 150 else "mid-back", None, d)
for d, box in pieces(V, "lower-back"):
    add(V, "lower-back" if box[3] > 90 else "obliques", None, d)
for d, box in pieces(V, "gluteal"):
    add(V, "abductors" if box[3] < 60 else "glutes", None, d)
for d, _ in pieces(V, "adductors"):
    add(V, "adductors", None, d)
for d, box in pieces(V, "hamstring"):
    if box[1] > 850:
        add(V, "adductors", None, d)             # gracilis
    elif box[2] < 20:
        add(V, "quads", "vastus-lateralis", d)   # lateral thigh strip seen from behind
    else:
        add(V, "hamstrings", None, d)

# Triceps (back): upper-lateral piece = lateral head; the long medial piece = long head, its distal end
# = medial head; the thin outermost strip near the elbow = brachialis.
TR_B = ((910, 489), (936, 503), (968, 492))
for d, box in pieces(V, "triceps"):
    sd = side_of(V, box)
    if box[2] < 25:
        add(V, "biceps", "brachialis", d)
    elif box[1] < 400:
        add(V, "triceps", "triceps-lateral-head", d)
    else:
        add(V, "triceps", "triceps-long-head", d, [clip(V, *TR_B, (940, 440), sd)])
        add(V, "triceps", "triceps-medial-head", d, [clip(V, *TR_B, (935, 535), sd)])

# Forearm (back): outermost = brachioradialis, innermost = flexor carpi ulnaris (flexors), rest extensors.
for sd in ("L", "R"):
    ps = sorted([p for p in pieces(V, "forearm") if side_of(V, p[1]) == sd], key=lambda p: -lateral(V, p[1]))
    for i, (d, box) in enumerate(ps):
        part = "brachioradialis" if i == 0 else ("forearm-flexors" if i == len(ps) - 1 else "forearm-extensors")
        add(V, "forearms", part, d)

# Calves (back): inner upper head = medial gastrocnemius, outer upper head = lateral gastrocnemius; lower strips = soleus.
for sd in ("L", "R"):
    upper = sorted([p for p in pieces(V, "calves") if side_of(V, p[1]) == sd and p[1][1] <= 1100], key=lambda p: lateral(V, p[1]))
    for i, (d, _) in enumerate(upper):
        add(V, "calves", "gastrocnemius-medial" if i == 0 else "gastrocnemius-lateral", d)
    for d, box in pieces(V, "calves"):
        if side_of(V, box) == sd and box[1] > 1100:
            add(V, "calves", "soleus", d)


def vb(view):
    ox = 0 if view == "front" else 719.6
    return f"{r(40 + ox)} 86 650 1276"


for v in parts:
    ms = sorted({p[0] for p in parts[v] if p[0]})
    ps = sorted({p[1] for p in parts[v] if p[1] and not p[1].startswith("@")})
    print(f"{v}: {len(parts[v])} pieces, {len(clips[v])} clips; muscles={ms}; parts={ps}", file=sys.stderr)

HDR = """// Body-map geometry for the Muscle app. GENERATED by tests/bodymap/gen_body.py — do not hand-edit.
//
// Source: react-native-body-highlighter v3.2.0 (male front/back assets and body outline)
//   https://github.com/HichamELBSI/react-native-body-highlighter
//   MIT License, Copyright (c) 2022 ELABBASSI Hicham. See public/THIRD_PARTY.md.
// Changes: pieces re-mapped to this app's 20 muscles and their sub-parts; the chest split into
//   clavicular / sternal / lower heads, deltoid into front/side/rear heads, trapezius into upper traps
//   vs mid-back, back neck strap into neck vs upper traps, biceps into long/short heads + brachialis,
//   and the triceps long head's distal end into the medial head, all with curved clip regions;
//   a tensor fasciae latae shape authored for the front-view abductors.
//
// VIEWS[view] = { viewBox, outline, clips: [d], parts: [[muscle|null, part|null, d, [clipIdx]]] }
"""
data = {v: {"viewBox": vb(v), "outline": outline[v], "clips": clips[v], "parts": parts[v]} for v in ("front", "back")}
with open(OUT, "w") as f:
    f.write(HDR)
    f.write("export const VIEWS = " + json.dumps(data, separators=(",", ":")).replace("],[", "],\n[") + ";\n")
print("wrote", OUT, file=sys.stderr)
