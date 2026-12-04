# Exercise demo videos (tools/videos)

`public/data/videos.json` maps an exercise id -> one embeddable YouTube demo
(`videoId, title, channel, start, match`, plus `vertical: true` when the video is portrait, plus optional `more`). `match` is `exact` (this exercise) or `close`
(same movement, different implement/grip/variant). Exercises with no acceptable video are left out;
the UI falls back to a search link. `title`/`channel` always come from YouTube oEmbed, never typed by hand.

## How the mapping was built
1. `fetch_uploads.sh` lists every upload (id, title, duration; metadata only, nothing downloaded) of the
   handle-based channels (RP, Jeff Nippard, Squat University, Jeremy Ethier, Alan Thrall, Muscle & Strength,
   ACE, Bodybuilding.com) with yt-dlp.
2. `candidates.py` shows the best fuzzy title matches per exercise. A human then picked the video for each
   exercise and wrote it to `decisions.tsv` (`exercise_id, videoId, match, start`). Every staple was reviewed
   by hand; so was every fuzzy match. Preference: Renaissance Periodization's ~10-15 s single-exercise demos,
   then other short technique demos, then demo libraries. Long programme/"mistakes" videos were not used,
   so `start` is 0 everywhere.
3. `search_gaps.py` searched YouTube for the leftovers (`<exercise> <channel>`), keeping only results whose
   oEmbed author is in `channels.json`; picks were again added to `decisions.tsv` by hand.
4. `build_videos.py` turns `decisions.tsv` into `videos.json`, checking each id with oEmbed (exists,
   embeddable, channel in `channels.json`). It exits non-zero if any row is rejected.

All of this needs internet and yt-dlp, so run it from a machine that has them (the Ubuntu box has none), e.g.
`EXERCISES=exercises.json python3 build_videos.py --out videos.json`, then copy `videos.json` to `public/data/`.

## Re-validating later
`python3 validate.py --videos videos.json --exercises exercises.json` (from any machine with internet) re-checks
shape, ids, allowed channels and, via oEmbed, that every video still exists, still allows embedding and still has
the recorded title/channel. Exit code 1 on any failure. Videos get deleted/privated over time: when one fails,
fix its row in `decisions.tsv` (or delete the row) and rebuild.

## Channels
`channels.json` is the allow-list (with tiers and reasons). A video from any other channel is rejected by
the build and validate scripts. Remove a channel there, delete its rows from `decisions.tsv`, rebuild.

## Shorts mode (`more`) and `vertical`
The owner named the DEMIC channel (@officialdemic) as the source for a second, "Shorts" mode on the exercise page.
* What the channel is (looked at via yt-dlp metadata only, nothing watched): ~2,700 uploads, of which only ~800 have a distinct
  title (the same short is re-uploaded many times). The useful part is a batch of vertical, emoji-titled, 3D-animated-mannequin
  technique shorts ("Perfect your X", "Stop doing X wrong"). Older uploads are unrelated (motivational quotes, "lose belly fat"
  clips) and are ignored; so are whole-workout, routine, chair/wall/pillow, "difference between" and "N exercises" shorts.
  It is not a named coach and the technique cannot be vouched for from titles alone.
* `uploads/officialdemic.tsv` (made by `fetch_uploads.sh`-style `yt-dlp --flat-playlist`) is the raw list.
  `shorts_rules.py` drafts `shorts.tsv` (`exercise_id, videoId, match, start, title-for-humans`) with title rules that only attach a
  short when it is clearly about that exercise (how-to, common mistake, a variation of it). `shorts.tsv` is the source of truth
  (hand-reviewed, a few rows added by hand): file order = most relevant first, at most 5 per exercise.
  `build_videos.py` turns it into `"more": [{videoId,title,channel,start:0,match,vertical:true}]`, dropping repeats and the primary.
* DEMIC is allowed in `more` and, only where no real-person demo exists, as a primary (decisions.tsv rows). Exact primaries,
  and all Renaissance Periodization ones, are never replaced by it. One RP row (`One_Arm_Lat_Pulldown`) was swapped because that
  video is members-only (oEmbed says it exists, but it cannot be played): `yt-dlp` reports "Join this channel".
* `vertical`: from real stream dimensions (height > width) reported by yt-dlp, cached in `dims.tsv` (`ytmeta.py`).
  The portrait-thumbnail fallback is only used if yt-dlp is missing. `validate.py` re-reads the dimensions live.
* Staples with no acceptable video anywhere: Barbell Reverse Wrist Curl, Finger Curl, Standing Leg Curl, Seated One-Leg Dumbbell
  Calf Raise and the five neck exercises (the channel has no demo of them; its forearm/neck shorts are lists or routines).
* `validate.py` also checks every `more` item (oEmbed exists/embeddable/title/channel; DEMIC only; 1-5 items; ids unique within an
  exercise and different from the primary; `vertical` matches real dimensions) and that every key is a real exercise id.
  With yt-dlp installed it also flags members-only/private videos that oEmbed still reports as existing.
