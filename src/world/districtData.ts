import type { InstanceSpec, V3 } from "./cityData";

export type HouseArchType = 0 | 1 | 2; // 0 = pelana, 1 = limas, 2 = tingkat (1.5-2 story)

export type DistrictHouseSpec = {
  id: string;
  block: string;
  pos: V3;
  rotY: number;
  scale: number;
  type: HouseArchType;
  paletteIdx: number;
  roofIdx: number;
  litAtDusk: boolean;
  /** Approximate world footprint half-extents for collision & meadow exclusion. */
  halfX: number;
  halfZ: number;
};

/** 10 distinct Indonesian pastel/tropical exterior wall palettes (calibrated to read clearly under ACES). */
export const DISTRICT_WALL_PALETTES = [
  "#e9d9bd", // warm cream
  "#bdd1ba", // sage green
  "#e2bfa5", // soft terracotta peach
  "#b8cadb", // dusty sky blue
  "#ecc9ab", // apricot peach
  "#dfd1a7", // muted ochre yellow
  "#c6ccc6", // soft cement grey-green
  "#b3dad0", // tropical mint
  "#ebd99b", // warm butter yellow
  "#d1b9a2", // warm sandstone mocha
] as const;

/** 5 classic Indonesian roof tile colors. */
export const DISTRICT_ROOF_PALETTES = [
  "#b3543d", // terracotta red
  "#6e4d42", // dark brown
  "#4f5f70", // slate blue-grey
  "#3d634d", // muted forest green
  "#8e4132", // deep clay
] as const;

/** Base local dimensions per architectural type (width = local X, depth = local Z). */
export const HOUSE_TYPE_DIMS: Record<HouseArchType, { w: number; d: number; wallH: number; roofH: number }> = {
  0: { w: 5.6, d: 5.0, wallH: 2.75, roofH: 1.55 }, // pelana standard
  1: { w: 5.8, d: 5.3, wallH: 2.65, roofH: 1.72 }, // limas / joglo mini
  2: { w: 5.4, d: 5.1, wallH: 4.55, roofH: 1.5 }, // 2-story compact house
};

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeHouse(
  id: string,
  block: string,
  x: number,
  z: number,
  rotY: number,
  minScale: number,
  maxScale: number,
  rnd: () => number,
): DistrictHouseSpec {
  const typeRoll = rnd();
  const type: HouseArchType = typeRoll < 0.48 ? 0 : typeRoll < 0.78 ? 1 : 2;
  const scale = Number((minScale + rnd() * (maxScale - minScale)).toFixed(3));
  const dims = HOUSE_TYPE_DIMS[type];
  const rotated90 = Math.abs(Math.sin(rotY)) > 0.7;
  const halfX = Number((((rotated90 ? dims.d : dims.w) * scale) * 0.5).toFixed(2));
  const halfZ = Number((((rotated90 ? dims.w : dims.d) * scale) * 0.5).toFixed(2));
  return {
    id,
    block,
    pos: [x, 0.08, z],
    rotY,
    scale,
    type,
    paletteIdx: Math.floor(rnd() * DISTRICT_WALL_PALETTES.length),
    roofIdx: Math.floor(rnd() * DISTRICT_ROOF_PALETTES.length),
    litAtDusk: rnd() < 0.48,
    halfX,
    halfZ,
  };
}

/**
 * 58 verified procedural neighborhood houses filling Kota Rongawi's residential blocks:
 * Kav. W1 (12), Behind Main St. W (6), Behind Main St. E (3), Blok U (10),
 * Kav. E1 (12), Kav. E2 (6), Blok Z1 (5, clear of SE Bundaran arc), Blok Z2 (4).
 * Kav. NW & Kav. NE stay open for future tall skyline buildings.
 */
export const DISTRICT_HOUSES: DistrictHouseSpec[] = (() => {
  const rnd = seeded(20261228);
  const out: DistrictHouseSpec[] = [];

  // 1. Kav. W1 (X: -63.75..-42.25, Z: -33.75..16.75) — 2 rows x 6 = 12 houses
  const w1Zs = [-28.5, -20.5, -12.5, -4.5, 3.5, 11.5];
  w1Zs.forEach((z, i) => {
    out.push(makeHouse(`w1_w_${i}`, "W1", -59.6, z, -Math.PI / 2, 0.92, 1.03, rnd));
    out.push(makeHouse(`w1_e_${i}`, "W1", -46.4, z, Math.PI / 2, 0.92, 1.03, rnd));
  });

  // 2. Behind Main Street West (X: -21.75..-12.5, faces Jl. Dalam Barat) — 6 houses
  [-28.5, -20.5, -12.5, -4.5, 3.5, 11.5].forEach((z, i) => {
    out.push(makeHouse(`msw_${i}`, "MSW", -17.6, z, -Math.PI / 2, 0.9, 0.98, rnd));
  });

  // 3. Behind Main Street East (north of Ambatu, faces Jl. Blok U) — 3 houses
  [-28.5, -20.5, -12.5].forEach((z, i) => {
    out.push(makeHouse(`mse_${i}`, "MSE", 17.5, z, Math.PI / 2, 0.9, 0.98, rnd));
  });

  // 4. Blok U North (Z: -70.75..-42.25) & South (Z: -33.75..17.75), narrow X: 30.25..37.75 — 10 houses
  [-65.0, -56.5, -48.0].forEach((z, i) => {
    const face = i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
    out.push(makeHouse(`un_${i}`, "UN", 34.0, z, face, 0.88, 0.95, rnd));
  });
  [-28.5, -21.7, -14.9, -8.1, -1.3, 5.5, 12.3].forEach((z, i) => {
    const face = i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
    out.push(makeHouse(`us_${i}`, "US", 34.0, z, face, 0.88, 0.95, rnd));
  });

  // 5. Kav. E1 (X: 46.25..63.75, Z: -33.75..17.75) — 2 rows x 6 = 12 houses
  [-28.0, -19.6, -11.2, -2.8, 5.6, 13.4].forEach((z, i) => {
    out.push(makeHouse(`e1_w_${i}`, "E1", 50.4, z, -Math.PI / 2, 0.9, 1.0, rnd));
    out.push(makeHouse(`e1_e_${i}`, "E1", 59.6, z, Math.PI / 2, 0.9, 1.0, rnd));
  });

  // 6. Kav. E2 (X: 46.25..63.75, Z: 49.25..75.75) — 2 rows x 3 = 6 houses
  [54.2, 62.5, 70.8].forEach((z, i) => {
    out.push(makeHouse(`e2_w_${i}`, "E2", 50.4, z, -Math.PI / 2, 0.9, 1.0, rnd));
    out.push(makeHouse(`e2_e_${i}`, "E2", 59.6, z, Math.PI / 2, 0.9, 1.0, rnd));
  });

  // 7. Blok Z1 (X: 4.25..17.75, Z: 49.25..75.75) — 5 houses clearing Bundaran SE sidewalk arc (R = 13.0)
  [62.5, 70.8].forEach((z, i) => {
    out.push(makeHouse(`z1_w_${i}`, "Z1", 7.75, z, -Math.PI / 2, 0.86, 0.92, rnd));
  });
  [55.2, 63.0, 70.8].forEach((z, i) => {
    out.push(makeHouse(`z1_e_${i}`, "Z1", 14.25, z, Math.PI / 2, 0.86, 0.92, rnd));
  });

  // 8. Blok Z2 (X: 26.25..37.75, Z: 49.25..75.75) — 4 houses facing Jl. Rongawi Raya
  [52.8, 59.3, 65.8, 72.3].forEach((z, i) => {
    out.push(makeHouse(`z2_${i}`, "Z2", 32.0, z, Math.PI / 2, 0.88, 0.94, rnd));
  });

  return out;
})();

/** Narrow Blok EE green belt trees (X = -32.0, clear strip between Jl. Blok EE & Jl. Dalam Barat). */
export const BLOK_EE_TREES: InstanceSpec[] = [
  { pos: [-32.0, 0, -66.0], rotY: 0.4, scale: 0.72 },
  { pos: [-32.0, 0, -57.5], rotY: 1.8, scale: 0.78 },
  { pos: [-32.0, 0, -49.0], rotY: 2.9, scale: 0.74 },
  { pos: [-32.0, 0, -29.5], rotY: 0.9, scale: 0.76 },
  { pos: [-32.0, 0, -20.5], rotY: 2.2, scale: 0.8 },
  { pos: [-32.0, 0, -11.5], rotY: 1.1, scale: 0.74 },
  { pos: [-32.0, 0, -2.5], rotY: 2.7, scale: 0.78 },
  { pos: [-32.0, 0, 6.5], rotY: 0.6, scale: 0.76 },
  { pos: [-32.0, 0, 15.0], rotY: 1.9, scale: 0.72 },
];

/** True when (x, z) falls inside any DistrictHouse footprint (+ padding for meadow/grass exclusion). */
export function isInsideDistrictHouse(x: number, z: number, pad = 0.7): boolean {
  for (let i = 0; i < DISTRICT_HOUSES.length; i++) {
    const h = DISTRICT_HOUSES[i];
    if (Math.abs(x - h.pos[0]) < h.halfX + pad && Math.abs(z - h.pos[2]) < h.halfZ + pad) {
      return true;
    }
  }
  return false;
}
