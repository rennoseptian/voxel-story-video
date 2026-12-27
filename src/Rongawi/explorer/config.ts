import { CITY, V3 } from "../../world/RongawiCity";
import { CharacterId } from "../../engine/models/BlockyCharacter";

export type LightingMode = "morning" | "afternoon" | "night";
export type CameraMode = "orbit" | "third_person" | "first_person";
export type QualityMode = "low" | "standard";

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
  { id: "future_home", label: "Rumah Masa Depan", pos: [4.2, 0.12, 18.2], target: [11.5, 1.6, 13.0], groundY: 0.12 },
];

export type LightingCfg = {
  label: string;
  bg: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunElev: number;
  sunAzim: number;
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
    sunElev: 40,
    sunAzim: 222,
    hemiSky: "#b6d4f5",
    hemiGround: "#8a8675",
    hemiIntensity: 1.35,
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
    sunElev: 23,
    sunAzim: 238,
    hemiSky: "#a8bcd9",
    hemiGround: "#8a6f62",
    hemiIntensity: 1.42,
    fillColor: "#ffd8b2",
    fillIntensity: 0.58,
    nightMode: false,
  },
  night: {
    label: "Malam",
    bg: "#0e182e",
    fog: "#152340",
    fogNear: 55,
    fogFar: 165,
    sunColor: "#9cbef5",
    sunIntensity: 1.55,
    sunElev: 34,
    sunAzim: 212,
    hemiSky: "#4d70a8",
    hemiGround: "#2a303f",
    hemiIntensity: 0.98,
    fillColor: "#8eb4f0",
    fillIntensity: 0.35,
    nightMode: true,
  },
};

export const PLAYABLE_CHARS: { id: CharacterId; label: string }[] = [
  { id: "ambatu", label: "Ambatu" },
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
