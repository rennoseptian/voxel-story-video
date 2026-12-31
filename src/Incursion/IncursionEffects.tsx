import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RongawiCity } from "../world/RongawiCity";

// --- Deterministic PRNG & 3D fBM noise for procedural red-purple incursion sky ---

function hash3(ix: number, iy: number, iz: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);
  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3(x: number, y: number, z: number): number {
  return (
    smoothNoise3(x, y, z) * 0.56 +
    smoothNoise3(x * 2.13 + 5.7, y * 2.13 - 2.3, z * 2.13 + 4.1) * 0.28 +
    smoothNoise3(x * 4.29 - 1.8, y * 4.29 + 7.4, z * 4.29 - 3.6) * 0.16
  );
}

function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedSkyTex: THREE.DataTexture | null = null;

/** Seamless equirectangular cinematic golden-hour sunset (sore) sky with radiant collision horizon. */
function getIncursionSkyTexture(): THREE.DataTexture {
  if (cachedSkyTex) return cachedSkyTex;
  const width = 512;
  const height = 256;
  const data = new Uint8Array(width * height * 4);

  const zenith = new THREE.Color("#2a3f66");
  const midTwilight = new THREE.Color("#7c637a");
  const horizonGold = new THREE.Color("#e88c52");
  const horizonHot = new THREE.Color("#ffd188");
  const cloudWarm = new THREE.Color("#ffab70");
  const cloudCool = new THREE.Color("#9f85a6");
  const nadirEarth = new THREE.Color("#4a3c42");
  const sunDirA = new THREE.Vector3(0.08, 0.16, -0.98).normalize();
  const sunDirB = new THREE.Vector3(-0.06, 0.18, 0.98).normalize();

  const c = new THREE.Color();
  const dir = new THREE.Vector3();
  const polar = new THREE.Spherical();

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    polar.phi = (1.0 - v) * Math.PI;
    polar.radius = 1.0;

    for (let x = 0; x < width; x++) {
      const u = x / width - 0.5;
      polar.theta = u * Math.PI * 2.0;
      dir.setFromSpherical(polar).normalize();

      const absY = Math.abs(dir.y);
      const tHor = (1 - Math.min(1, absY)) ** 1.85;
      const tMid = (1 - Math.min(1, absY)) ** 0.72;
      c.copy(dir.y >= 0 ? zenith : nadirEarth).lerp(midTwilight, tMid * 0.82).lerp(horizonGold, tHor * 0.94);

      // Soft golden-hour altocumulus clouds lit warm peach underneath & cool mauve above
      const n1 = fbm3(dir.x * 3.4 + 1.2, dir.y * 5.6 - 0.8, dir.z * 3.4 + 2.5);
      const n2 = fbm3(dir.x * 7.8 - 3.1, dir.y * 8.2 + 1.9, dir.z * 7.8 - 1.7);
      const cloud = Math.max(0, n1 * 0.64 + n2 * 0.36 - 0.41) * 1.75;
      const cloudTint = n2 > 0.48 ? cloudWarm : cloudCool;
      c.lerp(cloudTint, Math.min(0.56, cloud * (0.24 + tHor * 0.72)));

      // Radiant sunset glow down BOTH north (-Z) and south (+Z) canyon vanishing points
      const sunCos = Math.max(0, Math.max(dir.dot(sunDirA), dir.dot(sunDirB)));
      const epi = sunCos ** 5.0 * 0.5 + sunCos ** 20.0 * 0.68;
      c.r = Math.min(1, c.r + epi * horizonHot.r * 0.92);
      c.g = Math.min(1, c.g + epi * horizonHot.g * 0.68);
      c.b = Math.min(1, c.b + epi * horizonHot.b * 0.38);

      // Luminous golden equator haze where both worlds meet
      const seam = Math.exp(-(dir.y * dir.y) / (2 * 0.16 * 0.16)) * 0.38;
      c.r = Math.min(1, c.r + seam * 0.98);
      c.g = Math.min(1, c.g + seam * 0.68);
      c.b = Math.min(1, c.b + seam * 0.36);

      const idx = (y * width + x) * 4;
      data[idx] = Math.round(Math.min(1, c.r) * 255);
      data[idx + 1] = Math.round(Math.min(1, c.g) * 255);
      data[idx + 2] = Math.round(Math.min(1, c.b) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSkyTex = tex;
  return tex;
}

let cachedHaloTex: THREE.CanvasTexture | null = null;
function getSunsetHaloTexture(): THREE.CanvasTexture {
  if (cachedHaloTex) return cachedHaloTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0.0, "rgba(255, 241, 204, 0.92)");
  g.addColorStop(0.24, "rgba(255, 166, 77, 0.64)");
  g.addColorStop(0.58, "rgba(217, 91, 56, 0.24)");
  g.addColorStop(1.0, "rgba(110, 48, 42, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHaloTex = tex;
  return tex;
}

let cachedCityFacadeTex: THREE.CanvasTexture | null = null;
let cachedCityEmissiveTex: THREE.CanvasTexture | null = null;

/** High-resolution architectural skyscraper facade + window light map for vast outer city rings. */
function getCityFacadeTextures(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  if (cachedCityFacadeTex && cachedCityEmissiveTex) {
    return { map: cachedCityFacadeTex, emissiveMap: cachedCityEmissiveTex };
  }
  const w = 256;
  const h = 512;
  const aCan = document.createElement("canvas");
  aCan.width = w;
  aCan.height = h;
  const aCtx = aCan.getContext("2d")!;

  const eCan = document.createElement("canvas");
  eCan.width = w;
  eCan.height = h;
  const eCtx = eCan.getContext("2d")!;

  // Base sunlit dusk concrete wall & dark night emissive base
  aCtx.fillStyle = "#787173";
  aCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, w, h);

  const rng = seededRand(20269);
  const cols = 8;
  const rows = 20;
  const cw = w / cols;
  const rh = h / rows;

  // Subtle horizontal concrete floor spandrel bands
  for (let r = 0; r < rows; r++) {
    const shade = r % 4 === 0 ? "#5e575a" : "#877f80";
    aCtx.fillStyle = shade;
    aCtx.fillRect(0, r * rh, w, 5);
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 5;
      const wy = r * rh + 7;
      const ww = cw - 10;
      const wh = rh - 10;

      const litRoll = rng();
      if (litRoll < 0.34) {
        // Warm Indonesian late-afternoon interior lights
        const warm = rng() < 0.78;
        const fill = warm ? "#ffe4a6" : "#d8e7f5";
        const emit = warm ? "#ffbe66" : "#9dc0e8";
        aCtx.fillStyle = fill;
        aCtx.fillRect(wx, wy, ww, wh);
        eCtx.fillStyle = emit;
        eCtx.fillRect(wx, wy, ww, wh);
      } else if (litRoll < 0.48) {
        // Glass reflecting golden sunset sky
        aCtx.fillStyle = "#f0c095";
        aCtx.fillRect(wx, wy, ww, wh);
        eCtx.fillStyle = "#7a4c28";
        eCtx.fillRect(wx, wy, ww, wh);
      } else {
        // Cool slate twilight window glass
        aCtx.fillStyle = "#3c4b5f";
        aCtx.fillRect(wx, wy, ww, wh);
      }
      // Subtle center mullion bar inside glass
      aCtx.fillStyle = "rgba(42,36,38,0.45)";
      aCtx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      eCtx.fillStyle = "#000000";
      eCtx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
    }
  }

  cachedCityFacadeTex = new THREE.CanvasTexture(aCan);
  cachedCityFacadeTex.colorSpace = THREE.SRGBColorSpace;
  cachedCityFacadeTex.wrapS = THREE.RepeatWrapping;
  cachedCityFacadeTex.wrapT = THREE.RepeatWrapping;
  cachedCityFacadeTex.anisotropy = 4;

  cachedCityEmissiveTex = new THREE.CanvasTexture(eCan);
  cachedCityEmissiveTex.colorSpace = THREE.SRGBColorSpace;
  cachedCityEmissiveTex.wrapS = THREE.RepeatWrapping;
  cachedCityEmissiveTex.wrapT = THREE.RepeatWrapping;
  cachedCityEmissiveTex.anisotropy = 4;

  return { map: cachedCityFacadeTex, emissiveMap: cachedCityEmissiveTex };
}

let cachedGroundTex: THREE.CanvasTexture | null = null;
/** Soft dark twilight urban/meadow ground skirt texture seamlessly fading to the horizon. */
function getHorizonGroundTexture(): THREE.CanvasTexture {
  if (cachedGroundTex) return cachedGroundTex;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3e4d38";
  ctx.fillRect(0, 0, size, size);
  const rng = seededRand(4411);
  // Subtle road-grid feel in far urban suburbs
  ctx.strokeStyle = "rgba(74,68,64,0.44)";
  ctx.lineWidth = 4;
  for (let i = 0; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  for (let i = 0; i < 650; i++) {
    const v = 32 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${v},${v + 12},${v + 6},0.26)`;
    ctx.fillRect(rng() * size, rng() * size, 4, 4);
  }
  cachedGroundTex = new THREE.CanvasTexture(c);
  cachedGroundTex.colorSpace = THREE.SRGBColorSpace;
  cachedGroundTex.wrapS = THREE.RepeatWrapping;
  cachedGroundTex.wrapT = THREE.RepeatWrapping;
  cachedGroundTex.repeat.set(22, 22);
  return cachedGroundTex;
}

let cachedPortalTex: THREE.CanvasTexture | null = null;
/** Swirling golden-spark energy vortex inside the Multiverse Portal disc. */
function getPortalVortexTexture(): THREE.CanvasTexture {
  if (cachedPortalTex) return cachedPortalTex;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const half = size * 0.5;
  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(half, half, 12, half, half, half);
  bg.addColorStop(0.0, "rgba(38, 20, 8, 0.2)");
  bg.addColorStop(0.65, "rgba(184, 90, 28, 0.42)");
  bg.addColorStop(0.88, "rgba(255, 190, 85, 0.72)");
  bg.addColorStop(1.0, "rgba(255, 224, 152, 0.0)");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  // Soft golden spiral wisps (keeps shirtless Variant clearly readable in center!)
  for (let arm = 0; arm < 5; arm++) {
    ctx.strokeStyle = arm % 2 === 0 ? "rgba(255,212,128,0.38)" : "rgba(255,148,72,0.32)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    const baseA = (arm / 5) * Math.PI * 2;
    for (let s = 0; s < 26; s++) {
      const f = s / 25;
      const r = 42 + f * (half - 48);
      const a = baseA + f * 1.9;
      const x = half + Math.cos(a) * r;
      const y = half + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  cachedPortalTex = new THREE.CanvasTexture(c);
  cachedPortalTex.colorSpace = THREE.SRGBColorSpace;
  return cachedPortalTex;
}

let cachedPlanetTex: THREE.CanvasTexture | null = null;
function getFracturedPlanetTexture(): THREE.CanvasTexture {
  if (cachedPlanetTex) return cachedPlanetTex;
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);

  for (let py = 0; py < h; py++) {
    const v = py / h;
    const lat = (v - 0.5) * Math.PI;
    for (let px = 0; px < w; px++) {
      const u = px / w;
      const lon = u * Math.PI * 2;
      const dx = Math.cos(lat) * Math.cos(lon);
      const dy = Math.sin(lat);
      const dz = Math.cos(lat) * Math.sin(lon);
      const cont = fbm3(dx * 2.5 + 3.1, dy * 2.5 - 1.4, dz * 2.5 + 0.7);
      const crack = Math.abs(fbm3(dx * 6.0 - 2.2, dy * 6.0 + 4.3, dz * 6.0 - 1.1) - 0.5);
      const lava = Math.max(0, 1.0 - crack * 26.0);
      let r = 68;
      let g = 52;
      let b = 56;
      if (cont > 0.51) {
        r = 128 + (cont - 0.51) * 95;
        g = 88 + (cont - 0.51) * 65;
        b = 70 + (cont - 0.51) * 45;
      }
      r = Math.min(255, r + lava * 240);
      g = Math.min(255, g + lava * 145);
      b = Math.min(255, b + lava * 48);
      const idx = (py * w + px) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedPlanetTex = new THREE.CanvasTexture(canvas);
  cachedPlanetTex.colorSpace = THREE.SRGBColorSpace;
  return cachedPlanetTex;
}

/**
 * Balanced cinematic golden-hour sunset (sore) lighting:
 * - Warm golden afternoon key light keeps skin tones, beard, glasses & terracotta roofs rich & natural
 * - Blazing sunset amber rim light separates silhouettes cleanly against the colliding horizon
 * - Cool steel-blue sky fill vs warm dusk earth bounce creates true movie-grade contrast & depth
 */
export const IncursionSky: React.FC<{
  shadowCenter?: [number, number, number];
  incursionLevel: number;
  flash?: number;
}> = ({ shadowCenter = [0, 0, 48], incursionLevel, flash = 0 }) => {
  const { gl, scene } = useThree();
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const skyTex = useMemo(() => getIncursionSkyTexture(), []);

  useLayoutEffect(() => {
    scene.background = skyTex;
    scene.environment = skyTex;
    scene.environmentIntensity = 0.85;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
  }, [scene, gl, skyTex]);

  const fogColor = useMemo(() => {
    const c = new THREE.Color("#a87364").lerp(new THREE.Color("#8c524a"), incursionLevel * 0.72);
    if (flash > 0.01) c.lerp(new THREE.Color("#ffddb3"), flash * 0.28);
    return `#${c.getHexString()}`;
  }, [incursionLevel, flash]);

  const keyIntensity = 2.85 + flash * 1.15;
  const rimIntensity = 1.95 + incursionLevel * 0.65 + flash * 1.25;
  const scx = shadowCenter[0];
  const scy = shadowCenter[1];
  const scz = shadowCenter[2];

  useLayoutEffect(() => {
    const light = lightRef.current;
    if (!light) return;
    light.target.position.set(scx, scy, scz);
    if (!light.target.parent) scene.add(light.target);
    light.target.updateMatrixWorld();
  }, [scene, scx, scy, scz]);

  return (
    <>
      <fog attach="fog" args={[fogColor, 68, 305]} />
      {/* Warm late-afternoon golden key light from front-left */}
      <directionalLight
        ref={lightRef}
        position={[scx - 16, scy + 22, scz + 28]}
        intensity={keyIntensity}
        color={flash > 0.3 ? "#fff4e0" : "#ffdcb0"}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-radius={3}
        shadow-normalBias={0.03}
        shadow-camera-near={1}
        shadow-camera-far={95}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0004}
      />
      {/* Blazing golden-amber sunset rim light from behind */}
      <directionalLight position={[scx + 8, scy + 18, scz - 40]} intensity={rimIntensity} color="#ff9a42" />
      {/* Cool twilight-blue sky fill balanced with warm dusk ground bounce */}
      <hemisphereLight args={["#8ca8d6", "#6b5042", 1.08]} />
    </>
  );
};

/**
 * Vast outer urban expanse extending BOTH worlds cleanly to radius 440m with textured
 * architectural skyline rings (zero naked floating box slabs or sharp cut edges!).
 */
export const VastHorizonWorld: React.FC<{ isMirror?: boolean }> = ({ isMirror = false }) => {
  const bldgRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const { map, emissiveMap } = useMemo(() => getCityFacadeTextures(), []);
  const groundTex = useMemo(() => getHorizonGroundTexture(), []);

  const groundMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: groundTex,
        color: isMirror ? "#4f423c" : "#4a5942",
        roughness: 0.96,
        metalness: 0,
      }),
    [groundTex, isMirror],
  );

  const bldgMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map,
        emissive: new THREE.Color("#ffd494"),
        emissiveMap,
        emissiveIntensity: isMirror ? 0.65 : 0.55,
        roughness: 0.78,
        metalness: 0.14,
      }),
    [map, emissiveMap, isMirror],
  );

  const capMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: isMirror ? "#473b3a" : "#473e3c",
        roughness: 0.85,
      }),
    [isMirror],
  );

  const { buildings, hillGeo } = useMemo(() => {
    const rng = seededRand(7309); // identical urban silhouette on BOTH worlds!
    const list: { x: number; z: number; w: number; d: number; h: number; color: string }[] = [];
    const palette = ["#c2b1a5", "#b4a298", "#cbb9a8", "#a69b98", "#bea696", "#9ea3ad"];

    // 3 concentric suburban/mid-rise/skyline rings beyond Kota Rongawi's 136x155m road network
    for (let i = 0; i < 168; i++) {
      const ang = (i / 168) * Math.PI * 2 + (rng() - 0.5) * 0.05;
      const ring = i % 3;
      const r = ring === 0 ? 96 + rng() * 20 : ring === 1 ? 128 + rng() * 32 : 172 + rng() * 48;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r + 2;
      // Keep north Main Street distant horizon valley open slightly so Rift & Planet read cleanly!
      if (z < -70 && Math.abs(x) < 16) continue;
      // Also avoid covering the existing core city footprint
      if (Math.abs(x) < 76 && z > -84 && z < 88) continue;

      const w = 7.5 + rng() * 9.5;
      const d = 7.5 + rng() * 9.5;
      const h = ring === 0 ? 7 + rng() * 14 : ring === 1 ? 10 + rng() * 20 : 12 + rng() * 24;
      list.push({
        x,
        z,
        w,
        d,
        h,
        color: palette[Math.floor(rng() * palette.length)],
      });
    }

    // Distant twilight foothill ring encircling the entire vast metropolis (radius 255..365m)
    const segs = 72;
    const rings = 3;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let j = 0; j <= rings; j++) {
      const f = j / rings;
      const radius = 255 + 110 * f;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ridge =
          Math.sin(a * 6 + 0.5) * 10 +
          Math.cos(a * 11 - 0.9) * 6.5 +
          Math.sin(a * 19 + 1.8) * 3.0 +
          18;
        const profile = f === 0 || f === 1 ? 0 : f < 0.58 ? Math.sin((f / 0.58) * (Math.PI / 2)) : 0.72;
        positions.push(Math.cos(a) * radius, -0.3 + ridge * profile, Math.sin(a) * radius + 2);
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segs; i++) {
        const a = j * (segs + 1) + i;
        const b = a + segs + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();

    return { buildings: list, hillGeo: g };
  }, []);

  useLayoutEffect(() => {
    const bm = bldgRef.current;
    const cm = capRef.current;
    if (!bm || !cm) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.h * 0.5, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      bm.setMatrixAt(i, dummy.matrix);
      col.set(b.color);
      bm.setColorAt(i, col);

      dummy.position.set(b.x, b.h + 0.45, b.z);
      dummy.scale.set(b.w + 0.35, 0.9, b.d + 0.35);
      dummy.updateMatrix();
      cm.setMatrixAt(i, dummy.matrix);
    });
    bm.count = buildings.length;
    cm.count = buildings.length;
    bm.instanceMatrix.needsUpdate = true;
    cm.instanceMatrix.needsUpdate = true;
    if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
  }, [buildings]);

  useEffect(() => {
    return () => {
      hillGeo.dispose();
      groundMat.dispose();
      bldgMat.dispose();
      capMat.dispose();
    };
  }, [hillGeo, groundMat, bldgMat, capMat]);

  return (
    <group>
      {/* Vast ground apron stretching far past Kota Rongawi's 320x320 grass plane (zero cut edges!) */}
      <mesh position={[0, -0.09, 2]} rotation={[-Math.PI / 2, 0, 0]} material={groundMat}>
        <circleGeometry args={[440, 48]} />
      </mesh>
      {/* Distant textured metropolitan city rings extending out to the horizon fog */}
      <instancedMesh ref={bldgRef} args={[undefined, undefined, buildings.length]} material={bldgMat} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, buildings.length]} material={capMat} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      {/* Outer golden-hour mountain valley silhouette */}
      <mesh geometry={hillGeo}>
        <meshStandardMaterial color={isMirror ? "#5a3f42" : "#3f4552"} roughness={0.96} metalness={0} flatShading />
      </mesh>
    </group>
  );
};

/**
 * The ACTUAL Kota Rongawi + Vast Horizon Metropolis flipped cleanly upside-down (det = +1)
 * above the real world! Same Main Street, same houses, same poles & wires, same Masjid, same Tugu,
 * same Skyline NW & NE, stretching seamlessly into crimson-purple horizon fog.
 */
export const InvertedRongawiWorld: React.FC<{
  tSec: number;
  ceilingY: number;
  incursionLevel: number;
}> = ({ tSec, ceilingY, incursionLevel }) => {
  const tiltX = -0.012 - incursionLevel * 0.01 + Math.sin(tSec * 0.55) * 0.004;
  const tiltZ = 0.018 + Math.cos(tSec * 0.45) * 0.005;

  return (
    <group position={[0, ceilingY, 0]} rotation={[tiltX, 0, Math.PI + tiltZ]}>
      <RongawiCity
        tSec={tSec}
        traffic={false}
        ambatuNightMode={false}
        duskMode
        duskSeed={3}
        sariGlow={0.85}
        mirrorMode
      />
      <VastHorizonWorld isMirror />
    </group>
  );
};

/** Helper to build a jagged ribbon strip geometry between two 3D points. */
function buildLightningGeo(
  start: [number, number, number],
  end: [number, number, number],
  width: number,
  segments: number,
  jitter: number,
  seed: number,
): THREE.BufferGeometry {
  const rng = seededRand(seed);
  const pts: THREE.Vector3[] = [];
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const dir = b.clone().sub(a).normalize();
  const side = new THREE.Vector3(1, 0, 0).cross(dir);
  if (side.lengthSq() < 0.001) side.set(1, 0, 0);
  side.normalize();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = a.clone().lerp(b, t);
    if (i > 0 && i < segments) {
      const env = Math.sin(Math.PI * t);
      p.x += (rng() - 0.5) * jitter * env;
      p.y += (rng() - 0.5) * jitter * 0.35 * env;
      p.z += (rng() - 0.5) * jitter * 0.35 * env;
    }
    pts.push(p);
  }

  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const t = i / (pts.length - 1);
    const halfW = width * (0.2 + 0.8 * Math.sin(Math.PI * t ** 0.72)) * 0.5;
    const p = pts[i];
    positions.push(p.x - side.x * halfW, p.y - side.y * halfW, p.z - side.z * halfW);
    positions.push(p.x + side.x * halfW, p.y + side.y * halfW, p.z + side.z * halfW);
    if (i < pts.length - 1) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Glowing jagged multiverse rift sitting cleanly inside the atmospheric gap between both worlds. */
export const IncursionRift: React.FC<{
  tSec: number;
  incursionLevel: number;
  position: [number, number, number];
}> = ({ tSec, incursionLevel, position }) => {
  const pulse = 0.9 + 0.14 * Math.sin(tSec * 6.5);
  const scaleFactor = 0.85 + incursionLevel * 0.35;

  const geos = useMemo(() => {
    const main = buildLightningGeo([-42, 4, 0], [42, -3, 0], 3.8, 22, 6.2, 101);
    const core = buildLightningGeo([-42, 4, 0.3], [42, -3, 0.3], 1.25, 22, 6.2, 101);
    const b1 = buildLightningGeo([-14, 1, 0.2], [-26, -12, 1], 1.8, 12, 3.6, 202);
    const b2 = buildLightningGeo([12, -1, 0.2], [27, 13, 1], 1.8, 12, 3.8, 303);
    return { main, core, branches: [b1, b2] };
  }, []);

  const haloTex = useMemo(() => getSunsetHaloTexture(), []);
  const outerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 0.88, 0.24),
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
        transparent: true,
        opacity: 0.88,
      }),
    [],
  );
  const coreMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.0, 2.55, 1.85),
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      }),
    [],
  );
  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: haloTex,
        color: "#ff9d3b",
        transparent: true,
        opacity: 0.42 + incursionLevel * 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    [haloTex, incursionLevel],
  );

  useEffect(() => {
    return () => {
      geos.main.dispose();
      geos.core.dispose();
      geos.branches.forEach((b) => b.dispose());
      outerMat.dispose();
      coreMat.dispose();
      haloMat.dispose();
    };
  }, [geos, outerMat, coreMat, haloMat]);

  return (
    <group position={position} scale={[scaleFactor, scaleFactor * pulse, 1]}>
      <sprite material={haloMat} scale={[128, 46, 1]} position={[0, 0, -4]} />
      <mesh geometry={geos.main} material={outerMat} />
      {geos.branches.map((g, i) => (
        <mesh key={i} geometry={g} material={outerMat} />
      ))}
      <mesh geometry={geos.core} material={coreMat} />
    </group>
  );
};

/** Subtle fractured alternate Earth dimly glowing through the distant atmospheric rift haze. */
export const IncursionPlanet: React.FC<{
  tSec: number;
  ceilingY: number;
  incursionLevel: number;
}> = ({ tSec, ceilingY, incursionLevel }) => {
  const planetTex = useMemo(() => getFracturedPlanetTexture(), []);
  const haloTex = useMemo(() => getSunsetHaloTexture(), []);
  const planetMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: planetTex,
        transparent: true,
        opacity: 0.78,
        fog: true,
      }),
    [planetTex],
  );
  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: haloTex,
        color: "#ffaa55",
        transparent: true,
        opacity: 0.36 + incursionLevel * 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    [haloTex, incursionLevel],
  );

  useEffect(() => {
    return () => {
      planetMat.dispose();
      haloMat.dispose();
    };
  }, [planetMat, haloMat]);

  return (
    <group position={[12, ceilingY * 0.5, -185]}>
      <sprite material={haloMat} scale={[130, 130, 1]} position={[0, 0, -10]} />
      <mesh rotation={[0.25, tSec * 0.03, -0.18]} material={planetMat}>
        <sphereGeometry args={[36, 36, 24]} />
      </mesh>
    </group>
  );
};

/** Lightning bolts arcing directly FROM real Tugu/Skyline UP TO the inverted Tugu/Skyline tips! */
export const IncursionLightning: React.FC<{
  tSec: number;
  ceilingY: number;
  burst: number;
}> = ({ tSec, ceilingY, burst }) => {
  const step = Math.floor(tSec * 9);
  const topTuguY = Math.max(8, ceilingY - 4.8);
  const boltGeos = useMemo(() => {
    return [
      buildLightningGeo([0, 4.6, 45], [-1.2, topTuguY, 45], 0.52, 14, 2.8, 700 + step * 7),
      buildLightningGeo([-12, 12, 12], [-10, ceilingY - 12, 12], 0.56, 14, 3.6, 900 + step * 11),
      buildLightningGeo([14, 14, -22], [11, ceilingY - 14, -22], 0.62, 14, 4.0, 1200 + step * 13),
    ];
  }, [step, ceilingY, topTuguY]);

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.2, 2.45, 1.35),
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
        transparent: true,
        opacity: 0.92,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      boltGeos.forEach((g) => g.dispose());
    };
  }, [boltGeos]);

  useEffect(() => {
    return () => {
      mat.dispose();
    };
  }, [mat]);

  if (burst <= 0.05) return null;
  mat.opacity = Math.min(1, burst);

  return (
    <group>
      {boltGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
    </group>
  );
};

/** Anti-gravity concrete rubble & glowing embers distributed down Main Street + Bundaran for speed parallax. */
export const IncursionDebris: React.FC<{
  tSec: number;
  incursionLevel: number;
  ceilingY: number;
  count?: number;
}> = ({ tSec, incursionLevel, ceilingY, count = 130 }) => {
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const emberRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo(() => {
    const rng = seededRand(5150);
    return Array.from({ length: count }, () => ({
      x: (rng() - 0.5) * 32,
      z: -34 + rng() * 98,
      yFrac: rng(),
      speed: 0.02 + rng() * 0.055,
      spin: (rng() - 0.5) * 1.8,
      scale: 0.07 + rng() * 0.22,
      isEmber: rng() > 0.52,
      phase: rng() * Math.PI * 2,
    }));
  }, [count]);

  const rockCount = seeds.filter((s) => !s.isEmber).length;
  const emberCount = seeds.filter((s) => s.isEmber).length;

  const rockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#4f443e",
        roughness: 0.88,
        metalness: 0.1,
      }),
    [],
  );
  const emberMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 1.15, 0.35),
        toneMapped: false,
      }),
    [],
  );

  useLayoutEffect(() => {
    const rm = rockRef.current;
    const em = emberRef.current;
    if (!rm || !em) return;
    const dummy = new THREE.Object3D();
    const spanY = Math.max(12, ceilingY - 8);
    const speedMul = 0.65 + incursionLevel * 1.5;
    let ri = 0;
    let ei = 0;

    for (const s of seeds) {
      const y = ((s.yFrac + tSec * s.speed * speedMul) % 1) * spanY + 1.2;
      const sway = Math.sin(tSec * 1.1 + s.phase) * 0.35;
      dummy.position.set(s.x + sway, y, s.z);
      dummy.rotation.set(tSec * s.spin, tSec * s.spin * 0.7, s.phase);
      dummy.scale.setScalar(s.isEmber ? s.scale * 0.42 : s.scale);
      dummy.updateMatrix();
      if (s.isEmber) em.setMatrixAt(ei++, dummy.matrix);
      else rm.setMatrixAt(ri++, dummy.matrix);
    }

    rm.instanceMatrix.needsUpdate = true;
    em.instanceMatrix.needsUpdate = true;
  }, [seeds, tSec, incursionLevel, ceilingY]);

  useEffect(() => {
    return () => {
      rockMat.dispose();
      emberMat.dispose();
    };
  }, [rockMat, emberMat]);

  return (
    <group>
      <instancedMesh ref={rockRef} args={[undefined, undefined, rockCount]} material={rockMat} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
      </instancedMesh>
      <instancedMesh ref={emberRef} args={[undefined, undefined, emberCount]} material={emberMat} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
    </group>
  );
};

/** Refined golden-spark multiverse portal ring (Doctor Strange sunset palette). */
export const MultiversePortal: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  tSec: number;
  open?: number;
}> = ({ position, rotationY = 0, tSec, open = 1 }) => {
  const vortexTex = useMemo(() => getPortalVortexTexture(), []);
  const outerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 0.92, 0.22),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  const innerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.8, 2.0, 0.92),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  const vortexMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: vortexTex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [vortexTex],
  );

  useEffect(() => {
    return () => {
      outerMat.dispose();
      innerMat.dispose();
      vortexMat.dispose();
    };
  }, [outerMat, innerMat, vortexMat]);

  if (open <= 0.02) return null;
  const s = 0.01 + open * (0.98 + 0.025 * Math.sin(tSec * 7));

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[s, s, 1]}>
      <mesh position={[0, 0, -0.04]} rotation={[0, 0, -tSec * 0.95]} material={vortexMat}>
        <circleGeometry args={[1.08, 36]} />
      </mesh>
      <mesh rotation={[0, 0, tSec * 1.3]} material={outerMat}>
        <torusGeometry args={[1.09, 0.046, 10, 48]} />
      </mesh>
      <mesh rotation={[0, 0, -tSec * 1.9]} material={innerMat}>
        <torusGeometry args={[1.0, 0.02, 8, 44]} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + tSec * 2.3;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.03]}
            rotation={[0, 0, a]}
            material={i % 2 === 0 ? innerMat : outerMat}
          >
            <boxGeometry args={[0.025, 0.16, 0.02]} />
          </mesh>
        );
      })}
    </group>
  );
};
