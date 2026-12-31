import React, { useMemo } from "react";
import * as THREE from "three";
import { getFormulaMaterial, MATS } from "../materials/proceduralMaterials";

const curlyHairCache = new Map<string, THREE.MeshStandardMaterial>();
function getCurlyHairMaterial(baseColor: string): THREE.MeshStandardMaterial {
  if (curlyHairCache.has(baseColor)) return curlyHairCache.get(baseColor)!;
  const size = 256;
  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const ctx = aCanvas.getContext("2d")!;
  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext("2d")!;

  // Calibrated dark espresso tones directly in sRGB (avoid linear offsetHSL jumping to light grey!)
  const baseHex = "#211b17";
  const darkHex = "#120e0b";
  const hiHex = "#332821";

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#707070";
  bctx.fillRect(0, 0, size, size);

  let seed = 7331;
  const r = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  ctx.lineCap = "round";
  bctx.lineCap = "round";

  // Soft overlapping coiled curl arcs with subtle warm-brown highlights (zero grey/white speckles)
  for (let i = 0; i < 180; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = 7 + r() * 9;
    const a0 = r() * Math.PI * 2;
    const a1 = a0 + Math.PI * (0.85 + r() * 0.9);

    ctx.strokeStyle = darkHex;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(cx + 1.2, cy + 1.2, rad, a0, a1);
    ctx.stroke();

    ctx.strokeStyle = hiHex;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, a0, a1);
    ctx.stroke();

    bctx.strokeStyle = "#484848";
    bctx.lineWidth = 4;
    bctx.beginPath();
    bctx.arc(cx + 1, cy + 1, rad, a0, a1);
    bctx.stroke();

    bctx.strokeStyle = "#989898";
    bctx.lineWidth = 2.6;
    bctx.beginPath();
    bctx.arc(cx, cy, rad, a0, a1);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1.5);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.5, 1.5);

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.016,
    roughness: 0.94,
    metalness: 0,
  });
  curlyHairCache.set(baseColor, mat);
  return mat;
}

const bareTorsoCache = new Map<string, THREE.MeshStandardMaterial>();
const stubbleCache = new Map<string, THREE.MeshStandardMaterial>();
let sharedLensMat: THREE.MeshStandardMaterial | null = null;
function getGlassesLensMaterial(): THREE.MeshStandardMaterial {
  if (!sharedLensMat) {
    sharedLensMat = new THREE.MeshStandardMaterial({
      color: "#eef6ff",
      transparent: true,
      opacity: 0.055,
      roughness: 0.28,
      metalness: 0.0,
      depthWrite: false,
    });
  }
  return sharedLensMat;
}

/** Cached transparent light-stubble overlay texture matching freshly shaved facial hair. */
function getStubbleMaterial(seedKey: string): THREE.MeshStandardMaterial {
  if (stubbleCache.has(seedKey)) return stubbleCache.get(seedKey)!;
  const w = 128;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  let seed = 4219;
  const r = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Soft shaved shadow base on lower jaw & upper lip
  const jawGrad = ctx.createLinearGradient(0, 68, 0, h);
  jawGrad.addColorStop(0, "rgba(32,24,20,0.0)");
  jawGrad.addColorStop(0.28, "rgba(32,24,20,0.20)");
  jawGrad.addColorStop(1, "rgba(28,20,16,0.34)");
  ctx.fillStyle = jawGrad;
  ctx.fillRect(10, 68, w - 20, h - 68);

  // Subtle upper-lip stubble band
  ctx.fillStyle = "rgba(30,22,18,0.24)";
  ctx.fillRect(36, 70, 56, 12);

  // Fine shaved follicle speckles (lower face + side jaw)
  for (let i = 0; i < 420; i++) {
    const x = 10 + r() * (w - 20);
    const y = 72 + r() * (h - 74);
    // Keep slightly sparser directly on mouth line (y 82..94, x 42..86)
    if (y > 81 && y < 95 && x > 42 && x < 86 && r() < 0.72) continue;
    const alpha = 0.14 + r() * 0.28;
    ctx.fillStyle = `rgba(24,18,14,${alpha.toFixed(2)})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    roughness: 0.92,
    metalness: 0,
  });
  stubbleCache.set(seedKey, mat);
  return mat;
}
/** Cached stylized anatomical chest & abdomen texture + bump map matching the character's skin tone. */
function getBareTorsoMaterial(skinColor: string): THREE.MeshStandardMaterial {
  if (bareTorsoCache.has(skinColor)) return bareTorsoCache.get(skinColor)!;
  const w = 256;
  const h = 256;
  const aCanvas = document.createElement("canvas");
  aCanvas.width = w;
  aCanvas.height = h;
  const ctx = aCanvas.getContext("2d")!;
  const bCanvas = document.createElement("canvas");
  bCanvas.width = w;
  bCanvas.height = h;
  const bctx = bCanvas.getContext("2d")!;

  // Match MATS.skin() EXACTLY (linear RGB values written into canvas with SRGBColorSpace)
  const base = new THREE.Color(skinColor);
  const linRgb = (c: THREE.Color, mul = 1) =>
    `rgb(${Math.max(0, Math.min(255, Math.round(c.r * 255 * mul)))},${Math.max(0, Math.min(255, Math.round(c.g * 255 * mul)))},${Math.max(0, Math.min(255, Math.round(c.b * 255 * mul)))})`;
  const linRgba = (c: THREE.Color, a: number, mul = 1) =>
    `rgba(${Math.max(0, Math.min(255, Math.round(c.r * 255 * mul)))},${Math.max(0, Math.min(255, Math.round(c.g * 255 * mul)))},${Math.max(0, Math.min(255, Math.round(c.b * 255 * mul)))},${a})`;

  ctx.fillStyle = linRgb(base, 0.96);
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = "#888";
  bctx.fillRect(0, 0, w, h);

  // Subtle torso vertical & side shading (oblique contour)
  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0, "rgba(0,0,0,0.16)");
  sideGrad.addColorStop(0.18, "rgba(0,0,0,0)");
  sideGrad.addColorStop(0.82, "rgba(0,0,0,0)");
  sideGrad.addColorStop(1, "rgba(0,0,0,0.16)");
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  // Clavicle / collarbone line
  ctx.strokeStyle = linRgba(base, 0.72, 0.52);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(42, 26);
  ctx.quadraticCurveTo(86, 36, 118, 30);
  ctx.moveTo(214, 26);
  ctx.quadraticCurveTo(170, 36, 138, 30);
  ctx.stroke();

  // Pectoral highlights (subtle soft volume matching skin tone)
  const drawPec = (cx: number) => {
    const g = ctx.createRadialGradient(cx, 72, 6, cx, 78, 50);
    g.addColorStop(0, linRgba(base, 0.55, 1.24));
    g.addColorStop(1, linRgba(base, 0, 1.24));
    ctx.fillStyle = g;
    ctx.fillRect(cx - 52, 28, 104, 92);

    const bg = bctx.createRadialGradient(cx, 72, 6, cx, 78, 48);
    bg.addColorStop(0, "#ddd");
    bg.addColorStop(1, "rgba(136,136,136,0)");
    bctx.fillStyle = bg;
    bctx.fillRect(cx - 50, 28, 100, 90);
  };
  drawPec(74);
  drawPec(182);

  // Pectoral lower crease & sternum line
  ctx.strokeStyle = linRgba(base, 0.78, 0.44);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(28, 102);
  ctx.quadraticCurveTo(78, 116, 122, 104);
  ctx.moveTo(228, 102);
  ctx.quadraticCurveTo(178, 116, 134, 104);
  ctx.stroke();

  bctx.strokeStyle = "#444";
  bctx.lineWidth = 6;
  bctx.beginPath();
  bctx.moveTo(28, 102);
  bctx.quadraticCurveTo(78, 116, 122, 104);
  bctx.moveTo(228, 102);
  bctx.quadraticCurveTo(178, 116, 134, 104);
  bctx.stroke();

  // Subtle vertical center line (linea alba)
  ctx.strokeStyle = `rgba(0,0,0,0.22)`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 48);
  ctx.lineTo(128, 206);
  ctx.stroke();
  bctx.strokeStyle = "#505050";
  bctx.lineWidth = 5;
  bctx.beginPath();
  bctx.moveTo(128, 48);
  bctx.lineTo(128, 206);
  bctx.stroke();

  // Chest detail (subtle dots matching skin tone)
  ctx.fillStyle = linRgb(base, 0.48);
  ctx.beginPath();
  ctx.arc(68, 86, 5.5, 0, Math.PI * 2);
  ctx.arc(188, 86, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Stylized abdomen contour (3 subtle pairs)
  const abRows = [128, 162, 196];
  abRows.forEach((y, ri) => {
    const abW = ri === 2 ? 32 : 38;
    [-1, 1].forEach((side) => {
      const cx = 128 + side * (abW * 0.5 + 8);
      const ag = ctx.createRadialGradient(cx, y + 6, 3, cx, y + 10, 26);
      ag.addColorStop(0, "rgba(255,235,215,0.16)");
      ag.addColorStop(1, "rgba(255,235,215,0)");
      ctx.fillStyle = ag;
      ctx.fillRect(cx - 26, y - 14, 52, 46);

      const abBg = bctx.createRadialGradient(cx, y + 8, 2, cx, y + 10, 24);
      abBg.addColorStop(0, "#cfcfcf");
      abBg.addColorStop(1, "rgba(136,136,136,0)");
      bctx.fillStyle = abBg;
      bctx.fillRect(cx - 24, y - 12, 48, 42);
    });
    // Horizontal ab groove
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(86, y + 20);
    ctx.lineTo(170, y + 20);
    ctx.stroke();
    bctx.strokeStyle = "#525252";
    bctx.lineWidth = 4;
    bctx.beginPath();
    bctx.moveTo(86, y + 20);
    bctx.lineTo(170, y + 20);
    bctx.stroke();
  });

  // Outer oblique curves framing waist
  ctx.strokeStyle = "rgba(0,0,0,0.16)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 122);
  ctx.quadraticCurveTo(72, 178, 84, 232);
  ctx.moveTo(192, 122);
  ctx.quadraticCurveTo(184, 178, 172, 232);
  ctx.stroke();

  // Belly button (pusar)
  ctx.fillStyle = linRgb(base, 0.35);
  ctx.beginPath();
  ctx.ellipse(128, 206, 4.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  bctx.fillStyle = "#222";
  bctx.beginPath();
  bctx.ellipse(128, 206, 5, 6, 0, 0, Math.PI * 2);
  bctx.fill();

  const map = new THREE.CanvasTexture(aCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.045,
    roughness: 0.56,
    metalness: 0.02,
  });
  bareTorsoCache.set(skinColor, mat);
  return mat;
}

export type CharacterId =
  | "rusdi"
  | "fuad"
  | "ambatu"
  | "reja"
  | "anton"
  | "narrator"
  | "teacher"
  | "ibu"
  | "paksuki"
  | "student_a"
  | "student_b"
  | "extra_g1"
  | "extra_b1"
  | "extra_g2";

export type CharacterExpression =
  | "neutral"
  | "smug"
  | "panicked"
  | "shocked"
  | "smiling"
  | "suspicious"
  | "sad";

export type CharacterPose =
  | "standing"
  | "sitting"
  | "holding_phone"
  | "pillow_cover"
  | "dribbling"
  | "writing_arm"
  | "peeking"
  | "holding_icecream"
  | "hug_bag"
  | "hug"
  | "cover_ears";

/**
 * Continuous procedural motion layered on top of the static pose.
 * Everything is a pure function of `t` (seconds), so it is deterministic per frame.
 */
export type CharacterAnim = {
  /** Global time in seconds (frame / fps). Drives idle breathing, blinking, walking, talking. */
  t?: number;
  /** Per-character phase offset so characters never move in lockstep. */
  seed?: number;
  /** Idle breathing + gentle head drift (default true). */
  idle?: boolean;
  /** Walk-cycle intensity 0..1 (legs and arms swing; only for standing poses). */
  walk?: number;
  walkSpeed?: number;
  /** Mouth movement intensity 0..1 (speaking). */
  talk?: number;
  /** Vertical offset in metres (jumps, flinches). */
  bob?: number;
  /** Upper-body pitch in radians (+ = forward). */
  lean?: number;
  headRoll?: number;
  /** Tremble 0..1 (panic, cold, laughter). */
  shake?: number;
  /** Hand activity 0..1: tapping a phone, or writing when sitting. */
  type?: number;
  /** Extra arm rotation added to the pose (radians). */
  armL?: [number, number, number];
  armR?: [number, number, number];
  blink?: boolean;
  /** Idle gesture amount 0..1 (looking around, scratching head, leaning). Default 1. */
  gesture?: number;
  /** Forward (+1) / backward (-1) pelvic hip thrust (feet remain planted on the ground). */
  hipThrust?: number;
};

export type BlockyCharacterProps = {
  character: CharacterId;
  position?: [number, number, number];
  rotationY?: number;
  pose?: CharacterPose;
  expression?: CharacterExpression;
  headYaw?: number;
  headPitch?: number;
  dribblePhase?: number;
  anim?: CharacterAnim;
  /** Optional phone/pillow/crossword held in hands */
  showPhone?: boolean;
  phoneMaterial?: THREE.MeshStandardMaterial;
  showPillow?: boolean;
  showCrossword?: boolean;
  crosswordMaterial?: THREE.MeshStandardMaterial;
  showArmFormula?: boolean;
  showThighFormula?: boolean;
  showBackFormula?: boolean;
  /** Folded cheat note: 0 = hidden, 0..1 = travelling from the desk down into the sock, 1 = tucked in. */
  sockPaper?: number;
  /** Hand-held voxel ice cream cone attached directly to the right hand. */
  showIceCream?: "pink" | "vanilla" | "choco";
  /** White handkerchief held directly in the right hand. */
  showHandkerchief?: boolean;
  /** School backpack held tightly against the chest/arms (color hex). */
  showBackpack?: string;
  /** Optional shirtless torso with stylized chest & abdomen detail. */
  shirtless?: boolean;
  scale?: number;
};

type CharacterConfig = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  tie?: string;
  hairStyle:
    | "spiky"
    | "parted"
    | "quiff"
    | "bun"
    | "peci"
    | "long"
    | "ponytail"
    | "bob"
    | "hijab"
    | "buzz"
    | "curly"
    | "curly_long";
  /** Navy school skirt colour (female students). White socks are drawn instead of trousers. */
  skirt?: string;
  hijabColor?: string;
  eyeStyle?: "dot" | "wide" | "narrow" | "round";
  brow?: "none" | "thin" | "thick";
  lashes?: boolean;
  blush?: boolean;
  nose?: boolean;
  glasses?: boolean;
  glassesStyle?: "solid" | "frame";
  facialHair?: "none" | "full_beard" | "stubble";
  batikPattern?: boolean;
  heightScale: number;
};

const CHARACTER_CONFIGS: Record<CharacterId, CharacterConfig> = {
  rusdi: {
    skin: "#c98b5b",
    hair: "#272320",
    shirt: "#ece8df",
    pants: "#1f2a44",
    tie: "#b82525",
    hairStyle: "spiky",
    eyeStyle: "narrow",
    brow: "thick",
    nose: true,
    heightScale: 0.96,
  },
  fuad: {
    skin: "#d49a6a",
    hair: "#1d1b19",
    shirt: "#ece8df",
    pants: "#1f2a44",
    tie: "#b82525",
    hairStyle: "curly",
    eyeStyle: "round",
    brow: "thin",
    glasses: true,
    heightScale: 0.98,
  },
  ambatu: {
    skin: "#cc9066",
    hair: "#26201c",
    shirt: "#ece8df",
    pants: "#1d2538",
    tie: "#8f1d1d",
    hairStyle: "curly_long",
    eyeStyle: "narrow",
    brow: "thick",
    nose: true,
    heightScale: 1.05,
  },
  reja: {
    skin: "#c78a5e",
    hair: "#211915",
    shirt: "#303542",
    pants: "#252b38",
    hairStyle: "curly_long",
    eyeStyle: "narrow",
    brow: "thick",
    nose: true,
    glasses: true,
    glassesStyle: "frame",
    facialHair: "full_beard",
    heightScale: 1.06,
  },
  anton: {
    skin: "#d6a074",
    hair: "#261f1b",
    shirt: "#3f364c",
    pants: "#2c3140",
    hairStyle: "curly_long",
    eyeStyle: "round",
    brow: "thin",
    nose: true,
    glasses: true,
    glassesStyle: "frame",
    facialHair: "stubble",
    heightScale: 0.99,
  },
  narrator: {
    skin: "#cb9062",
    hair: "#24201c",
    shirt: "#ece8df",
    pants: "#1f2a44",
    tie: "#b82525",
    hairStyle: "parted",
    eyeStyle: "dot",
    brow: "thin",
    nose: true,
    heightScale: 0.97,
  },
  teacher: {
    skin: "#d79e72",
    hair: "#2e2722",
    shirt: "#7c532f",
    pants: "#2b2c33",
    hairStyle: "bun",
    glasses: true,
    batikPattern: true,
    heightScale: 1.07,
  },
  ibu: {
    skin: "#d49b72",
    hair: "#2a201b",
    shirt: "#c76c7e",
    pants: "#2d3242",
    hairStyle: "bun",
    eyeStyle: "round",
    brow: "thin",
    lashes: true,
    blush: true,
    heightScale: 1.04,
  },
  paksuki: {
    skin: "#a87049",
    hair: "#4c4a46",
    shirt: "#797e59",
    pants: "#2b2b28",
    hairStyle: "peci",
    glasses: true,
    heightScale: 1.05,
  },
  // Sari: hijab, big eyes
  student_a: {
    skin: "#f3d6bd",
    hair: "#2b2320",
    shirt: "#ece8df",
    pants: "#1f2a44",
    skirt: "#1f2a44",
    tie: "#b82525",
    hairStyle: "hijab",
    hijabColor: "#f3efe4",
    eyeStyle: "wide",
    brow: "thin",
    lashes: true,
    blush: true,
    heightScale: 0.92,
  },
  // Dewi: ponytail, round eyes
  student_b: {
    skin: "#c98f63",
    hair: "#1d1917",
    shirt: "#ece8df",
    pants: "#1f2a44",
    skirt: "#1f2a44",
    tie: "#b82525",
    hairStyle: "ponytail",
    eyeStyle: "round",
    brow: "thin",
    lashes: true,
    blush: true,
    heightScale: 0.93,
  },
  extra_g1: {
    skin: "#e0b48a",
    hair: "#3a2a20",
    shirt: "#ece8df",
    pants: "#1f2a44",
    skirt: "#1f2a44",
    tie: "#b82525",
    hairStyle: "bob",
    eyeStyle: "wide",
    brow: "none",
    lashes: true,
    blush: true,
    heightScale: 0.92,
  },
  extra_b1: {
    skin: "#a9714a",
    hair: "#151312",
    shirt: "#ece8df",
    pants: "#1f2a44",
    tie: "#b82525",
    hairStyle: "buzz",
    eyeStyle: "dot",
    brow: "thick",
    nose: true,
    heightScale: 1.0,
  },
  extra_g2: {
    skin: "#d2a077",
    hair: "#241d1a",
    shirt: "#ece8df",
    pants: "#1f2a44",
    skirt: "#1f2a44",
    tie: "#b82525",
    hairStyle: "hijab",
    hijabColor: "#e8f0ee",
    eyeStyle: "narrow",
    brow: "thin",
    lashes: true,
    heightScale: 0.93,
  },
};

export const SHIRTLESS_ALLOWED = new Set<CharacterId>(["ambatu", "reja", "anton"]);

export const BlockyCharacter: React.FC<BlockyCharacterProps> = ({
  character,
  position = [0, 0, 0],
  rotationY = 0,
  pose = "standing",
  expression = "neutral",
  headYaw = 0,
  headPitch = 0,
  dribblePhase = 0,
  anim,
  showPhone = false,
  phoneMaterial,
  showPillow = false,
  showCrossword = false,
  crosswordMaterial,
  showArmFormula = false,
  showThighFormula = false,
  showBackFormula = false,
  sockPaper = 0,
  showIceCream,
  showHandkerchief = false,
  showBackpack,
  shirtless = false,
  scale = 1,
}) => {
  const cfg = CHARACTER_CONFIGS[character];
  // Allow shirtless mode for Ambatu, Reja, and Anton only (never Sari or other characters!)
  const isShirtless = shirtless && SHIRTLESS_ALLOWED.has(character);

  const mats = useMemo(() => {
    return {
      skin: MATS.skin(cfg.skin, character),
      bareTorso: getBareTorsoMaterial(cfg.skin),
      hair: cfg.hairStyle === "curly_long" ? getCurlyHairMaterial(cfg.hair) : MATS.hair(cfg.hair, character),
      beard: MATS.hair("#231a15", "beard"),
      stubble: getStubbleMaterial(character),
      lens: getGlassesLensMaterial(),
      shirt: MATS.fabric(cfg.shirt, `shirt_${character}`),
      pants: MATS.fabric(cfg.pants, `pants_${character}`, 0.2),
      tie: cfg.tie ? MATS.fabric(cfg.tie, `tie_${character}`, 0.1) : null,
      shoe: MATS.fabric("#202124", "shoe", 0.28),
      sole: MATS.paper(),
      eye: MATS.hair("#171515", "eye"),
      gold: MATS.fabric("#d2ae57", "batik_gold", 0.12),
      peci: MATS.fabric("#1c1b1d", "peci", 0.2),
      glasses: MATS.paintedMetal("#1e1e22", "glasses"),
      hijab: MATS.fabric(cfg.hijabColor ?? "#f1ece0", `hijab_${character}`, 0.22),
      skirt: MATS.fabric(cfg.skirt ?? "#1f2a44", `skirt_${character}`, 0.2),
      sock: MATS.fabric("#efece6", "sock", 0.2),
      blush: MATS.fabric("#d98782", "blush", 0.5),
      formula: getFormulaMaterial(),
      paper: MATS.fabric("#f7f7f2", "paper_fold", 0.6),
      sclera: MATS.fabric("#f4f1ea", "sclera", 0.3),
      pillow: MATS.fabric("#e6dfd3", "pillow", 0.22),
      ink: MATS.hair("#1f3a8a", "ink"),
      basketball: MATS.basketball(),
    };
  }, [cfg, character]);

  const isSitting =
    pose === "sitting" ||
    pose === "holding_phone" ||
    pose === "pillow_cover" ||
    pose === "writing_arm" ||
    pose === "cover_ears";
  const bodyLift = isSitting ? -0.17 : 0;

  // Arm rotations based on pose
  let leftArmRot: [number, number, number] = [0.06, 0, 0.08];
  let rightArmRot: [number, number, number] = [0.06, 0, -0.08];
  if (pose === "holding_phone") {
    leftArmRot = [-1.6, 0.25, 0.18];
    rightArmRot = [-1.6, -0.25, -0.18];
  } else if (pose === "pillow_cover") {
    leftArmRot = [-1.15, 0.35, 0.15];
    rightArmRot = [-1.15, -0.35, -0.15];
  } else if (pose === "writing_arm") {
    leftArmRot = [-0.85, 0.35, 0.15];
    rightArmRot = [-0.95, -0.42, -0.22];
  } else if (pose === "dribbling") {
    leftArmRot = [0.12, 0, 0.12];
    rightArmRot = [-0.55 - Math.abs(Math.sin(dribblePhase)) * 0.35, 0, -0.14];
  } else if (pose === "peeking") {
    leftArmRot = [-0.45, 0.2, 0.15];
    rightArmRot = [-0.65, -0.2, -0.15];
  } else if (pose === "holding_icecream") {
    leftArmRot = [0.06, 0, 0.08];
    rightArmRot = [-1.15, -0.08, -0.06];
  } else if (pose === "hug_bag") {
    leftArmRot = [-1.08, 0, 0.56];
    rightArmRot = [-1.08, 0, -0.56];
  } else if (pose === "hug") {
    leftArmRot = [-1.35, 0, 0.35];
    rightArmRot = [-1.35, 0, -0.35];
  } else if (pose === "cover_ears") {
    leftArmRot = [-2.85, 0, 0.18];
    rightArmRot = [-2.85, 0, -0.18];
  }

  // Facial expressions
  const eyeScaleY =
    expression === "shocked" || expression === "panicked"
      ? 1.35
      : expression === "smug" || expression === "suspicious"
        ? 0.65
        : 1.0;

  // ---- Procedural motion layer ------------------------------------------------
  const A = anim ?? {};
  const TAU = Math.PI * 2;
  const T = A.t ?? 0;
  const S = A.seed ?? 0;
  const idle = A.idle ?? true;
  const walk = A.walk ?? 0;
  const talk = A.talk ?? 0;
  const shake = A.shake ?? 0;
  const typeAmt = A.type ?? 0;
  const hipThrust = isSitting ? 0 : (A.hipThrust ?? 0);
  const hipZ = hipThrust * 0.145;
  const hipY = -Math.abs(hipThrust) * 0.025;
  const legHipCounterX = Math.atan2(hipZ, 0.56);
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  const sm = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  };
  // smooth, non-repeating wobble (sum of slow incommensurate sines), -1..1
  const wob = (f: number, ph: number) =>
    (Math.sin(TAU * f * T + ph + S) + 0.6 * Math.sin(TAU * f * 1.73 * T + ph * 2.1 + S * 1.3)) / 1.6;

  const breath = idle ? Math.sin(TAU * 0.27 * T + S * 3.1) : 0;
  const swing = Math.sin(TAU * (A.walkSpeed ?? 1.8) * T) * 0.62 * walk;
  const walkBob = Math.abs(swing) * 0.05;
  const shakeX = shake * 0.012 * Math.sin(T * 61 + S * 5);
  const shakeZ = shake * 0.008 * Math.cos(T * 53 + S * 3);

  // Idle gesture scheduler: every few seconds each character does something different.
  const gAmt = (A.gesture ?? 1) * (idle ? 1 : 0);
  const slotLen = 4.6 + (Math.floor(S * 10) % 5) * 0.8;
  const gt = T + S * 2.1;
  const slot = Math.floor(gt / slotLen);
  const gp = (gt % slotLen) / slotLen;
  const hh = Math.sin(slot * 127.1 + S * 311.7) * 43758.5453;
  const g = Math.floor((hh - Math.floor(hh)) * 7);
  const gEnv = Math.sin(Math.PI * sm((gp - 0.12) / 0.55));
  const side = (slot + Math.floor(S * 3)) % 2 === 0 ? 1 : -1;
  const gLook = g === 1 ? gEnv * 0.6 * side * gAmt : g === 5 ? gEnv * 0.35 * -side * gAmt : 0;
  const gScratch = g === 2 && pose === "sitting" ? gEnv * gAmt : 0;
  const gLeanBack = g === 3 ? gEnv * 0.1 * gAmt : 0;
  const gDown = g === 4 ? gEnv * 0.22 * gAmt : g === 6 ? gEnv * -0.12 * gAmt : 0;
  const gTilt = g === 5 || g === 1 ? gEnv * 0.1 * side * gAmt : 0;

  const dYaw =
    (idle ? 0.1 * wob(0.09, 1) : 0) + gLook + shake * 0.05 * Math.sin(T * 47 + S);
  const dPitch =
    (idle ? 0.03 * wob(0.13, 2) : 0) + gDown + talk * 0.035 * Math.sin(TAU * 2.1 * T);
  const headRollFinal = (A.headRoll ?? 0) + gTilt + (idle ? 0.025 * wob(0.07, 3) : 0);
  const leanFinal = (A.lean ?? 0) - hipThrust * 0.30 - gLeanBack + (idle ? 0.012 * breath : 0);

  const shakeAmt = shake;
  void shakeAmt;
  const blinkPhase = (T + S * 1.37) % 3.4;
  const blinkMul = (A.blink ?? true) && blinkPhase < 0.12 ? 0.12 : 1;
  const eyeY = eyeScaleY * blinkMul;
  const eyeDims: [number, number, number] =
    cfg.eyeStyle === "wide"
      ? [0.05, 0.062, 0.016]
      : cfg.eyeStyle === "narrow"
        ? [0.07, 0.03, 0.015]
        : cfg.eyeStyle === "round"
          ? [0.056, 0.056, 0.015]
          : [0.048, 0.052, 0.015];
  const legMat = cfg.skirt ? mats.sock : mats.pants;
  const mouthOsc = Math.abs(Math.sin(TAU * 3.4 * T + S));
  const mouthOpen = expression === "shocked" || expression === "panicked";
  // Cap animated mouth height strictly inside the mouth cavity (~0.039m max) so talking
  // never stretches into the nose, glasses, mustache, beard, or bottom edge of the chin.
  const mouthScale = mouthOpen
    ? talk > 0
      ? 0.62 + talk * 0.48 * mouthOsc
      : 1.0
    : 1 + talk * (0.15 + 0.9 * mouthOsc);

  // Seated students rest their forearms ON the desk (never through it). Shoulders sit ~0.95 m high
  // and the desk top is 0.76 m, so the arm must point almost horizontally (a ~ 1.3 rad from down).
  const rest = pose === "sitting" ? 1 : 0;
  // Hold arms steady on prop/ears without leg-walk swing overriding the held hand
  const armSwingMul = pose === "holding_icecream" ? 0.15 : pose === "hug_bag" || pose === "hug" || pose === "cover_ears" ? 0 : 1;
  // writing: slow strokes with pauses, not a constant tremble
  const strokeEnv = sm(Math.sin(TAU * 0.21 * T + S * 2) * 2 + 0.6);
  const wr = wob(0.55, 4) * typeAmt * strokeEnv;
  const wr2 = wob(0.8, 5) * typeAmt * strokeEnv;
  // phone tapping: short bursts of quick thumb taps with pauses between
  const burst = sm(Math.sin(TAU * 0.5 * T + S * 1.7) * 3 + 0.4);
  const tap = Math.max(0, Math.sin(TAU * 4.2 * T + S)) * burst * typeAmt;

  const restBreath = rest * 0.02 * breath;
  // Hands move while a standing character talks (before: only the mouth moved)
  const talkArms = talk > 0 && walk < 0.05 && armSwingMul === 1 && pose !== "sitting" ? talk : 0;
  const talkR = -talkArms * (0.3 + 0.26 * Math.sin(TAU * 1.15 * T + S * 2));
  const talkL = -talkArms * 0.14 * (0.5 + 0.5 * Math.sin(TAU * 0.9 * T + S * 3 + 1.5));
  const armLFinal: [number, number, number] = [
    mix(leftArmRot[0], -1.3, rest) - swing * 0.9 * armSwingMul + (A.armL?.[0] ?? 0) + talkL +
      (pose === "holding_phone" ? tap * 0.05 : 0) + restBreath,
    mix(leftArmRot[1], 0.2, rest) + (A.armL?.[1] ?? 0),
    mix(leftArmRot[2], 0.1, rest) + (A.armL?.[2] ?? 0),
  ];
  const armRFinal: [number, number, number] = [
    mix(rightArmRot[0], -1.36, rest) + swing * 0.9 * armSwingMul + (A.armR?.[0] ?? 0) + talkR +
      (pose === "holding_phone" ? -tap * 0.05 : 0) +
      (rest > 0 || pose === "writing_arm" ? wr * 0.05 : 0) - gScratch * 1.45 + restBreath,
    mix(rightArmRot[1], -0.22, rest) + (A.armR?.[1] ?? 0) + (rest > 0 ? wr2 * 0.1 : 0) - gScratch * 0.2,
    mix(rightArmRot[2], -0.1, rest) + (A.armR?.[2] ?? 0) + (rest > 0 ? wr2 * 0.07 : 0) - gScratch * 0.3,
  ];
  const legSwing = (i: number) => (i === 0 ? swing : -swing);

  return (
    <group
      position={[position[0] + shakeX, position[1], position[2] + shakeZ]}
      rotation={[0, rotationY, 0]}
      scale={scale * cfg.heightScale}
    >
      <group position={[0, bodyLift + (A.bob ?? 0) + walkBob, 0]}>
        {/* SKIRT (female students) */}
        {cfg.skirt && (
          <group>
            <mesh position={[0, 0.47, 0]} material={mats.skirt} castShadow receiveShadow>
              <boxGeometry args={[0.54, 0.3, 0.42]} />
            </mesh>
            {isSitting && (
              <mesh position={[0, 0.58, 0.2]} material={mats.skirt} castShadow receiveShadow>
                <boxGeometry args={[0.52, 0.1, 0.46]} />
              </mesh>
            )}
          </group>
        )}

        {/* LEGS */}
        {[-0.14, 0.14].map((xOff, i) => (
          <group
            key={i}
            position={[xOff, 0.56 + hipY, hipZ]}
            rotation={isSitting ? [-Math.PI / 2.05, 0, 0] : [legSwing(i) + legHipCounterX, 0, 0]}
          >
            {showThighFormula && i === 1 && (
              <>
                <mesh position={[0, -0.17, 0.1385]} material={mats.formula}>
                  <planeGeometry args={[0.2, 0.26]} />
                </mesh>
                <mesh position={[0.1005, -0.17, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.formula}>
                  <planeGeometry args={[0.28, 0.22]} />
                </mesh>
              </>
            )}
            {/* Thigh */}
            <mesh position={[0, -0.17, 0]} material={legMat} castShadow receiveShadow>
              <boxGeometry args={[0.25, 0.34, 0.27]} />
            </mesh>
            {/* Knee: the shin hangs straight down when seated and bends back while walking */}
            <group
              position={[0, -0.34, 0]}
              rotation={isSitting ? [Math.PI / 2.05, 0, 0] : [Math.max(0, legSwing(i)) * 0.8, 0, 0]}
            >
              <mesh position={[0, -0.045, 0]} material={legMat} castShadow receiveShadow>
                <boxGeometry args={[0.23, 0.09, 0.25]} />
              </mesh>
              <mesh position={[0, -0.135, 0]} material={mats.sock} castShadow receiveShadow>
                <boxGeometry args={[0.235, 0.09, 0.255]} />
              </mesh>
              <mesh position={[0, -0.18, 0.03]} material={mats.shoe} castShadow receiveShadow>
                <boxGeometry args={[0.24, 0.08, 0.31]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Folded cheat note: slides from the desk down into the sock */}
        {sockPaper > 0 &&
          (() => {
            const k = Math.min(1, sockPaper);
            const lerpN = (a: number, b: number, u: number) => a + (b - a) * u;
            const p0 = [0.1, 0.95, 0.55];
            const p1 = [-0.06, 0.7, 0.56];
            const p2 = [-0.14, 0.43, 0.485];
            const u = k < 0.5 ? sm(k * 2) : sm((k - 0.5) * 2);
            const from = k < 0.5 ? p0 : p1;
            const to = k < 0.5 ? p1 : p2;
            return (
              <mesh
                position={[lerpN(from[0], to[0], u), lerpN(from[1], to[1], u), lerpN(from[2], to[2], u)]}
                rotation={[-0.5 * k, 0, 0.1 * (1 - k)]}
                material={mats.paper}
                castShadow
              >
                <boxGeometry args={[0.08, 0.1, 0.03]} />
              </mesh>
            );
          })()}

        {/* UPPER BODY (lean pivot at hips — tracks hipThrust forward/back!) */}
        <group position={[0, 0.7 + hipY, hipZ]} rotation={[leanFinal, 0, 0]}>
        <group position={[0, -0.7, 0]}>
        {/* TORSO */}
        <group position={[0, 0.85 + breath * 0.004, 0]} scale={[1, 1 + breath * 0.012, 1]}>
          {isShirtless ? (
            <mesh
              material={[mats.skin, mats.skin, mats.skin, mats.skin, mats.bareTorso, mats.skin]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.56, 0.58, 0.3]} />
            </mesh>
          ) : (
            <mesh material={mats.shirt} castShadow receiveShadow>
              <boxGeometry args={[0.56, 0.58, 0.3]} />
            </mesh>
          )}

          {showBackFormula && (
            <mesh position={[0, 0.06, -0.153]} rotation={[0, Math.PI, 0]} material={mats.formula}>
              <planeGeometry args={[0.5, 0.5]} />
            </mesh>
          )}

          {/* School red tie & pocket */}
          {!isShirtless && mats.tie && (
            <>
              <mesh position={[0, 0.04, 0.155]} material={mats.tie} castShadow>
                <boxGeometry args={[0.09, 0.36, 0.02]} />
              </mesh>
              <mesh position={[0.16, 0.09, 0.153]} material={mats.sole}>
                <boxGeometry args={[0.11, 0.11, 0.01]} />
              </mesh>
            </>
          )}

          {/* Teacher batik square detail matching reference */}
          {!isShirtless && cfg.batikPattern && (
            <group position={[0, 0, 0.155]}>
              {[-0.14, 0, 0.14].map((bx, xi) =>
                [-0.12, 0.02, 0.16].map((by, yi) => (
                  <mesh key={`${xi}-${yi}`} position={[bx, by, 0]} material={mats.gold}>
                    <boxGeometry args={[0.06, 0.06, 0.01]} />
                  </mesh>
                )),
              )}
            </group>
          )}

          {/* LEFT ARM */}
          <group position={[-0.4, 0.22, 0]} rotation={armLFinal}>
            <mesh position={[0, -0.1, 0]} material={isShirtless ? mats.skin : mats.shirt} castShadow receiveShadow>
              <boxGeometry args={[0.21, 0.22, 0.23]} />
            </mesh>
            <mesh position={[0, -0.34, 0]} material={mats.skin} castShadow receiveShadow>
              <boxGeometry args={[0.19, 0.28, 0.21]} />
            </mesh>
            {showArmFormula && (
              <mesh position={[0, -0.34, 0.112]} material={mats.formula}>
                <planeGeometry args={[0.17, 0.24]} />
              </mesh>
            )}
          </group>

          {/* RIGHT ARM */}
          <group position={[0.4, 0.22, 0]} rotation={armRFinal}>
            <mesh position={[0, -0.1, 0]} material={isShirtless ? mats.skin : mats.shirt} castShadow receiveShadow>
              <boxGeometry args={[0.21, 0.22, 0.23]} />
            </mesh>
            <mesh position={[0, -0.34, 0]} material={mats.skin} castShadow receiveShadow>
              <boxGeometry args={[0.19, 0.28, 0.21]} />
            </mesh>
            {showIceCream && (
              <group position={[0, -0.46, 0.08]} rotation={[1.15, 0, 0]}>
                <mesh position={[0, 0.07, 0]} castShadow>
                  <coneGeometry args={[0.055, 0.16, 6]} />
                  <meshStandardMaterial color="#d79b5b" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.17, 0]} castShadow>
                  <sphereGeometry args={[0.068, 12, 10]} />
                  <meshStandardMaterial
                    color={showIceCream === "pink" ? "#f48fb1" : showIceCream === "choco" ? "#6d4c41" : "#fff8e1"}
                    roughness={0.5}
                  />
                </mesh>
              </group>
            )}
            {showHandkerchief && (
              <mesh position={[0, -0.47, 0.08]} rotation={[0.4, 0.2, 0]} castShadow>
                <boxGeometry args={[0.14, 0.09, 0.03]} />
                <meshStandardMaterial color="#f7f7f2" roughness={0.85} />
              </mesh>
            )}
          </group>

          {showBackpack && (
            <group position={[0, -0.02, 0.25]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.3, 0.34, 0.16]} />
                <meshStandardMaterial color={showBackpack} roughness={0.82} />
              </mesh>
              <mesh position={[0, -0.05, 0.088]} castShadow>
                <boxGeometry args={[0.22, 0.15, 0.035]} />
                <meshStandardMaterial color="#9e3d4c" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.03, 0.09]}>
                <boxGeometry args={[0.2, 0.022, 0.015]} />
                <meshStandardMaterial color="#e0c097" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.18, 0]} castShadow>
                <boxGeometry args={[0.1, 0.04, 0.04]} />
                <meshStandardMaterial color="#3b2f2f" roughness={0.9} />
              </mesh>
            </group>
          )}

          {/* HELD PROPS */}
          {showPhone && phoneMaterial && (
            <group position={[0, 0.27, 0.46]} rotation={[-0.35, 0, 0]}>
              <mesh material={mats.shoe} castShadow>
                <boxGeometry args={[0.13, 0.24, 0.02]} />
              </mesh>
              <mesh position={[0, 0, 0.012]} material={phoneMaterial}>
                <planeGeometry args={[0.11, 0.21]} />
              </mesh>
            </group>
          )}

          {showPillow && (
            <group position={[0, -0.02, 0.44]} rotation={[0.15, 0, 0.1]}>
              <mesh material={mats.pillow} castShadow receiveShadow>
                <boxGeometry args={[0.46, 0.34, 0.18]} />
              </mesh>
            </group>
          )}

          {showCrossword && crosswordMaterial && (
            <group position={[0, -0.04, 0.38]} rotation={[-0.75, 0, 0]}>
              <mesh material={crosswordMaterial} castShadow>
                <boxGeometry args={[0.36, 0.28, 0.01]} />
              </mesh>
            </group>
          )}

          {pose === "dribbling" && (
            <mesh
              position={[0.42, -0.64 + Math.abs(Math.sin(dribblePhase)) * 0.34, 0.28]}
              material={mats.basketball}
              castShadow
              receiveShadow
            >
              <sphereGeometry args={[0.14, 18, 18]} />
            </mesh>
          )}
        </group>

        {/* HEAD (counter-pitches against hipThrust to maintain deadpan eye contact!) */}
        <group position={[0, 1.38 + breath * 0.006, 0]} rotation={[headPitch + dPitch + hipThrust * 0.24, headYaw + dYaw, headRollFinal]}>
          {/* Neck */}
          <mesh position={[0, -0.2, 0]} material={mats.skin}>
            <boxGeometry args={[0.18, 0.1, 0.18]} />
          </mesh>
          {/* Roblox-style boxy head with rounded cap rim */}
          <mesh material={mats.skin} castShadow receiveShadow>
            <boxGeometry args={[0.46, 0.42, 0.44]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} material={mats.skin} castShadow>
            <boxGeometry args={[0.4, 0.05, 0.38]} />
          </mesh>

          {/* FACE FEATURES */}
          <group position={[0, 0, 0.225]}>
            {/* Eyes */}
            {[-1, 1].map((sx) => (
              <group key={`eye-${sx}`} position={[sx * 0.1, 0.03, 0]}>
                {cfg.eyeStyle === "wide" && (
                  <mesh position={[0, 0, -0.004]} scale={[1, eyeY, 1]} material={mats.sclera}>
                    <boxGeometry args={[0.078, 0.086, 0.012]} />
                  </mesh>
                )}
                <mesh position={[0, 0, 0.002]} scale={[1, eyeY, 1]} material={mats.eye}>
                  <boxGeometry args={eyeDims} />
                </mesh>
                {cfg.lashes && (
                  <mesh position={[sx * 0.03, 0.045, 0.004]} rotation={[0, 0, -sx * 0.5]} material={mats.eye}>
                    <boxGeometry args={[0.035, 0.012, 0.012]} />
                  </mesh>
                )}
              </group>
            ))}

            {/* Eyebrows */}
            {(expression === "smug" || expression === "suspicious") && (
              <>
                <mesh position={[-0.1, 0.09, 0.004]} rotation={[0, 0, -0.2]} material={mats.eye}>
                  <boxGeometry args={[0.08, 0.018, 0.01]} />
                </mesh>
                <mesh position={[0.1, 0.1, 0.004]} rotation={[0, 0, 0.15]} material={mats.eye}>
                  <boxGeometry args={[0.08, 0.018, 0.01]} />
                </mesh>
              </>
            )}
            {(expression === "panicked" || expression === "sad") && (
              <>
                <mesh position={[-0.1, 0.095, 0.004]} rotation={[0, 0, 0.28]} material={mats.eye}>
                  <boxGeometry args={[0.08, 0.018, 0.01]} />
                </mesh>
                <mesh position={[0.1, 0.095, 0.004]} rotation={[0, 0, -0.28]} material={mats.eye}>
                  <boxGeometry args={[0.08, 0.018, 0.01]} />
                </mesh>
              </>
            )}

            {cfg.brow &&
              cfg.brow !== "none" &&
              !["smug", "suspicious", "panicked", "sad"].includes(expression) &&
              [-1, 1].map((sx) => (
                <mesh key={`brow-${sx}`} position={[sx * 0.1, 0.095, 0.004]} material={mats.eye}>
                  <boxGeometry args={[cfg.brow === "thick" ? 0.085 : 0.07, cfg.brow === "thick" ? 0.026 : 0.012, 0.01]} />
                </mesh>
              ))}
            {cfg.blush &&
              [-1, 1].map((sx) => (
                <mesh key={`blush-${sx}`} position={[sx * 0.15, -0.035, 0]} material={mats.blush}>
                  <boxGeometry args={[0.06, 0.035, 0.01]} />
                </mesh>
              ))}
            {cfg.nose && (
              <mesh position={[0, -0.03, 0.022]} material={mats.skin} castShadow>
                <boxGeometry args={[0.04, 0.055, 0.04]} />
              </mesh>
            )}

            {/* Mouth (symmetrical pivot inside [-0.114..-0.074] gap, clear of nose, mustache, beard & stubble) */}
            <group position={[0, -0.094, 0.007]} scale={[1, mouthScale, 1]}>
              {expression === "shocked" || expression === "panicked" ? (
                <mesh position={[0, 0, 0]} material={mats.eye}>
                  <boxGeometry args={[0.078, 0.036, 0.008]} />
                </mesh>
              ) : expression === "smiling" ? (
                <mesh position={[0, 0.002, 0]} material={mats.eye}>
                  <boxGeometry args={[0.135, 0.019, 0.008]} />
                </mesh>
              ) : expression === "smug" ? (
                <mesh position={[0.018, 0.003, 0]} rotation={[0, 0, 0.16]} material={mats.eye}>
                  <boxGeometry args={[0.105, 0.018, 0.008]} />
                </mesh>
              ) : (
                <mesh position={[0, 0, 0]} material={mats.eye}>
                  <boxGeometry args={[0.096, 0.018, 0.008]} />
                </mesh>
              )}
            </group>

            {/* Facial hair */}
            {cfg.facialHair === "full_beard" && (
              <group>
                {/* Thick mustache above mouth pivot */}
                <mesh position={[0, -0.056, 0.011]} material={mats.beard}>
                  <boxGeometry args={[0.165, 0.032, 0.022]} />
                </mesh>
                {/* Lower mustache drooping corners */}
                <mesh position={[-0.088, -0.072, 0.008]} rotation={[0, 0, 0.25]} material={mats.beard}>
                  <boxGeometry args={[0.032, 0.045, 0.018]} />
                </mesh>
                <mesh position={[0.088, -0.072, 0.008]} rotation={[0, 0, -0.25]} material={mats.beard}>
                  <boxGeometry args={[0.032, 0.045, 0.018]} />
                </mesh>
                {/* Chin beard & soul patch (top at -0.116 -> clean gap below animated mouth) */}
                <mesh position={[0, -0.162, 0.009]} material={mats.beard}>
                  <boxGeometry args={[0.31, 0.092, 0.024]} />
                </mesh>
                <mesh position={[0, -0.212, -0.022]} material={mats.beard}>
                  <boxGeometry args={[0.29, 0.048, 0.072]} />
                </mesh>
                {/* Full cheek & jawline brewok wrapping to sideburns (staggered depths -> zero Z-fighting) */}
                {[-1, 1].map((sx) => (
                  <group key={`brewok-${sx}`}>
                    <mesh position={[sx * 0.185, -0.118, 0.005]} material={mats.beard}>
                      <boxGeometry args={[0.095, 0.125, 0.02]} />
                    </mesh>
                    <mesh position={[sx * 0.232, -0.095, -0.097]} material={mats.beard}>
                      <boxGeometry args={[0.022, 0.17, 0.175]} />
                    </mesh>
                    <mesh position={[sx * 0.232, 0.025, -0.14]} material={mats.beard}>
                      <boxGeometry args={[0.02, 0.12, 0.095]} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}
            {cfg.facialHair === "stubble" && (
              <group>
                {/* Front shaved stubble shadow decal (2mm in front of head face, behind eyes/mouth) */}
                <mesh position={[0, 0, -0.003]} material={mats.stubble}>
                  <planeGeometry args={[0.456, 0.416]} />
                </mesh>
                {/* Subtle side jaw stubble */}
                {[-1, 1].map((sx) => (
                  <mesh
                    key={`stubble-side-${sx}`}
                    position={[sx * 0.233, -0.095, -0.12]}
                    rotation={[0, sx * (Math.PI / 2), 0]}
                    material={mats.stubble}
                  >
                    <planeGeometry args={[0.22, 0.18]} />
                  </mesh>
                ))}
              </group>
            )}

            {/* Glasses */}
            {cfg.glasses && cfg.glassesStyle === "frame" ? (
              <group position={[0, 0.03, 0.02]}>
                {[-0.1, 0.1].map((gx, gi) => (
                  <group key={`gframe-${gi}`} position={[gx, 0, 0]}>
                    {/* Top rim */}
                    <mesh position={[0, 0.048, 0.004]} material={mats.glasses}>
                      <boxGeometry args={[0.132, 0.015, 0.016]} />
                    </mesh>
                    {/* Bottom rim */}
                    <mesh position={[0, -0.048, 0.004]} material={mats.glasses}>
                      <boxGeometry args={[0.132, 0.013, 0.016]} />
                    </mesh>
                    {/* Left & right rims */}
                    <mesh position={[-0.06, 0, 0.004]} material={mats.glasses}>
                      <boxGeometry args={[0.014, 0.108, 0.016]} />
                    </mesh>
                    <mesh position={[0.06, 0, 0.004]} material={mats.glasses}>
                      <boxGeometry args={[0.014, 0.108, 0.016]} />
                    </mesh>
                    {/* Clear subtle lens */}
                    <mesh position={[0, 0, 0.001]} material={mats.lens}>
                      <planeGeometry args={[0.106, 0.082]} />
                    </mesh>
                  </group>
                ))}
                {/* Bridge */}
                <mesh position={[0, 0.012, 0.004]} material={mats.glasses}>
                  <boxGeometry args={[0.072, 0.014, 0.015]} />
                </mesh>
                {/* Side temple arms (offset outside sideburns to prevent coplanar flicker on Reja) */}
                {[-1, 1].map((sx) => (
                  <mesh key={`arm-${sx}`} position={[sx * 0.244, 0.022, -0.105]} material={mats.glasses}>
                    <boxGeometry args={[0.011, 0.013, 0.235]} />
                  </mesh>
                ))}
              </group>
            ) : cfg.glasses ? (
              <group position={[0, 0.03, 0.018]}>
                <mesh position={[-0.1, 0, 0]} material={mats.glasses}>
                  <boxGeometry args={[0.12, 0.085, 0.012]} />
                </mesh>
                <mesh position={[0.1, 0, 0]} material={mats.glasses}>
                  <boxGeometry args={[0.12, 0.085, 0.012]} />
                </mesh>
                <mesh position={[0, 0.01, 0]} material={mats.glasses}>
                  <boxGeometry args={[0.08, 0.018, 0.012]} />
                </mesh>
              </group>
            ) : null}
          </group>

          {/* HAIR / HEADGEAR */}
          {cfg.hairStyle === "spiky" && (
            <group position={[0, 0.19, -0.02]}>
              <mesh material={mats.hair} castShadow>
                <boxGeometry args={[0.48, 0.14, 0.46]} />
              </mesh>
              <mesh position={[-0.1, 0.08, 0.06]} rotation={[0.2, 0, 0.25]} material={mats.hair} castShadow>
                <boxGeometry args={[0.14, 0.12, 0.16]} />
              </mesh>
              <mesh position={[0.08, 0.1, 0.02]} rotation={[-0.15, 0, -0.22]} material={mats.hair} castShadow>
                <boxGeometry args={[0.16, 0.14, 0.18]} />
              </mesh>
              <mesh position={[0, 0.07, -0.14]} material={mats.hair} castShadow>
                <boxGeometry args={[0.46, 0.28, 0.18]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "parted" && (
            <group position={[0, 0.18, -0.02]}>
              <mesh material={mats.hair} castShadow>
                <boxGeometry args={[0.48, 0.14, 0.46]} />
              </mesh>
              <mesh position={[-0.12, -0.04, 0.18]} rotation={[0, 0, 0.12]} material={mats.hair} castShadow>
                <boxGeometry args={[0.2, 0.08, 0.1]} />
              </mesh>
              <mesh position={[0, 0.02, -0.18]} material={mats.hair} castShadow>
                <boxGeometry args={[0.46, 0.34, 0.12]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "quiff" && (
            <group position={[0, 0.19, -0.01]}>
              <mesh material={mats.hair} castShadow>
                <boxGeometry args={[0.47, 0.12, 0.45]} />
              </mesh>
              <mesh position={[0, 0.11, 0.08]} rotation={[-0.25, 0, 0]} material={mats.hair} castShadow>
                <boxGeometry args={[0.34, 0.16, 0.24]} />
              </mesh>
              <mesh position={[0, -0.03, -0.19]} material={mats.hair} castShadow>
                <boxGeometry args={[0.45, 0.28, 0.1]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "bun" && (
            <group position={[0, 0.19, -0.03]}>
              <mesh material={mats.hair} castShadow>
                <boxGeometry args={[0.48, 0.15, 0.46]} />
              </mesh>
              <mesh position={[0, -0.04, -0.26]} material={mats.hair} castShadow>
                <boxGeometry args={[0.22, 0.22, 0.16]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "long" && (
            <group>
              <mesh position={[0, 0.19, -0.02]} material={mats.hair} castShadow>
                <boxGeometry args={[0.49, 0.14, 0.47]} />
              </mesh>
              <mesh position={[0, 0.115, 0.215]} material={mats.hair} castShadow>
                <boxGeometry args={[0.47, 0.07, 0.06]} />
              </mesh>
              <mesh position={[0, -0.08, -0.215]} material={mats.hair} castShadow>
                <boxGeometry args={[0.5, 0.58, 0.1]} />
              </mesh>
              {[-1, 1].map((sx) => (
                <mesh key={sx} position={[sx * 0.255, -0.02, -0.02]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.07, 0.4, 0.4]} />
                </mesh>
              ))}
            </group>
          )}

          {cfg.hairStyle === "ponytail" && (
            <group>
              <mesh position={[0, 0.19, -0.02]} material={mats.hair} castShadow>
                <boxGeometry args={[0.49, 0.14, 0.47]} />
              </mesh>
              <mesh position={[0, 0.115, 0.215]} material={mats.hair} castShadow>
                <boxGeometry args={[0.47, 0.07, 0.06]} />
              </mesh>
              <mesh position={[0, 0.0, -0.215]} material={mats.hair} castShadow>
                <boxGeometry args={[0.47, 0.34, 0.08]} />
              </mesh>
              <group position={[0, 0.08, -0.29]} rotation={[0.3 + 0.18 * Math.sin(TAU * 0.6 * T + S) + walk * 0.2, 0, 0.1 * Math.sin(TAU * 0.4 * T + S)]}>
                <mesh position={[0, -0.16, 0]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.13, 0.36, 0.12]} />
                </mesh>
                <mesh position={[0, 0.02, 0]} material={mats.tie ?? mats.hair}>
                  <boxGeometry args={[0.15, 0.05, 0.14]} />
                </mesh>
              </group>
            </group>
          )}

          {cfg.hairStyle === "bob" && (
            <group>
              <mesh position={[0, 0.19, -0.02]} material={mats.hair} castShadow>
                <boxGeometry args={[0.49, 0.14, 0.47]} />
              </mesh>
              <mesh position={[0, 0.115, 0.215]} material={mats.hair} castShadow>
                <boxGeometry args={[0.47, 0.07, 0.06]} />
              </mesh>
              <mesh position={[0, 0.02, -0.215]} material={mats.hair} castShadow>
                <boxGeometry args={[0.5, 0.34, 0.1]} />
              </mesh>
              {[-1, 1].map((sx) => (
                <mesh key={sx} position={[sx * 0.255, 0.04, -0.02]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.07, 0.3, 0.4]} />
                </mesh>
              ))}
            </group>
          )}

          {cfg.hairStyle === "hijab" && (
            <group>
              <mesh position={[0, 0.255, -0.01]} material={mats.hijab} castShadow>
                <boxGeometry args={[0.53, 0.1, 0.5]} />
              </mesh>
              {[-1, 1].map((sx) => (
                <mesh key={sx} position={[sx * 0.265, 0.0, -0.01]} material={mats.hijab} castShadow>
                  <boxGeometry args={[0.07, 0.5, 0.5]} />
                </mesh>
              ))}
              <mesh position={[0, -0.02, -0.255]} material={mats.hijab} castShadow>
                <boxGeometry args={[0.53, 0.55, 0.08]} />
              </mesh>
              <mesh position={[0, 0.185, 0.235]} material={mats.hijab} castShadow>
                <boxGeometry args={[0.47, 0.07, 0.05]} />
              </mesh>
              <mesh position={[0, -0.215, 0.235]} material={mats.hijab} castShadow>
                <boxGeometry args={[0.47, 0.07, 0.05]} />
              </mesh>
              <mesh position={[0, -0.33, -0.02]} material={mats.hijab} castShadow>
                <boxGeometry args={[0.62, 0.22, 0.52]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "buzz" && (
            <group>
              <mesh position={[0, 0.225, -0.01]} material={mats.hair} castShadow>
                <boxGeometry args={[0.475, 0.07, 0.47]} />
              </mesh>
              <mesh position={[0, 0.1, -0.235]} material={mats.hair} castShadow>
                <boxGeometry args={[0.475, 0.2, 0.05]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "curly" && (
            <group>
              <mesh position={[0, 0.22, -0.02]} material={mats.hair} castShadow>
                <boxGeometry args={[0.5, 0.1, 0.48]} />
              </mesh>
              {[
                [-0.17, 0.3, 0.1],
                [0.0, 0.33, 0.16],
                [0.17, 0.3, 0.1],
                [-0.18, 0.3, -0.12],
                [0.0, 0.34, -0.1],
                [0.18, 0.3, -0.12],
              ].map(([x, y, z], i) => (
                <mesh key={i} position={[x, y, z]} rotation={[0, i * 0.4, 0]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.15, 0.13, 0.15]} />
                </mesh>
              ))}
              <mesh position={[0, 0.06, -0.235]} material={mats.hair} castShadow>
                <boxGeometry args={[0.49, 0.3, 0.05]} />
              </mesh>
            </group>
          )}

          {cfg.hairStyle === "curly_long" && (() => {
            const walkFreq = A.walkSpeed ?? 1.8;
            const bounce = Math.abs(Math.sin(TAU * walkFreq * T)) * walk;
            const swaySide = Math.sin(TAU * walkFreq * T + 0.6) * walk;
            const idleDrift = Math.sin(TAU * 0.45 * T + S);
            return (
              <group position={[0, bounce * 0.012, 0]}>
                {/* Base crown cap */}
                <mesh position={[0, 0.215, -0.01]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.51, 0.12, 0.5]} />
                </mesh>
                {/* Thick layered curly crown clusters */}
                {[
                  [-0.18, 0.3, 0.14, 0.16],
                  [-0.02, 0.33, 0.17, 0.17],
                  [0.16, 0.31, 0.13, 0.16],
                  [-0.21, 0.29, -0.02, 0.16],
                  [0.0, 0.35, -0.01, 0.18],
                  [0.21, 0.29, -0.03, 0.16],
                  [-0.17, 0.3, -0.16, 0.16],
                  [0.01, 0.32, -0.17, 0.17],
                  [0.18, 0.29, -0.16, 0.16],
                ].map(([x, y, z, sz], i) => (
                  <mesh
                    key={i}
                    position={[x, y, z]}
                    rotation={[0.15 * (i % 3), i * 0.55, 0.12 * (i % 2 ? 1 : -1)]}
                    material={mats.hair}
                    castShadow
                  >
                    <dodecahedronGeometry args={[sz * 0.62, 0]} />
                  </mesh>
                ))}
                {/* Gently bouncing front curly bangs framing forehead */}
                <group
                  position={[0, 0.24, 0.23]}
                  rotation={[0.06 + bounce * 0.09 + idleDrift * 0.018, 0, swaySide * 0.04]}
                >
                  {[
                    [-0.15, -0.02, 0.02, 0.11],
                    [-0.04, -0.03, 0.04, 0.12],
                    [0.08, -0.02, 0.03, 0.11],
                    [0.17, -0.04, 0.01, 0.1],
                  ].map(([x, y, z, sz], i) => (
                    <mesh key={i} position={[x, y, z]} rotation={[0.2, i * 0.7, 0]} material={mats.hair} castShadow>
                      <dodecahedronGeometry args={[sz * 0.72, 0]} />
                    </mesh>
                  ))}
                </group>
                {/* Longer side curly locks (left & right) with soft walk lag */}
                {[-1, 1].map((side) => (
                  <group
                    key={side}
                    position={[side * 0.255, 0.14, -0.02]}
                    rotation={[
                      bounce * 0.12 + 0.02 * idleDrift,
                      0,
                      side * (0.04 + bounce * 0.05) + swaySide * 0.06,
                    ]}
                  >
                    <mesh position={[0, -0.08, 0]} material={mats.hair} castShadow>
                      <boxGeometry args={[0.09, 0.28, 0.34]} />
                    </mesh>
                    {[
                      [side * 0.02, -0.05, 0.09, 0.095],
                      [side * 0.03, -0.14, -0.01, 0.105],
                      [side * 0.02, -0.22, -0.07, 0.098],
                      [side * 0.01, -0.26, 0.06, 0.09],
                    ].map(([x, y, z, sz], i) => (
                      <mesh key={i} position={[x, y, z]} rotation={[i * 0.4, side * i * 0.6, 0]} material={mats.hair} castShadow>
                        <dodecahedronGeometry args={[sz, 0]} />
                      </mesh>
                    ))}
                  </group>
                ))}
                {/* Long textured curly back falling to neck/upper shoulders with light sway */}
                <group
                  position={[0, 0.16, -0.24]}
                  rotation={[0.08 + walk * 0.16 + bounce * 0.14 + idleDrift * 0.022, 0, swaySide * 0.075]}
                >
                  <mesh position={[0, -0.16, -0.02]} material={mats.hair} castShadow>
                    <boxGeometry args={[0.48, 0.38, 0.09]} />
                  </mesh>
                  {[
                    [-0.17, -0.06, -0.06, 0.11],
                    [-0.02, -0.05, -0.07, 0.115],
                    [0.14, -0.07, -0.06, 0.11],
                    [-0.19, -0.19, -0.07, 0.115],
                    [-0.05, -0.2, -0.08, 0.12],
                    [0.09, -0.19, -0.075, 0.115],
                    [0.2, -0.18, -0.06, 0.105],
                    [-0.14, -0.32, -0.065, 0.105],
                    [0.0, -0.34, -0.07, 0.115],
                    [0.14, -0.32, -0.06, 0.105],
                  ].map(([x, y, z, sz], i) => (
                    <mesh key={i} position={[x, y, z]} rotation={[0.3 * i, 0.5 * i, 0]} material={mats.hair} castShadow>
                      <dodecahedronGeometry args={[sz, 0]} />
                    </mesh>
                  ))}
                </group>
              </group>
            );
          })()}

          {cfg.hairStyle === "peci" && (
            <group position={[0, 0.22, 0]}>
              <mesh material={mats.peci} castShadow>
                <boxGeometry args={[0.49, 0.18, 0.48]} />
              </mesh>
            </group>
          )}
        </group>
        </group>
        </group>
      </group>
    </group>
  );
};
