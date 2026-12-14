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

/** Road asphalt: aggregate speckle, tone patches, cracks, oil stains, two darker tyre tracks. */
export const asphaltMaterial = (repeat: [number, number] = [2, 20]) => {
  const key = `asphalt_${repeat}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rng(7);
  const [a, ctx] = canvas(512);
  ctx.fillStyle = "#4b4e53";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) blotch(ctx, r() * 512, r() * 512, 40 + r() * 90, "rgba(30,30,32,A)", 0.18 + r() * 0.2);
  for (let i = 0; i < 40; i++) blotch(ctx, r() * 512, r() * 512, 30 + r() * 70, "rgba(120,122,126,A)", 0.12 + r() * 0.12);
  // aggregate
  for (let i = 0; i < 9000; i++) {
    const v = 70 + Math.floor(r() * 70);
    ctx.fillStyle = `rgba(${v},${v},${v + 4},${0.1 + r() * 0.18})`;
    const s = 0.8 + r() * 1.8;
    ctx.fillRect(r() * 512, r() * 512, s, s);
  }
  // tyre tracks (vertical bands) + oil drips
  ctx.fillStyle = "rgba(20,20,22,0.18)";
  ctx.fillRect(130, 0, 70, 512);
  ctx.fillRect(310, 0, 70, 512);
  for (let i = 0; i < 6; i++) blotch(ctx, 150 + r() * 220, r() * 512, 10 + r() * 16, "rgba(12,12,14,A)", 0.55);
  // patch repairs
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(35,36,40,${0.25 + r() * 0.15})`;
    ctx.fillRect(r() * 400, r() * 420, 50 + r() * 70, 30 + r() * 50);
  }
  crack(ctx, r, 9, "rgba(15,15,16,0.85)", 1.6);
  const [b, bctx] = canvas(512);
  bctx.drawImage(a, 0, 0);
  return finish(key, a, b, repeat, 0.88, 0.9);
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
