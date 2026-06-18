// =============================================================================
//  MEHMET'İN KÖYÜ — Sky dome + sun glow + drifting clouds
//  Three.js r184 · additive effects module
//
//  Sits BEHIND everything as the sky. Does NOT touch scene.background or
//  scene.fog (those are owned by world.js). All sky/sun/cloud materials
//  set fog=false so FogExp2 doesn't hide the gradient at the dome's radius.
// =============================================================================

import * as THREE from 'three';
import { materials } from '../config.js';

export function create(scene) {
  const MAT = materials();
  const group = new THREE.Group();
  group.name = 'sky';

  // --- Gradient sky dome -----------------------------------------------------
  // Large sphere rendered from the inside (BackSide). Vertical gradient via
  // vertexColors: warm hazy horizon at the bottom -> soft blue-grey zenith.
  const domeRadius = 280;
  const domeGeo = new THREE.SphereGeometry(
    domeRadius, 32, 16
  );

  // Bottom (warm horizon) -> top (cool zenith). Top of a sphere geometry is
  // the pole where phi=0; bottom is phi=PI. We map normalized Y for clarity.
  const horizonColor = new THREE.Color(0xd9c9a0); // warm hazy
  const zenithColor = new THREE.Color(0x9fb4be);  // soft blue-grey

  const posAttr = domeGeo.attributes.position;
  const colorAttr = new THREE.Float32BufferAttribute(
    new Float32Array(posAttr.count * 3), 3
  );
  const tmp = new THREE.Color();
  // Precompute normalized height (0 at bottom pole -> 1 at top pole).
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const yRange = maxY - minY || 1;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    // t=0 at bottom (horizon), t=1 at top (zenith).
    let t = (y - minY) / yRange;
    // Ease so the horizon band holds warm color a little longer.
    t = t * t * (3 - 2 * t); // smoothstep
    tmp.copy(horizonColor).lerp(zenithColor, t);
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

  // --- Sun glow (camera-facing sprite) ---------------------------------------
  // Procedural radial-gradient canvas: warm white core -> transparent edge.
  // Placed far out in the sun's direction (matches world.js DirectionalLight).
  const sunCanvas = document.createElement('canvas');
  sunCanvas.width = 128;
  sunCanvas.height = 128;
  const sctx = sunCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255,247,225,1.0)');   // warm white core
  grad.addColorStop(0.25, 'rgba(255,233,190,0.85)');
  grad.addColorStop(0.55, 'rgba(244,210,150,0.35)');
  grad.addColorStop(1.0, 'rgba(244,210,150,0.0)');   // transparent
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);

  const sunTex = new THREE.CanvasTexture(sunCanvas);
  sunTex.colorSpace = THREE.SRGBColorSpace;

  const sunMat = new THREE.SpriteMaterial({
    map: sunTex,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const sun = new THREE.Sprite(sunMat);
  // Sun direction matches world.js DirectionalLight at (48, 70, 36).
  const sunDir = new THREE.Vector3(48, 70, 36).normalize();
  sun.position.copy(sunDir).multiplyScalar(250); // ~250 units out, inside dome
  sun.scale.set(40, 40, 1);
  sun.renderOrder = -999; // just in front of the dome, behind world geometry
  group.add(sun);

  // --- Drifting clouds (instanced flattened puffs) ---------------------------
  // Low-opacity soft-white flattened boxes high up, drifting in +x and wrapping.
  const cloudCount = 8;
  const cloudGeo = new THREE.SphereGeometry(1, 8, 6); // unit-ish puff base
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xfbf6ec,
    transparent: true,
    opacity: 0.5,
    fog: false,
    depthWrite: false,
  });
  // Flatten each instance on Y to read as a soft layer, not balls.
  const dummy = new THREE.Object3D();
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  clouds.frustumCulled = false;
  clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // Track per-cloud x positions and speeds so update() can drift + wrap them.
  const cloudStates = [];
  const wrapRange = domeRadius * 0.85; // keep clouds inside the dome
  for (let i = 0; i < cloudCount; i++) {
    const x = (Math.random() * 2 - 1) * wrapRange;
    const y = 60 + Math.random() * 30;   // y ~ 60-90 as spec'd
    const z = (Math.random() * 2 - 1) * wrapRange;
    const scale = 8 + Math.random() * 7; // ~8-15 units wide
    const speed = 1.2 + Math.random() * 1.6; // units/sec in +x
    cloudStates.push({ x, y, z, scale, speed });
    writeInstance(clouds, i, cloudStates[i], dummy);
  }
  clouds.instanceMatrix.needsUpdate = true;
  group.add(clouds);

  scene.add(group);

  // --- Update loop: drift clouds in +x and wrap around -----------------------
  function update(dt /*, t */) {
    if (!dt) return;
    for (let i = 0; i < cloudStates.length; i++) {
      const c = cloudStates[i];
      c.x += c.speed * dt;
      if (c.x > wrapRange) c.x = -wrapRange; // wrap around
      writeInstance(clouds, i, c, dummy);
    }
    clouds.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}

// Write one cloud instance matrix: flattened, positioned.
function writeInstance(mesh, i, c, dummy) {
  dummy.position.set(c.x, c.y, c.z);
  // Flatten on Y (cloud layer) and stretch on X/Z a little for variety.
  dummy.scale.set(c.scale, c.scale * 0.35, c.scale * 0.8);
  dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}
