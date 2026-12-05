// Clinical 3D Muscle Atlas renderer (Three.js PBR + Z-Anatomy GLB + OrbitControls).
// Zero external CDN dependencies — uses locally vendored Three.js r187 subset.
import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  HemisphereLight,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NoColorSpace,
  OrbitControls,
  PCFSoftShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  RoomEnvironment,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  GLTFLoader,
} from './vendor/three-bundle.js';

// ---------- Procedural tileable anatomical micro-textures (subtle, organic, ZERO zebra stripes) ----------
function hash2(ix, iy, seed) {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileableNoise(u, v, px, py, seed) {
  const x = u * px;
  const y = v * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % px) + px) % px;
  const ix1 = (ix0 + 1) % px;
  const iy0 = ((y0 % py) + py) % py;
  const iy1 = (iy0 + 1) % py;
  const a = hash2(ix0, iy0, seed);
  const b = hash2(ix1, iy0, seed);
  const c = hash2(ix0, iy1, seed);
  const d = hash2(ix1, iy1, seed);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}

function makeCanvasTex(size, drawFn, { srgb = false, repeat = [1, 1], maxAniso = 4 } = {}) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  drawFn(img.data, size);
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(c);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function buildHeightMaps(size, heightFn) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      h[y * size + x] = heightFn(x / size, v);
    }
  }
  return h;
}

function normalFromHeight(h, size, strength, maxAniso) {
  return makeCanvasTex(size, (data, s) => {
    for (let y = 0; y < s; y++) {
      const ym = (y - 1 + s) % s;
      const yp = (y + 1) % s;
      for (let x = 0; x < s; x++) {
        const xm = (x - 1 + s) % s;
        const xp = (x + 1) % s;
        const dx = (h[y * s + xp] - h[y * s + xm]) * strength;
        const dy = (h[yp * s + x] - h[ym * s + x]) * strength;
        const inv = 1 / Math.hypot(dx, dy, 1);
        const idx = (y * s + x) * 4;
        data[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
  }, { srgb: false, maxAniso });
}

function createAnatomicalTextures(maxAniso) {
  const S = 384;

  // 1. Muscle fascicles: fine longitudinal organic bundles along V (u = across fibers, v = along fibers)
  // Restrained albedo modulation (~10%) + silky normal ridges = authentic Complete Anatomy look!
  const muscleH = buildHeightMaps(S, (u, v) => {
    const warp = (tileableNoise(u, v, 6, 3, 11) - 0.5) * 0.038;
    const uw = u + warp;
    const bundle = tileableNoise(uw, v, 16, 3, 1) * 0.48
      + tileableNoise(uw, v, 34, 5, 2) * 0.32
      + tileableNoise(uw, v, 72, 10, 3) * 0.20;
    const macro = tileableNoise(u, v, 4, 2, 7);
    return bundle * 0.84 + macro * 0.16;
  });

  const muscleNormal = normalFromHeight(muscleH, S, 2.75, maxAniso);
  const muscleAlbedo = makeCanvasTex(S, (data, s) => {
    for (let i = 0; i < s * s; i++) {
      const h = muscleH[i];
      // Subtle organic fascicle shading (0.86 .. 1.00) + delicate silvery perimysium glints
      const base = 0.86 + h * 0.14;
      const perimysium = Math.max(0, (h - 0.74) / 0.26) * 0.06;
      const r = Math.min(1, base + perimysium * 0.85);
      const g = Math.min(1, base * 0.98 + perimysium * 1.05);
      const b = Math.min(1, base * 0.975 + perimysium * 1.12);
      data[i * 4] = Math.round(r * 255);
      data[i * 4 + 1] = Math.round(g * 255);
      data[i * 4 + 2] = Math.round(b * 255);
      data[i * 4 + 3] = 255;
    }
  }, { srgb: true, maxAniso });

  const muscleRoughness = makeCanvasTex(S, (data, s) => {
    for (let i = 0; i < s * s; i++) {
      const val = Math.round((0.56 - muscleH[i] * 0.16) * 255);
      data[i * 4] = val;
      data[i * 4 + 1] = val;
      data[i * 4 + 2] = val;
      data[i * 4 + 3] = 255;
    }
  }, { srgb: false, maxAniso });

  // 2. Tendon: fine tightly packed longitudinal collagen fibers
  const tendonH = buildHeightMaps(256, (u, v) => (
    tileableNoise(u, v, 32, 3, 21) * 0.56
    + tileableNoise(u, v, 68, 6, 22) * 0.30
    + tileableNoise(u, v, 8, 2, 23) * 0.14
  ));
  const tendonNormal = normalFromHeight(tendonH, 256, 1.55, maxAniso);

  // 3. Bone: subtle matte osteological micro-grain
  const boneH = buildHeightMaps(128, (u, v) => (
    tileableNoise(u, v, 10, 10, 31) * 0.55
    + tileableNoise(u, v, 24, 24, 32) * 0.30
    + tileableNoise(u, v, 48, 48, 33) * 0.15
  ));
  const boneNormal = normalFromHeight(boneH, 128, 0.70, maxAniso);

  // 4. Soft studio floor contact glow disc
  const floorTex = makeCanvasTex(256, (data, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const dx = (x / s - 0.5) * 2;
        const dy = (y / s - 0.5) * 2;
        const r = Math.hypot(dx, dy);
        const a = Math.max(0, 1 - r) ** 2.2;
        const idx = (y * s + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(a * 255);
      }
    }
  }, { srgb: false, maxAniso: 1 });

  return {
    muscleNormal,
    muscleAlbedo,
    muscleRoughness,
    tendonNormal,
    boneNormal,
    floorTex,
    dispose() {
      muscleNormal.dispose();
      muscleAlbedo.dispose();
      muscleRoughness.dispose();
      tendonNormal.dispose();
      boneNormal.dispose();
      floorTex.dispose();
    },
  };
}

// ---------- Clinical PBR Palette with Smooth Feathered Myotendinous Shader ----------
function createMaterials(tex) {
  // Patch MeshPhysicalMaterial to decode GLB COLOR_0 channels on muscle meshes:
  //   vColor.r = perceptual dual-scale crevice AO (converted to rich linear cavity darkening)
  //   vColor.g = Laplacian-smoothed real Z-Anatomy Tendon weight (0 = belly, 1 = collagen tendon)
  //   vColor.b = subtle per-muscle-head tone separation
  // Result: silky feathered myotendinous junctions & crisp six-pack tendinous intersections that
  // stay pearly ivory even when the fleshy muscle belly highlights coral-vermilion!
  const mkMuscle = (opts, tendonHex = 0xd2c9ba) => {
    const tendonCol = new Color(tendonHex);
    const mat = new MeshPhysicalMaterial({
      vertexColors: true,
      map: tex.muscleAlbedo,
      normalMap: tex.muscleNormal,
      normalScale: new Vector2(0.54, 0.54),
      roughnessMap: tex.muscleRoughness,
      roughness: 1.0,
      metalness: 0.0,
      clearcoat: 0.26,
      clearcoatRoughness: 0.42,
      sheen: 0.34,
      sheenRoughness: 0.62,
      sheenColor: new Color(0xcf786e),
      side: FrontSide,
      ...opts,
    });
    mat.customProgramCacheKey = () => 'muscle-myotendinous-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTendonCol = { value: tendonCol };
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform vec3 uTendonCol;
           float vMyoTend = 0.0;`,
        )
        .replace(
          '#include <color_fragment>',
          `#ifdef USE_COLOR
             float myoAo = pow(clamp(vColor.r, 0.0, 1.0), 1.65);
             vMyoTend = smoothstep(0.18, 0.78, vColor.g);
             float headTone = mix(0.90, 1.06, clamp((vColor.b - 0.90) / 0.10, 0.0, 1.0));
             // Deepen crimson saturation slightly inside inter-muscle AO crevices
             vec3 bellyAo = vec3(
               mix(0.24, 1.04, myoAo),
               mix(0.16, 1.00, myoAo),
               mix(0.16, 0.99, myoAo)
             );
             vec3 bellyRgb = diffuseColor.rgb * bellyAo * headTone;
             vec3 tendRgb = uTendonCol * mix(0.32, 1.02, myoAo);
             diffuseColor.rgb = mix(bellyRgb, tendRgb, vMyoTend);
           #endif`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           totalEmissiveRadiance *= (1.0 - vMyoTend * 0.90);`,
        );
    };
    return mat;
  };

  const mats = {
    // Rich clinical anatomical burgundy-crimson (Complete Anatomy / Visible Body look)
    muscleDefault: mkMuscle({
      color: new Color(0x842321),
      envMapIntensity: 0.62,
    }, 0xd4cbbd),

    // Clean muted rose-slate when backgrounded (sculpted & legible, never pastel or muddy brown!)
    muscleDimDark: mkMuscle({
      color: new Color(0x5e4143),
      clearcoat: 0.10,
      clearcoatRoughness: 0.62,
      sheen: 0.14,
      sheenColor: new Color(0x876a6c),
      envMapIntensity: 0.36,
    }, 0x9c958a),
    muscleDimLight: mkMuscle({
      color: new Color(0x876869),
      clearcoat: 0.10,
      clearcoatRoughness: 0.62,
      sheen: 0.16,
      sheenColor: new Color(0xb09696),
      envMapIntensity: 0.44,
    }, 0xb5aea3),

    // Selected muscle / Exercise Biased part: vivid sculpted coral-vermilion (NOT pale peach!)
    muscleFocus: mkMuscle({
      color: new Color(0xeb3c14),
      emissive: new Color(0x5c1102),
      emissiveIntensity: 0.34,
      clearcoat: 0.38,
      clearcoatRoughness: 0.32,
      sheen: 0.46,
      sheenColor: new Color(0xffa680),
      envMapIntensity: 0.80,
    }, 0xe8e1d5),

    // Exercise Primary (when a specific sub-part is Biased): warm terracotta-coral clearly secondary to Biased head
    musclePrimary: mkMuscle({
      color: new Color(0xc25e36),
      emissive: new Color(0x240902),
      emissiveIntensity: 0.12,
      clearcoat: 0.24,
      clearcoatRoughness: 0.44,
      sheen: 0.30,
      sheenColor: new Color(0xffbe9e),
      envMapIntensity: 0.66,
    }, 0xdad3c7),

    // Exercise Secondary (synergists): warm clinical golden-amber
    muscleSecondary: mkMuscle({
      color: new Color(0xc4821c),
      emissive: new Color(0x2b1702),
      emissiveIntensity: 0.15,
      clearcoat: 0.26,
      clearcoatRoughness: 0.42,
      sheen: 0.32,
      sheenColor: new Color(0xffd27d),
      envMapIntensity: 0.68,
    }, 0xdad3c6),

    // Subtle luminous hover lift
    muscleHover: mkMuscle({
      color: new Color(0xb5342b),
      emissive: new Color(0x360b05),
      emissiveIntensity: 0.22,
      clearcoat: 0.32,
      clearcoatRoughness: 0.36,
      sheen: 0.40,
      sheenColor: new Color(0xffa496),
      envMapIntensity: 0.74,
    }, 0xe2dbd0),
    muscleFocusHover: mkMuscle({
      color: new Color(0xea4c22),
      emissive: new Color(0x5c1303),
      emissiveIntensity: 0.34,
      clearcoat: 0.40,
      clearcoatRoughness: 0.30,
      sheen: 0.48,
      sheenColor: new Color(0xffb896),
      envMapIntensity: 0.84,
    }, 0xede6da),

    // Standalone Tendons & Aponeuroses (Achilles, IT band, Linea alba, Thoracolumbar fascia)
    tendonDefault: new MeshPhysicalMaterial({
      color: new Color(0xd2c9ba),
      vertexColors: true,
      normalMap: tex.tendonNormal,
      normalScale: new Vector2(0.32, 0.32),
      roughness: 0.46,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.48,
      sheen: 0.32,
      sheenRoughness: 0.60,
      sheenColor: new Color(0xebe6dc),
      envMapIntensity: 0.58,
      side: DoubleSide,
    }),
    tendonActive: new MeshPhysicalMaterial({
      color: new Color(0xe8dfd0),
      emissive: new Color(0x301809),
      emissiveIntensity: 0.18,
      vertexColors: true,
      normalMap: tex.tendonNormal,
      normalScale: new Vector2(0.34, 0.34),
      roughness: 0.40,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.40,
      sheen: 0.40,
      sheenRoughness: 0.54,
      sheenColor: new Color(0xfff5e6),
      envMapIntensity: 0.72,
      side: DoubleSide,
    }),
    tendonDimDark: new MeshPhysicalMaterial({
      color: new Color(0x9a9389),
      vertexColors: true,
      normalMap: tex.tendonNormal,
      normalScale: new Vector2(0.24, 0.24),
      roughness: 0.58,
      metalness: 0.0,
      clearcoat: 0.06,
      sheen: 0.12,
      envMapIntensity: 0.35,
      side: DoubleSide,
    }),
    tendonDimLight: new MeshPhysicalMaterial({
      color: new Color(0xb5aea3),
      vertexColors: true,
      normalMap: tex.tendonNormal,
      normalScale: new Vector2(0.24, 0.24),
      roughness: 0.58,
      metalness: 0.0,
      clearcoat: 0.06,
      sheen: 0.12,
      envMapIntensity: 0.42,
      side: DoubleSide,
    }),

    // Cortical bone — warm matte osteology specimen ivory (never chalky blown-out white!)
    bone: new MeshPhysicalMaterial({
      color: new Color(0xc7bca6),
      vertexColors: true,
      normalMap: tex.boneNormal,
      normalScale: new Vector2(0.20, 0.20),
      roughness: 0.64,
      metalness: 0.0,
      clearcoat: 0.05,
      clearcoatRoughness: 0.68,
      sheen: 0.16,
      sheenRoughness: 0.80,
      sheenColor: new Color(0xe8dfce),
      envMapIntensity: 0.45,
      side: FrontSide,
    }),
    // Enamel teeth
    teeth: new MeshPhysicalMaterial({
      color: new Color(0xe4dfd3),
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.72,
      side: FrontSide,
    }),
    // Hyaline costal cartilage & intervertebral discs — clearly distinct cool pearly blue-grey!
    cartilage: new MeshPhysicalMaterial({
      color: new Color(0x99aeb9),
      vertexColors: true,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.20,
      clearcoatRoughness: 0.40,
      sheen: 0.24,
      sheenRoughness: 0.62,
      sheenColor: new Color(0xcfdde6),
      envMapIntensity: 0.58,
      side: FrontSide,
    }),
  };

  return {
    mats,
    dispose() {
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}

// ---------- Main Three.js Atlas Controller ----------
export async function createAtlas3D(canvas, { onPick, onHover } = {}) {
  const [meta, gltf] = await Promise.all([
    fetch('atlas/atlas.json').then((r) => {
      if (!r.ok) throw new Error(`atlas.json HTTP ${r.status}`);
      return r.json();
    }),
    new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load('atlas/atlas.glb', resolve, undefined, (err) => reject(err || new Error('Failed to load atlas.glb')));
    }),
  ]);

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new Scene();

  // Studio IBL via RoomEnvironment (restrained intensity so shadows & form stay deeply sculpted!)
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.04);
  envScene.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.40;

  // Sculptural 3-point clinical studio lighting (strong 3/4 key + gentle cool fill + crisp rim)
  const hemi = new HemisphereLight(0xf2f5fb, 0x1e222b, 0.30);
  scene.add(hemi);

  const keyLight = new DirectionalLight(0xfff7ee, 1.50);
  keyLight.position.set(2.05, 2.45, 1.95);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 7.5;
  keyLight.shadow.camera.left = -1.05;
  keyLight.shadow.camera.right = 1.05;
  keyLight.shadow.camera.top = 1.25;
  keyLight.shadow.camera.bottom = -1.05;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.008;
  keyLight.target.position.set(0, 0.90, 0);
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new DirectionalLight(0xcfe0ff, 0.48);
  fillLight.position.set(-2.25, 1.45, 1.20);
  scene.add(fillLight);

  const rimLight = new DirectionalLight(0xffe4cc, 0.92);
  rimLight.position.set(0.30, 2.15, -2.55);
  scene.add(rimLight);

  const lowBounce = new DirectionalLight(0xc8d0de, 0.22);
  lowBounce.position.set(0.0, -1.6, 1.2);
  scene.add(lowBounce);

  // Build textures & clinical PBR materials
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
  const textures = createAnatomicalTextures(maxAniso);
  const { mats, dispose: disposeMaterials } = createMaterials(textures);

  // Subtle floor shadow catcher + grounding studio disc
  const floorShadow = new Mesh(
    new PlaneGeometry(3.2, 3.2),
    new ShadowMaterial({ opacity: 0.26 }),
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = 0.001;
  floorShadow.receiveShadow = true;
  scene.add(floorShadow);

  const floorGlowMat = new MeshBasicMaterial({
    map: textures.floorTex,
    color: new Color(0x283042),
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const floorGlow = new Mesh(new CircleGeometry(0.62, 48), floorGlowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = 0.0005;
  scene.add(floorGlow);

  // Index entries & wire meshes from GLB
  const entries = meta.entries;
  const entryByKey = new Map(entries.map((e) => [e.key, e]));
  const allMeshes = [];
  const pickMeshes = [];

  const atlasRoot = gltf.scene;
  atlasRoot.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
    const ud = obj.userData || {};
    const key = ud.key;
    const side = ud.side || 'M';
    const matKind = ud.matKind || 'muscle';
    const entry = entryByKey.get(key) || null;

    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.userData = { key, side, matKind, layer: ud.layer || entry?.layer || 'superficial', entry };

    if (matKind === 'bone') obj.material = mats.bone;
    else if (matKind === 'teeth') obj.material = mats.teeth;
    else if (matKind === 'cartilage') obj.material = mats.cartilage;
    else if (matKind === 'tendon') obj.material = mats.tendonDefault;
    else obj.material = mats.muscleDefault;

    allMeshes.push(obj);
    if (entry && (entry.kind === 'muscle' || entry.kind === 'tendon')) {
      pickMeshes.push(obj);
    }
  });
  scene.add(atlasRoot);

  // Compute exact world figure bounds
  atlasRoot.updateMatrixWorld(true);
  const figBox = new Box3().setFromObject(atlasRoot);
  const figCenter = figBox.getCenter(new Vector3());
  const figHeight = Math.max(1.2, figBox.max.y - figBox.min.y);

  // Camera + OrbitControls
  const camera = new PerspectiveCamera(35, 1, 0.04, 24);
  const defaultTarget = new Vector3(0, figCenter.y + 0.02, 0);
  const defaultPos = new Vector3(0.32, figCenter.y + 0.14, 2.55);
  camera.position.copy(defaultPos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(defaultTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.rotateSpeed = 0.85;
  controls.zoomSpeed = 0.95;
  controls.panSpeed = 0.85;
  controls.minDistance = 0.36;
  controls.maxDistance = 3.85;
  controls.maxPolarAngle = Math.PI * 0.96;
  controls.minPolarAngle = 0.08;
  controls.update();

  // State
  const state = {
    layer: 'all',        // 'all' | 'split' | 'deep' | 'skeleton'
    selectedKey: null,
    muscle: null,
    part: null,
    exercise: null,      // { id, name, primary: [], secondary: [], emphasis: [] } | null
    hoverKey: null,
    peeled: new Set(),
  };

  let isLight = document.documentElement.dataset.theme === 'light';
  let anim = null;
  let needsRender = true;
  let rafId = 0;
  let inFrame = false;
  let disposed = false;

  function applyTheme() {
    isLight = document.documentElement.dataset.theme === 'light';
    scene.environmentIntensity = isLight ? 0.50 : 0.40;
    hemi.intensity = isLight ? 0.40 : 0.30;
    hemi.groundColor.setHex(isLight ? 0x8e96a6 : 0x1e222b);
    floorShadow.material.opacity = isLight ? 0.18 : 0.30;
    floorGlowMat.color.setHex(isLight ? 0x8a91a0 : 0x2c364a);
    floorGlowMat.opacity = isLight ? 0.14 : 0.26;
    renderer.toneMappingExposure = isLight ? 0.94 : 0.98;
    syncVisuals();
  }

  function isPeeled(key, side) {
    return state.peeled.has(key) || state.peeled.has(`${key}:${side}`);
  }

  function tierForEntry(entry) {
    if (!entry || entry.kind === 'bone' || entry.kind === 'cartilage') return 'none';

    if (state.exercise) {
      const ex = state.exercise;
      const hasEmph = Array.isArray(ex.emphasis) && ex.emphasis.length > 0;
      if (hasEmph && entry.part && ex.emphasis.includes(entry.part)) return 'emphasis';
      if (entry.muscle && ex.primary?.includes(entry.muscle)) return hasEmph ? 'primary' : 'emphasis';
      if (entry.muscle && ex.secondary?.includes(entry.muscle)) return 'secondary';
      return 'none';
    }

    // Selecting an individual 3D muscle or specific sub-part isolates ONLY that head/part
    // (so Gastroc medial/lateral/Soleus or Upper chest don't also light up siblings underneath).
    if (state.selectedKey) {
      return entry.key === state.selectedKey ? 'emphasis' : 'none';
    }
    if (state.part) {
      return entry.part === state.part ? 'emphasis' : 'none';
    }
    if (state.muscle && entry.muscle === state.muscle) return 'emphasis';
    return 'none';
  }

  function hasAnyHighlight() {
    return !!(state.exercise || state.selectedKey || state.muscle || state.part);
  }

  function isMeshVisible(mesh) {
    const { key, side, layer, entry } = mesh.userData;
    if (!entry) return true;
    if (entry.kind === 'bone' || entry.kind === 'cartilage') return true;
    if (isPeeled(key, side)) return false;

    const tier = tierForEntry(entry);

    if (state.layer === 'skeleton') {
      return tier !== 'none';
    }
    if (state.layer === 'deep') {
      return layer !== 'superficial';
    }
    if (state.layer === 'split') {
      if (side === 'R' && layer === 'superficial') return false;
      return true;
    }
    return true;
  }

  function syncVisuals() {
    const anySel = hasAnyHighlight();
    const dimMuscle = isLight ? mats.muscleDimLight : mats.muscleDimDark;
    const dimTendon = isLight ? mats.tendonDimLight : mats.tendonDimDark;
    let visChanged = false;

    for (const mesh of allMeshes) {
      const vis = isMeshVisible(mesh);
      if (mesh.visible !== vis) {
        mesh.visible = vis;
        visChanged = true;
      }
      if (!vis) continue;

      const { key, matKind, entry } = mesh.userData;
      if (matKind === 'bone') { mesh.material = mats.bone; continue; }
      if (matKind === 'teeth') { mesh.material = mats.teeth; continue; }
      if (matKind === 'cartilage') { mesh.material = mats.cartilage; continue; }

      const tier = tierForEntry(entry);
      const isHover = state.hoverKey === key;

      if (matKind === 'tendon') {
        if (tier !== 'none' || isHover) mesh.material = mats.tendonActive;
        else if (anySel) mesh.material = dimTendon;
        else mesh.material = mats.tendonDefault;
        continue;
      }

      if (tier === 'emphasis') {
        mesh.material = isHover ? mats.muscleFocusHover : mats.muscleFocus;
      } else if (tier === 'primary') {
        mesh.material = isHover ? mats.muscleFocusHover : mats.musclePrimary;
      } else if (tier === 'secondary') {
        mesh.material = isHover ? mats.muscleFocusHover : mats.muscleSecondary;
      } else if (isHover) {
        mesh.material = mats.muscleHover;
      } else if (anySel) {
        mesh.material = dimMuscle;
      } else {
        mesh.material = mats.muscleDefault;
      }
    }
    if (visChanged) renderer.shadowMap.needsUpdate = true;
    poke();
  }

  function startCamAnim(pos, target, dur = 420) {
    anim = {
      t0: performance.now(),
      dur,
      p0: camera.position.clone(),
      p1: pos.clone(),
      g0: controls.target.clone(),
      g1: target.clone(),
    };
    poke();
  }

  function focusHighlighted({ side = null, keys = null } = {}) {
    const box = new Box3();
    let count = 0;
    let avgFrontZ = 0;

    for (const mesh of allMeshes) {
      if (!mesh.visible) continue;
      const { key, entry } = mesh.userData;
      const match = keys ? keys.includes(key) : (tierForEntry(entry) !== 'none');
      if (!match) continue;
      box.expandByObject(mesh);
      avgFrontZ += entry?.frontZ || 0;
      count++;
    }
    if (!count || box.isEmpty()) return;

    const c = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const rad = Math.max(0.14, size.length() * 0.5);

    const viewSide = side || ((avgFrontZ / count) < -0.015 ? 'back' : 'front');
    let az = 0.24;
    if (viewSide === 'back') az = Math.PI - 0.24;
    else if (viewSide === 'side') az = Math.PI * 0.48;

    const dist = MathUtils.clamp(rad * 3.1 + 0.52, 0.72, 2.35);
    const el = 0.10;
    const target = new Vector3(c.x * 0.35, MathUtils.clamp(c.y, 0.22, figHeight - 0.14), c.z * 0.25);
    const pos = new Vector3(
      target.x + Math.sin(az) * Math.cos(el) * dist,
      target.y + Math.sin(el) * dist + 0.04,
      target.z + Math.cos(az) * Math.cos(el) * dist,
    );
    startCamAnim(pos, target, 460);
  }

  function setCamera(preset) {
    const t = defaultTarget.clone();
    if (preset === 'front') startCamAnim(new Vector3(0.0, t.y + 0.06, 2.52), t);
    else if (preset === 'back') startCamAnim(new Vector3(0.0, t.y + 0.06, -2.52), t);
    else if (preset === 'side') startCamAnim(new Vector3(2.45, t.y + 0.06, 0.45), t);
    else if (preset === 'reset') startCamAnim(defaultPos.clone(), t);
  }

  function zoomBy(factor) {
    anim = null;
    const offset = camera.position.clone().sub(controls.target);
    const nextLen = MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
    offset.setLength(nextLen);
    startCamAnim(controls.target.clone().add(offset), controls.target.clone(), 220);
  }

  function setState(patch, { focus = false, side = null } = {}) {
    Object.assign(state, patch);
    syncVisuals();
    if (focus) focusHighlighted({ side });
  }

  function peel(key, sideMode = 'both') {
    if (!key) return;
    if (sideMode === 'L' || sideMode === 'R') {
      state.peeled.add(`${key}:${sideMode}`);
    } else {
      state.peeled.add(key);
      state.peeled.delete(`${key}:L`);
      state.peeled.delete(`${key}:R`);
    }
    if (state.selectedKey === key && (sideMode === 'both' || (state.peeled.has(`${key}:L`) && state.peeled.has(`${key}:R`)))) {
      state.selectedKey = null;
      state.muscle = null;
      state.part = null;
    }
    syncVisuals();
  }

  function restorePeeled() {
    state.peeled.clear();
    syncVisuals();
  }

  // ---------- Raycaster picking (tap, double-tap to focus, desktop hover) ----------
  const raycaster = new Raycaster();
  const ndc = new Vector2();

  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    for (const h of hits) {
      if (!h.object.visible) continue;
      const entry = h.object.userData?.entry;
      if (entry) return { entry, side: h.object.userData.side };
    }
    return null;
  }

  let downX = 0;
  let downY = 0;
  let downT = 0;
  let downPointers = 0;
  let lastTapT = 0;
  let lastTapKey = null;

  function onPointerDown(e) {
    downPointers++;
    anim = null;
    if (downPointers === 1) {
      downX = e.clientX;
      downY = e.clientY;
      downT = performance.now();
    }
    poke();
  }

  function onPointerMove(e) {
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      const hit = pickAt(e.clientX, e.clientY);
      const nextKey = hit?.entry?.key || null;
      if (nextKey !== state.hoverKey) {
        state.hoverKey = nextKey;
        canvas.style.cursor = nextKey ? 'pointer' : '';
        syncVisuals();
        onHover?.(hit ? { ...hit.entry, side: hit.side } : null);
      }
    }
  }

  function onPointerUp(e) {
    const wasSingle = downPointers === 1;
    downPointers = Math.max(0, downPointers - 1);
    if (!wasSingle) return;
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    const dt = performance.now() - downT;
    if (dist < 6 && dt < 400) {
      const hit = pickAt(e.clientX, e.clientY);
      const now = performance.now();
      const isDouble = hit && hit.entry.key === lastTapKey && (now - lastTapT) < 360;
      lastTapT = now;
      lastTapKey = hit?.entry?.key || null;

      onPick?.(hit ? { ...hit.entry, side: hit.side } : null, { doubleTap: !!isDouble });
      if (isDouble) focusHighlighted({ keys: [hit.entry.key] });
    }
  }

  function onPointerLeave() {
    if (state.hoverKey) {
      state.hoverKey = null;
      canvas.style.cursor = '';
      syncVisuals();
      onHover?.(null);
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', () => { downPointers = 0; });
  canvas.addEventListener('pointerleave', onPointerLeave);
  controls.addEventListener('start', () => { anim = null; poke(); });
  controls.addEventListener('change', () => { poke(); });

  // ---------- Resize & Theme Observers ----------
  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    poke();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const mo = new MutationObserver(applyTheme);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  applyTheme();

  // ---------- Demand-driven RAF loop ----------
  function poke() {
    needsRender = true;
    if (!rafId && !disposed && !inFrame) rafId = requestAnimationFrame(frame);
  }

  function frame(now) {
    rafId = 0;
    if (disposed) return;
    inFrame = true;

    let moving = false;
    if (anim) {
      const u = Math.min(1, (now - anim.t0) / anim.dur);
      const ease = 1 - (1 - u) ** 3;
      camera.position.lerpVectors(anim.p0, anim.p1, ease);
      controls.target.lerpVectors(anim.g0, anim.g1, ease);
      controls.update();
      moving = true;
      if (u >= 1) anim = null;
    } else {
      const prevP = camera.position.clone();
      const prevT = controls.target.clone();
      controls.update();
      if (prevP.distanceToSquared(camera.position) > 1e-7 || prevT.distanceToSquared(controls.target) > 1e-7) {
        moving = true;
      }
    }

    if (needsRender || moving) {
      renderer.render(scene, camera);
      needsRender = false;
    }
    inFrame = false;

    if (moving || needsRender) {
      rafId = requestAnimationFrame(frame);
    }
  }

  renderer.render(scene, camera);

  return {
    entries,
    state,
    camera,
    controls,
    setState,
    setCamera,
    zoomBy,
    focusHighlighted,
    peel,
    restorePeeled,
    renderNow() {
      controls.update();
      renderer.render(scene, camera);
    },
    setCameraInstant(posArr, targetArr) {
      anim = null;
      inFrame = true;
      camera.position.set(posArr[0], posArr[1], posArr[2]);
      controls.target.set(targetArr[0], targetArr[1], targetArr[2]);
      controls.update();
      renderer.render(scene, camera);
      needsRender = false;
      inFrame = false;
    },
    destroy() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      mo.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      atlasRoot.traverse((obj) => {
        if (obj.isMesh && obj.geometry) obj.geometry.dispose();
      });
      floorShadow.geometry.dispose();
      floorShadow.material.dispose();
      floorGlow.geometry.dispose();
      floorGlowMat.dispose();
      disposeMaterials();
      textures.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
