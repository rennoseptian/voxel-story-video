export type RoadSegment = {
  id: string;
  axis: "x" | "z";
  /** Fixed coordinate perpendicular to axis (z if axis="x", x if axis="z"). */
  coord: number;
  start: number;
  end: number;
  /** Skip drawing outer end caps when joining Bundaran stubs directly. */
  trimStartCap?: boolean;
  trimEndCap?: boolean;
  label?: string;
};

export const ROAD_HALF_W = 2.75; // 5.5m wide asphalt (matches Main Street)
export const SIDEWALK_OUTER_W = 4.25; // 1.5m sidewalk each side

/**
 * Full Kota Rongawi road skeleton (136 x 155 m grid, X: -68..+68, Z: -75..+80).
 * Every segment is verified clear of SDN Rongawi 01, Main Street houses, Ambatu,
 * Future Home, Masjid Al-Ikhlas, Taman Rongawi, Ruko Timur, and Ruko Selatan.
 */
export const ROAD_SEGMENTS: RoadSegment[] = [
  // --- Horizontal (East-West) roads ---
  { id: "lingkar_utara", axis: "x", coord: -75, start: -68, end: 68, label: "JL. LINGKAR UTARA" },
  { id: "perempatan_sekolah", axis: "x", coord: -38, start: -68, end: 68, label: "JL. PEREMPATAN SEKOLAH" },
  { id: "sambung_barat", axis: "x", coord: 21, start: -68, end: -26 },
  { id: "sambung_timur", axis: "x", coord: 22, start: 26, end: 68 },
  // Outer extensions joining BundaranZone stubs (which cover X: -15..+15)
  { id: "rongawi_barat_arm", axis: "x", coord: 45, start: -68, end: -15, trimEndCap: true },
  { id: "rongawi_timur_arm", axis: "x", coord: 45, start: 15, end: 68, trimStartCap: true },
  { id: "lingkar_selatan", axis: "x", coord: 80, start: -68, end: 68, label: "JL. LINGKAR SELATAN" },

  // --- Vertical (North-South) roads ---
  { id: "pinggir_barat", axis: "z", coord: -68, start: -75, end: 80, label: "JL. PINGGIR BARAT" },
  { id: "blok_ee", axis: "z", coord: -38, start: -75, end: 80, label: "JL. BLOK EE" },
  { id: "dalam_barat", axis: "z", coord: -26, start: -75, end: 21 },
  // Outer extension of Jl. Rongawi Selatan joining BundaranZone stub (Z: 45..60)
  { id: "rongawi_selatan_arm", axis: "z", coord: 0, start: 60, end: 80, trimStartCap: true },
  { id: "blok_z", axis: "z", coord: 22, start: 45, end: 80, label: "JL. BLOK Z" },
  { id: "dalam_timur_u", axis: "z", coord: 26, start: -75, end: 22, label: "JL. BLOK U" },
  { id: "rongawi_raya", axis: "z", coord: 42, start: -75, end: 80, label: "JL. RONGAWI RAYA" },
  { id: "pinggir_timur", axis: "z", coord: 68, start: -75, end: 80, label: "JL. PINGGIR TIMUR" },
];

/** Existing vertical centerlines accounted for when splitting horizontal sidewalks (Main Street). */
const EXTRA_VERTICAL_CROSSINGS: { coord: number; start: number; end: number }[] = [
  { coord: 0, start: -46.2, end: 34.0 },
];

/** Splits [a, b] by subtracting a list of cutting intervals [c0, c1]. */
export function subtractIntervals(
  range: [number, number],
  cuts: [number, number][],
): [number, number][] {
  let out: [number, number][] = [range];
  for (const [c0, c1] of cuts) {
    const next: [number, number][] = [];
    for (const [a, b] of out) {
      if (c1 <= a || c0 >= b) {
        next.push([a, b]);
      } else {
        if (a < c0) next.push([a, c0]);
        if (b > c1) next.push([c1, b]);
      }
    }
    out = next;
  }
  return out.filter(([a, b]) => b - a > 0.08);
}

/** Returns perpendicular cuts that open mouths/corners along a road rail side (+1 or -1). */
export function getSidewalkCuts(seg: RoadSegment, side: 1 | -1): [number, number][] {
  const railCoord = seg.coord + side * (ROAD_HALF_W + 0.75);
  const cuts: [number, number][] = [];

  if (seg.axis === "x") {
    // Vertical roads cut horizontal rails to exact asphalt mouth width (ROAD_HALF_W)
    for (const other of ROAD_SEGMENTS) {
      if (other.axis !== "z") continue;
      if (other.coord < seg.start - 0.1 || other.coord > seg.end + 0.1) continue;
      if (railCoord >= other.start - 0.1 && railCoord <= other.end + 0.1) {
        cuts.push([other.coord - ROAD_HALF_W, other.coord + ROAD_HALF_W]);
      }
    }
    for (const ex of EXTRA_VERTICAL_CROSSINGS) {
      if (ex.coord < seg.start - 0.1 || ex.coord > seg.end + 0.1) continue;
      if (railCoord >= ex.start - 0.1 && railCoord <= ex.end + 0.1) {
        cuts.push([ex.coord - ROAD_HALF_W, ex.coord + ROAD_HALF_W]);
      }
    }
  } else {
    // Horizontal roads own their sidewalk corners out to SIDEWALK_OUTER_W
    for (const other of ROAD_SEGMENTS) {
      if (other.axis !== "x") continue;
      if (other.coord < seg.start - 0.1 || other.coord > seg.end + 0.1) continue;
      if (railCoord >= other.start - 0.1 && railCoord <= other.end + 0.1) {
        cuts.push([other.coord - SIDEWALK_OUTER_W, other.coord + SIDEWALK_OUTER_W]);
      }
    }
  }
  return cuts;
}

/** True when (x, z) lies inside any RoadNetwork asphalt lane. */
export function isOnRoadNetworkAsphalt(x: number, z: number): boolean {
  for (const s of ROAD_SEGMENTS) {
    if (s.axis === "x") {
      if (Math.abs(z - s.coord) < ROAD_HALF_W && x >= s.start - ROAD_HALF_W && x <= s.end + ROAD_HALF_W) {
        return true;
      }
    } else if (Math.abs(x - s.coord) < ROAD_HALF_W && z >= s.start - ROAD_HALF_W && z <= s.end + ROAD_HALF_W) {
      return true;
    }
  }
  return false;
}

/** True when (x, z) lies inside any RoadNetwork roadway + sidewalk (+ optional padding). */
export function isNearRoadNetwork(x: number, z: number, pad = 0.4): boolean {
  const w = SIDEWALK_OUTER_W + pad;
  for (const s of ROAD_SEGMENTS) {
    if (s.axis === "x") {
      if (Math.abs(z - s.coord) < w && x >= s.start - w && x <= s.end + w) return true;
    } else if (Math.abs(x - s.coord) < w && z >= s.start - w && z <= s.end + w) {
      return true;
    }
  }
  return false;
}
