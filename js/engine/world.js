// =============================================================================
//  WORLD — terrain, sky, fog, lighting, palisade walls + gate, trees
//
//  Ground is flat at y=0 (player eye-height constant). Lighting is physical
//  (r155+ default — no legacy toggles). Shadows use PCFShadowMap (PCFSoft is
//  deprecated r182). ONE shadow-casting sun + cheap hemisphere fill.
// =============================================================================

import * as THREE from 'three';
import { PALETTE, VILLAGE } from '../config.js';
import { materials } from '../config.js';
import { addCollider } from './registry.js';

export function createWorld(scene, opts = {}) {
  const shadowMapSize = opts.shadowMapSize || 2048;
  const MAT = materials();

  // --- Sky + fog (warm medieval haze; fog color matches sky) ----------------
  scene.background = new THREE.Color(PALETTE.sky);
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.012);

  // --- Lighting --------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(PALETTE.sky, PALETTE.grassA, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff2d6, 2.6);
  sun.position.set(48, 70, 36);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 220;
  const s = 70;
  sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
  sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xbcd0d6, 0.35);
  fill.position.set(-40, 30, -30);
  scene.add(fill);

  // --- Ground (single plane, receives shadows) -------------------------------
  const groundGeo = new THREE.PlaneGeometry(400, 400, 1, 1);
  const ground = new THREE.Mesh(groundGeo, MAT.grassA);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // patchy darker grass ring under the village for definition
  const patchGeo = new THREE.PlaneGeometry(VILLAGE.half * 2 + 12, VILLAGE.half * 2 + 12);
  const patch = new THREE.Mesh(patchGeo, MAT.grassB);
  patch.rotation.x = -Math.PI / 2;
  patch.position.y = 0.02;
  patch.receiveShadow = true;
  scene.add(patch);

  // --- Dirt paths crossing the plaza (N-S and E-W) ---------------------------
  const pathMat = MAT.path;
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(5, VILLAGE.half * 2), pathMat);
  pathNS.rotation.x = -Math.PI / 2; pathNS.position.y = 0.03; pathNS.receiveShadow = true;
  scene.add(pathNS);
  const pathEW = pathNS.clone(); pathEW.rotation.z = Math.PI / 2;
  // (rotating a plane already rotated on X by Z gives E-W strip)
  scene.add(pathEW);

  // --- Distant hills (simple cones beyond the walls) -------------------------
  const hillMat = MAT.leavesDark;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 95 + (i % 3) * 8;
    const h = 14 + (i % 4) * 5;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(16 + (i % 3) * 6, h, 6), hillMat);
    cone.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
    scene.add(cone);
  }

  // --- Palisade wall (logs) with gates at N and S ----------------------------
  buildWalls(scene, MAT);

  // --- Scattered trees (instanced) in the outer ring -------------------------
  buildTrees(scene, MAT);

  // ground height is flat
  const getGroundHeight = () => 0;
  return { getGroundHeight, sun };
}

// --- Walls --------------------------------------------------------------------
function buildWalls(scene, MAT) {
  const logGeo = new THREE.CylinderGeometry(0.45, 0.45, 5, 6);
  const logMat = MAT.wood;
  const half = VILLAGE.half;
  const step = 1.6;
  const positions = [];
  const push = (x, z) => positions.push([x, z]);

  // East & West walls (x = ±half), skip gate gap at z ∈ [-3,3]
  for (let z = -half; z <= half; z += step) {
    if (Math.abs(z) < 3.2) continue; // gate gaps
    push(half, z); push(-half, z);
  }
  // North & South walls (z = ±half)
  for (let x = -half; x <= half; x += step) {
    if (Math.abs(x) < 3.2) continue;
    push(x, -half); push(x, half);
  }

  const inst = new THREE.InstancedMesh(logGeo, logMat, positions.length);
  const dummy = new THREE.Object3D();
  positions.forEach((p, i) => {
    dummy.position.set(p[0], 2.5, p[1]);
    dummy.rotation.y = (i % 7) * 0.5;
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.castShadow = true;
  inst.receiveShadow = true;
  scene.add(inst);

  // colliders: 4 long wall boxes (with gate gaps modelled as separate segments)
  const segs = [
    { x: half, z0: -half, z1: -3.2 }, { x: half, z0: 3.2, z1: half },
    { x: -half, z0: -half, z1: -3.2 }, { x: -half, z0: 3.2, z1: half },
    { z: -half, x0: -half, x1: -3.2 }, { z: -half, x0: 3.2, x1: half },
    { z: half, x0: -half, x1: -3.2 }, { z: half, x0: 3.2, x1: half },
  ];
  for (const g of segs) {
    if (g.x !== undefined) {
      addCollider({ minX: g.x - 0.6, maxX: g.x + 0.6, minZ: g.z0, maxZ: g.z1 });
    } else {
      addCollider({ minX: g.x0, maxX: g.x1, minZ: g.z - 0.6, maxZ: g.z + 0.6 });
    }
  }

  // Gate towers at the south entrance (decorative)
  for (const sx of [-3.2, 3.2]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 3), MAT.timber);
    tower.position.set(sx * 1.6, 4, half);
    tower.castShadow = true; tower.receiveShadow = true;
    scene.add(tower);
    addCollider({ minX: sx * 1.6 - 1.5, maxX: sx * 1.6 + 1.5, minZ: half - 1.5, maxZ: half + 1.5 });
  }
}

// --- Trees (instanced trunk + leafy top) --------------------------------------
function buildTrees(scene, MAT) {
  const COUNT = 70;
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3.4, 6);
  const leafGeo = new THREE.IcosahedronGeometry(2.1, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, MAT.trunk, COUNT);
  const leaves = new THREE.InstancedMesh(leafGeo, MAT.leaves, COUNT);
  const d = new THREE.Object3D();
  let i = 0, guard = 0;
  while (i < COUNT && guard < 2000) {
    guard++;
    const a = Math.random() * Math.PI * 2;
    const r = 40 + Math.random() * 16; // outer ring, inside walls
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    // keep gate corridors clear
    if (Math.abs(x) < 5 && Math.abs(z) > 56) continue;
    const sc = 0.8 + Math.random() * 0.7;
    d.position.set(x, 1.7 * sc, z); d.scale.setScalar(sc);
    d.rotation.set(0, Math.random() * 6, 0); d.updateMatrix();
    trunks.setMatrixAt(i, d.matrix);
    d.position.y = (1.7 + 2.2) * sc; d.updateMatrix();
    leaves.setMatrixAt(i, d.matrix);
    i++;
  }
  trunks.count = i; leaves.count = i;
  trunks.castShadow = leaves.castShadow = true;
  trunks.receiveShadow = leaves.receiveShadow = true;
  scene.add(trunks); scene.add(leaves);
}
