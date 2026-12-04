"""Is a YouTube video portrait?  Metadata only (nothing is downloaded).
1. tools/videos/dims.tsv (id, width, height) is a cache of real stream dimensions reported by yt-dlp (`--skip-download`).
2. If an id is not cached and yt-dlp is installed (YTDLP env var, PATH, or ./venv/bin), it is asked and the result cached.
3. Last resort only when yt-dlp is unavailable: YouTube's portrait thumbnail asset i.ytimg.com/vi/<id>/oar2.jpg (exists only
   for portrait videos).  This is less reliable (it missed 3 of 178 portrait shorts in testing), so build_videos.py prefers 1-2.
is_vertical(v, live=False) -> True/False/None.  live=True ignores the cache (validate.py uses it)."""
import os, shutil, struct, subprocess, threading, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'dims.tsv')
_lock = threading.Lock()
_dims = {}
if os.path.exists(CACHE):
    for l in open(CACHE):
        p = l.split()
        if len(p) == 3 and p[1].isdigit() and p[2].isdigit(): _dims[p[0]] = (int(p[1]), int(p[2]))

def _ytdlp():
    for c in (os.environ.get('YTDLP'), shutil.which('yt-dlp'), os.path.join(HERE, 'venv', 'bin', 'yt-dlp')):
        if c and os.path.exists(c): return c

def real_dims(v):
    y = _ytdlp()
    if not y: return None
    for _ in range(2):
        r = subprocess.run([y, '--skip-download', '--no-warnings', '--print', '%(width)s %(height)s',
                            'https://www.youtube.com/watch?v=' + v], capture_output=True, text=True)
        p = (r.stdout.strip().split('\n') or [''])[-1].split()
        if len(p) == 2 and p[0].isdigit() and p[1].isdigit(): return int(p[0]), int(p[1])
    return None

def _thumb_size(b):
    i = 2
    while i < len(b):
        if b[i] != 0xFF: i += 1; continue
        if b[i+1] in (0xC0, 0xC1, 0xC2): h, w = struct.unpack('>HH', b[i+5:i+9]); return w, h
        i += 2 + struct.unpack('>H', b[i+2:i+4])[0]

def thumb_vertical(v):
    for _ in range(3):
        try:
            w, h = _thumb_size(urllib.request.urlopen(f'https://i.ytimg.com/vi/{v}/oar2.jpg', timeout=20).read())
            return h > w
        except urllib.error.HTTPError as e:
            if e.code == 404: return False
        except Exception: pass
    return None

def is_vertical(v, live=False):
    if not live and v in _dims: w, h = _dims[v]; return h > w
    d = real_dims(v)
    if d:
        with _lock:
            if v not in _dims:
                _dims[v] = d
                open(CACHE, 'a').write(f'{v}\t{d[0]}\t{d[1]}\n')
        return d[1] > d[0]
    return thumb_vertical(v)
