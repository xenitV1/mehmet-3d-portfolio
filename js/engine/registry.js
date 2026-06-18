// =============================================================================
//  REGISTRY — shared, mutable singleton for collisions + interaction triggers
//
//  CONTRACT (every builder obeys this):
//
//  • colliders: array of XZ axis-aligned footprints. Each = {minX,maxX,minZ,maxZ}
//    World pushes wall footprints; Buildings push building footprints; NPCs
//    push nothing (they move — handled by their own hitbox child mesh instead).
//    The player resolves circle-vs-AABB against these so it can't walk through
//    walls or into buildings.
//
//  • triggers: array of MESHES. Each mesh carries userData = { id, kind } where
//    kind ∈ {'building','npc'}. The interaction module raycasts forward from the
//    camera against these meshes to detect what the player is looking at.
//    For buildings the trigger is an invisible hitbox sized to the building.
//    For NPCs the trigger is a child of the NPC group (so it follows them).
//
//  `id` matches an entry id in /js/data/village.js — that's where the panel
//  content comes from.
// =============================================================================

export const colliders = [];   // {minX,maxX,minZ,maxZ}
export const triggers  = [];   // THREE.Mesh with userData {id, kind}

export function addCollider(box)   { colliders.push(box); return box; }
export function addTrigger(mesh)   { triggers.push(mesh); return mesh; }
export function addColliderFromBox3(box3) {
  colliders.push({
    minX: box3.min.x, maxX: box3.max.x,
    minZ: box3.min.z, maxZ: box3.max.z,
  });
}
export function reset() { colliders.length = 0; triggers.length = 0; }
