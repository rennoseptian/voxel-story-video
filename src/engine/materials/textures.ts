import * as THREE from "three";

/**
 * Deterministic, canvas-drawn 512px textures (albedo + bump). Drawn once and cached, so they cost
 * nothing per frame. Every function returns a ready MeshStandardMaterial; `repeat` is how many times
 * the texture tiles across the surface (aim for one tile per ~2-3 metres).
 */

const cache = new Map<string, THREE.MeshStandardMaterial>();

/** Small seeded PRNG (mulberry32) so renders are identical on every shard. */
const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const canvas = (n: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement("canvas");
  c.width = n;
  c.height = n;
  return [c, c.getContext("2d")!];
};

const tex = (c: HTMLCanvasElement, rx: number, ry: number, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const finish = (
  key: string,
  albedo: HTMLCanvasElement,
  bump: HTMLCanvasElement,
  repeat: [number, number],
  rough: number,
  bumpScale: number,
) => {
  const mat = new THREE.MeshStandardMaterial({
    map: tex(albedo, repeat[0], repeat[1]),
    bumpMap: tex(bump, repeat[0], repeat[1], false),
    bumpScale,
    roughness: rough,
    metalness: 0,
  });
  cache.set(key, mat);
  return mat;
};

/** Soft round blotch used for stains, mould, oil, tone variation. */
const blotch = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(alpha)));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

const crack = (ctx: CanvasRenderingContext2D, r: () => number, n: number, color: string, w: number) => {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    let x = r() * 512;
    let y = r() * 512;
    let ang = r() * Math.PI * 2;
    const len = 6 + Math.floor(r() * 14);
    ctx.lineWidth = w * (0.6 + r() * 0.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < len; s++) {
      ang += (r() - 0.5) * 0.9;
      x += Math.cos(ang) * (6 + r() * 8);
      y += Math.sin(ang) * (6 + r() * 8);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
};

/** Helper that wraps a radial blotch across 512px boundaries so textures tile seamlessly with zero square seams. */
const blotchTile = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
) => {
  for (const ox of [-512, 0, 512]) {
    if (x + ox + r < 0 || x + ox - r > 512) continue;
    for (const oy of [-512, 0, 512]) {
      if (y + oy + r < 0 || y + oy - r > 512) continue;
      blotch(ctx, x + ox, y + oy, r, color, alpha);
    }
  }
};

/** Road asphalt: seamlessly tiled aggregate grain, subtle weathered patches, soft cracks & tyre sheen. */
export const asphaltMaterial = (repeat: [number, number] = [2, 20]) => {
  const key = `asphalt_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(7);
  const [a, ctx] = canvas(512);
  ctx.fillStyle = "#484b52";
  ctx.fillRect(0, 0, 512, 512);
  // Seamless wrapped organic tonal variation (zero hard rectangular patch seams!)
  for (let i = 0; i < 65; i++) {
    blotchTile(ctx, r() * 512, r() * 512, 42 + r() * 78, "rgba(26,27,31,A)", 0.14 + r() * 0.14);
  }
  for (let i = 0; i < 42; i++) {
    blotchTile(ctx, r() * 512, r() * 512, 34 + r() * 64, "rgba(116,118,126,A)", 0.08 + r() * 0.09);
  }
  // Fine mineral aggregate speckle
  for (let i = 0; i < 14000; i++) {
    const v = 64 + Math.floor(r() * 76);
    ctx.fillStyle = `rgba(${v},${v},${v + 5},${0.1 + r() * 0.16})`;
    const s = 0.7 + r() * 1.4;
    ctx.fillRect(r() * 512, r() * 512, s, s);
  }
  // Soft continuous tyre wear bands (tile vertically cleanly)
  const drawTrack = (cx: number) => {
    const g = ctx.createLinearGradient(cx - 52, 0, cx + 52, 0);
    g.addColorStop(0, "rgba(18,18,22,0)");
    g.addColorStop(0.5, "rgba(18,18,22,0.14)");
    g.addColorStop(1, "rgba(18,18,22,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 52, 0, 104, 512);
  };
  drawTrack(165);
  drawTrack(345);
  // Subtle weathered oil speckles & hairline cracks
  for (let i = 0; i < 5; i++) {
    blotchTile(ctx, 140 + r() * 230, r() * 512, 8 + r() * 14, "rgba(14,14,18,A)", 0.28);
  }
  crack(ctx, r, 5, "rgba(18,18,22,0.34)", 0.9);
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish(key, a, b, repeat, 0.9, 0.26);
};

/** Tree bark: vertical fissures, ridges, knots, a little moss near the base (bottom of the texture). */
export const barkMaterial = () => {
  if (cache.has("bark")) return cache.get("bark")!;
  const r = rng(11);
  const [a, ctx] = canvas(512);
  ctx.fillStyle = "#5e4630";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) blotch(ctx, r() * 512, r() * 512, 25 + r() * 50, "rgba(40,28,18,A)", 0.2 + r() * 0.2);
  for (let i = 0; i < 160; i++) {
    const x = r() * 512;
    const w = 1.5 + r() * 5;
    const tone = r() < 0.5 ? "rgba(28,18,10,0.75)" : "rgba(130,100,70,0.35)";
    ctx.strokeStyle = tone;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    let px = x;
    for (let y = 0; y <= 512; y += 32) {
      px += (r() - 0.5) * 7;
      ctx.lineTo(px, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const x = r() * 512;
    const y = r() * 512;
    ctx.fillStyle = "rgba(25,16,10,0.8)";
    ctx.beginPath();
    ctx.ellipse(x, y, 7 + r() * 8, 12 + r() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 18; i++) blotch(ctx, r() * 512, 440 + r() * 72, 20 + r() * 40, "rgba(70,100,40,A)", 0.4);
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish("bark", a, b, [1, 1], 0.95, 1.6);
};

/** Leaf canopy: hundreds of overlapping veined leaves in several greens with dark gaps between. */
export const leafMaterial = (variant: 0 | 1 | 2 = 0) => {
  const key = `leaf_${variant}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(21 + variant * 5);
  const palettes = [
    ["#3d7a2f", "#4f9440", "#6bb050", "#2f6428"],
    ["#4a8a32", "#5fa044", "#86c25c", "#356f2a"],
    ["#356f2f", "#46883a", "#5da04a", "#285a26"],
  ][variant];
  const [a, ctx] = canvas(512);
  ctx.fillStyle = "#1f3f1c";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const rot = r() * Math.PI * 2;
    const len = 16 + r() * 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = palettes[Math.floor(r() * palettes.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, len, len * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(220,240,170,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.restore();
  }
  // sun-lit highlights and a few yellowing leaves
  for (let i = 0; i < 60; i++) blotch(ctx, r() * 512, r() * 512, 20 + r() * 30, "rgba(200,230,110,A)", 0.12);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = "rgba(190,170,60,0.7)";
    ctx.beginPath();
    ctx.ellipse(r() * 512, r() * 512, 10, 4.5, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish(key, a, b, [1, 1], 0.85, 1.2);
};

/** Single leaf with transparent background, for falling-leaf particles. */
export const fallingLeafMaterial = (tone: "green" | "yellow" | "brown" = "green") => {
  const key = `fallleaf_${tone}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, ctx] = canvas(128);
  const col = { green: "#5fa044", yellow: "#c9b23c", brown: "#9a6a34" }[tone];
  ctx.translate(64, 64);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,220,0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-56, 0);
  ctx.lineTo(56, 0);
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: t,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  cache.set(key, mat);
  return mat;
};

/** Painted plaster wall: roller grain, rain streaks, stains, hairline cracks, damp mould at the foot. */
export const plasterMaterial = (color = "#d8cfba", repeat: [number, number] = [2, 1]) => {
  const key = `plaster_${color}_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(31 + color.length);
  const [a, ctx] = canvas(512);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) blotch(ctx, r() * 512, r() * 512, 30 + r() * 80, "rgba(90,80,60,A)", 0.02 + r() * 0.05);
  for (let i = 0; i < 6000; i++) {
    const v = r() < 0.5 ? 255 : 60;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.05})`;
    ctx.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
  // rain streaks running down from the top
  for (let i = 0; i < 26; i++) {
    const x = r() * 512;
    const g = ctx.createLinearGradient(0, 0, 0, 120 + r() * 300);
    g.addColorStop(0, "rgba(70,60,48,0.07)");
    g.addColorStop(1, "rgba(70,60,48,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + r() * 8, 420);
  }
  for (let i = 0; i < 14; i++) blotch(ctx, r() * 512, 420 + r() * 92, 30 + r() * 50, "rgba(60,70,50,A)", 0.3);
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(250,248,240,${0.15 + r() * 0.2})`;
    ctx.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 4);
  }
  crack(ctx, r, 5, "rgba(50,42,34,0.55)", 1.1);
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish(key, a, b, repeat, 0.9, 0.5);
};

/** Brick courses with mortar and tone variation (use for the lower wall band / dado). */
export const brickMaterial = (repeat: [number, number] = [4, 1]) => {
  const key = `brick_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(41);
  const [a, ctx] = canvas(512);
  ctx.fillStyle = "#8a8579";
  ctx.fillRect(0, 0, 512, 512);
  const bw = 64;
  const bh = 24;
  for (let row = 0; row * bh < 512; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = -bw; x < 512 + bw; x += bw) {
      const tone = 118 + Math.floor(r() * 50);
      ctx.fillStyle = `rgb(${tone + 40},${tone - 25},${tone - 45})`;
      ctx.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
      if (r() < 0.12) blotch(ctx, x + off + bw / 2, row * bh + bh / 2, 20, "rgba(40,30,25,A)", 0.3);
    }
  }
  crack(ctx, r, 3, "rgba(30,25,22,0.5)", 1);
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish(key, a, b, repeat, 0.92, 1.4);
};

/** Square concrete pavers with grout, per-tile tone, chips and moss in the joints. */
export const paverMaterial = (repeat: [number, number] = [1.5, 14]) => {
  const key = `paver_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(51);
  const [a, ctx] = canvas(512);
  ctx.fillStyle = "#6f6b62";
  ctx.fillRect(0, 0, 512, 512);
  const n = 4;
  const s = 512 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const tone = 150 + Math.floor(r() * 40);
      ctx.fillStyle = `rgb(${tone},${tone - 3},${tone - 12})`;
      ctx.fillRect(i * s + 4, j * s + 4, s - 8, s - 8);
      blotch(ctx, i * s + r() * s, j * s + r() * s, 30 + r() * 30, "rgba(70,65,55,A)", 0.2);
    }
  }
  for (let i = 0; i < 60; i++) blotch(ctx, r() * 512, Math.floor(r() * n) * s, 6 + r() * 8, "rgba(70,110,50,A)", 0.5);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`;
    ctx.fillRect(r() * 512, r() * 512, 1.5, 1.5);
  }
  crack(ctx, r, 4, "rgba(40,36,30,0.6)", 1.2);
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish(key, a, b, repeat, 0.88, 1.2);
};

/** Terracotta clay roof tiles (genteng) with curved ridges, lap shadows, moss specks & bump. */
export const roofTileMaterial = (color = "#a84c35", repeat: [number, number] = [4, 2]) => {
  const key = `rooftile_${color}_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(71 + color.length * 13);
  const base = new THREE.Color(color);
  const [a, ctx] = canvas(512);
  const [b, bctx] = canvas(512);
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = "#555";
  bctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 8;
  const tw = 512 / cols;
  const th = 512 / rows;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tw;
      const y = row * th;
      const shade = 0.82 + r() * 0.3;
      const c = base.clone().multiplyScalar(shade);
      const g = ctx.createLinearGradient(x, y, x, y + th);
      g.addColorStop(0, `rgb(${Math.round(c.r * 165)},${Math.round(c.g * 165)},${Math.round(c.b * 165)})`);
      g.addColorStop(0.5, `rgb(${Math.round(Math.min(255, c.r * 255))},${Math.round(Math.min(255, c.g * 255))},${Math.round(Math.min(255, c.b * 255))})`);
      g.addColorStop(1, `rgb(${Math.round(c.r * 130)},${Math.round(c.g * 130)},${Math.round(c.b * 130)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);

      const wg = ctx.createLinearGradient(x, y, x + tw, y);
      wg.addColorStop(0, "rgba(0,0,0,0.22)");
      wg.addColorStop(0.35, "rgba(255,245,230,0.14)");
      wg.addColorStop(0.65, "rgba(255,245,230,0.06)");
      wg.addColorStop(1, "rgba(0,0,0,0.25)");
      ctx.fillStyle = wg;
      ctx.fillRect(x, y, tw, th);

      ctx.fillStyle = "rgba(20,10,5,0.4)";
      ctx.fillRect(x, y + th - 4, tw, 4);

      if (r() < 0.22) {
        blotch(ctx, x + r() * tw, y + r() * th, 10 + r() * 14, "rgba(58,76,42,A)", 0.28 + r() * 0.18);
      }

      const bg = bctx.createLinearGradient(x, y, x + tw, y);
      bg.addColorStop(0, "#222");
      bg.addColorStop(0.45, "#eee");
      bg.addColorStop(1, "#222");
      bctx.fillStyle = bg;
      bctx.fillRect(x + 1, y + 2, tw - 2, th - 5);
    }
  }
  return finish(key, a, b, repeat, 0.84, 0.08);
};

/** Wood planks with grain lines, plank seams, tone variation & bump (doors, decks, stairs, tables). */
export const woodPlankMaterial = (color = "#7a5234", repeat: [number, number] = [2, 2]) => {
  const key = `wood_${color}_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(89 + color.length * 17);
  const base = new THREE.Color(color);
  const [a, ctx] = canvas(512);
  const [b, bctx] = canvas(512);
  const planks = 6;
  const ph = 512 / planks;

  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const c = base.clone().multiplyScalar(0.88 + r() * 0.24);
    ctx.fillStyle = `#${c.getHexString()}`;
    ctx.fillRect(0, y0, 512, ph);
    bctx.fillStyle = "#888";
    bctx.fillRect(0, y0, 512, ph);

    for (let i = 0; i < 42; i++) {
      const gy = y0 + r() * ph;
      const alpha = 0.05 + r() * 0.1;
      const dark = r() < 0.65;
      ctx.strokeStyle = dark ? `rgba(30,16,8,${alpha})` : `rgba(255,225,190,${alpha * 0.6})`;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (r() - 0.5) * 8, 340, gy + (r() - 0.5) * 8, 512, gy);
      ctx.stroke();

      bctx.strokeStyle = dark ? `rgba(50,50,50,${alpha * 2})` : `rgba(220,220,220,${alpha})`;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(512, gy + (r() - 0.5) * 3);
      bctx.stroke();
    }
    ctx.fillStyle = "rgba(20,10,4,0.55)";
    ctx.fillRect(0, y0, 512, 3);
    bctx.fillStyle = "#181818";
    bctx.fillRect(0, y0, 512, 4);
  }
  return finish(key, a, b, repeat, 0.78, 0.04);
};

/** Ceramic floor tiles (4x4 grid) with subtle tonal variance & grout lines (classroom / interiors). */
export const ceramicTileMaterial = (color = "#d9d4c7", repeat: [number, number] = [4, 4]) => {
  const key = `ceramic_${color}_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(103 + color.length * 7);
  const base = new THREE.Color(color);
  const [a, ctx] = canvas(512);
  const [b, bctx] = canvas(512);
  ctx.fillStyle = "#7a756b";
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = "#333";
  bctx.fillRect(0, 0, 512, 512);

  const n = 4;
  const s = 512 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const c = base.clone().multiplyScalar(0.94 + r() * 0.1);
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      bctx.fillStyle = "#ddd";
      bctx.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      if (r() < 0.35) {
        blotch(ctx, i * s + r() * s, j * s + r() * s, 24 + r() * 26, "rgba(110,102,88,A)", 0.07);
      }
    }
  }
  return finish(key, a, b, repeat, 0.58, 0.02);
};

/** Alpha-cut tropical foliage branch card (used by instanced ProceduralTrees; supports per-instance color tint). */
export const leafCardMaterial = () => {
  const key = "leaf_card_alpha";
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(131);
  const [c, ctx] = canvas(512);
  ctx.clearRect(0, 0, 512, 512);

  // Draw central twig & branching stems
  ctx.strokeStyle = "#5b412c";
  ctx.lineCap = "round";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(256, 488);
  ctx.quadraticCurveTo(250, 310, 256, 110);
  ctx.stroke();

  const branches: [number, number, number, number, number][] = [
    [256, 390, 115, 295, 6],
    [256, 360, 395, 265, 6],
    [256, 295, 95, 195, 5],
    [256, 275, 418, 185, 5],
    [256, 210, 145, 120, 4],
    [256, 198, 370, 112, 4],
  ];
  branches.forEach(([x0, y0, x1, y1, w]) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  });

  // Draw 44 layered crisp tropical oval leaves (white-ish green so instanceColor tints cleanly!)
  const drawLeaf = (cx: number, cy: number, ang: number, len: number, wid: number, shade: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const gr = Math.round(180 + shade * 55);
    const rr = Math.round(125 + shade * 45);
    const bb = Math.round(92 + shade * 35);
    ctx.fillStyle = `rgb(${rr},${gr},${bb})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(wid * 0.9, -len * 0.3, wid * 0.85, -len * 0.82, 0, -len);
    ctx.bezierCurveTo(-wid * 0.85, -len * 0.82, -wid * 0.9, -len * 0.3, 0, 0);
    ctx.closePath();
    ctx.fill();
    // Subtle sunlit midrib vein
    ctx.strokeStyle = `rgba(235,248,190,0.45)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, -len * 0.85);
    ctx.stroke();
    ctx.restore();
  };

  for (let i = 0; i < 44; i++) {
    const t = i / 44;
    const spreadX = 175 * (1 - t * 0.35);
    const cx = 256 + (r() - 0.5) * spreadX * 1.9;
    const cy = 415 - t * 290 + (r() - 0.5) * 70;
    const ang = (cx - 256) * 0.008 + (r() - 0.5) * 1.4;
    const len = 58 + r() * 44;
    const wid = 24 + r() * 18;
    const shade = 0.25 + t * 0.55 + r() * 0.2;
    drawLeaf(cx, cy, ang, len, wid, Math.min(1, shade));
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0,
    emissive: new THREE.Color("#496b27"),
    emissiveIntensity: 0.14,
  });
  cache.set(key, mat);
  return mat;
};

/** Alpha-cut lush grass tuft card (22 curved blades, sunlit golden-lime tips; supports per-instance tint). */
export const grassTuftMaterial = () => {
  const key = "grass_tuft_lush_v2";
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(157);
  const [c, ctx] = canvas(256);
  ctx.clearRect(0, 0, 256, 256);

  const blades = 22;
  for (let i = 0; i < blades; i++) {
    const isShort = i % 3 === 0;
    const x0 = 14 + (i / (blades - 1)) * 228 + (r() - 0.5) * 18;
    const h = isShort ? 78 + r() * 72 : 128 + r() * 114;
    const lean = (r() - 0.5) * (isShort ? 56 : 96);
    const w = isShort ? 13 + r() * 9 : 10 + r() * 9;
    const g = ctx.createLinearGradient(x0, 256, x0 + lean, 256 - h);
    g.addColorStop(0, "rgb(66,104,42)");
    g.addColorStop(0.45, "rgb(112,158,64)");
    g.addColorStop(0.82, "rgb(168,204,92)");
    g.addColorStop(1, "rgb(218,228,124)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - w / 2, 256);
    ctx.quadraticCurveTo(x0 + lean * 0.42 - w * 0.24, 256 - h * 0.56, x0 + lean, 256 - h);
    ctx.quadraticCurveTo(x0 + lean * 0.42 + w * 0.24, 256 - h * 0.56, x0 + w / 2, 256);
    ctx.closePath();
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0,
    emissive: new THREE.Color("#426120"),
    emissiveIntensity: 0.1,
  });
  cache.set(key, mat);
  return mat;
};

export type FlowerVariant = "white" | "pink" | "yellow";

/** Alpha-cut meadow wildflower cluster card (rounded 5-petal daisies with golden centers & stems). */
export const flowerTuftMaterial = (variant: FlowerVariant) => {
  const key = `flower_tuft_${variant}_v1`;
  if (cache.has(key)) return cache.get(key)!;
  const seed = variant === "white" ? 311 : variant === "pink" ? 577 : 809;
  const r = rng(seed);
  const [c, ctx] = canvas(256);
  ctx.clearRect(0, 0, 256, 256);

  const petalPalette =
    variant === "white"
      ? ["#fffef7", "#f6f2e4", "#fffaf0"]
      : variant === "pink"
        ? ["#f8b4c8", "#f39ab5", "#ffd1de"]
        : ["#ffe37a", "#ffd354", "#fff0a3"];
  const centerColor = variant === "yellow" ? "#e58d2e" : "#f5c23b";

  // Small base grass leaves so flowers blend seamlessly into meadow tufts
  for (let i = 0; i < 8; i++) {
    const x0 = 40 + r() * 176;
    const h = 68 + r() * 68;
    const lean = (r() - 0.5) * 60;
    const w = 10 + r() * 7;
    const g = ctx.createLinearGradient(x0, 256, x0 + lean, 256 - h);
    g.addColorStop(0, "rgb(64,102,40)");
    g.addColorStop(1, "rgb(142,188,78)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - w / 2, 256);
    ctx.quadraticCurveTo(x0 + lean * 0.45 - w * 0.2, 256 - h * 0.55, x0 + lean, 256 - h);
    ctx.quadraticCurveTo(x0 + lean * 0.45 + w * 0.2, 256 - h * 0.55, x0 + w / 2, 256);
    ctx.closePath();
    ctx.fill();
  }

  // Draw 4 staggered daisy/cosmos blooms on curved green stems
  const blooms = [
    { bx: 58 + r() * 20, by: 112 + r() * 28, rad: 22 + r() * 7 },
    { bx: 118 + r() * 24, by: 72 + r() * 26, rad: 26 + r() * 8 },
    { bx: 184 + r() * 22, by: 118 + r() * 26, rad: 21 + r() * 7 },
    { bx: 146 + r() * 20, by: 158 + r() * 20, rad: 18 + r() * 5 },
  ];

  for (const bl of blooms) {
    const rootX = 128 + (bl.bx - 128) * 0.45 + (r() - 0.5) * 16;
    ctx.strokeStyle = "#5f9342";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rootX, 256);
    ctx.quadraticCurveTo((rootX + bl.bx) * 0.5, (256 + bl.by) * 0.52, bl.bx, bl.by + bl.rad * 0.3);
    ctx.stroke();
  }

  for (const bl of blooms) {
    const petals = 5;
    const baseRot = r() * Math.PI * 2;
    const pc = petalPalette[Math.floor(r() * petalPalette.length)];
    for (let p = 0; p < petals; p++) {
      const a = baseRot + (p / petals) * Math.PI * 2;
      const px = bl.bx + Math.cos(a) * (bl.rad * 0.62);
      const py = bl.by + Math.sin(a) * (bl.rad * 0.52);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = pc;
      ctx.beginPath();
      ctx.ellipse(0, 0, bl.rad * 0.56, bl.rad * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(bl.bx, bl.by, bl.rad * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0,
    emissive: new THREE.Color(variant === "white" ? "#3b3a30" : variant === "pink" ? "#452630" : "#443616"),
    emissiveIntensity: 0.14,
  });
  cache.set(key, mat);
  return mat;
};

/** Corrugated UPVC / galvalum sheet with vertical ribs & subtle sheen (for Kopdes roof & cladding). */
export const corrugatedMaterial = (
  color = "#b92424",
  repeat: [number, number] = [6, 1],
  roughness = 0.48,
) => {
  const key = `corrugated_${color}_${repeat}_${roughness}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(431);
  const [a, ctx] = canvas(256);
  const [b, bctx] = canvas(256);
  const base = new THREE.Color(color);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 256, 256);

  const ribs = 16;
  const rw = 256 / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    const g = ctx.createLinearGradient(x, 0, x + rw, 0);
    g.addColorStop(0.0, "rgba(0,0,0,0.22)");
    g.addColorStop(0.28, "rgba(255,255,255,0.14)");
    g.addColorStop(0.55, "rgba(255,255,255,0.03)");
    g.addColorStop(0.82, "rgba(0,0,0,0.14)");
    g.addColorStop(1.0, "rgba(0,0,0,0.26)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, rw, 256);

    const bg = bctx.createLinearGradient(x, 0, x + rw, 0);
    bg.addColorStop(0.0, "#303030");
    bg.addColorStop(0.35, "#e0e0e0");
    bg.addColorStop(0.65, "#d0d0d0");
    bg.addColorStop(1.0, "#282828");
    bctx.fillStyle = bg;
    bctx.fillRect(x, 0, rw, 256);
  }
  // Subtle weathering specks so surfaces feel grounded instead of flat plastic
  for (let i = 0; i < 24; i++) {
    blotch(ctx, r() * 256, r() * 256, 18 + r() * 34, "rgba(20,16,14,A)", 0.05 + r() * 0.06);
  }
  void base;
  const mat = new THREE.MeshStandardMaterial({
    map: tex(a, repeat[0], repeat[1]),
    bumpMap: tex(b, repeat[0], repeat[1], false),
    bumpScale: 0.08,
    roughness,
    metalness: 0.22,
  });
  cache.set(key, mat);
  return mat;
};

/** Alpha-cut welded wiremesh partition (M6-150 steel grid for Gas & Galon room). */
export const wiremeshMaterial = (repeat: [number, number] = [4, 4]) => {
  const key = `wiremesh_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, ctx] = canvas(128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = "#485058";
  ctx.lineWidth = 6;
  const step = 32;
  for (let p = 0; p <= 128; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(128, p);
    ctx.stroke();
  }
  const mat = new THREE.MeshStandardMaterial({
    map: tex(c, repeat[0], repeat[1]),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.65,
  });
  cache.set(key, mat);
  return mat;
};

/** Soft round shadow blob; place it flat under characters, cars and trees. */
export const contactShadowTexture = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const [c, ctx] = canvas(128);
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(0.55, "rgba(0,0,0,0.25)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();
