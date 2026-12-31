import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SKYLINE_BUILDINGS } from "../world/skylineData";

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

/** Generates a seamless equirectangular crimson-violet multiverse storm texture (cached once). */
function getIncursionSkyTexture(): THREE.DataTexture {
  if (cachedSkyTex) return cachedSkyTex;
  const width = 512;
  const height = 256;
  const data = new Uint8Array(width * height * 4);

  const zenith = new THREE.Color("#13041e");
  const midPurple = new THREE.Color("#4f0e5c");
  const horizonRed = new THREE.Color("#d91b4c");
  const horizonHot = new THREE.Color("#ff477e");
  const vortexGlow = new THREE.Color("#a832ff");
  const groundBounce = new THREE.Color("#26081a");
  const riftDir = new THREE.Vector3(0.08, 0.42, -0.9).normalize();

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

      if (dir.y >= 0) {
        const tHor = (1 - Math.min(1, dir.y)) ** 2.1;
        const tMid = (1 - Math.min(1, dir.y)) ** 0.78;
        c.copy(zenith).lerp(midPurple, tMid * 0.85).lerp(horizonRed, tHor * 0.92);

        // Swirling red-purple multiverse storm clouds
        const n1 = fbm3(dir.x * 3.8 + 1.2, dir.y * 4.5 - 0.8, dir.z * 3.8 + 2.5);
        const n2 = fbm3(dir.x * 8.4 - 3.1, dir.y * 7.2 + 1.9, dir.z * 8.4 - 1.7);
        const cloud = Math.max(0, n1 * 0.65 + n2 * 0.35 - 0.42) * 1.95;
        const cloudTint = n2 > 0.52 ? horizonHot : vortexGlow;
        c.lerp(cloudTint, Math.min(0.62, cloud * (0.25 + tHor * 0.75)));

        // North-sky glowing incursion epicenter
        const riftCos = Math.max(0, dir.dot(riftDir));
        const epicenter = riftCos ** 5.0 * 0.55 + riftCos ** 18.0 * 0.75;
        c.r = Math.min(1, c.r + epicenter * 1.05);
        c.g = Math.min(1, c.g + epicenter * 0.16);
        c.b = Math.min(1, c.b + epicenter * 0.58);

        // Horizon crimson band
        const band = (1 - Math.min(1, dir.y)) ** 6.0 * 0.38;
        c.r = Math.min(1, c.r + band * 0.95);
        c.g = Math.min(1, c.g + band * 0.12);
        c.b = Math.min(1, c.b + band * 0.34);
      } else {
        const d = Math.min(1, -dir.y * 2.6);
        c.copy(horizonRed).multiplyScalar(0.32).lerp(groundBounce, d);
      }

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
function getCrimsonHaloTexture(): THREE.CanvasTexture {
  if (cachedHaloTex) return cachedHaloTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0.0, "rgba(255, 195, 225, 0.95)");
  g.addColorStop(0.22, "rgba(255, 42, 118, 0.72)");
  g.addColorStop(0.55, "rgba(132, 24, 168, 0.28)");
  g.addColorStop(1.0, "rgba(60, 8, 82, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHaloTex = tex;
  return tex;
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

      const cont = fbm3(dx * 2.4 + 3.1, dy * 2.4 - 1.4, dz * 2.4 + 0.7);
      const crack = Math.abs(fbm3(dx * 5.8 - 2.2, dy * 5.8 + 4.3, dz * 5.8 - 1.1) - 0.5);
      const lava = Math.max(0, 1.0 - crack * 24.0);

      let r = 34;
      let g = 12;
      let b = 46;
      if (cont > 0.51) {
        r = 72 + (cont - 0.51) * 90;
        g = 22 + (cont - 0.51) * 35;
        b = 64 + (cont - 0.51) * 65;
      }
      // glowing tectonic incursion fissures
      r = Math.min(255, r + lava * 240);
      g = Math.min(255, g + lava * 55);
      b = Math.min(255, b + lava * 135);

      const idx = (py * w + px) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPlanetTex = tex;
  return tex;
}

/**
 * Red-purple incursion lighting, fog, and storm equirectangular sky.
 * Replaces SkyAndPathTracer during the Incursion composition so Kota Rongawi turns apocalyptic.
 */
export const IncursionSky: React.FC<{
  shadowCenter?: [number, number, number];
  /** 0 = tense dusk-purple, 1 = peak crimson-magenta incursion storm */
  incursionLevel: number;
  /** 0..1 brief lightning flash multiplier */
  flash?: number;
}> = ({ shadowCenter = [0, 0, 48], incursionLevel, flash = 0 }) => {
  const { gl, scene } = useThree();
  const lightRef = useRef<THREE.DirectionalLight>(null);

  const skyTex = useMemo(() => getIncursionSkyTexture(), []);

  useLayoutEffect(() => {
    scene.background = skyTex;
    scene.environment = skyTex;
    scene.environmentIntensity = 0.92;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.06;
  }, [scene, gl, skyTex]);

  const fogColor = useMemo(() => {
    const c = new THREE.Color("#2a0a28").lerp(new THREE.Color("#4f0e32"), incursionLevel);
    if (flash > 0.01) c.lerp(new THREE.Color("#ff4796"), flash * 0.35);
    return `#${c.getHexString()}`;
  }, [incursionLevel, flash]);

  const keyIntensity = 2.65 + incursionLevel * 0.45 + flash * 1.9;
  const rimIntensity = 1.45 + incursionLevel * 0.75 + flash * 1.4;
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
      <fog attach="fog" args={[fogColor, 58, 220]} />
      {/* Main readable key light angled from front-left so Reja & Anton's faces pop cleanly */}
      <directionalLight
        ref={lightRef}
        position={[scx - 18, scy + 24, scz + 26]}
        intensity={keyIntensity}
        color={flash > 0.25 ? "#ffd4ee" : "#ffb0cb"}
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
      {/* Crimson-violet rim light from behind (north sky rift) */}
      <directionalLight position={[scx + 12, scy + 16, scz - 34]} intensity={rimIntensity} color="#ff3b8d" />
      <hemisphereLight args={["#b45eff", "#3b132b", 0.98 + incursionLevel * 0.16]} />
    </>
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
      p.y += (rng() - 0.5) * jitter * 0.45 * env;
      p.z += (rng() - 0.5) * jitter * 0.25 * env;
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

/** Giant glowing jagged crimson-magenta multiverse tear looming above Kota Rongawi. */
export const IncursionRift: React.FC<{
  tSec: number;
  incursionLevel: number;
  position?: [number, number, number];
}> = ({ tSec, incursionLevel, position = [0, 56, -86] }) => {
  const pulse = 0.88 + 0.16 * Math.sin(tSec * 6.5) + 0.08 * Math.sin(tSec * 14.3);
  const scaleFactor = 0.72 + incursionLevel * 0.56;

  const geos = useMemo(() => {
    const main = buildLightningGeo([-36, 12, 0], [38, -6, 0], 5.6, 22, 9.5, 101);
    const core = buildLightningGeo([-36, 12, 0.3], [38, -6, 0.3], 2.0, 22, 9.5, 101);
    const b1 = buildLightningGeo([-12, 5, 0.2], [-28, -19, 1], 2.6, 12, 5.2, 202);
    const b2 = buildLightningGeo([10, 0, 0.2], [29, 20, 1], 2.4, 12, 5.4, 303);
    const b3 = buildLightningGeo([4, 2, 0.2], [-6, -24, 1.5], 2.2, 11, 4.8, 404);
    return { main, core, branches: [b1, b2, b3] };
  }, []);

  const haloTex = useMemo(() => getCrimsonHaloTexture(), []);

  useEffect(() => {
    return () => {
      geos.main.dispose();
      geos.core.dispose();
      geos.branches.forEach((b) => b.dispose());
    };
  }, [geos]);

  const outerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.4, 0.18, 0.78),
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
        transparent: true,
        opacity: 0.9,
      }),
    [],
  );

  const coreMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.6, 2.0, 3.0),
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
        color: "#ff2a76",
        transparent: true,
        opacity: 0.42 + incursionLevel * 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    [haloTex, incursionLevel],
  );

  useEffect(() => {
    return () => {
      outerMat.dispose();
      coreMat.dispose();
      haloMat.dispose();
    };
  }, [outerMat, coreMat, haloMat]);

  return (
    <group position={position} scale={[scaleFactor, scaleFactor * pulse, 1]}>
      <sprite material={haloMat} scale={[115, 62, 1]} position={[0, 2, -6]} />
      <mesh geometry={geos.main} material={outerMat} />
      {geos.branches.map((g, i) => (
        <mesh key={i} geometry={g} material={outerMat} />
      ))}
      <mesh geometry={geos.core} material={coreMat} />
    </group>
  );
};

/** Half-eclipsed fractured alternate Earth colliding above the torn skyline. */
export const IncursionPlanet: React.FC<{
  tSec: number;
  incursionLevel: number;
}> = ({ tSec, incursionLevel }) => {
  const planetTex = useMemo(() => getFracturedPlanetTexture(), []);
  const haloTex = useMemo(() => getCrimsonHaloTexture(), []);

  const yPos = 92 - incursionLevel * 20;
  const rotY = tSec * 0.035;

  const planetMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: planetTex,
        fog: false,
      }),
    [planetTex],
  );

  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: haloTex,
        color: "#b429ff",
        transparent: true,
        opacity: 0.48 + incursionLevel * 0.24,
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
    <group position={[6, yPos, -152]}>
      <sprite material={haloMat} scale={[145, 145, 1]} position={[0, 0, -14]} />
      <mesh rotation={[0.28, rotY, -0.18]} material={planetMat}>
        <sphereGeometry args={[42, 40, 28]} />
      </mesh>
    </group>
  );
};

/**
 * Lightweight upside-down Mirror Kota Rongawi descending out of the torn sky (3 InstancedMeshes).
 * Reuses SKYLINE_BUILDINGS coordinates plus a ring of silhouettes so it unmistakably reads as a colliding twin city.
 */
export const InvertedMirrorCity: React.FC<{
  tSec: number;
  incursionLevel: number;
}> = ({ tSec, incursionLevel }) => {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const winRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);

  const specs = useMemo(() => {
    const rng = seededRand(8801);
    const list: { x: number; z: number; w: number; d: number; h: number; beacon: boolean }[] = [];

    // Mirror the actual skyline footprints (scaled & pulled north/closer overhead)
    for (const b of SKYLINE_BUILDINGS) {
      list.push({
        x: b.pos[0] * 0.92,
        z: -56 + (b.pos[2] + 58) * 1.4,
        w: b.w * 1.35,
        d: b.d * 1.35,
        h: b.h * 1.25,
        beacon: b.hasBeacon,
      });
    }
    // Fill central mirror downtown gap right above Tugu Rongawi
    for (let i = 0; i < 24; i++) {
      const col = (i % 6) - 2.5;
      const row = Math.floor(i / 6);
      list.push({
        x: col * 10.5 + (rng() - 0.5) * 3.8,
        z: -32 - row * 12.5 + (rng() - 0.5) * 4.0,
        w: 5.5 + rng() * 5.2,
        d: 5.5 + rng() * 5.2,
        h: 12 + rng() * 24,
        beacon: rng() > 0.55,
      });
    }
    return list;
  }, []);

  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1b0b26",
        roughness: 0.72,
        metalness: 0.28,
        emissive: "#4a0c38",
        emissiveIntensity: 0.35,
        fog: false,
      }),
    [],
  );

  const winMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 0.35, 0.95),
        toneMapped: false,
        fog: false,
      }),
    [],
  );

  const beaconMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.2, 0.2, 0.45),
        toneMapped: false,
        fog: false,
      }),
    [],
  );

  const winCount = specs.length * 4;
  const beaconCount = specs.filter((s) => s.beacon).length;

  useLayoutEffect(() => {
    const bm = bodyRef.current;
    const wm = winRef.current;
    const lm = beaconRef.current;
    if (!bm || !wm || !lm) return;

    const dummy = new THREE.Object3D();
    let wi = 0;
    let bi = 0;

    for (const s of specs) {
      // Hangs DOWN from y = 0 in local space
      dummy.position.set(s.x, -s.h * 0.5, s.z);
      dummy.scale.set(s.w, s.h, s.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bm.setMatrixAt(specs.indexOf(s), dummy.matrix);

      // Horizontal glowing window bands on front (+Z) face facing the viewer
      for (let r = 0; r < 4; r++) {
        const wy = -s.h * (0.2 + r * 0.2);
        dummy.position.set(s.x, wy, s.z + s.d * 0.5 + 0.08);
        dummy.scale.set(s.w * 0.72, 0.45, 0.14);
        dummy.updateMatrix();
        wm.setMatrixAt(wi++, dummy.matrix);
      }

      if (s.beacon) {
        dummy.position.set(s.x, -s.h - 1.1, s.z);
        dummy.scale.set(0.95, 2.2, 0.95);
        dummy.updateMatrix();
        lm.setMatrixAt(bi++, dummy.matrix);
      }
    }

    bm.instanceMatrix.needsUpdate = true;
    wm.instanceMatrix.needsUpdate = true;
    lm.instanceMatrix.needsUpdate = true;
  }, [specs]);

  useEffect(() => {
    return () => {
      bodyMat.dispose();
      winMat.dispose();
      beaconMat.dispose();
    };
  }, [bodyMat, winMat, beaconMat]);

  const ceilingY = 66 - incursionLevel * 22 + Math.sin(tSec * 1.4) * 0.8;
  const tiltZ = 0.065 + Math.sin(tSec * 0.9) * 0.015;
  const tiltX = 0.11;

  return (
    <group position={[0, ceilingY, -28]} rotation={[tiltX, 0, tiltZ]}>
      {/* Dark floating tectonic slab above the upside-down skyline */}
      <mesh position={[0, 2.2, -52]} material={bodyMat}>
        <boxGeometry args={[142, 4.4, 92]} />
      </mesh>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, specs.length]} material={bodyMat} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <instancedMesh ref={winRef} args={[undefined, undefined, winCount]} material={winMat} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <instancedMesh ref={beaconRef} args={[undefined, undefined, beaconCount]} material={beaconMat} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
    </group>
  );
};

/** Crackling crimson lightning strikes arcing between the inverted city and Kota Rongawi. */
export const IncursionLightning: React.FC<{
  tSec: number;
  burst: number;
}> = ({ tSec, burst }) => {
  const step = Math.floor(tSec * 9);
  const boltGeos = useMemo(() => {
    return [
      buildLightningGeo([-14, 52, -32], [-9, 10, -24], 0.95, 14, 4.8, 700 + step * 7),
      buildLightningGeo([18, 49, -46], [11, 6, -34], 0.85, 14, 5.2, 900 + step * 11),
      buildLightningGeo([1, 56, -68], [3, 18, -56], 1.15, 14, 6.0, 1200 + step * 13),
    ];
  }, [step]);

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.8, 1.1, 2.6),
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
        transparent: true,
        opacity: 0.95,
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

/** Anti-gravity floating dark basalt chunks & magenta energy embers rising around Bundaran. */
export const IncursionDebris: React.FC<{
  tSec: number;
  incursionLevel: number;
  center?: [number, number, number];
  count?: number;
}> = ({ tSec, incursionLevel, center = [0, 0, 48], count = 88 }) => {
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const emberRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo(() => {
    const rng = seededRand(5150);
    return Array.from({ length: count }, () => ({
      angle: rng() * Math.PI * 2,
      radius: 4.5 + rng() * 24,
      y0: rng() * 22,
      speed: 0.75 + rng() * 1.9,
      spin: (rng() - 0.5) * 2.2,
      scale: 0.08 + rng() * 0.28,
      isEmber: rng() > 0.55,
      phase: rng() * Math.PI * 2,
    }));
  }, [count]);

  const rockCount = seeds.filter((s) => !s.isEmber).length;
  const emberCount = seeds.filter((s) => s.isEmber).length;

  const rockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#221024",
        roughness: 0.85,
        metalness: 0.12,
      }),
    [],
  );

  const emberMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.6, 0.35, 1.1),
        toneMapped: false,
      }),
    [],
  );

  useLayoutEffect(() => {
    const rm = rockRef.current;
    const em = emberRef.current;
    if (!rm || !em) return;
    const dummy = new THREE.Object3D();
    const speedBoost = 0.65 + incursionLevel * 1.95;
    let ri = 0;
    let ei = 0;

    for (const s of seeds) {
      const y = ((s.y0 + tSec * s.speed * speedBoost) % 24) + 0.5;
      const sway = Math.sin(tSec * 1.1 + s.phase) * 0.45;
      dummy.position.set(
        center[0] + Math.cos(s.angle) * s.radius + sway,
        center[1] + y,
        center[2] + Math.sin(s.angle) * s.radius,
      );
      dummy.rotation.set(tSec * s.spin, tSec * s.spin * 0.7, s.phase);
      dummy.scale.setScalar(s.isEmber ? s.scale * 0.45 : s.scale);
      dummy.updateMatrix();
      if (s.isEmber) em.setMatrixAt(ei++, dummy.matrix);
      else rm.setMatrixAt(ri++, dummy.matrix);
    }

    rm.instanceMatrix.needsUpdate = true;
    em.instanceMatrix.needsUpdate = true;
  }, [seeds, tSec, incursionLevel, center]);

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

/** Swirling red-purple multiverse portal ring opening behind alternate-universe Anton. */
export const MultiversePortal: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  tSec: number;
  open?: number;
}> = ({ position, rotationY = 0, tSec, open = 1 }) => {
  const outerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.9, 0.25, 0.95),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  const innerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.4, 1.35, 2.7),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  const coreMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#1b0428",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.86,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      outerMat.dispose();
      innerMat.dispose();
      coreMat.dispose();
    };
  }, [outerMat, innerMat, coreMat]);

  if (open <= 0.02) return null;
  const s = 0.01 + open * (0.98 + 0.04 * Math.sin(tSec * 8));

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[s, s, 1]}>
      <mesh position={[0, 0, -0.05]} material={coreMat}>
        <circleGeometry args={[1.18, 36]} />
      </mesh>
      <mesh rotation={[0, 0, tSec * 1.4]} material={outerMat}>
        <torusGeometry args={[1.22, 0.085, 10, 44]} />
      </mesh>
      <mesh rotation={[0, 0, -tSec * 2.1]} material={innerMat}>
        <torusGeometry args={[1.1, 0.032, 8, 40]} />
      </mesh>
      {/* Swirling sparks around the ring */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + tSec * 2.6;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0.04]}
            rotation={[0, 0, a]}
            material={i % 2 === 0 ? innerMat : outerMat}
          >
            <boxGeometry args={[0.04, 0.22, 0.03]} />
          </mesh>
        );
      })}
    </group>
  );
};
