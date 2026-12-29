import { CITY, makeAnchor, SARI_HOUSE_SPOTS, TransformAnchor, V3 } from "./cityData";
import { DESK_POSITIONS } from "../engine/scenes/RongawiClassroom";
import { isOnRoadNetworkAsphalt } from "./roadNetworkData";
import { KOPDES } from "./models/KopdesInterior";
import { DISTRICT_HOUSES } from "./districtData";
import { SKYLINE_BUILDINGS, SKYLINE_PODIUM_PAD } from "./skylineData";

export type ColliderBox = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

/** Helper: converts a local box centered at [cx, cy, cz] with size [sx, sy, sz] into a world AABB. */
function localBoxToAabb(
  anchor: TransformAnchor,
  cx: number,
  cz: number,
  sx: number,
  sz: number,
  scale = 1,
): ColliderBox {
  const hx = (sx * 0.5) * scale;
  const hz = (sz * 0.5) * scale;
  const corners: V3[] = [
    anchor.toWorld([(cx * scale) - hx, 0, (cz * scale) - hz]),
    anchor.toWorld([(cx * scale) + hx, 0, (cz * scale) - hz]),
    anchor.toWorld([(cx * scale) - hx, 0, (cz * scale) + hz]),
    anchor.toWorld([(cx * scale) + hx, 0, (cz * scale) + hz]),
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, , z] of corners) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

function spanBox(x: number, z0: number, z1: number, thickness = 0.24): ColliderBox {
  return {
    minX: x - thickness * 0.5,
    maxX: x + thickness * 0.5,
    minZ: Math.min(z0, z1),
    maxZ: Math.max(z0, z1),
  };
}

/**
 * Generates all static & dynamic AABB colliders for Kota Rongawi matching exact visual geometry.
 * Doorways remain open when the corresponding door toggle is true.
 */
export function buildCityColliders(opts: {
  ambatuDoorOpen: boolean;
  futureDoorOpen: boolean;
  kopdesDoorsOpen?: boolean;
}): ColliderBox[] {
  const boxes: ColliderBox[] = [];

  // 1. Main Street continuous masonry fences (exact YardBoundarySpan gaps + Z=-38 crossing preserved)
  // West side (X = -4.35)
  boxes.push(spanBox(-4.35, -46.2, -42.25));
  boxes.push(spanBox(-4.35, -33.75, -25.2));
  boxes.push(spanBox(-4.35, -23.2, -19.65));
  boxes.push(spanBox(-4.35, -15.35, 0.6));
  boxes.push(spanBox(-4.35, 2.6, 18.6));
  boxes.push(spanBox(-4.35, 20.6, 26.0));
  // East side (X = +4.35)
  boxes.push(spanBox(4.35, -46.2, -42.25));
  boxes.push(spanBox(4.35, -33.75, -28.0));
  boxes.push(spanBox(4.35, -26.0, -19.2));
  boxes.push(spanBox(4.35, -17.2, -11.4));
  boxes.push(spanBox(4.35, -9.4, -5.62));
  boxes.push(spanBox(4.35, -1.0, 1.4));
  boxes.push(spanBox(4.35, 3.4, 10.1));
  boxes.push(spanBox(4.35, 12.3, 22.1));
  boxes.push(spanBox(4.35, 24.1, 28.0));

  // 1b. Sari's outer RongawiGate at CITY.sariGatePos = [-4.35, 0.12, -17.5] (rotY = +PI/2)
  // Exact colliders for both masonry wing walls, both pillars, and the closed iron gate bars
  const sariGate = makeAnchor(CITY.sariGatePos, Math.PI / 2);
  boxes.push(localBoxToAabb(sariGate, -2.2, 0, 2.0, 0.28)); // south wing wall
  boxes.push(localBoxToAabb(sariGate, 2.2, 0, 2.0, 0.28)); // north wing wall
  boxes.push(localBoxToAabb(sariGate, -1.05, 0, 0.36, 0.36)); // south pillar
  boxes.push(localBoxToAabb(sariGate, 1.05, 0, 0.36, 0.36)); // north pillar
  boxes.push(localBoxToAabb(sariGate, 0, 0, 1.9, 0.18)); // closed iron gate bars

  // 2. Gang Ambatu side masonry walls (stop flush at Ambatu's front fence X=11.57; north wall at Z=-5.62 clears gate!)
  boxes.push({ minX: 4.35, maxX: 11.57, minZ: -5.72, maxZ: -5.52 });
  boxes.push({ minX: 4.35, maxX: 11.57, minZ: -1.15, maxZ: -0.95 });

  // 3. School compound fences & gate pillars (front Z=+11.8, west X=-16, east X=+14.2, back Z=-9.5)
  boxes.push(localBoxToAabb(CITY.school, -9.5, 11.8, 13.0, 0.3));
  boxes.push(localBoxToAabb(CITY.school, 8.6, 11.8, 11.2, 0.3));
  boxes.push(localBoxToAabb(CITY.school, -2.95, 11.8, 0.5, 0.5));
  boxes.push(localBoxToAabb(CITY.school, 2.95, 11.8, 0.5, 0.5));
  boxes.push(localBoxToAabb(CITY.school, -16.0, 1.15, 0.3, 21.3));
  boxes.push(localBoxToAabb(CITY.school, 14.2, 1.15, 0.3, 21.3));
  boxes.push(localBoxToAabb(CITY.school, -0.9, -9.5, 30.2, 0.3));
  // East schoolyard canteen booth & benches (local [9.4, 0, 1.5])
  boxes.push(localBoxToAabb(CITY.school, 9.8, 1.5, 2.3, 4.9));
  boxes.push(localBoxToAabb(CITY.school, 7.25, 0.2, 0.55, 1.8));
  boxes.push(localBoxToAabb(CITY.school, 7.25, 2.8, 0.55, 1.8));

  // 4. School building walls (south doorway X[-1.1..1.1] & right door Z[1.69..2.71] OPEN!)
  boxes.push(localBoxToAabb(CITY.school, 0, -4.15, 7.2, 0.28)); // North wall
  boxes.push(localBoxToAabb(CITY.school, -3.5, 0, 0.28, 8.4)); // West wall
  boxes.push(localBoxToAabb(CITY.school, -2.35, 4.15, 2.5, 0.28)); // South left wall
  boxes.push(localBoxToAabb(CITY.school, 2.35, 4.15, 2.5, 0.28)); // South right wall
  boxes.push(localBoxToAabb(CITY.school, 3.5, -1.26, 0.28, 5.9)); // East upper wall
  boxes.push(localBoxToAabb(CITY.school, 3.5, 3.45, 0.28, 1.5)); // East lower wall
  // Teacher's desk & 3x3 student desks
  boxes.push(localBoxToAabb(CITY.school, -1.85, -2.85, 1.45, 0.82));
  for (const [dx, , dz] of DESK_POSITIONS) {
    boxes.push(localBoxToAabb(CITY.school, dx, dz, 1.02, 0.58));
  }

  // 5. All 9 neighborhood houses (solid house body only — outer fences & gates come from YardBoundarySpan / RongawiGate)
  SARI_HOUSE_SPOTS.forEach((h) => {
    const a = makeAnchor(h.pos, h.rotY);
    const s = h.scale;
    boxes.push(localBoxToAabb(a, 0, -0.1, 6.0, 5.2, s)); // main house body
  });

  // 6. Ambatu's 2-story Loteng house walls + front fence + table (doorway X[-2.28..-1.30], Z=3.40)
  boxes.push(localBoxToAabb(CITY.ambatuHouse, 0, -3.2, 7.1, 0.28)); // back wall
  boxes.push(localBoxToAabb(CITY.ambatuHouse, 3.5, 0.1, 0.28, 6.8)); // right wall
  boxes.push(localBoxToAabb(CITY.ambatuHouse, -3.5, 0.1, 0.28, 6.8)); // left wall
  boxes.push(localBoxToAabb(CITY.ambatuHouse, -2.92, 3.4, 1.28, 0.28)); // front left wall
  boxes.push(localBoxToAabb(CITY.ambatuHouse, 1.15, 3.4, 4.9, 0.28)); // front right wall
  if (!opts.ambatuDoorOpen) {
    boxes.push(localBoxToAabb(CITY.ambatuHouse, -1.79, 3.4, 1.0, 0.16)); // closed front door
  }
  boxes.push(localBoxToAabb(CITY.ambatuHouse, 1.4, 0.9, 1.4, 0.95)); // dining table
  // Front yard fence (gate open X[-2.42..-1.18])
  boxes.push(localBoxToAabb(CITY.ambatuHouse, -3.05, 4.85, 1.2, 0.22));
  boxes.push(localBoxToAabb(CITY.ambatuHouse, 1.22, 4.85, 4.76, 0.22));

  // 7. Future Home walls + front fence + sofa (doorway X[-2.33..-1.27], Z=3.50)
  boxes.push(localBoxToAabb(CITY.futureHome, 0, -3.2, 7.4, 0.28)); // back wall
  boxes.push(localBoxToAabb(CITY.futureHome, -3.6, 0.15, 0.28, 6.9)); // left wall
  boxes.push(localBoxToAabb(CITY.futureHome, 3.6, 0.15, 0.28, 6.9)); // right wall
  boxes.push(localBoxToAabb(CITY.futureHome, -2.96, 3.5, 1.28, 0.28)); // front left wall
  boxes.push(localBoxToAabb(CITY.futureHome, 1.15, 3.5, 4.9, 0.28)); // front right wall
  if (!opts.futureDoorOpen) {
    boxes.push(localBoxToAabb(CITY.futureHome, -1.8, 3.5, 1.06, 0.16)); // closed front door
  }
  boxes.push(localBoxToAabb(CITY.futureHome, 1.0, 0.4, 2.0, 0.85)); // sofa
  // Front yard fence (gate open X[-2.42..-1.16])
  boxes.push(localBoxToAabb(CITY.futureHome, -3.12, 4.95, 1.36, 0.22));
  boxes.push(localBoxToAabb(CITY.futureHome, 1.28, 4.95, 4.86, 0.22));

  // 8. Bundaran center island (octagonal approximation of R = 5.5m centered at CITY.bundaran)
  boxes.push(localBoxToAabb(CITY.bundaran, 0, 0, 10.2, 4.4));
  boxes.push(localBoxToAabb(CITY.bundaran, 0, 0, 4.4, 10.2));
  boxes.push(localBoxToAabb(CITY.bundaran, 0, 0, 7.8, 7.8));

  // 9. Masjid Al-Ikhlas Rongawi (main hall, minaret, wudhu shelter & courtyard walls; front gate open)
  boxes.push(localBoxToAabb(CITY.masjid, 0, -1.1, 9.8, 7.6)); // prayer hall
  boxes.push(localBoxToAabb(CITY.masjid, 5.9, 3.6, 1.65, 1.65)); // minaret base
  boxes.push(localBoxToAabb(CITY.masjid, -6.05, -1.6, 1.7, 4.0)); // wudhu shelter
  boxes.push(localBoxToAabb(CITY.masjid, -4.9, 6.2, 5.0, 0.25)); // front left wall
  boxes.push(localBoxToAabb(CITY.masjid, 4.9, 6.2, 5.0, 0.25)); // front right wall
  boxes.push(localBoxToAabb(CITY.masjid, -7.3, 0, 0.25, 12.6)); // west wall
  boxes.push(localBoxToAabb(CITY.masjid, 7.3, 0, 0.25, 12.6)); // east wall
  boxes.push(localBoxToAabb(CITY.masjid, 0, -6.2, 14.8, 0.25)); // back wall

  // 10. Taman Rongawi gazebo corner posts (open deck walkable!) & benches
  for (const px of [-1.45, 1.45]) {
    for (const pz of [-1.45, 1.45]) {
      boxes.push(localBoxToAabb(CITY.taman, px, pz, 0.24, 0.24));
    }
  }

  // 11. Ruko Timur (4 shophouses) & Ruko Selatan (3 shophouses)
  boxes.push(localBoxToAabb(CITY.rukoTimur, 0, 0, 19.84, 6.8));
  boxes.push(localBoxToAabb(CITY.rukoSelatan, 0, 0, 14.88, 6.8));

  // 12. Kopdes Merah Putih Rongawi (Kav. SW — full walkable interior & animated folding doors!)
  const { G1, G2, G7, G8, G9, GE, GD, GC, GB, GA } = KOPDES;
  const kpOpen = opts.kopdesDoorsOpen ?? true;
  // Perimeter exterior walls (back E, left 1, right 9)
  boxes.push(localBoxToAabb(CITY.kopdes, 0, GE, G9 - G1, 0.28)); // back wall
  boxes.push(localBoxToAabb(CITY.kopdes, G1, 0, 0.28, GA - GE)); // west/left wall (Grid 1)
  boxes.push(localBoxToAabb(CITY.kopdes, G9, 0, 0.28, GA - GE)); // east/right wall (Grid 9)
  // Front wall Grid 7–8 (logo wall always solid)
  boxes.push(localBoxToAabb(CITY.kopdes, (G7 + G8) * 0.5, GA, G8 - G7, 0.28));
  if (!kpOpen) {
    boxes.push(localBoxToAabb(CITY.kopdes, (G1 + G7) * 0.5, GA, G7 - G1, 0.22)); // 6 closed Fd2 shutters
    boxes.push(localBoxToAabb(CITY.kopdes, (G8 + G9) * 0.5, GA, G9 - G8, 0.24)); // closed Fd1 warehouse door
  }
  // Interior partitions (matching doorway gaps left open in KopdesInterior!)
  boxes.push(localBoxToAabb(CITY.kopdes, G2, 4.0, 0.16, 1.45)); // R. Tunggu / Gerai upper
  boxes.push(localBoxToAabb(CITY.kopdes, G2, 5.95, 0.16, 1.1)); // R. Tunggu / Gerai lower
  boxes.push(localBoxToAabb(CITY.kopdes, -9.15, GB, 1.18, 0.16)); // R. Tunggu / R. Praktek
  boxes.push(localBoxToAabb(CITY.kopdes, G2, 2.38, 0.16, 1.72)); // R. Praktek east upper
  boxes.push(localBoxToAabb(CITY.kopdes, G2, 0.3, 0.16, 0.6)); // R. Praktek east lower
  boxes.push(localBoxToAabb(CITY.kopdes, (G1 + G2) * 0.5, GC, G2 - G1, 0.16)); // R. Praktek / Gas
  boxes.push(localBoxToAabb(CITY.kopdes, -2.78, GB, 9.38, 0.18)); // Gerai / Warehouse main
  boxes.push(localBoxToAabb(CITY.kopdes, 3.89, GB, 1.94, 0.18)); // Gerai / Warehouse east of P1
  boxes.push(localBoxToAabb(CITY.kopdes, 5.68, GB, 1.64, 0.18)); // Office / Warehouse
  boxes.push(localBoxToAabb(CITY.kopdes, G8, 3.78, 0.18, 1.06)); // Loading bay / Office upper
  boxes.push(localBoxToAabb(CITY.kopdes, G8, 5.85, 0.18, 1.3)); // Loading bay / Office lower
  boxes.push(localBoxToAabb(CITY.kopdes, G7, 4.9, 0.16, 3.2)); // Gerai / Gudang depan
  boxes.push(localBoxToAabb(CITY.kopdes, G2, -1.625, 0.14, GC - GD)); // Gas wiremesh east
  boxes.push(localBoxToAabb(CITY.kopdes, (G1 + G2) * 0.5, GD, G2 - G1, 0.14)); // Gas wiremesh north
  boxes.push(localBoxToAabb(CITY.kopdes, G2, (GE + GD) * 0.5, 0.16, GD - GE)); // Toilet east wall
  // Display racks, Kasir & Apotek counters
  boxes.push(localBoxToAabb(CITY.kopdes, -1.8, 3.92, 5.6, 0.44));
  boxes.push(localBoxToAabb(CITY.kopdes, -1.8, 5.18, 5.6, 0.44));
  boxes.push(localBoxToAabb(CITY.kopdes, 2.8, 5.7, 1.65, 0.56));
  boxes.push(localBoxToAabb(CITY.kopdes, 3.35, 4.35, 0.62, 1.65));

  // 13. Dense residential district houses (58 instanced solid AABBs)
  for (const h of DISTRICT_HOUSES) {
    boxes.push({
      minX: h.pos[0] - h.halfX,
      maxX: h.pos[0] + h.halfX,
      minZ: h.pos[2] - h.halfZ,
      maxZ: h.pos[2] + h.halfZ,
    });
  }

  // 14. Urban skyline buildings (Kav. NW & Kav. NE — podium footprints)
  for (const b of SKYLINE_BUILDINGS) {
    const hx = b.w * 0.5 + SKYLINE_PODIUM_PAD;
    const hz = b.d * 0.5 + SKYLINE_PODIUM_PAD;
    boxes.push({
      minX: b.pos[0] - hx,
      maxX: b.pos[0] + hx,
      minZ: b.pos[2] - hz,
      maxZ: b.pos[2] + hz,
    });
  }

  // 15. Street furniture (bus stops & street-food carts)
  boxes.push({ minX: -9.4, maxX: -6.2, minZ: -44.1, maxZ: -42.7 }); // BusStop Perempatan Sekolah
  boxes.push({ minX: -54.6, maxX: -51.4, minZ: 38.5, maxZ: 39.9 }); // BusStop Kopdes W2
  boxes.push({ minX: -16.0, maxX: -14.4, minZ: 54.7, maxZ: 55.7 }); // FoodCart Taman Rongawi
  boxes.push({ minX: 13.7, maxX: 14.7, minZ: 38.0, maxZ: 39.6 }); // FoodCart Ruko Timur

  return boxes;
}

function pushOutOfBox(
  x: number,
  z: number,
  radius: number,
  b: ColliderBox,
): [number, number] {
  const closestX = Math.max(b.minX, Math.min(x, b.maxX));
  const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) return [x, z];

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return [x + (dx / dist) * push, z + (dz / dist) * push];
  }

  // Center is inside box -> push out toward nearest edge
  const left = x - b.minX;
  const right = b.maxX - x;
  const front = z - b.minZ;
  const back = b.maxZ - z;
  const minPen = Math.min(left, right, front, back);
  if (minPen === left) return [b.minX - radius, z];
  if (minPen === right) return [b.maxX + radius, z];
  if (minPen === front) return [x, b.minZ - radius];
  return [x, b.maxZ + radius];
}

/**
 * Resolves circle-vs-AABB collision with smooth wall sliding & outer map bounds.
 */
export function resolveHorizontalCollision(
  desiredX: number,
  desiredZ: number,
  radius: number,
  colliders: ColliderBox[],
): [number, number] {
  let x = Math.max(-76, Math.min(76, desiredX));
  let z = Math.max(-84, Math.min(88, desiredZ));

  // Two passes cleanly handle tight wall corners without jitter
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      [x, z] = pushOutOfBox(x, z, radius, colliders[i]);
    }
  }
  return [x, z];
}

function toLocalXZ(anchor: TransformAnchor, wx: number, wz: number): [number, number] {
  const dx = wx - anchor.pos[0];
  const dz = wz - anchor.pos[2];
  const c = Math.cos(anchor.rotY);
  const s = Math.sin(anchor.rotY);
  return [dx * c - dz * s, dx * s + dz * c];
}

/** Returns natural floor/ground elevation at world (x, z). */
export function getGroundY(wx: number, wz: number): number {
  // Ambatu interior raised plinth (0.12 base + 0.22 slab = 0.34m)
  const [alx, alz] = toLocalXZ(CITY.ambatuHouse, wx, wz);
  if (Math.abs(alx) < 3.5 && alz > -3.1 && alz < 3.4) {
    return 0.34;
  }
  // Future Home interior raised plinth (0.08 base + 0.22 slab = 0.30m)
  const [flx, flz] = toLocalXZ(CITY.futureHome, wx, wz);
  if (Math.abs(flx) < 3.6 && flz > -3.1 && flz < 3.5) {
    return 0.3;
  }
  // Main Street + South connector asphalt lanes
  if (Math.abs(wx) < 2.75 && wz > -46.2 && wz < 36.0) {
    return 0.02;
  }
  // Bundaran Rongawi ring asphalt, center island & 3 branch roads
  const [blx, blz] = toLocalXZ(CITY.bundaran, wx, wz);
  const bDistSq = blx * blx + blz * blz;
  if (bDistSq < 5.32 * 5.32) {
    return 0.16;
  }
  if (bDistSq >= 5.32 * 5.32 && bDistSq <= 11.5 * 11.5) {
    return 0.02;
  }
  if (isOnRoadNetworkAsphalt(wx, wz)) {
    return 0.02;
  }
  // Kopdes Merah Putih floors (warehouse 0.28, toilet 0.31, toko/gerai/clinic/office 0.34)
  const [klx, klz] = toLocalXZ(CITY.kopdes, wx, wz);
  if (klx > KOPDES.G1 && klx < KOPDES.G9 && klz > KOPDES.GE && klz < KOPDES.GA) {
    if (klx < KOPDES.G2 && klz < KOPDES.GD) return KOPDES.Y_TOILET;
    if (klx > KOPDES.G8 || (klx > KOPDES.G2 && klz < KOPDES.GB) || (klx < KOPDES.G2 && klz > KOPDES.GD && klz < KOPDES.GC)) {
      return KOPDES.Y_WH;
    }
    return KOPDES.Y_TOKO;
  }
  // Taman Rongawi gazebo raised wood deck
  const [tlx, tlz] = toLocalXZ(CITY.taman, wx, wz);
  if (Math.abs(tlx) < 1.7 && Math.abs(tlz) < 1.7) {
    return 0.18;
  }
  // Sidewalks & general city level
  return 0.12;
}
