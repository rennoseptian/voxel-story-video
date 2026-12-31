import { CITY, V3 } from "../../world/RongawiCity";
import { CharacterId } from "../../engine/models/BlockyCharacter";

export type LightingMode = "morning" | "afternoon" | "night";
export type CameraMode = "orbit" | "third_person" | "first_person";
export type QualityMode = "low" | "standard" | "cinematic";

export type Preset = {
  id: string;
  label: string;
  pos: V3;
  target: V3;
  groundY?: number;
};

export type CoordsInfo = { x: number; y: number; z: number; yawDeg: number };

export const PRESETS: Preset[] = [
  { id: "overview", label: "Overview Kota", pos: [20, 22, 18], target: [0, 1.5, -18], groundY: 0.12 },
  { id: "overview_all", label: "Peta Atas Penuh", pos: [0, 138, 92], target: [0, 0, 2], groundY: 0.12 },
  { id: "main_street", label: "Main Street", pos: [3.2, 0.12, -10], target: [0, 1.2, -32], groundY: 0.12 },
  { id: "school_gate", label: "Gerbang Sekolah", pos: [2.2, 0.12, -36], target: [0, 1.8, -56], groundY: 0.12 },
  { id: "classroom", label: "Dalam Kelas", pos: [0.0, 0.12, -54.8], target: [0, 1.2, -61.5], groundY: 0.12 },
  { id: "gang_ambatu", label: "Gang Ambatu", pos: [3.2, 0.12, -4.0], target: [14.0, 1.2, -3.4], groundY: 0.12 },
  { id: "ambatu_ext", label: "Rumah Ambatu (Luar)", pos: [10.0, 0.12, 2.5], target: [16.5, 1.6, -3.2], groundY: 0.12 },
  {
    id: "ambatu_int",
    label: "Rumah Ambatu (Dalam)",
    pos: CITY.ambatuHouse.toWorld([-0.2, 0.22, 1.2]),
    target: CITY.ambatuHouse.toWorld([-1.8, 1.15, 2.6]),
    groundY: 0.34,
  },
  { id: "sari_house", label: "Rumah Sari", pos: [-3.1, 0.12, -15.2], target: [-9.2, 1.4, -17.5], groundY: 0.12 },
  { id: "future_home", label: "Rumah Timur (Warga)", pos: [4.2, 0.12, 18.2], target: [11.5, 1.6, 13.0], groundY: 0.12 },
  { id: "bundaran", label: "Bundaran", pos: [3.5, 0.12, 31.5], target: [0, 1.8, 45], groundY: 0.12 },
  { id: "jl_barat", label: "Jl. Rongawi Barat", pos: [-24, 0.12, 41.5], target: [0, 1.8, 45], groundY: 0.12 },
  { id: "jl_timur", label: "Jl. Rongawi Timur", pos: [24, 0.12, 41.5], target: [0, 1.8, 45], groundY: 0.12 },
  { id: "jl_selatan", label: "Jl. Rongawi Selatan", pos: [3.5, 0.12, 66.0], target: [0, 1.8, 45], groundY: 0.12 },
  { id: "masjid", label: "Masjid", pos: [-21.5, 0.12, 42.0], target: [-21.5, 3.2, 33.5], groundY: 0.12 },
  { id: "taman", label: "Taman", pos: [-21.5, 0.12, 50.8], target: [-21.5, 1.5, 57.0], groundY: 0.12 },
  { id: "ruko_timur", label: "Ruko Timur", pos: [22.5, 0.12, 41.8], target: [25.5, 2.8, 35.8], groundY: 0.12 },
  { id: "ruko_selatan", label: "Ruko Selatan", pos: [-3.4, 0.12, 65.5], target: [-9.15, 2.8, 67.0], groundY: 0.12 },
  { id: "perempatan_sekolah", label: "Perempatan Sekolah", pos: [3.5, 0.12, -33.0], target: [-22, 1.4, -38], groundY: 0.12 },
  { id: "rongawi_raya", label: "Jl. Rongawi Raya", pos: [45.5, 0.12, 10.0], target: [42, 1.5, 45], groundY: 0.12 },
  { id: "kopdes_ext", label: "Kopdes (Luar)", pos: [-51.5, 0.12, 41.5], target: [-53.0, 2.2, 56.0], groundY: 0.12 },
  {
    id: "kopdes_int",
    label: "Kopdes (Gerai)",
    pos: [-52.0, 0.34, 55.9],
    target: [-55.0, 1.4, 57.5],
    groundY: 0.34,
  },
  {
    id: "kopdes_gudang",
    label: "Kopdes (Gudang)",
    pos: [-60.5, 0.28, 56.5],
    target: [-52.0, 1.6, 63.0],
    groundY: 0.28,
  },
  { id: "skyline_nw", label: "Skyline NW", pos: [-38.0, 0.12, -32.0], target: [-54.0, 12.0, -58.0], groundY: 0.12 },
  { id: "skyline_ne", label: "Skyline NE", pos: [38.0, 0.12, -32.0], target: [56.0, 11.0, -58.0], groundY: 0.12 },
];

export type LightingCfg = {
  label: string;
  bg: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  /** Direction toward the sun/moon, in degrees. The light, its shadow, the sky glow and the disc all use these. */
  sunElev: number;
  sunAzim: number;
  /** Direction toward the soft fill light (no shadow). */
  fillElev: number;
  fillAzim: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fillColor: string;
  fillIntensity: number;
  nightMode: boolean;
};

export const LIGHTING: Record<LightingMode, LightingCfg> = {
  morning: {
    label: "Pagi",
    bg: "#8ec5eb",
    fog: "#d8eaf6",
    fogNear: 68,
    fogFar: 185,
    sunColor: "#fff0d0",
    sunIntensity: 3.3,
    sunElev: 31.9,
    sunAzim: 209.8,
    hemiSky: "#b6d4f5",
    hemiGround: "#8a8675",
    hemiIntensity: 1.35,
    fillElev: 36.6,
    fillAzim: 68.9,
    fillColor: "#fff2de",
    fillIntensity: 0.62,
    nightMode: false,
  },
  afternoon: {
    label: "Sore",
    bg: "#d99b72",
    fog: "#e8b896",
    fogNear: 56,
    fogFar: 165,
    sunColor: "#ffb973",
    sunIntensity: 3.1,
    sunElev: 19.1,
    sunAzim: 223.8,
    hemiSky: "#a8bcd9",
    hemiGround: "#8a6f62",
    hemiIntensity: 1.42,
    fillElev: 32.1,
    fillAzim: 87.0,
    fillColor: "#ffd8b2",
    fillIntensity: 0.58,
    nightMode: false,
  },
  night: {
    label: "Malam",
    bg: "#0b1d2b",
    fog: "#163848",
    fogNear: 55,
    fogFar: 165,
    sunColor: "#9cbef5",
    sunIntensity: 1.55,
    sunElev: 26.5,
    sunAzim: 203.1,
    hemiSky: "#4d7c9e",
    hemiGround: "#26333d",
    hemiIntensity: 0.98,
    fillElev: 39.6,
    fillAzim: 55.6,
    fillColor: "#8eb4f0",
    fillIntensity: 0.35,
    nightMode: true,
  },
};

export const PLAYABLE_CHARS: { id: CharacterId; label: string }[] = [
  { id: "ambatu", label: "Ambatu" },
  { id: "reja", label: "Reja" },
  { id: "anton", label: "Anton" },
  { id: "student_a", label: "Sari" },
  { id: "fuad", label: "Fuad" },
  { id: "paksuki", label: "Pak Suki" },
];

export const NAV_KEYS = new Set([
  "w",
  "a",
  "s",
  "d",
  "q",
  "e",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "shift",
]);

export function normalizeAngleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
