import { DESK_POSITIONS } from "../engine/scenes/RongawiClassroom";
import { isNearRoadNetwork } from "./roadNetworkData";
import { BLOK_EE_TREES, isInsideDistrictHouse } from "./districtData";
import { isInSkylineLot } from "./skylineData";

export type V3 = [number, number, number];
export type InstanceSpec = { pos: V3; rotY: number; scale: number };

export type TransformAnchor = {
  pos: V3;
  rotY: number;
  toWorld: (local: V3) => V3;
};

export function makeAnchor(pos: V3, rotY: number): TransformAnchor {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    pos,
    rotY,
    toWorld: (local: V3): V3 => [
      pos[0] + local[0] * c + local[2] * s,
      pos[1] + local[1],
      pos[2] - local[0] * s + local[2] * c,
    ],
  };
}

/** Fixed persistent coordinates for Kota Rongawi — every story only moves cameras & characters here. */
export const CITY = {
  school: makeAnchor([0, 0, -58], 0),
  sariHouse: makeAnchor([-9.2, 0.08, -17.5], Math.PI / 2),
  sariGatePos: [-4.35, 0.12, -17.5] as V3,
  ambatuHouse: makeAnchor([16.5, 0.12, -3.2], -Math.PI / 2),
  futureHome: makeAnchor([11.5, 0.08, 13.0], -Math.PI / 2),
  bundaran: makeAnchor([0, 0, 45], 0),
  masjid: makeAnchor([-21.5, 0.08, 33.5], 0),
  taman: makeAnchor([-21.5, 0.0, 57.0], 0),
  rukoTimur: makeAnchor([25.5, 0.08, 35.8], 0),
  rukoSelatan: makeAnchor([-9.15, 0.08, 67.0], Math.PI / 2),
  kopdes: makeAnchor([-53.0, 0.0, 61.6], Math.PI), // Kav. SW facing North onto Jl. Rongawi Barat
  streetY: 0.12,
  roadY: 0.02,
  seatWorld: (i: number): V3 => [DESK_POSITIONS[i][0], 0, DESK_POSITIONS[i][2] - 58 + 0.52],
} as const;

export const SARI_HOUSE_SPOTS: InstanceSpec[] = [
  { pos: [-9.2, 0.08, -25.6], rotY: Math.PI / 2, scale: 1 },
  { pos: CITY.sariHouse.pos, rotY: CITY.sariHouse.rotY, scale: 1 },
  { pos: [-9.2, 0.08, 0.2], rotY: Math.PI / 2, scale: 1 },
  { pos: [-9.2, 0.08, 18.2], rotY: Math.PI / 2, scale: 1 },
  { pos: [9.2, 0.08, -25.6], rotY: -Math.PI / 2, scale: 1 },
  { pos: [9.2, 0.08, -16.8], rotY: -Math.PI / 2, scale: 1 },
  { pos: [8.4, 0.08, -9.2], rotY: -Math.PI / 2, scale: 0.85 },
  { pos: [8.4, 0.08, 3.6], rotY: -Math.PI / 2, scale: 0.85 },
  { pos: [9.8, 0.08, 24.5], rotY: -Math.PI / 2, scale: 1 },
];

export const TREE_SPOTS: InstanceSpec[] = [
  // Schoolyard trees (seen out classroom windows!)
  { pos: [-17.2, 0, -61.5], rotY: 0.4, scale: 0.72 },
  { pos: [-17.0, 0, -51.5], rotY: 1.8, scale: 0.78 },
  { pos: [-11.5, 0, -64.8], rotY: 2.5, scale: 0.75 },
  { pos: [12.4, 0, -61.8], rotY: 0.9, scale: 0.78 },
  { pos: [12.2, 0, -49.2], rotY: 2.2, scale: 0.74 },
  // Extra skyline trees behind & beside SDN Rongawi 01
  { pos: [16.8, 0, -58.5], rotY: 1.4, scale: 0.88 },
  { pos: [16.5, 0, -48.0], rotY: 2.7, scale: 0.82 },
  { pos: [-8.0, 0, -69.2], rotY: 0.6, scale: 0.92 },
  { pos: [8.0, 0, -69.2], rotY: 1.8, scale: 0.94 },
  // School front lawns (clear of Z=-38 Perempatan Sekolah sidewalk)
  { pos: [-11.5, 0, -43.8], rotY: 0.7, scale: 0.76 },
  { pos: [9.5, 0, -43.8], rotY: 1.9, scale: 0.74 },
  // Ambatu's yard accent & clear outer skyline trees (6 old behind-house trees removed to clear MSW/MSE houses)
  { pos: [12.8, 0, -9.2], rotY: 1.2, scale: 0.64 },
  { pos: [-17.5, 0, 21.0], rotY: 2.8, scale: 0.84 },
  { pos: [17.5, 0, 22.0], rotY: 0.3, scale: 0.84 },
  // Future Home sunny front yard accent & horizon treeline (moved off Z=34 connector road!)
  { pos: [5.8, 0, 18.2], rotY: 0.6, scale: 0.62 },
  { pos: [-2.6, 0.16, 43.2], rotY: 1.1, scale: 0.72 },
  { pos: [2.6, 0.16, 46.8], rotY: 2.7, scale: 0.68 },
  // Taman Rongawi framing shade trees (backlit canopy over flower meadow)
  { pos: [-27.5, 0, 51.8], rotY: 0.5, scale: 0.88 },
  { pos: [-15.5, 0, 51.8], rotY: 2.1, scale: 0.84 },
  { pos: [-27.5, 0, 62.5], rotY: 1.4, scale: 0.9 },
  { pos: [-15.5, 0, 62.5], rotY: 3.0, scale: 0.86 },
  // Narrow Blok EE green belt trees between Jl. Blok EE & Jl. Dalam Barat
  ...BLOK_EE_TREES,
  { pos: [-32.0, 0, 27.5], rotY: 0.7, scale: 0.76 },
  { pos: [-32.0, 0, 34.5], rotY: 2.3, scale: 0.74 },
  { pos: [-32.0, 0, 53.0], rotY: 1.4, scale: 0.8 },
  { pos: [-32.0, 0, 61.5], rotY: 2.8, scale: 0.76 },
  { pos: [-32.0, 0, 70.0], rotY: 0.5, scale: 0.78 },
  // Flanking schoolyard outer green strips (clear of fences & neighboring roads)
  { pos: [-19.2, 0, -65.5], rotY: 0.6, scale: 0.74 },
  { pos: [-19.2, 0, -57.5], rotY: 1.9, scale: 0.78 },
  { pos: [-19.2, 0, -49.5], rotY: 2.6, scale: 0.74 },
  { pos: [-19.2, 0, -44.2], rotY: 1.1, scale: 0.7 },
  { pos: [18.8, 0, -65.0], rotY: 0.8, scale: 0.76 },
  { pos: [18.8, 0, -52.5], rotY: 2.2, scale: 0.76 },
  // Empty green block W2 north of Kopdes & Jl. Rongawi Barat
  { pos: [-59.5, 0, 31.0], rotY: 0.4, scale: 0.86 },
  { pos: [-53.0, 0, 29.8], rotY: 1.7, scale: 0.9 },
  { pos: [-46.5, 0, 31.0], rotY: 2.9, scale: 0.84 },
  { pos: [-59.5, 0, 37.2], rotY: 1.2, scale: 0.8 },
  { pos: [-46.5, 0, 37.2], rotY: 2.5, scale: 0.82 },
  // Behind Kopdes Merah Putih (south green strip)
  { pos: [-59.5, 0, 72.4], rotY: 0.9, scale: 0.78 },
  { pos: [-53.0, 0, 72.4], rotY: 2.1, scale: 0.82 },
  { pos: [-46.5, 0, 72.4], rotY: 1.5, scale: 0.76 },
  // South of Taman Rongawi & behind north of Ruko Timur
  { pos: [-29.5, 0, 70.5], rotY: 0.3, scale: 0.84 },
  { pos: [-23.0, 0, 71.8], rotY: 1.8, scale: 0.88 },
  { pos: [-16.8, 0, 70.5], rotY: 2.7, scale: 0.82 },
  { pos: [18.5, 0, 28.8], rotY: 1.0, scale: 0.76 },
  { pos: [26.5, 0, 28.8], rotY: 2.4, scale: 0.78 },
  { pos: [34.0, 0, 28.8], rotY: 0.6, scale: 0.74 },
  { pos: [0.0, 0, -69.5], rotY: 2.0, scale: 0.95 },
];

/** Instanced tropical shrub clusters softening empty corners around Taman, Masjid, Kopdes & W2. */
export const SHRUB_SPOTS: InstanceSpec[] = [
  // Taman Rongawi borders
  { pos: [-28.2, 0.02, 54.5], rotY: 0.4, scale: 1.05 },
  { pos: [-28.4, 0.02, 59.5], rotY: 1.9, scale: 0.95 },
  { pos: [-25.0, 0.02, 64.2], rotY: 0.9, scale: 1.1 },
  { pos: [-18.2, 0.02, 64.2], rotY: 2.5, scale: 1.0 },
  { pos: [-26.2, 0.02, 50.8], rotY: 1.2, scale: 0.9 },
  { pos: [-17.2, 0.02, 50.8], rotY: 2.8, scale: 0.92 },
  // Masjid courtyard outer corners
  { pos: [-29.8, 0.02, 39.2], rotY: 0.7, scale: 0.95 },
  { pos: [-29.8, 0.02, 28.2], rotY: 2.1, scale: 1.0 },
  { pos: [-13.2, 0.02, 28.2], rotY: 1.3, scale: 0.9 },
  // South of Taman meadow hedges
  { pos: [-26.5, 0.02, 69.2], rotY: 0.5, scale: 1.12 },
  { pos: [-20.0, 0.02, 69.5], rotY: 1.8, scale: 1.05 },
  { pos: [-15.8, 0.02, 72.2], rotY: 2.6, scale: 0.95 },
  { pos: [-30.6, 0.02, 66.8], rotY: 0.9, scale: 1.0 },
  // W2 green pocket north of Kopdes
  { pos: [-61.5, 0.02, 34.0], rotY: 0.3, scale: 1.15 },
  { pos: [-56.2, 0.02, 33.4], rotY: 1.5, scale: 1.08 },
  { pos: [-50.0, 0.02, 33.6], rotY: 2.2, scale: 1.1 },
  { pos: [-44.5, 0.02, 34.0], rotY: 0.8, scale: 1.0 },
  { pos: [-56.8, 0.02, 39.2], rotY: 2.9, scale: 0.88 },
  { pos: [-49.2, 0.02, 39.2], rotY: 1.1, scale: 0.88 },
  // Behind Kopdes south edge
  { pos: [-61.8, 0.02, 71.2], rotY: 0.6, scale: 0.95 },
  { pos: [-56.2, 0.02, 71.2], rotY: 1.9, scale: 1.05 },
  { pos: [-49.8, 0.02, 71.2], rotY: 2.7, scale: 1.0 },
  { pos: [-44.2, 0.02, 71.2], rotY: 0.4, scale: 0.95 },
  // Blok EE green belt accents
  { pos: [-32.0, 0.02, -61.8], rotY: 0.8, scale: 0.95 },
  { pos: [-32.0, 0.02, -53.2], rotY: 2.0, scale: 0.92 },
  { pos: [-32.0, 0.02, -25.0], rotY: 1.3, scale: 0.96 },
  { pos: [-32.0, 0.02, -16.0], rotY: 2.6, scale: 0.9 },
  { pos: [-32.0, 0.02, -7.0], rotY: 0.4, scale: 0.98 },
  { pos: [-32.0, 0.02, 2.0], rotY: 1.7, scale: 0.94 },
  { pos: [-32.0, 0.02, 10.8], rotY: 2.9, scale: 0.92 },
  { pos: [-32.0, 0.02, 31.0], rotY: 0.5, scale: 0.95 },
  { pos: [-32.0, 0.02, 57.2], rotY: 1.6, scale: 1.0 },
  { pos: [-32.0, 0.02, 65.8], rotY: 2.4, scale: 0.98 },
  // Schoolyard flanking strips & behind Ruko Timur
  { pos: [-19.2, 0.02, -61.5], rotY: 1.1, scale: 0.9 },
  { pos: [-19.2, 0.02, -53.5], rotY: 2.3, scale: 0.92 },
  { pos: [18.8, 0.02, -61.0], rotY: 0.7, scale: 0.92 },
  { pos: [18.8, 0.02, -49.5], rotY: 1.9, scale: 0.9 },
  { pos: [22.5, 0.02, 29.0], rotY: 0.4, scale: 0.92 },
  { pos: [30.2, 0.02, 29.0], rotY: 2.1, scale: 0.94 },
];

export const GRASS_SPOTS: InstanceSpec[] = [
  // Schoolyard tree bases & fence edges
  ...[-17.2, -11.5].flatMap((x, i) => [
    { pos: [x - 0.6, -0.03, -61.5 + i * 0.4] as V3, rotY: 0.4 + i, scale: 1.05 },
    { pos: [x + 0.6, -0.03, -61.0 + i * 0.4] as V3, rotY: 1.9 + i, scale: 0.9 },
  ]),
  { pos: [-17.0, -0.03, -51.1], rotY: 0.8, scale: 1.1 },
  { pos: [-16.3, -0.03, -52.0], rotY: 2.2, scale: 0.95 },
  { pos: [-10.8, -0.03, -64.4], rotY: 1.3, scale: 1.0 },
  { pos: [9.4, -0.03, -58.2], rotY: 0.6, scale: 1.05 },
  { pos: [9.6, -0.03, -49.3], rotY: 2.1, scale: 1.0 },
  // School front lawn & yard edge
  ...[-15.5, -13.0, -10.5, -8.0, -5.5, 5.5, 8.0, 10.5].map((x, i) => ({
    pos: [x, -0.03, -45.6 + (i % 2) * 0.35] as V3,
    rotY: i * 0.9,
    scale: 0.85 + (i % 3) * 0.12,
  })),
  // Main Street West & East yard tufts behind fences (|x| = 4.6..5.4, clear of Z=-38 road)
  ...[-31, -27, -23, -20.5, -14.2, -10.5, -6.5, -2.5, 2.5, 7.0, 11.5, 16.0, 21.0].flatMap((z, i) => {
    const out: InstanceSpec[] = [
      { pos: [-4.75, -0.03, z] as V3, rotY: i * 1.1, scale: 0.9 + (i % 3) * 0.1 },
    ];
    if (z < -5.8 || z > -0.6) {
      out.push({ pos: [4.75, -0.03, z + 0.5] as V3, rotY: i * 1.7 + 0.5, scale: 0.9 + ((i + 1) % 3) * 0.1 });
    }
    return out;
  }),
  // Gang Ambatu edges & Ambatu yard plinth tufts
  { pos: [12.4, -0.03, -5.7], rotY: 0.4, scale: 1.0 },
  { pos: [12.4, -0.03, -1.6], rotY: 1.8, scale: 0.95 },
  { pos: [14.8, -0.03, -9.4], rotY: 0.9, scale: 1.1 },
  // Future Home front garden
  { pos: [6.4, -0.03, 9.6], rotY: 0.7, scale: 1.05 },
  { pos: [6.2, -0.03, 14.8], rotY: 1.9, scale: 1.0 },
  { pos: [7.2, -0.03, 16.5], rotY: 2.6, scale: 1.15 },
];

/** Dense lawn tufts scattered (seeded) over the yards, away from roads, alleys, Bundaran and houses. */
function isBlockedForMeadow(
  x: number,
  z: number,
  blocked: [number, number, number, number][],
): boolean {
  if (Math.abs(x) < 4.9 && z > -46.5 && z < 77.5) return true; // Main Street + South branch
  if (x > 3.9 && x < 12.5 && z > -6.0 && z < -0.4) return true; // Gang Ambatu
  if (Math.hypot(x, z - 45) < 13.6) return true; // Bundaran ring + sidewalks (has its own island tufts)
  if (isNearRoadNetwork(x, z, 0.5)) return true; // Full Kota Rongawi road skeleton + sidewalks
  if (x > -29.5 && x < -13.5 && z > 26.8 && z < 41.0) return true; // Masjid Al-Ikhlas courtyard
  if (Math.hypot(x + 21.5, z - 57.0) < 4.2) return true; // Taman circular plaza & gazebo
  if (Math.abs(x + 21.5) < 1.35 && z > 49.0 && z < 54.0) return true; // Taman north walkway
  if (Math.abs(z - 57.0) < 1.2 && x > -18.0 && x < -13.5) return true; // Taman east walkway
  if (x > 15.0 && x < 36.2 && z > 32.0 && z < 41.0) return true; // Ruko Timur
  if (x > -13.0 && x < -4.0 && z > 59.0 && z < 75.0) return true; // Ruko Selatan
  if (x > -63.4 && x < -42.6 && z > 49.0 && z < 68.6) return true; // Kopdes Merah Putih + parking lot
  if (isInsideDistrictHouse(x, z, 0.6)) return true; // 58 residential district houses
  if (isInSkylineLot(x, z, 0.4)) return true; // Kav. NW & Kav. NE skyline plazas
  if (blocked.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) return true;
  return false;
}

function buildHouseBlocks(): [number, number, number, number][] {
  const blocked: [number, number, number, number][] = [];
  const addRect = (pos: V3, rotY: number, s: number, b: [number, number, number, number]) => {
    const c = Math.cos(rotY);
    const sn = Math.sin(rotY);
    const xs: number[] = [];
    const zs: number[] = [];
    for (const lx of [b[0], b[1]]) {
      for (const lz of [b[2], b[3]]) {
        xs.push(pos[0] + lx * s * c + lz * s * sn);
        zs.push(pos[2] - lx * s * sn + lz * s * c);
      }
    }
    blocked.push([Math.min(...xs) - 0.85, Math.max(...xs) + 0.85, Math.min(...zs) - 0.85, Math.max(...zs) + 0.85]);
  };
  SARI_HOUSE_SPOTS.forEach((h) => addRect(h.pos, h.rotY, h.scale ?? 1, [-3.6, 3.6, -3.1, 4.1]));
  addRect(CITY.ambatuHouse.pos, CITY.ambatuHouse.rotY, 1, [-3.9, 3.9, -3.6, 5.28]);
  addRect(CITY.futureHome.pos, CITY.futureHome.rotY, 1, [-4.1, 4.1, -3.8, 5.0]);
  return blocked;
}

function makeSeeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const GRASS_SCATTER: InstanceSpec[] = (() => {
  const blocked = buildHouseBlocks();
  const rnd = makeSeeded(20260101);
  const out: InstanceSpec[] = [];

  // 1) Dense lush meadow patch at future Taman / Alun-alun Barat Daya (X: -29..-14, Z: 50.5..64)
  for (let i = 0; i < 360 && out.length < 180; i++) {
    const x = -29 + rnd() * 15;
    const z = 50.5 + rnd() * 13.5;
    if (isBlockedForMeadow(x, z, blocked)) continue;
    out.push({ pos: [x, -0.04, z], rotY: rnd() * Math.PI * 2, scale: 0.95 + rnd() * 0.65 });
  }

  // 2) Wide lush city yards across Main Street, school front lawns & Bundaran corners
  for (let i = 0; i < 2400 && out.length < 960; i++) {
    const x = -36 + rnd() * 72;
    const z = -46 + rnd() * 114;
    if (isBlockedForMeadow(x, z, blocked)) continue;
    out.push({ pos: [x, -0.04, z], rotY: rnd() * Math.PI * 2, scale: 0.85 + rnd() * 0.72 });
  }
  return out;
})();

export type FlowerEntry = InstanceSpec & { variant: "white" | "pink" | "yellow" };

/** Seeded daisy/wildflower clusters concentrated in Taman, Main Street yards, school lawns & Future Home. */
export const FLOWER_SPOTS: FlowerEntry[] = (() => {
  const blocked = buildHouseBlocks();
  const rnd = makeSeeded(778899);
  const variants: ("white" | "pink" | "yellow")[] = ["white", "pink", "yellow"];
  const pick = () => {
    const r = rnd();
    return r < 0.44 ? variants[0] : r < 0.78 ? variants[1] : variants[2];
  };
  const out: FlowerEntry[] = [];

  // 1) Dense flowering meadow in Taman Barat Daya (X: -29..-14, Z: 50.5..64)
  for (let i = 0; i < 240 && out.length < 130; i++) {
    const x = -28.8 + rnd() * 14.6;
    const z = 50.6 + rnd() * 13.2;
    if (isBlockedForMeadow(x, z, blocked)) continue;
    out.push({ pos: [x, -0.03, z], rotY: rnd() * Math.PI * 2, scale: 0.72 + rnd() * 0.5, variant: pick() });
  }

  // 2) Future Home front garden & school front lawn accents
  for (let i = 0; i < 80 && out.length < 170; i++) {
    const x = 4.9 + rnd() * 4.0;
    const z = 7.5 + rnd() * 10.5;
    if (isBlockedForMeadow(x, z, blocked)) continue;
    out.push({ pos: [x, -0.03, z], rotY: rnd() * Math.PI * 2, scale: 0.68 + rnd() * 0.45, variant: pick() });
  }
  for (let i = 0; i < 90 && out.length < 210; i++) {
    const x = (rnd() < 0.5 ? -1 : 1) * (5.2 + rnd() * 10.5);
    const z = -46.0 + rnd() * 4.8;
    if (isBlockedForMeadow(x, z, blocked)) continue;
    out.push({ pos: [x, -0.03, z], rotY: rnd() * Math.PI * 2, scale: 0.66 + rnd() * 0.44, variant: pick() });
  }

  // 3) Scattered flowers along Main Street house borders & surrounding yards
  for (let i = 0; i < 800 && out.length < 350; i++) {
    const x = -32 + rnd() * 64;
    const z = -43 + rnd() * 108;
    if (isBlockedForMeadow(x, z, blocked)) continue;
    out.push({ pos: [x, -0.03, z], rotY: rnd() * Math.PI * 2, scale: 0.65 + rnd() * 0.48, variant: pick() });
  }
  return out;
})();

/** Deterministic pseudo-random exterior porch lamp state for dusk (sore). */
export function isDuskLampOn(idx: number, duskSeed: number): boolean {
  let a = ((duskSeed * 73856093) ^ ((idx + 1) * 19349663)) >>> 0;
  a = Math.imul(a ^ (a >>> 15), a | 1) >>> 0;
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296 < 0.5;
}
