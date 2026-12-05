# Third-party material in the frontend

## Body-map geometry — `public/js/body-data.js`

Adapted from **react-native-body-highlighter** v3.2.0 (male front/back body part paths and the body
outline from `SvgMaleWrapper`), https://github.com/HichamELBSI/react-native-body-highlighter

Changes made for this app (generator: `tests/bodymap/gen_body.py`, inputs in `tests/bodymap/src/`):
pieces re-mapped to the app's 20 muscles and their sub-parts; the chest split into clavicular /
sternal / lower heads with seams fanning from the humeral insertion, the deltoid into front/side/rear
heads, the trapezius into upper traps vs. mid-back, the back neck strap into neck vs. upper traps, the
biceps into long/short heads plus brachialis, and the triceps long head's distal end into the medial
head — all with curved clip regions; upper-back pieces split into lats vs. infraspinatus/teres
(mid-back); lateral gluteal piece → abductors (gluteus medius); lateral lower-back pieces →
obliques; lateral posterior-thigh strip → vastus lateralis and thin medial strip → adductors
(gracilis); a tensor fasciae latae shape authored for the front-view abductors; paths otherwise
kept verbatim.

```
MIT License

Copyright (c) 2022 ELABBASSI Hicham

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Everything else in `public/index.html`, `public/css/`, `public/js/` and `public/img/icon.svg` was
written for this project. Exercise data and photos (`public/data/`, `public/img/ex/`) are documented
separately by the data side of the project.

## Interactive 3D Muscle Atlas — `public/atlas/`

3D muscular and skeletal meshes (`public/atlas/atlas.glb`, `public/atlas/atlas.json`) are decimated
and repackaged from **Z-Anatomy** (https://www.z-anatomy.com/), licensed under **CC BY-SA 4.0**,
derived from **BodyParts3D**, © The Database Center for Life Science (DBCLS).
Build script: `lab-src/atlas/build_glb.py`.

## 3D Renderer — `public/js/vendor/three-bundle.js`

Bundles a minimal subset of **Three.js** r187 (`three`, `OrbitControls`, `GLTFLoader`, `RoomEnvironment`),
https://threejs.org/, licensed under the **MIT License** (see `public/js/vendor/THREE_LICENSE`).
