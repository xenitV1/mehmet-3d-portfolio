// =============================================================================
//  MEHMET'İN KÖYÜ — Sky dome + sun glow + drifting volumetric-feel clouds
//  Three.js r184 · additive effects module
//
//  Sits BEHIND everything as the sky. Does NOT touch scene.background or
//  scene.fog (those are owned by world.js). All sky/sun/cloud materials
//  set fog=false so FogExp2 doesn't hide the gradient at the dome's radius.
//
//  CONTRACT: create(scene) -> { group, update(dt, t) }.
//  Loads in BOTH software-WebGL and hardware modes, so init must stay cheap
//  and never allocate per frame. r184-safe (verified via lint_r184.py).
// =============================================================================

import * as THREE from 'three';

export function create(scene) {
  const group = new THREE.Group();
  group.name = 'sky';

  // Sun direction matches world.js DirectionalLight at (48, 70, 36).
  const sunDir = new THREE.Vector3(48, 70, 36).normalize();

  // ===========================================================================
  //  1. GRADIENT SKY DOME (vertex-colored sphere, warm horizon -> cool zenith)
  // ===========================================================================
  // A richer 3-stop vertical gradient than the old 2-stop: a warm peachy band
  // hugging the horizon, lifting through a hazy mid-sky, into a soft blue-grey
  // zenith. smoothstep easing keeps the warm band readable against the haze.
  const domeRadius = 290;
  const domeGeo = new THREE.SphereGeometry(domeRadius, 48, 24);

  // Palette stops (top -> bottom). Held as plain numbers; blended in shader.
  // A richer, moodier medieval golden-hour: warm amber horizon, dust-rose mid,
  // muted teal-slate zenith — harmonizes with the warm world lighting.
  const zenithColor  = new THREE.Color(0x7d97a4); // muted slate-teal
  const midSkyColor  = new THREE.Color(0xc4b59a); // hazy dust-rose
  const horizonColor = new THREE.Color(0xeccf90); // warm amber glow
  // A second, warmer tint pressed right at the very bottom for "atmospheric
  // thickness" near the ground (a subtle sun-warmed haze).
  const groundHaze   = new THREE.Color(0xe0b46a);

  const posAttr = domeGeo.attributes.position;
  const colorAttr = new THREE.Float32BufferAttribute(
    new Float32Array(posAttr.count * 3), 3,
  );

  // Normalized height: 0 at bottom pole (ground), 1 at top pole (zenith).
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const yRange = (maxY - minY) || 1;

  const tmp = new THREE.Color();
  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();

  // Also bake a faint sun-side warm bias: vertices whose direction aligns
  // with the sun get a touch warmer, so the dome reads as lit from one side.
  const vertDir = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    let h = (y - minY) / yRange;            // 0..1 height
    const he = h * h * (3 - 2 * h);          // smoothstep height

    // 4-stop blend: groundHaze(0) -> horizon(0.18) -> midSky(0.5) -> zenith(1)
    if (he < 0.18) {
      const k = he / 0.18;
      const ke = k * k * (3 - 2 * k);
      tmp.copy(groundHaze).lerp(horizonColor, ke);
    } else if (he < 0.5) {
      const k = (he - 0.18) / (0.5 - 0.18);
      const ke = k * k * (3 - 2 * k);
      tmp.copy(horizonColor).lerp(midSkyColor, ke);
    } else {
      const k = (he - 0.5) / (1 - 0.5);
      const ke = k * k * (3 - 2 * k);
      tmp.copy(midSkyColor).lerp(zenithColor, ke);
    }

    // Sun-side warmth: dot(vertexDir, sunDir) clamped 0..1 -> subtle push.
    vertDir.set(posAttr.getX(i), y, posAttr.getZ(i)).normalize();
    const sunDot = Math.max(0, vertDir.dot(sunDir)); // 0 away, 1 toward sun
    // Only tint the lower-mid band (horizon/mid), leave the zenith cool.
    const band = (1 - he);                     // 1 near ground, 0 at zenith
    const warmAmt = sunDot * sunDot * 0.22 * band;
    tmpA.setRGB(1.0, 0.93, 0.80);              // warm cream tint
    tmp.lerp(tmpA, warmAmt);

    colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  domeGeo.setAttribute('color', colorAttr);

  const domeMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,        // CRITICAL: gradient must be visible past the fog
    depthWrite: false,
    depthTest: false,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.frustumCulled = false; // always render (it is the backdrop)
  dome.renderOrder = -1000;   // draw first, behind everything
  group.add(dome);

  // ===========================================================================
  //  2. SUN  — bright core sprite + larger soft halo glow sprite
  // ===========================================================================
  // Two layered sprites: a tight warm-white core and a big, faint amber halo
  // that gives the sun a hazy bloom against the gradient. Both fog=false and
  // depthTest=false so they always sit on the dome.
  function makeRadialTexture(stops) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Tight warm-white core.
  const coreTex = makeRadialTexture([
    [0.0, 'rgba(255,250,235,1.0)'],
    [0.30, 'rgba(255,238,200,0.9)'],
    [0.65, 'rgba(248,214,150,0.35)'],
    [1.0, 'rgba(248,214,150,0.0)'],
  ]);
  const coreMat = new THREE.SpriteMaterial({
    map: coreTex,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  const sunCore = new THREE.Sprite(coreMat);
  sunCore.position.copy(sunDir).multiplyScalar(255);
  sunCore.scale.set(34, 34, 1);
  sunCore.renderOrder = -998;
  group.add(sunCore);

  // Big faint amber halo — gives a volumetric hazy bloom around the sun.
  const haloTex = makeRadialTexture([
    [0.0, 'rgba(255,228,170,0.55)'],
    [0.35, 'rgba(248,208,140,0.22)'],
    [0.75, 'rgba(240,196,128,0.06)'],
    [1.0, 'rgba(240,196,128,0.0)'],
  ]);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  const sunHalo = new THREE.Sprite(haloMat);
  sunHalo.position.copy(sunDir).multiplyScalar(255);
  sunHalo.scale.set(120, 120, 1);
  sunHalo.renderOrder = -999; // behind the core
  group.add(sunHalo);

  // ===========================================================================
  //  3. DRIFTING CLOUDS — instanced soft puffs with a baked soft texture
  // ===========================================================================
  // Each cloud = a small InstancedMesh of 3-5 overlapping flattened spheres,
  // so a "cloud" reads as a volumetric puff rather than one stretched ball.
  // We build a handful of cloud objects, each drifting in +x and wrapping.
  // A single shared soft puff texture (white -> transparent) is mapped onto an
  // alphaTest-free basic material for that hazy, low-opacity look.
  const puffTex = makeRadialTexture([
    [0.0, 'rgba(255,253,247,0.95)'],
    [0.5, 'rgba(248,243,233,0.55)'],
    [0.85, 'rgba(240,234,222,0.12)'],
    [1.0, 'rgba(240,234,222,0.0)'],
  ]);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: puffTex,
    color: 0xfbf7ee,
    transparent: true,
    opacity: 0.62,
    fog: false,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const puffGeo = new THREE.SphereGeometry(1, 10, 7);

  // Per-cloud layout: PUFFS_PER cloud * CLOUD_COUNT clouds, all in one mesh.
  const CLOUD_COUNT = 9;
  const PUFFS_PER = 4;
  const totalPuffs = CLOUD_COUNT * PUFFS_PER;
  const clouds = new THREE.InstancedMesh(puffGeo, cloudMat, totalPuffs);
  clouds.frustumCulled = false;
  clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const wrapRange = domeRadius * 0.82; // keep clouds inside the dome
  const dummy = new THREE.Object3D();
  const cloudStates = [];

  for (let c = 0; c < CLOUD_COUNT; c++) {
    const cx = (Math.random() * 2 - 1) * wrapRange;
    const cy = 58 + Math.random() * 34;            // y ~ 58-92
    const cz = (Math.random() * 2 - 1) * wrapRange;
    const baseScale = 9 + Math.random() * 8;       // cloud ~9-17 units
    const speed = 0.8 + Math.random() * 1.4;       // units/sec in +x
    // Per-puff local offsets (fixed for the cloud's life) — relative to center.
    const puffs = [];
    for (let p = 0; p < PUFFS_PER; p++) {
      puffs.push({
        ox: (Math.random() - 0.5) * baseScale * 1.4,
        oy: (Math.random() - 0.5) * baseScale * 0.22,
        oz: (Math.random() - 0.5) * baseScale * 0.9,
        s: baseScale * (0.55 + Math.random() * 0.5),
      });
    }
    cloudStates.push({ cx, cy, cz, baseScale, speed, puffs });
  }

  // Initial matrix write.
  function writeClouds() {
    let idx = 0;
    for (const c of cloudStates) {
      for (const p of c.puffs) {
        dummy.position.set(c.cx + p.ox, c.cy + p.oy, c.cz + p.oz);
        // Flatten on Y so each puff reads as a soft slab, not a ball.
        dummy.scale.set(p.s, p.s * 0.42, p.s * 0.78);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        clouds.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    clouds.instanceMatrix.needsUpdate = true;
  }
  writeClouds();
  group.add(clouds);

  // Slight overall cloud opacity breathing so the layer doesn't look frozen.
  let cloudOpacityPhase = 0;

  scene.add(group);

  // ===========================================================================
  //  Update loop: drift clouds in +x, wrap, breathe opacity.
  // ===========================================================================
  function update(dt /*, t */) {
    if (!dt) return;

    let dirty = false;
    for (const c of cloudStates) {
      if (dt === 0) break;
      c.cx += c.speed * dt;
      if (c.cx > wrapRange) c.cx = -wrapRange;     // wrap around
      dirty = true;
    }
    if (dirty) writeClouds();

    // Gentle opacity shimmer (only a material scalar update; no allocs).
    cloudOpacityPhase += dt;
    const o = 0.58 + Math.sin(cloudOpacityPhase * 0.6) * 0.06;
    cloudMat.opacity = o;

    // Subtle halo pulse for a living, atmospheric sun.
    const pulse = 1 + Math.sin(cloudOpacityPhase * 0.8) * 0.03;
    sunHalo.scale.set(120 * pulse, 120 * pulse, 1);
  }

  return { group, update };
}
