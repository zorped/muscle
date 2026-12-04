// Interactive WebGL2 3D Muscle Atlas renderer (Realism v2).
// Real Z-Anatomy muscles + skeleton + cartilage + aponeuroses, true 3D anisotropic fiber striations
// with screen-space bump relief, subsurface scattering, studio softbox reflection, ACES tonemapping,
// layer peeling, and GPU picking. Zero external dependencies.

const D2R = Math.PI / 180;

const BG_VS = `#version 300 es
out vec2 vUV;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUV = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.9999, 1.0);
}`;

const BG_FS = `#version 300 es
precision highp float;
in vec2 vUV;
uniform vec3 uBgInner, uBgOuter;
out vec4 o;
void main() {
  vec2 d = (vUV - vec2(0.5, 0.46)) * vec2(1.12, 1.0);
  float t = smoothstep(0.02, 0.96, length(d));
  o = vec4(mix(uBgInner, uBgOuter, t), 1.0);
}`;

const FLOOR_VS = `#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uVP;
out vec2 vXZ;
void main() {
  vXZ = aPos.xz;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

const FLOOR_FS = `#version 300 es
precision highp float;
in vec2 vXZ;
uniform float uShadowAlpha;
out vec4 o;
void main() {
  // Soft studio contact shadows under each foot + broad grounded shadow pool
  float lFoot = exp(-dot((vXZ - vec2(0.085, 0.015)) / vec2(0.075, 0.14), (vXZ - vec2(0.085, 0.015)) / vec2(0.075, 0.14)));
  float rFoot = exp(-dot((vXZ - vec2(-0.085, 0.015)) / vec2(0.075, 0.14), (vXZ - vec2(-0.085, 0.015)) / vec2(0.075, 0.14)));
  float broad = exp(-dot(vXZ / vec2(0.34, 0.28), vXZ / vec2(0.34, 0.28)));
  float sh = clamp(broad * 0.42 + (lFoot + rFoot) * 0.55, 0.0, 1.0) * uShadowAlpha;
  o = vec4(0.02, 0.02, 0.03, sh);
}`;

const ATLAS_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in float aAO;
layout(location=3) in vec3 aTan;
layout(location=4) in float aEnd;
layout(location=5) in float aFibU;
layout(location=6) in float aFibV;
uniform mat4 uVP;
uniform vec3 uLo, uSize;
out vec3 vW, vN, vTan;
out float vAO, vEnd, vFibU, vFibV;
void main() {
  vec3 p = uLo + aPos * uSize;
  vW = p;
  vN = normalize(aNor);
  vTan = aTan;
  vAO = aAO;
  vEnd = aEnd;
  vFibU = aFibU;
  vFibV = aFibV;
  gl_Position = uVP * vec4(p, 1.0);
}`;

const ATLAS_FS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vW, vN, vTan;
in float vAO, vEnd, vFibU, vFibV;
uniform mat4 uLightVP;
uniform sampler2DShadow uShadowMap;
uniform vec3 uEye, uL1, uL2, uL3;
uniform vec3 uColor, uTendonCol, uRimCol;
uniform float uKind;      // 0 = bone, 1 = muscle, 2 = tendon, 3 = cartilage
uniform float uGlow, uHover, uDimmed, uLightTheme, uFibScale, uHeadTone;
out vec4 o;

float sampleShadow(vec3 worldPos, vec3 N) {
  // Normal-offset bias avoids curved-surface shadow acne while preserving crisp rib/jaw contact shadows
  vec4 lp = uLightVP * vec4(worldPos + N * 0.0045 + uL1 * 0.002, 1.0);
  vec3 ndc = lp.xyz / lp.w * 0.5 + 0.5;
  if (any(lessThan(ndc, vec3(0.01))) || any(greaterThan(ndc, vec3(0.99)))) return 1.0;
  float texel = 1.0 / 1024.0;
  float s = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      s += texture(uShadowMap, vec3(ndc.xy + vec2(float(x), float(y)) * texel * 1.45, ndc.z - 0.0012));
    }
  }
  return s / 9.0;
}

// Fast seamless 3D value noise (zero UV seams, crisp at any zoom)
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z
  );
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uEye - vW);
  vec3 T = normalize(vTan - N * dot(vTan, N) + vec3(1e-5, 0.0, 0.0));

  vec3 base = uColor;
  float specStr = 0.20;
  float gloss = 36.0;
  float anisoStr = 0.0;
  float sssStr = 0.0;
  vec3 sssTint = vec3(1.0, 0.25, 0.12);
  vec3 aoTint = vec3(0.28, 0.22, 0.22);
  float bumpField = 0.0;
  float bumpScale = 0.0;

  if (uKind > 0.5 && uKind < 1.5) {
    // ---- MUSCLE: silky seamless anatomical fascicle bundles + feathered tendon tips ----
    float warp = (noise3(vW * 13.0) - 0.5) * 0.28 + (noise3(vW * 32.0 + 7.1) - 0.5) * 0.10;
    float phase = vFibU * uFibScale * 3.14159265;
    float bundle = 0.5 + 0.5 * cos(phase + warp);
    float fine = 0.5 + 0.5 * cos(phase * 2.0 + warp * 1.25 + (vFibV - 0.5) * 0.6);
    float macro = noise3(vW * 14.0 + 3.1);
    float fascicle = bundle * 0.74 + fine * 0.26;
    bumpField = fascicle;

    // Gentle fascicle shading: dark recessed seams, silky rounded muscle bellies
    float fiberShade = mix(0.84, 1.09, smoothstep(0.10, 0.90, fascicle)) * mix(0.95, 1.05, macro);
    // Thin silvery perimysium connective wisps strictly in the narrow bundle grooves
    float groove = pow(1.0 - bundle, 4.0) * (0.5 + 0.5 * macro);
    float perimysium = groove * (uGlow > 0.5 ? 0.08 : 0.16);

    // Feathered organic musculotendinous junction near origin & insertion
    float feather = (bundle - 0.5) * 0.24 + (macro - 0.5) * 0.18;
    float tendonMask = smoothstep(0.36, 0.94, vEnd + feather);
    float tendonAmt = tendonMask * (uGlow > 0.5 ? 0.26 : 0.54);

    vec3 belly = base * uHeadTone * fiberShade;
    belly = mix(belly * vec3(0.88, 0.76, 0.78), belly * vec3(1.03, 1.00, 0.98), smoothstep(0.15, 0.85, fascicle));
    belly = mix(belly, uTendonCol * 0.94, perimysium);
    base = mix(belly, uTendonCol * mix(0.94, 1.04, fine), tendonAmt);

    bumpScale = mix(0.00055, 0.00022, tendonMask);
    specStr = mix(0.22, 0.18, tendonMask);
    gloss = mix(46.0, 34.0, tendonMask);
    anisoStr = mix(0.20, 0.14, tendonMask);
    sssStr = mix(uDimmed > 0.5 ? 0.10 : 0.32, 0.06, tendonMask);
    sssTint = uGlow > 0.5 ? vec3(1.35, 0.44, 0.14) : vec3(1.18, 0.26, 0.18);
    aoTint = vec3(0.28, 0.14, 0.14);
  } else if (uKind > 1.5 && uKind < 2.5) {
    // ---- TENDON & APONEUROSIS (Achilles, IT band, Thoracolumbar fascia, Linea alba) ----
    float warp = (noise3(vW * 28.0) - 0.5) * 0.35;
    float strand = 0.5 + 0.5 * cos(vFibU * uFibScale * 3.14159265 + warp);
    bumpField = strand;
    bumpScale = 0.00028;
    base *= mix(0.92, 1.05, strand);
    specStr = 0.26;
    gloss = 48.0;
    anisoStr = 0.20;
    sssStr = 0.10;
    sssTint = vec3(1.0, 0.94, 0.86);
    aoTint = vec3(0.38, 0.36, 0.34);
  } else if (uKind > 2.5) {
    // ---- HYALINE CARTILAGE (costal cartilage & intervertebral discs) ----
    float grain = noise3(vW * 65.0);
    base *= mix(0.95, 1.04, grain);
    specStr = 0.28;
    gloss = 56.0;
    sssStr = 0.18;
    sssTint = vec3(0.84, 0.92, 0.98);
    aoTint = vec3(0.42, 0.46, 0.50);
  } else {
    // ---- CORTICAL BONE & TEETH ----
    bool isTooth = vFibU > 0.78;
    float pore1 = noise3(vW * 54.0);
    float pore2 = noise3(vW * 150.0 + 5.7);
    float mottling = pore1 * 0.65 + pore2 * 0.35;
    if (isTooth) {
      base = mix(base, vec3(0.93, 0.91, 0.86), 0.74) * mix(0.97, 1.03, pore2);
      specStr = 0.42;
      gloss = 88.0;
      aoTint = vec3(0.50, 0.46, 0.40);
    } else {
      bumpField = mottling;
      bumpScale = 0.00025;
      base *= mix(0.92, 1.06, mottling);
      specStr = 0.16;
      gloss = 32.0;
      sssStr = 0.09;
      sssTint = vec3(1.0, 0.88, 0.72);
      // Warm museum-specimen osteological crevice shadow
      aoTint = vec3(0.48, 0.41, 0.33);
    }
  }

  // Screen-space micro-bump perturbation (sparkle-free clamp at grazing angles)
  if (bumpScale > 0.0) {
    vec3 dpx = dFdx(vW), dpy = dFdy(vW);
    float dhx = dFdx(bumpField), dhy = dFdy(bumpField);
    vec3 r1 = cross(dpy, N), r2 = cross(N, dpx);
    float det = dot(dpx, r1);
    if (abs(det) > 1e-10) {
      vec3 sg = (dhx * r1 + dhy * r2) / det;
      float sl = length(sg);
      N = normalize(N - sg * min(bumpScale, 0.30 / max(sl, 1e-5)));
      T = normalize(T - N * dot(T, N) + vec3(1e-5, 0.0, 0.0));
    }
  }

  vec3 linBase = pow(max(base, vec3(0.002)), vec3(2.2));

  // Colored crevice/cavity AO so shadows have rich biological warmth instead of flat grey
  float ao = clamp(vAO, 0.0, 1.0);
  vec3 aoCol = mix(aoTint, vec3(1.0), smoothstep(0.08, 0.95, ao));

  // Studio 3-point key / cool fill / rim lighting
  float nl1 = dot(N, uL1);
  float wrap1 = max((nl1 + 0.16) / 1.16, 0.0);
  float fill = max((dot(N, uL2) + 0.28) / 1.28, 0.0);
  float back = max(dot(N, uL3) * 0.5 + 0.5, 0.0);
  float hemi = mix(0.28, 1.0, N.y * 0.5 + 0.5);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2);

  // Real-time soft PCF key-light shadow map (jaw->neck, arms->torso, ribs->spine)
  float sh = mix(0.36, 1.0, sampleShadow(vW, N));

  // Diffuse illumination (warm overhead softbox key + subtle cool side fill + bounced ambient)
  vec3 diffLight = vec3(1.04, 0.99, 0.95) * (wrap1 * 1.02 * sh * mix(0.35, 1.0, ao))
                 + vec3(0.84, 0.91, 1.02) * (fill * 0.30 * ao)
                 + vec3(0.95, 0.94, 0.96) * (hemi * 0.30 * ao);
  vec3 lit = linBase * diffLight * aoCol;

  // Biological Subsurface Scattering: warm glow across the light-to-shadow terminator
  if (sssStr > 0.0) {
    float term = exp(-pow((nl1 + 0.10) * 2.15, 2.0)) * mix(0.45, 1.0, sh);
    float wrapBack = max(0.0, dot(-N, uL1) * 0.5 + 0.5) * 0.25;
    lit += linBase * sssTint * (term + wrapBack) * sssStr * mix(0.35, 1.0, ao);
  }

  // Dual-lobe specular: moist micro-highlight + anisotropic Kajiya-Kay fascia sheen across fibers
  vec3 H1 = normalize(uL1 + V);
  float specIso = pow(max(dot(N, H1), 0.0), gloss) * specStr * max(nl1 * 0.8 + 0.2, 0.0) * sh;
  float th = dot(T, H1);
  float specAniso = pow(sqrt(max(0.0, 1.0 - th * th)), 20.0) * anisoStr * max(nl1 * 0.75 + 0.25, 0.0) * sh;
  vec3 H2 = normalize(uL2 + V);
  float specFill = pow(max(dot(N, H2), 0.0), 28.0) * specStr * 0.22;

  // Procedural studio softbox environment reflection on moist epimysium & enamel
  vec3 R = reflect(-V, N);
  float topBox = smoothstep(0.22, 0.88, R.y) * 0.16 + smoothstep(0.60, 0.96, dot(R, uL1)) * 0.20;
  float sideBox = smoothstep(0.45, 0.92, dot(R, uL2)) * 0.08;
  vec3 envRefl = (vec3(1.0, 0.97, 0.94) * topBox + vec3(0.82, 0.90, 1.0) * sideBox) * (0.18 + 0.82 * fres) * specStr;

  lit += (vec3(1.0, 0.97, 0.95) * (specIso + specAniso) + vec3(0.84, 0.91, 1.0) * specFill + envRefl) * mix(0.25, 1.0, ao);

  // Subtle rim light separating silhouette cleanly from studio backdrop
  float rimAmt = (uLightTheme > 0.5 ? 0.14 : 0.22) * back + uGlow * 0.34;
  lit += fres * rimAmt * uRimCol * mix(0.35, 1.0, ao);

  if (uGlow > 0.5) lit += linBase * 0.15;
  if (uHover > 0.5) lit *= 1.18;

  // ACES filmic tone mapping for photographic depth & zero clipped whites
  vec3 mapped = aces(lit * (uLightTheme > 0.5 ? 1.06 : 1.14));
  o = vec4(pow(mapped, vec3(1.0 / 2.2)), 1.0);
}`;

const PICK_VS = `#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uVP;
uniform vec3 uLo, uSize;
void main() {
  gl_Position = uVP * vec4(uLo + aPos * uSize, 1.0);
}`;

const PICK_FS = `#version 300 es
precision highp float;
uniform float uId;
out vec4 o;
void main() { o = vec4(uId / 255.0, 0.0, 0.0, 1.0); }`;

// ---- vector / matrix math ----
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];

function perspective(fovDeg, aspect, near, far) {
  const f = 1 / Math.tan((fovDeg * D2R) / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function ortho(l, r, b, t, n, f) {
  return new Float32Array([
    2 / (r - l), 0, 0, 0,
    0, 2 / (t - b), 0, 0,
    0, 0, -2 / (f - n), 0,
    -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1,
  ]);
}
function lookAt(eye, target) {
  const z = norm(sub(eye, target));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ]);
}
function mul4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i).name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function palette() {
  const light = document.documentElement.dataset.theme === 'light';
  return light ? {
    light: 1,
    bgInner: hex('#f2efe9'), bgOuter: hex('#dad5cb'),
    bone: hex('#d9d0be'), cartilage: hex('#c7cfd3'), tendon: hex('#ded8cc'),
    muscle: hex('#a6423d'), muscleDim: hex('#8e7c78'),
    pri: hex('#f24f16'), mid: hex('#b86448'), sec: hex('#9e725e'),
    rim: [1.0, 0.96, 0.90], rimPri: [1.0, 0.56, 0.24],
    shadowAlpha: 0.24,
  } : {
    light: 0,
    bgInner: hex('#1c212b'), bgOuter: hex('#0b0d11'),
    bone: hex('#d2c8b6'), cartilage: hex('#b1bcc2'), tendon: hex('#d4cec2'),
    muscle: hex('#9c3f3a'), muscleDim: hex('#483a3c'),
    pri: hex('#ff561a'), mid: hex('#a8583e'), sec: hex('#845748'),
    rim: [0.86, 0.92, 1.0], rimPri: [1.0, 0.50, 0.22],
    shadowAlpha: 0.52,
  };
}

let cachedAsset = null;
export function loadAtlasData() {
  if (!cachedAsset) {
    cachedAsset = Promise.all([
      fetch('atlas/atlas.json?v=4').then((r) => { if (!r.ok) throw new Error(`atlas.json HTTP ${r.status}`); return r.json(); }),
      fetch('atlas/atlas.bin?v=4').then((r) => { if (!r.ok) throw new Error(`atlas.bin HTTP ${r.status}`); return r.arrayBuffer(); }),
    ]).then(([meta, buf]) => ({ meta, buf })).catch((err) => { cachedAsset = null; throw err; });
  }
  return cachedAsset;
}

/**
 * Create an interactive 3D Muscle Atlas inside `canvas`.
 * opts: { onPick(entry | null), onHover(entry | null) }
 */
export async function createAtlas3D(canvas, opts = {}) {
  const { meta, buf } = await loadAtlasData();
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 is not available on this browser');

  const BG = compile(gl, BG_VS, BG_FS);
  const FL = compile(gl, FLOOR_VS, FLOOR_FS);
  const AT = compile(gl, ATLAS_VS, ATLAS_FS);
  const PK = compile(gl, PICK_VS, PICK_FS);
  const bgVao = gl.createVertexArray();

  // Floor contact shadow quad at y = -0.002
  const flVao = gl.createVertexArray();
  gl.bindVertexArray(flVao);
  const flVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, flVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -0.8, -0.002, -0.8, 0.8, -0.002, -0.8, 0.8, -0.002, 0.8,
    -0.8, -0.002, -0.8, 0.8, -0.002, 0.8, -0.8, -0.002, 0.8,
  ]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // Single flat VBO + IBO; each entry gets a lightweight VAO pointing into its slice
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, meta.vertexBytes), gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, meta.indexOffset, meta.indexBytes), gl.STATIC_DRAW);

  const stride = meta.vertexStride;
  const entries = meta.entries.map((e) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const base = e.vOffset * stride;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, stride, base + 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, stride, base + 6);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, stride, base + 9);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.BYTE, true, stride, base + 10);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.UNSIGNED_BYTE, true, stride, base + 13);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 1, gl.UNSIGNED_BYTE, true, stride, base + 14);
    gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 1, gl.UNSIGNED_BYTE, true, stride, base + 15);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bindVertexArray(null);
    const headTone = 0.93 + ((e.id * 37) % 15) * 0.01;
    return { ...e, vao, iByteOffset: e.iOffset * 2, headTone };
  });
  const byId = new Map(entries.map((e) => [e.id, e]));

  const lo = meta.bboxMin;
  const size = meta.bboxMax.map((v, i) => v - lo[i]);
  const figH = size[1];
  const defaultCam = { yaw: 16, pitch: 5, dist: figH * 1.92, targetY: figH * 0.50 };

  // 1024x1024 hardware-PCF directional shadow map FBO
  const SH_SZ = 1024;
  const shFB = gl.createFramebuffer();
  const shTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH_SZ, SH_SZ, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFB);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Offscreen picking FBO
  let pkW = 0, pkH = 0;
  const pkFB = gl.createFramebuffer();
  const pkTex = gl.createTexture();
  const pkDepth = gl.createRenderbuffer();
  function ensurePickFBO(w, h) {
    const tw = Math.max(1, Math.round(w * 0.5)), th = Math.max(1, Math.round(h * 0.5));
    if (tw === pkW && th === pkH) return;
    pkW = tw; pkH = th;
    gl.bindTexture(gl.TEXTURE_2D, pkTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindRenderbuffer(gl.RENDERBUFFER, pkDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, tw, th);
    gl.bindFramebuffer(gl.FRAMEBUFFER, pkFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pkTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pkDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const cam = { ...defaultCam };
  const goal = { ...defaultCam };
  const state = {
    layer: 'all',
    selectedKey: null,
    muscle: null,
    part: null,
    primary: [],
    secondary: [],
    emphasis: [],
    peeled: new Set(),
    hoverId: -1,
  };

  let raf = 0;
  let dirty = true;
  let destroyed = false;

  function highlightLevel(e) {
    if (e.kind !== 'muscle') return 0;
    if (state.selectedKey) {
      if (e.key === state.selectedKey) return 3;
      if (state.muscle && e.muscle === state.muscle && (!state.part || e.part !== state.part)) return 2;
      return 0;
    }
    if (state.muscle) {
      if (e.muscle !== state.muscle) return 0;
      if (state.part) return e.part === state.part ? 3 : 2;
      return 3;
    }
    if (state.primary.length || state.secondary.length || state.emphasis.length) {
      if (e.part && state.emphasis.includes(e.part)) return 3;
      if (e.muscle && state.primary.includes(e.muscle)) {
        const hasEmphInMuscle = state.emphasis.some((p) => entries.some((x) => x.part === p && x.muscle === e.muscle));
        return hasEmphInMuscle && e.part ? 2 : 3;
      }
      if (e.muscle && state.secondary.includes(e.muscle)) return 1;
    }
    return 0;
  }

  function hasAnyHighlight() {
    return !!(state.selectedKey || state.muscle || state.primary.length || state.secondary.length || state.emphasis.length);
  }

  function isVisible(e) {
    if (e.kind === 'bone' || e.kind === 'cartilage') return true;
    if (state.peeled.has(e.key)) return false;
    if (state.layer === 'skeleton') return highlightLevel(e) >= 2;
    if (state.layer === 'deep') return e.layer === 'deep' || highlightLevel(e) === 3;
    return true;
  }

  function cameraMatrices(aspect) {
    const cp = Math.cos(cam.pitch * D2R);
    const dir = [Math.sin(cam.yaw * D2R) * cp, Math.sin(cam.pitch * D2R), Math.cos(cam.yaw * D2R) * cp];
    const dist = cam.dist * (aspect < 0.72 ? 1.18 : 1.0);
    const target = [0, cam.targetY, 0];
    const eye = add(target, scl(dir, dist));
    const VP = mul4(perspective(34, aspect, 0.05, 16), lookAt(eye, target));
    const right = norm(cross([0, 1, 0], dir));
    const up = cross(dir, right);
    const L1 = norm(add(add(scl(right, -0.58), scl(up, 0.80)), scl(dir, 0.62)));
    const L2 = norm(add(add(scl(right, 0.90), scl(up, 0.14)), scl(dir, 0.38)));
    const L3 = norm(add(add(scl(right, 0.32), scl(up, 0.48)), scl(dir, -0.84)));
    return { VP, eye, L1, L2, L3 };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, canvas.clientWidth);
    const ch = Math.max(1, canvas.clientHeight);
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return w / h;
  }

  function drawFrame() {
    if (destroyed) return;
    const aspect = resize();
    const { VP, eye, L1, L2, L3 } = cameraMatrices(aspect);
    const pal = palette();

    // 0. Key-light directional shadow pass (real soft cast shadows across ribs, jaw, limbs)
    const shTarget = [0, figH * 0.5, 0];
    const shEye = add(shTarget, scl(L1, 2.2));
    const lightVP = mul4(ortho(-1.05, 1.05, -1.05, 1.05, 0.25, 4.4), lookAt(shEye, shTarget));
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFB);
    gl.viewport(0, 0, SH_SZ, SH_SZ);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PK.p);
    gl.uniformMatrix4fv(PK.u.uVP, false, lightVP);
    gl.uniform3fv(PK.u.uLo, lo);
    gl.uniform3fv(PK.u.uSize, size);
    for (const e of entries) {
      if (!isVisible(e)) continue;
      gl.bindVertexArray(e.vao);
      gl.drawElements(gl.TRIANGLES, e.iCount, gl.UNSIGNED_SHORT, e.iByteOffset);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);

    // 1. Studio vignette background
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(BG.p);
    gl.uniform3fv(BG.u.uBgInner, pal.bgInner);
    gl.uniform3fv(BG.u.uBgOuter, pal.bgOuter);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    // 2. Soft floor contact shadow
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(FL.p);
    gl.uniformMatrix4fv(FL.u.uVP, false, VP);
    gl.uniform1f(FL.u.uShadowAlpha, pal.shadowAlpha);
    gl.bindVertexArray(flVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // 3. 3D Anatomy meshes
    gl.useProgram(AT.p);
    gl.uniformMatrix4fv(AT.u.uVP, false, VP);
    gl.uniformMatrix4fv(AT.u.uLightVP, false, lightVP);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shTex);
    gl.uniform1i(AT.u.uShadowMap, 0);
    gl.uniform3fv(AT.u.uLo, lo);
    gl.uniform3fv(AT.u.uSize, size);
    gl.uniform3fv(AT.u.uEye, eye);
    gl.uniform3fv(AT.u.uL1, L1);
    gl.uniform3fv(AT.u.uL2, L2);
    gl.uniform3fv(AT.u.uL3, L3);
    gl.uniform3fv(AT.u.uTendonCol, pal.tendon);
    gl.uniform1f(AT.u.uLightTheme, pal.light);

    const anySel = hasAnyHighlight();
    for (const e of entries) {
      if (!isVisible(e)) continue;
      const lv = highlightLevel(e);
      let col;
      let kind = 1.0;
      let glow = 0.0;
      let dimmed = 0.0;
      let rim = pal.rim;

      if (e.kind === 'bone') {
        kind = 0.0; col = pal.bone;
      } else if (e.kind === 'cartilage') {
        kind = 3.0; col = pal.cartilage;
      } else if (e.kind === 'tendon') {
        kind = 2.0; col = pal.tendon;
      } else if (lv === 3) {
        col = pal.pri; glow = 1.0; rim = pal.rimPri;
      } else if (lv === 2) {
        col = pal.mid;
      } else if (lv === 1) {
        col = pal.sec;
      } else {
        col = anySel ? pal.muscleDim : pal.muscle;
        dimmed = anySel ? 1.0 : 0.0;
      }

      gl.uniform3fv(AT.u.uColor, col);
      gl.uniform3fv(AT.u.uRimCol, rim);
      gl.uniform1f(AT.u.uKind, kind);
      gl.uniform1f(AT.u.uGlow, glow);
      gl.uniform1f(AT.u.uDimmed, dimmed);
      gl.uniform1f(AT.u.uHover, e.id === state.hoverId && e.kind === 'muscle' ? 1.0 : 0.0);
      gl.uniform1f(AT.u.uFibScale, e.fibScale || 12.0);
      gl.uniform1f(AT.u.uHeadTone, e.headTone || 1.0);

      gl.bindVertexArray(e.vao);
      gl.drawElements(gl.TRIANGLES, e.iCount, gl.UNSIGNED_SHORT, e.iByteOffset);
    }
    gl.bindVertexArray(null);
  }

  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const aspect = resize();
    ensurePickFBO(canvas.width, canvas.height);
    const { VP } = cameraMatrices(aspect);

    gl.bindFramebuffer(gl.FRAMEBUFFER, pkFB);
    gl.viewport(0, 0, pkW, pkH);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PK.p);
    gl.uniformMatrix4fv(PK.u.uVP, false, VP);
    gl.uniform3fv(PK.u.uLo, lo);
    gl.uniform3fv(PK.u.uSize, size);
    for (const e of entries) {
      if (!isVisible(e)) continue;
      gl.uniform1f(PK.u.uId, e.id);
      gl.bindVertexArray(e.vao);
      gl.drawElements(gl.TRIANGLES, e.iCount, gl.UNSIGNED_SHORT, e.iByteOffset);
    }
    const nx = (clientX - rect.left) / rect.width;
    const ny = 1 - (clientY - rect.top) / rect.height;
    const px = Math.max(0, Math.min(pkW - 1, Math.floor(nx * pkW)));
    const py = Math.max(0, Math.min(pkH - 1, Math.floor(ny * pkH)));
    const out = new Uint8Array(4);
    gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
    const id = out[0];
    if (id === 0) return null;
    const hit = byId.get(id);
    return hit && hit.kind === 'muscle' ? hit : null;
  }

  function step() {
    raf = 0;
    if (destroyed) return;
    const dy = ((goal.yaw - cam.yaw + 540) % 360) - 180;
    const dp = goal.pitch - cam.pitch;
    const dd = goal.dist - cam.dist;
    const dt = goal.targetY - cam.targetY;
    const moving = Math.abs(dy) > 0.08 || Math.abs(dp) > 0.08 || Math.abs(dd) > 0.003 || Math.abs(dt) > 0.002;
    if (moving) {
      cam.yaw += dy * 0.18;
      cam.pitch += dp * 0.18;
      cam.dist += dd * 0.18;
      cam.targetY += dt * 0.18;
      dirty = true;
    } else if (dirty) {
      cam.yaw = goal.yaw; cam.pitch = goal.pitch; cam.dist = goal.dist; cam.targetY = goal.targetY;
    }
    if (dirty) {
      dirty = false;
      drawFrame();
    }
    if (moving) raf = requestAnimationFrame(step);
  }
  function kick() {
    dirty = true;
    if (!raf && !destroyed) raf = requestAnimationFrame(step);
  }

  // ---- pointer & multi-touch controls ----
  const pointers = new Map();
  let tapStart = null;
  let pinch = null;
  let lastHoverTs = 0;

  function onDown(e) {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (pointers.size === 1) {
      tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, shift: e.shiftKey || e.button === 2 };
      pinch = null;
    } else if (pointers.size === 2) {
      tapStart = null;
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, midY: (a.y + b.y) / 2, camDist: goal.dist, targetY: goal.targetY };
    }
  }
  function onMove(e) {
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse' && performance.now() - lastHoverTs > 45) {
        lastHoverTs = performance.now();
        const hit = pickAt(e.clientX, e.clientY);
        const hid = hit ? hit.id : -1;
        if (hid !== state.hoverId) {
          state.hoverId = hid;
          canvas.style.cursor = hit ? 'pointer' : 'grab';
          opts.onHover?.(hit);
          kick();
        }
      }
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1 && tapStart) {
      if (Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 6) tapStart.moved = true;
      if (tapStart.shift) {
        goal.targetY = Math.max(0.15, Math.min(figH - 0.1, goal.targetY + dy * goal.dist * 0.0014));
      } else {
        goal.yaw -= dx * 0.48;
        goal.pitch = Math.max(-55, Math.min(60, goal.pitch + dy * 0.36));
      }
      cam.yaw = goal.yaw; cam.pitch = goal.pitch; cam.targetY = goal.targetY;
      kick();
    } else if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const midY = (a.y + b.y) / 2;
      goal.dist = Math.max(0.55, Math.min(figH * 2.15, pinch.camDist * (pinch.dist / d)));
      goal.targetY = Math.max(0.15, Math.min(figH - 0.1, pinch.targetY + (midY - pinch.midY) * goal.dist * 0.0012));
      cam.dist = goal.dist; cam.targetY = goal.targetY;
      kick();
    }
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    if (tapStart && tapStart.id === e.pointerId && !tapStart.moved) {
      const hit = pickAt(e.clientX, e.clientY);
      opts.onPick?.(hit);
    }
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) tapStart = null;
  }
  function onWheel(e) {
    e.preventDefault();
    goal.dist = Math.max(0.55, Math.min(figH * 2.15, goal.dist * (1 + Math.sign(e.deltaY) * 0.1)));
    kick();
  }
  const onCtxMenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onCtxMenu);

  const ro = new ResizeObserver(() => kick());
  ro.observe(canvas);
  const mo = new MutationObserver(() => kick());
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function setCamera(preset) {
    if (preset === 'front') Object.assign(goal, { yaw: 0, pitch: 5, dist: defaultCam.dist, targetY: defaultCam.targetY });
    else if (preset === 'back') Object.assign(goal, { yaw: 180, pitch: 5, dist: defaultCam.dist, targetY: defaultCam.targetY });
    else if (preset === 'side') Object.assign(goal, { yaw: 88, pitch: 5, dist: defaultCam.dist, targetY: defaultCam.targetY });
    else if (preset === 'reset') Object.assign(goal, defaultCam);
    else if (preset && typeof preset === 'object') Object.assign(goal, preset);
    kick();
  }

  function focusSelection(animate = true, side = null) {
    const matched = entries.filter((e) => highlightLevel(e) === 3);
    if (!matched.length) return;
    const cy = matched.reduce((a, e) => a + e.center[1], 0) / matched.length;
    const fz = matched.reduce((a, e) => a + e.frontZ, 0) / matched.length;
    const rad = Math.max(...matched.map((e) => e.radius), 0.14);
    const keys = matched.map((e) => e.key);
    let yaw = side === 'back' ? 168 : (side === 'front' ? 16 : (fz < -0.025 ? 168 : 16));
    if (keys.some((k) => /delt-side|serratus|obliques/.test(k))) yaw = 52;
    else if (keys.some((k) => /glute-med/.test(k))) yaw = 132;
    else if (keys.some((k) => /rotator-cuff|rhomboids|teres-major|hip-rotators|soleus|gastrocnemius|erector/.test(k))) yaw = 168;
    else if (keys.some((k) => /brachialis|biceps|pec-minor|hip-flexors|vastus-intermedius|shin/.test(k))) yaw = 26;
    const next = {
      yaw,
      pitch: cy < figH * 0.35 ? 10 : 6,
      targetY: Math.max(0.2, Math.min(figH - 0.12, cy)),
      dist: Math.max(1.05, Math.min(defaultCam.dist, rad * 4.5 + 0.62)),
    };
    Object.assign(goal, next);
    if (!animate) Object.assign(cam, next);
    kick();
  }

  function setState(patch, { focus = false, instant = false, side = null } = {}) {
    Object.assign(state, patch);
    if (focus) focusSelection(!instant, side);
    kick();
  }

  function peel(key) {
    if (!key) return;
    state.peeled.add(key);
    if (state.selectedKey === key) state.selectedKey = null;
    kick();
  }
  function restorePeeled() {
    state.peeled.clear();
    kick();
  }

  kick();

  return {
    entries,
    byId,
    state,
    setState,
    setCamera,
    focusSelection,
    peel,
    restorePeeled,
    renderNow() { Object.assign(cam, goal); drawFrame(); },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onCtxMenu);
    },
  };
}
