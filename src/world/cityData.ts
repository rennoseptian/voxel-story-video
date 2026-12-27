import { DESK_POSITIONS } from "../engine/scenes/RongawiClassroom";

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
  // School front lawns
  { pos: [-11.5, 0, -42.5], rotY: 0.7, scale: 0.76 },
  { pos: [9.5, 0, -42.5], rotY: 1.9, scale: 0.74 },
  // Ambatu's yard accent & behind-house skyline trees
  { pos: [12.8, 0, -9.2], rotY: 1.2, scale: 0.64 },
  { pos: [-14.5, 0, -21.5], rotY: 0.8, scale: 0.78 },
  { pos: [14.5, 0, -21.5], rotY: 1.9, scale: 0.78 },
  { pos: [-17.5, 0, -29.0], rotY: 0.5, scale: 0.85 },
  { pos: [-17.5, 0, -13.0], rotY: 2.1, scale: 0.88 },
  { pos: [-17.5, 0, 4.5], rotY: 1.1, scale: 0.86 },
  { pos: [-17.5, 0, 21.0], rotY: 2.8, scale: 0.84 },
  { pos: [17.5, 0, -29.0], rotY: 1.5, scale: 0.85 },
  { pos: [17.5, 0, 22.0], rotY: 0.3, scale: 0.84 },
  // Future Home sunny front yard accent & horizon treeline
  { pos: [5.8, 0, 18.2], rotY: 0.6, scale: 0.62 },
  { pos: [0.0, 0, 34.0], rotY: 1.1, scale: 0.92 },
  { pos: [0.0, 0, -69.5], rotY: 2.0, scale: 0.95 },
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
  // Main Street West & East yard tufts behind fences (|x| = 4.6..5.4)
  ...[-36, -31, -27, -23, -20.5, -14.2, -10.5, -6.5, -2.5, 2.5, 7.0, 11.5, 16.0, 21.0].flatMap((z, i) => {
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

/** Dense lawn tufts scattered (seeded) over the yards, away from roads, alleys and houses. */
export const GRASS_SCATTER: InstanceSpec[] = (() => {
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
    blocked.push([Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1]);
  };
  SARI_HOUSE_SPOTS.forEach((h) => addRect(h.pos, h.rotY, h.scale ?? 1, [-3.7, 3.7, -3.2, 4.2]));
  addRect(CITY.ambatuHouse.pos, CITY.ambatuHouse.rotY, 1, [-3.9, 3.9, -3.6, 5.28]);
  addRect(CITY.futureHome.pos, CITY.futureHome.rotY, 1, [-4.1, 4.1, -3.8, 5.0]);
  let a = 20260101;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: InstanceSpec[] = [];
  for (let i = 0; i < 1400 && out.length < 420; i++) {
    const x = -27 + rnd() * 54;
    const z = -44 + rnd() * 75;
    if (Math.abs(x) < 5.0) continue; // street, sidewalks, fences
    if (x > 3.9 && x < 12.5 && z > -6.0 && z < -0.4) continue; // Gang Ambatu
    if (blocked.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) continue;
    out.push({ pos: [x, -0.03, z], rotY: rnd() * Math.PI * 2, scale: 0.9 + rnd() * 0.7 });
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
