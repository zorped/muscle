#!/usr/bin/env python3
"""Sanity-check public/data/*.json against the frontend contract.  Exit 1 on any hard error.

Counting rules (documented because the source data is thin for a few muscles):
  total   = exercises where the muscle is primary OR secondary   (must be >= 8)
  primary = exercises where the muscle is primary[0]              (reported)
  staples = staple exercises with primary[0] == muscle            (must be >= 5, except
            ADDUCTORS/ABDUCTORS where the source dataset has too few real exercises: warning)
Ranks are contiguous 1..n within each primary[0] group.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public")
MUSCLES = ["chest", "front-delts", "side-delts", "rear-delts", "traps", "lats", "mid-back", "lower-back",
           "biceps", "triceps", "forearms", "abs", "obliques", "glutes", "quads", "hamstrings", "adductors",
           "abductors", "calves", "neck"]
EQUIP = {"barbell", "dumbbell", "cable", "machine", "bodyweight", "ez-bar", "kettlebell", "bands", "other"}
SOURCE_LIMITED = {"adductors", "abductors"}
PARTS = {"chest": ["upper-chest", "mid-chest", "lower-chest"], "biceps": ["biceps-long-head", "biceps-short-head", "brachialis"],
         "triceps": ["triceps-long-head", "triceps-lateral-head", "triceps-medial-head"],
         "forearms": ["forearm-flexors", "forearm-extensors", "brachioradialis"], "abs": ["upper-abs", "lower-abs"],
         "quads": ["rectus-femoris", "vastus-lateralis", "vastus-medialis"],
         "calves": ["gastrocnemius-medial", "gastrocnemius-lateral", "soleus"]}
PARENT = {p: m for m, ps in PARTS.items() for p in ps}
errors, warns = [], []


def err(m):
    errors.append(m)


ex = json.load(open(os.path.join(PUB, "data", "exercises.json"), encoding="utf-8"))
mu = json.load(open(os.path.join(PUB, "data", "muscles.json"), encoding="utf-8"))

if [m["id"] for m in mu].__len__() != 20 or set(m["id"] for m in mu) != set(MUSCLES):
    err("muscles.json must contain exactly the 20 canonical ids")
for m in mu:
    got = [p["id"] for p in m.get("parts", [])]
    if got != PARTS.get(m["id"], []):
        err("parts of %s must be %s, got %s" % (m["id"], PARTS.get(m["id"], []), got))
    for p in m.get("parts", []):
        for k in ("id", "name", "anatomical", "view", "blurb"):
            if not p.get(k):
                err("part %s missing %s" % (p.get("id"), k))
for m in mu:
    for k in ("id", "name", "anatomical", "region", "split", "view", "blurb", "tip",
              "attachments", "action", "stretch", "landmarks", "dos", "donts"):
        if not m.get(k):
            err("muscle %s missing %s" % (m.get("id"), k))
    if isinstance(m.get("antagonists"), list):
        for a in m["antagonists"]:
            if a not in MUSCLES:
                err("muscle %s unknown antagonist %s" % (m.get("id"), a))
    else:
        err("muscle %s missing antagonists list" % m.get("id"))
    lm = m.get("landmarks") or {}
    for k in ("sets", "freq", "reps", "sfr"):
        if not lm.get(k):
            err("muscle %s landmarks missing %s" % (m.get("id"), k))
    if len(m.get("dos") or []) < 3 or len(m.get("donts") or []) < 3:
        err("muscle %s needs >= 3 dos and >= 3 donts" % m.get("id"))
    if m["region"] not in ("chest", "shoulders", "back", "arms", "core", "legs"):
        err("bad region " + m["id"])
    if m["split"] not in ("push", "pull", "legs", "core"):
        err("bad split " + m["id"])
    if not m["view"] or any(v not in ("front", "back") for v in m["view"]):
        err("bad view " + m["id"])

ids = [e["id"] for e in ex]
if len(ids) != len(set(ids)):
    err("duplicate ids")
for e in ex:
    i = e["id"]
    if not (1 <= len(e["primary"]) <= 2):
        err(i + ": primary must have 1-2 muscles")
    for m in e["primary"] + e["secondary"]:
        if m not in MUSCLES:
            err("%s: unknown muscle %s" % (i, m))
    for part in e.get("emphasis", None) or []:
        if part not in PARENT:
            err("%s: unknown emphasis %s" % (i, part))
        elif PARENT[part] not in e["primary"] + e["secondary"]:
            err("%s: emphasis %s not under primary/secondary" % (i, part))
    if "emphasis" not in e:
        err(i + ": missing emphasis")
    if set(e["primary"]) & set(e["secondary"]):
        err(i + ": muscle both primary and secondary")
    if e["equipment"] not in EQUIP:
        err(i + ": bad equipment " + e["equipment"])
    if e["type"] not in ("compound", "isolation"):
        err(i + ": bad type")
    if e["level"] not in ("beginner", "intermediate", "expert"):
        err(i + ": bad level")
    if not e["prescription"].strip():
        err(i + ": empty prescription")
    if not e["name"].strip() or not e["steps"]:
        err(i + ": empty name or steps")
    if not (2 <= len(e["cues"]) <= 4):
        err(i + ": needs 2-4 cues")
    for c in e["cues"]:
        if len(c) > 60:
            err("%s: cue too long (%d): %s" % (i, len(c), c))
    avoid = e.get("avoid") or []
    if e["staple"] and not (2 <= len(avoid) <= 4):
        err(i + ": staple needs 2-4 avoid notes")
    if not avoid:
        warns.append(i + ": missing avoid notes")
    for a in avoid:
        if len(a) > 130:
            err("%s: avoid note too long (%d): %s" % (i, len(a), a))
    if len(e["images"]) < 2:
        warns.append(i + ": fewer than 2 images")
    for p in e["images"]:
        if not os.path.isfile(os.path.join(PUB, p)):
            err("%s: missing image %s" % (i, p))

# ranks
groups = {}
for e in ex:
    groups.setdefault(e["primary"][0], []).append(e)
for m in MUSCLES:
    g = groups.get(m, [])
    if sorted(e["rank"] for e in g) != list(range(1, len(g) + 1)):
        err("ranks not contiguous for " + m)
    # staples before non-staples
    ordered = sorted(g, key=lambda e: e["rank"])
    seen_non = False
    for e in ordered:
        if not e["staple"]:
            seen_non = True
        elif seen_non:
            err("staple ranked after non-staple in " + m + ": " + e["id"])

print("%-12s %6s %7s %7s" % ("muscle", "total", "primary", "staples"))
for m in MUSCLES:
    total = sum(1 for e in ex if m in e["primary"] or m in e["secondary"])
    prim = len(groups.get(m, []))
    st = sum(1 for e in groups.get(m, []) if e["staple"])
    print("%-12s %6d %7d %7d" % (m, total, prim, st))
    if total < 8:
        err("%s has only %d exercises" % (m, total))
    if st < 5:
        (warns if m in SOURCE_LIMITED else errors).append("%s has only %d staples" % (m, st))
    if st > 8:
        err("%s has %d staples (>8)" % (m, st))

print("\n%-20s %s" % ("part", "emphasised"))
for part, parent in PARENT.items():
    n = sum(1 for e in ex if part in e.get("emphasis", []))
    print("%-20s %d%s" % (part, n, "   <-- fewer than 3" if n < 3 else ""))
    if n < 3:
        warns.append("part %s has only %d emphasised exercises" % (part, n))

img_bytes = 0
for d, _, fs in os.walk(os.path.join(PUB, "img", "ex")):
    for f in fs:
        img_bytes += os.path.getsize(os.path.join(d, f))
print("exercises: %d   staples: %d   image payload: %.1f MB" % (len(ex), sum(e["staple"] for e in ex), img_bytes / 1e6))
for w in warns:
    print("WARN", w)
if errors:
    for m in errors:
        print("ERROR", m)
    sys.exit(1)
print("validate: OK")
