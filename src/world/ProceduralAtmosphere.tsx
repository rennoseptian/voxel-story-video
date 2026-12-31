import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type SkyMood = "morning" | "afternoon" | "night";

const skyCache = new Map<string, THREE.CanvasTexture>();
let nightStarGeo: THREE.BufferGeometry | null = null;

/** Unit pole of the Milky Way band (tilted 54° toward azim 315° so the arc sweeps NW -> zenith -> NE/E). */
const GAL_TILT = (54 * Math.PI) / 180;
const GAL_POLE_AZIM = (315 * Math.PI) / 180;
const GAL_NORMAL = new THREE.Vector3(
  Math.sin(GAL_TILT) * Math.sin(GAL_POLE_AZIM),
  Math.cos(GAL_TILT),
  Math.sin(GAL_TILT) * Math.cos(GAL_POLE_AZIM),
).normalize();
const GAL_CORE_DIR = new THREE.Vector3(
  Math.cos((36 * Math.PI) / 180) * Math.sin((145 * Math.PI) / 180),
  Math.sin((36 * Math.PI) / 180),
  Math.cos((36 * Math.PI) / 180) * Math.cos((145 * Math.PI) / 180),
).normalize();

function seededRand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
    smoothNoise3(x * 2.08 + 7.1, y * 2.08 - 3.4, z * 2.08 + 5.2) * 0.28 +
    smoothNoise3(x * 4.21 - 2.6, y * 4.21 + 8.3, z * 4.21 - 4.7) * 0.16
  );
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Generates a seamless 1024x512 night sky with deep navy-to-teal horizon gradient
 * and a diagonal Milky Way nebula band + subtle dark dust rift (computed once in 3D direction space).
 */
function buildNightSkyTexture(sunElev: number, sunAzim: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const moonPhi = THREE.MathUtils.degToRad(90 - sunElev);
  const moonTheta = THREE.MathUtils.degToRad(sunAzim);
  const moonDir = new THREE.Vector3().setFromSphericalCoords(1, moonPhi, moonTheta).normalize();

  for (let py = 0; py < h; py++) {
    const v = (py + 0.5) / h; // 0 = zenith, 0.5 = horizon, 1 = nadir
    const polar = v * Math.PI;
    const sinP = Math.sin(polar);
    const dy = Math.cos(polar);

    for (let px = 0; px < w; px++) {
      const u = (px + 0.5) / w;
      const azim = Math.PI * 0.5 - u * Math.PI * 2;
      const dx = sinP * Math.sin(azim);
      const dz = sinP * Math.cos(azim);

      let rr: number;
      let gg: number;
      let bb: number;

      if (dy >= 0) {
        // Long-exposure look: bright teal horizon -> blue-teal mid sky -> deep navy zenith
        const h1 = (1 - dy) ** 1.7;
        const hGlow = (1 - dy) ** 4.5;
        rr = lerp(5, 12, h1) + hGlow * 20;
        gg = lerp(20, 66, h1) + hGlow * 62;
        bb = lerp(40, 86, h1) + hGlow * 36;

        // Thin, faint, mottled Milky Way arc with a broken dust lane (stars supply the grain)
        const galDot = dx * GAL_NORMAL.x + dy * GAL_NORMAL.y + dz * GAL_NORMAL.z;
        const warp = (fbm3(dx * 3.1 + 4.2, dy * 3.1 - 1.9, dz * 3.1 + 0.6) - 0.5) * 0.16;
        const galDist = Math.abs(Math.asin(Math.max(-1, Math.min(1, galDot))) + warp);
        const bandOuter = Math.exp(-(galDist * galDist) / (2 * 0.115 * 0.115));
        const horizonMask = clamp01((dy - 0.08) / 0.3);

        if (bandOuter > 0.01 && horizonMask > 0) {
          const n1 = fbm3(dx * 9.0 + 1.3, dy * 9.0 - 0.7, dz * 9.0 + 2.9);
          const n2 = fbm3(dx * 24.0 - 4.1, dy * 24.0 + 2.2, dz * 24.0 - 1.5);
          const coreDot = Math.max(0, dx * GAL_CORE_DIR.x + dy * GAL_CORE_DIR.y + dz * GAL_CORE_DIR.z);

          const mottle = clamp01((n1 * 0.6 + n2 * 0.4 - 0.3) * 2.4);
          const rift = Math.exp(-(galDist * galDist) / (2 * 0.03 * 0.03));
          const riftCarve = 1.0 - rift * clamp01((n1 - 0.32) * 2.2) * 0.75;
          const mw = bandOuter * (0.18 + mottle) * (0.8 + coreDot ** 3.0 * 0.35) * riftCarve * horizonMask * 0.78;

          rr += mw * 82;
          gg += mw * 115;
          bb += mw * 142;
        }

        // Soft moon atmospheric halo matching directional moonlight
        const moonCos = Math.max(0, dx * moonDir.x + dy * moonDir.y + dz * moonDir.z);
        const moonHalo = (moonCos ** 22) * 0.11 + (moonCos ** 160) * 0.16;
        rr += moonHalo * 135;
        gg += moonHalo * 168;
        bb += moonHalo * 222;
      } else {
        // Below horizon bounce fading gently into dark teal-slate ground
        const d = clamp01(-dy * 2.5);
        rr = lerp(28, 8, d);
        gg = lerp(66, 18, d);
        bb = lerp(80, 26, d);
      }

      const idx = (py * w + px) * 4;
      data[idx] = Math.min(255, Math.round(rr));
      data[idx + 1] = Math.min(255, Math.round(gg));
      data[idx + 2] = Math.min(255, Math.round(bb));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cached equirectangular sky gradient + procedural clouds (morning/afternoon) or Milky Way (night).
 * Generated once per mood and sun direction on canvas -> near-zero GPU cost for low-end laptops.
 */
function getSkyTexture(mood: SkyMood, sunElev: number, sunAzim: number): THREE.CanvasTexture {
  const key = `${mood}:${sunElev}:${sunAzim}`;
  if (skyCache.has(key)) return skyCache.get(key)!;

  if (mood === "night") {
    const tex = buildNightSkyTexture(sunElev, sunAzim);
    skyCache.set(key, tex);
    return tex;
  }

  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const r = seededRand(mood === "morning" ? 101 : 202);

  // Vertical gradient (top zenith -> horizon -> ground bounce)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mood === "morning") {
    grad.addColorStop(0.0, "#2d6cb5");
    grad.addColorStop(0.32, "#7ab3e6");
    grad.addColorStop(0.5, "#dcebf5");
    grad.addColorStop(0.58, "#c7d9e3");
    grad.addColorStop(1.0, "#6d786a");
  } else {
    grad.addColorStop(0.0, "#3b4c7d");
    grad.addColorStop(0.28, "#8c7091");
    grad.addColorStop(0.45, "#e6a473");
    grad.addColorStop(0.52, "#ffd19c");
    grad.addColorStop(0.6, "#8a6856");
    grad.addColorStop(1.0, "#3b302d");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Sun atmospheric glow, placed to match the light direction on the mirrored dome below.
  const sunX = ((((90 - sunAzim) / 360) % 1) + 1) % 1 * w;
  const sunY = h * ((90 - sunElev) / 180);
  const glowR = mood === "afternoon" ? 78 : 54;
  // Drawn three times so a glow near the left/right edge continues across the texture seam.
  for (const x of [sunX - w, sunX, sunX + w]) {
    const sg = ctx.createRadialGradient(x, sunY, 3, x, sunY, glowR);
    if (mood === "morning") {
      sg.addColorStop(0, "rgba(255,250,230,0.95)");
      sg.addColorStop(0.25, "rgba(255,242,205,0.45)");
      sg.addColorStop(1, "rgba(255,242,205,0)");
    } else {
      sg.addColorStop(0, "rgba(255,240,195,0.98)");
      sg.addColorStop(0.3, "rgba(255,180,110,0.55)");
      sg.addColorStop(1, "rgba(255,130,70,0)");
    }
    ctx.fillStyle = sg;
    ctx.fillRect(x - glowR, sunY - glowR, glowR * 2, glowR * 2);
  }

  // Soft layered clouds above horizon
  const cloudCount = 26;
  for (let i = 0; i < cloudCount; i++) {
    const cx = r() * w;
    const cy = h * (0.16 + r() * 0.3);
    const cw = 26 + r() * 48;
    const ch = 6 + r() * 10;
    const cg = ctx.createRadialGradient(cx, cy - ch * 0.25, 2, cx, cy, cw);
    if (mood === "morning") {
      cg.addColorStop(0, "rgba(255,255,255,0.68)");
      cg.addColorStop(0.6, "rgba(232,242,250,0.35)");
      cg.addColorStop(1, "rgba(220,235,248,0)");
    } else {
      cg.addColorStop(0, "rgba(255,214,170,0.72)");
      cg.addColorStop(0.55, "rgba(218,145,120,0.35)");
      cg.addColorStop(1, "rgba(140,105,125,0)");
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ch / (cw * 0.45));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, cw * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  skyCache.set(key, tex);
  return tex;
}

function getNightStarGeometry(): THREE.BufferGeometry {
  if (nightStarGeo) return nightStarGeo;
  const r = seededRand(9901);

  // Orthonormal basis spanning the Milky Way plane
  const galU = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), GAL_NORMAL).normalize();
  const galV = new THREE.Vector3().crossVectors(GAL_NORMAL, galU).normalize();

  const total = 16000;
  const background = 9500;
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const dir = new THREE.Vector3();
  const col = new THREE.Color();
  const STAR_DIST = 250;

  const pushStar = (d: THREE.Vector3, isBand: boolean) => {
    if (d.y < 0.03) return;
    const horizFade = clamp01((d.y - 0.03) / 0.22);
    const brightRoll = r();
    const lum = (isBand ? 0.28 : 0.3) + (brightRoll ** 4.0) * 0.95;
    const tint = r();
    if (tint < 0.32) col.setRGB(0.76, 0.88, 1.0); // icy blue-white
    else if (tint < 0.86) col.setRGB(0.95, 0.97, 1.0); // crisp white
    else col.setRGB(1.0, 0.91, 0.78); // soft warm gold star
    col.multiplyScalar(lum * (0.35 + 0.65 * horizFade));

    positions.push(d.x * STAR_DIST, d.y * STAR_DIST, d.z * STAR_DIST);
    colors.push(col.r, col.g, col.b);
    const baseSz = isBand ? 1.45 + (r() ** 6) * 1.6 : 1.55 + (r() ** 9) * 2.6;
    sizes.push(baseSz);
  };

  // 1) Uniform upper-hemisphere background stars
  for (let i = 0; i < background; i++) {
    const z = r(); // [0..1] above horizon -> equal-area hemisphere
    const phi = r() * Math.PI * 2;
    const rad = Math.sqrt(1 - z * z);
    dir.set(rad * Math.cos(phi), z, rad * Math.sin(phi));
    pushStar(dir, false);
  }

  // 2) Dense Milky Way band stars clustered symmetrically around GAL_NORMAL=0
  let added = 0;
  for (let i = 0; i < total * 2 && added < total - background; i++) {
    const lon = r() * Math.PI * 2;
    // Box-Muller-like sum of uniforms for natural Gaussian concentration along band center
    const lat = (r() + r() + r() - 1.5) * 0.18;
    const cLat = Math.cos(lat);
    dir
      .set(0, 0, 0)
      .addScaledVector(galU, Math.cos(lon) * cLat)
      .addScaledVector(galV, Math.sin(lon) * cLat)
      .addScaledVector(GAL_NORMAL, Math.sin(lat))
      .normalize();
    if (dir.y < 0.03) continue;
    pushStar(dir, true);
    added++;
  }

  nightStarGeo = new THREE.BufferGeometry();
  nightStarGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  nightStarGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  nightStarGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  return nightStarGeo;
}

/** Single-draw-call crisp circular starfield + Milky Way dense arc (zero blurry square pixels). */
const NightStarfield: React.FC = () => {
  const { gl } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const geo = useMemo(() => getNightStarGeometry(), []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        // Transparent objects draw after all opaque ones, so stars must be depth tested.
        depthTest: true,
        fog: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        uniforms: {
          uPixelRatio: { value: Math.min(2, gl.getPixelRatio()) },
        },
        vertexShader: `
          attribute float aSize;
          varying vec3 vColor;
          uniform float uPixelRatio;
          void main() {
            vColor = color;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * uPixelRatio;
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          void main() {
            float alpha = 1.0 - smoothstep(0.18, 0.5, length(gl_PointCoord - 0.5));
            if (alpha < 0.02) discard;
            gl_FragColor = vec4(vColor, alpha);
          }
        `,
      }),
    [gl],
  );

  useEffect(() => {
    mat.uniforms.uPixelRatio.value = Math.min(2, gl.getPixelRatio());
  }, [gl, mat]);

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame(({ camera }) => {
    pointsRef.current?.position.copy(camera.position);
  });

  return <points ref={pointsRef} geometry={geo} material={mat} renderOrder={-999} frustumCulled={false} />;
};

/** Procedural sky dome wrapping the whole city (adds crisp THREE.Points Milky Way stars at night). */
export const ProceduralSkyDome: React.FC<{ mood: SkyMood; sunElev: number; sunAzim: number }> = ({
  mood,
  sunElev,
  sunAzim,
}) => {
  const tex = useMemo(() => getSkyTexture(mood, sunElev, sunAzim), [mood, sunElev, sunAzim]);
  const meshRef = useRef<THREE.Mesh>(null);
  // The sky is infinitely far away: keep the dome centred on the camera so the glow stays on the sun.
  useFrame(({ camera }) => {
    meshRef.current?.position.copy(camera.position);
  });
  // Drawn first and without depth test, so distant hills are never hidden behind the dome.
  return (
    <>
      <mesh ref={meshRef} scale={[-1, 1, 1]} renderOrder={-1000}>
        <sphereGeometry args={[260, 24, 16]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} depthTest={false} fog={false} />
      </mesh>
      {mood === "night" && <NightStarfield />}
    </>
  );
};

/**
 * Low-poly displaced foothill ring around Kota Rongawi's outer edge (radius 128..185m).
 * Shifted to Z=+2 so the entire 136x155m road network fits comfortably inside the valley.
 */
export const HorizonHills: React.FC<{ mood: SkyMood }> = ({ mood }) => {
  const geo = useMemo(() => {
    const segs = 72;
    const rings = 3;
    const innerR = 128;
    const outerR = 185;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let j = 0; j <= rings; j++) {
      const f = j / rings; // 0 = inner ground edge, 0.5 = ridge peak, 1 = outer skirt
      const radius = innerR + (outerR - innerR) * f;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ridge =
          Math.sin(a * 5 + 0.4) * 5.2 +
          Math.cos(a * 9 - 1.1) * 3.8 +
          Math.sin(a * 17 + 2.0) * 1.6 +
          12.0;
        const profile = f === 0 || f === 1 ? 0 : f < 0.6 ? Math.sin((f / 0.6) * (Math.PI / 2)) : 0.72;
        const y = -0.2 + ridge * profile;
        positions.push(Math.cos(a) * radius, y, Math.sin(a) * radius + 2);
      }
    }

    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segs; i++) {
        const a = j * (segs + 1) + i;
        const b = a + segs + 1;
        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);

  const hillColor =
    mood === "morning" ? "#6d8c78" : mood === "afternoon" ? "#7b6d75" : "#112430";

  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={hillColor} roughness={0.98} metalness={0} flatShading />
    </mesh>
  );
};
