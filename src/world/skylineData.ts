import type { V3 } from "./cityData";

export type SkylineStyle = "tower" | "office" | "apartment" | "commercial";

export type SkylineBuildingSpec = {
  id: string;
  lot: "NW" | "NE";
  pos: V3;
  /** Tower body footprint width (X) and depth (Z). Podium adds PODIUM_PAD on each side. */
  w: number;
  d: number;
  h: number;
  floors: number;
  style: SkylineStyle;
  wallColor: string;
  accentColor: string;
  podiumColor: string;
  hasBeacon: boolean;
  hasAntenna: boolean;
  hasWaterTank: boolean;
  seed: number;
};

/** Podium overhang beyond tower footprint on each horizontal side (m). */
export const SKYLINE_PODIUM_PAD = 0.35;
export const SKYLINE_PODIUM_H = 3.6;

/** Kavling paving rectangles aligned strictly inside RoadNetwork sidewalks. */
export const SKYLINE_LOTS = [
  { id: "NW", minX: -63.73, maxX: -42.27, minZ: -70.73, maxZ: -42.27 },
  { id: "NE", minX: 46.27, maxX: 63.73, minZ: -70.73, maxZ: -42.27 },
] as const;

/**
 * 8 stylized low-to-mid-rise skyline buildings filling Kav. NW & Kav. NE.
 * Gives Kota Rongawi a crisp "in this town" urban silhouette without overpowering SDN Rongawi 01.
 * Every podium footprint clears sidewalks by >= 0.9 m and neighboring buildings by >= 1.0 m.
 */
export const SKYLINE_BUILDINGS: SkylineBuildingSpec[] = [
  // --- Kav. NW (clear bounds X: -63.75..-42.25, Z: -70.75..-42.25) ---
  {
    id: "nw_tower_main",
    lot: "NW",
    pos: [-57.5, 0.08, -62.5],
    w: 9.2,
    d: 10.6,
    h: 29.0,
    floors: 9,
    style: "tower",
    wallColor: "#8b9bad",
    accentColor: "#2f3d4f",
    podiumColor: "#d9d4c9",
    hasBeacon: true,
    hasAntenna: true,
    hasWaterTank: false,
    seed: 1011,
  },
  {
    id: "nw_office_ne",
    lot: "NW",
    pos: [-47.4, 0.08, -63.2],
    w: 7.6,
    d: 9.2,
    h: 22.5,
    floors: 7,
    style: "office",
    wallColor: "#d6cfc2",
    accentColor: "#46525e",
    podiumColor: "#635c54",
    hasBeacon: false,
    hasAntenna: true,
    hasWaterTank: true,
    seed: 1022,
  },
  {
    id: "nw_mid_sw",
    lot: "NW",
    pos: [-58.2, 0.08, -49.5],
    w: 8.4,
    d: 9.6,
    h: 19.0,
    floors: 6,
    style: "apartment",
    wallColor: "#c2cfc6",
    accentColor: "#3f5349",
    podiumColor: "#dad4c8",
    hasBeacon: false,
    hasAntenna: false,
    hasWaterTank: true,
    seed: 1033,
  },
  {
    id: "nw_low_se",
    lot: "NW",
    pos: [-47.6, 0.08, -49.8],
    w: 7.8,
    d: 8.8,
    h: 13.5,
    floors: 4,
    style: "commercial",
    wallColor: "#d9b9a0",
    accentColor: "#6b4333",
    podiumColor: "#cfc6ba",
    hasBeacon: false,
    hasAntenna: false,
    hasWaterTank: true,
    seed: 1044,
  },

  // --- Kav. NE (clear bounds X: 46.25..63.75, Z: -70.75..-42.25) ---
  {
    id: "ne_tower_main",
    lot: "NE",
    pos: [58.6, 0.08, -62.4],
    w: 7.6,
    d: 10.6,
    h: 26.5,
    floors: 8,
    style: "tower",
    wallColor: "#9fb0bd",
    accentColor: "#344454",
    podiumColor: "#e3ddd1",
    hasBeacon: true,
    hasAntenna: true,
    hasWaterTank: false,
    seed: 2011,
  },
  {
    id: "ne_office_nw",
    lot: "NE",
    pos: [50.2, 0.08, -62.8],
    w: 5.4,
    d: 9.0,
    h: 17.5,
    floors: 5,
    style: "commercial",
    wallColor: "#e0d8c8",
    accentColor: "#5c4c3f",
    podiumColor: "#78695c",
    hasBeacon: false,
    hasAntenna: false,
    hasWaterTank: true,
    seed: 2022,
  },
  {
    id: "ne_apt_se",
    lot: "NE",
    pos: [58.5, 0.08, -49.6],
    w: 7.6,
    d: 9.6,
    h: 21.0,
    floors: 6,
    style: "apartment",
    wallColor: "#bcc7d4",
    accentColor: "#3d4a5c",
    podiumColor: "#d9d4cb",
    hasBeacon: false,
    hasAntenna: true,
    hasWaterTank: true,
    seed: 2033,
  },
  {
    id: "ne_office_sw",
    lot: "NE",
    pos: [50.2, 0.08, -49.6],
    w: 5.4,
    d: 8.4,
    h: 14.0,
    floors: 4,
    style: "office",
    wallColor: "#c8cbbd",
    accentColor: "#4b5245",
    podiumColor: "#dedad0",
    hasBeacon: false,
    hasAntenna: false,
    hasWaterTank: false,
    seed: 2044,
  },
];

/** True when (x, z) lies inside Kav. NW or Kav. NE skyline plazas. */
export function isInSkylineLot(x: number, z: number, pad = 0.2): boolean {
  for (let i = 0; i < SKYLINE_LOTS.length; i++) {
    const l = SKYLINE_LOTS[i];
    if (x > l.minX - pad && x < l.maxX + pad && z > l.minZ - pad && z < l.maxZ + pad) {
      return true;
    }
  }
  return false;
}
