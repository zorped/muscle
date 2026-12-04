# Muscle - personal gym app

Tap a muscle on a body map, see good exercises with photos and form cues, build routines.

## Run
```
./run.sh              # http://<host>:8765  (python3, stdlib only)
./run.sh --port 9000
```
Background: `nohup ./run.sh >> data/server.log 2>&1 &`

Routines saved in the app are stored on the server in `data/routines.json`
(`GET/PUT /api/routines`, JSON object with a `routines` array, 1 MB max), so a routine built on a laptop shows up on the phone.

## Rebuild the data
```
git clone https://github.com/yuhonas/free-exercise-db vendor/free-exercise-db   # once
python3 tools/build_data.py        # needs Pillow with WebP; add --force-images to re-encode photos
python3 tools/validate.py          # also run at the end of build_data.py
```
Output: `public/data/exercises.json`, `public/data/muscles.json`, `public/img/ex/<id>/{0,1}.webp` (max 800px edge).
All curation (what is kept, muscle remapping, staples, cues, RP landmarks and Do's & Don'ts) lives in `tools/exdata.py` and `tools/knowledge.py`.

## Rebuild the 3D Muscle Atlas
```
~/opt/blender-4.5.16-linux-x64/blender -b --factory-startup --python lab-src/atlas/build_atlas.py -- public/atlas
```
Output: `public/atlas/atlas.bin`, `public/atlas/atlas.json` (~1.1 MB total; Z-Anatomy muscles + skeleton, CC BY-SA 4.0).

## Deploy to GitHub Pages
Push `main` to GitHub and enable **Settings → Pages → Source: GitHub Actions**. `.github/workflows/pages.yml` publishes `public/` (excluding experimental `public/lab/`) as an offline-capable PWA with automatic static-mode detection and URL-based routine sharing.

## Layout
- `server.py`, `run.sh` - static server + routines API
- `public/` - the frontend (`index.html`, `css/`, `js/`) and generated `data/` and `img/ex/`
- `tools/` - `build_data.py`, `exdata.py` (curation tables), `validate.py`
- `data/` - runtime state (`routines.json`, `server.log`)
- `vendor/free-exercise-db/` - source dataset

## Data source
Exercises and photos: [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db), public domain (Unlicense).
The muscle remapping (20 canonical muscles), staples, cues and prescriptions are curated on top of it.
