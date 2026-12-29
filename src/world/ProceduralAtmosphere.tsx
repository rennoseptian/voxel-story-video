import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type SkyMood = "morning" | "afternoon" | "night";

const skyCache = new Map<string, THREE.CanvasTexture>();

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

/**
 * Cached 512x256 equirectangular sky gradient + procedural clouds / stars + sun/moon glow.
 * Generated once per mood and sun direction on canvas -> near-zero GPU cost for low-end laptops.
 */
function getSkyTexture(mood: SkyMood, sunElev: number, sunAzim: number): THREE.CanvasTexture {
  const key = `${mood}:${sunElev}:${sunAzim}`;
  if (skyCache.has(key)) return skyCache.get(key)!;

  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const r = seededRand(mood === "morning" ? 101 : mood === "afternoon" ? 202 : 303);

  // Vertical gradient (top zenith -> horizon -> ground bounce)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mood === "morning") {
    grad.addColorStop(0.0, "#2d6cb5");
    grad.addColorStop(0.32, "#7ab3e6");
    grad.addColorStop(0.5, "#dcebf5");
    grad.addColorStop(0.58, "#c7d9e3");
    grad.addColorStop(1.0, "#6d786a");
  } else if (mood === "afternoon") {
    grad.addColorStop(0.0, "#3b4c7d");
    grad.addColorStop(0.28, "#8c7091");
    grad.addColorStop(0.45, "#e6a473");
    grad.addColorStop(0.52, "#ffd19c");
    grad.addColorStop(0.6, "#8a6856");
    grad.addColorStop(1.0, "#3b302d");
  } else {
    grad.addColorStop(0.0, "#080f1f");
    grad.addColorStop(0.35, "#11203d");
    grad.addColorStop(0.52, "#1c2d4d");
    grad.addColorStop(0.6, "#141d2e");
    grad.addColorStop(1.0, "#0c111a");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Stars in night sky
  if (mood === "night") {
    for (let i = 0; i < 180; i++) {
      const x = r() * w;
      const y = r() * h * 0.48;
      const alpha = 0.25 + r() * 0.7;
      const sz = r() < 0.15 ? 2 : 1;
      ctx.fillStyle = `rgba(220,235,255,${alpha})`;
      ctx.fillRect(x, y, sz, sz);
    }
  }

  // Sun / Moon atmospheric glow, placed to match the light direction on the mirrored dome below.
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
    } else if (mood === "afternoon") {
      sg.addColorStop(0, "rgba(255,240,195,0.98)");
      sg.addColorStop(0.3, "rgba(255,180,110,0.55)");
      sg.addColorStop(1, "rgba(255,130,70,0)");
    } else {
      sg.addColorStop(0, "rgba(225,238,255,0.92)");
      sg.addColorStop(0.22, "rgba(155,185,235,0.32)");
      sg.addColorStop(1, "rgba(100,140,210,0)");
    }
    ctx.fillStyle = sg;
    ctx.fillRect(x - glowR, sunY - glowR, glowR * 2, glowR * 2);
  }

  // Soft layered clouds above horizon
  const cloudCount = mood === "night" ? 14 : 26;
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
    } else if (mood === "afternoon") {
      cg.addColorStop(0, "rgba(255,214,170,0.72)");
      cg.addColorStop(0.55, "rgba(218,145,120,0.35)");
      cg.addColorStop(1, "rgba(140,105,125,0)");
    } else {
      cg.addColorStop(0, "rgba(58,76,112,0.38)");
      cg.addColorStop(1, "rgba(25,36,60,0)");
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

/** Procedural sky dome wrapping the whole city. */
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
    <mesh ref={meshRef} scale={[-1, 1, 1]} renderOrder={-1000}>
      <sphereGeometry args={[260, 24, 16]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} depthTest={false} fog={false} />
    </mesh>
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
    mood === "morning" ? "#6d8c78" : mood === "afternoon" ? "#7b6d75" : "#182438";

  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={hillColor} roughness={0.98} metalness={0} flatShading />
    </mesh>
  );
};
