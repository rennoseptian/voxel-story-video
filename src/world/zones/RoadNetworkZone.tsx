import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { asphaltMaterial, paverMaterial } from "../../engine/materials/textures";
import { BusStop } from "../../engine/scenes/StreetKit";
import { StreetNameSign } from "../IndonesianProps";
import {
  getSidewalkCuts,
  ROAD_HALF_W,
  ROAD_SEGMENTS,
  SIDEWALK_OUTER_W,
  subtractIntervals,
} from "../roadNetworkData";

const DASH_STEP = 3.6;
const DASH_LEN = 1.65;

type NetworkLampSpec = {
  x: number;
  z: number;
  /** Direction angle (radians around Y) where the lamp arm reaches (+X = 0, -Z = PI/2, -X = PI, +Z = -PI/2). */
  rotY: number;
};

const NETWORK_LAMPS: NetworkLampSpec[] = (() => {
  const out: NetworkLampSpec[] = [];
  const addCorner = (ix: number, iz: number, sx: 1 | -1, sz: 1 | -1) => {
    const x = ix + sx * 3.85;
    const z = iz + sz * 3.85;
    // Aim arm diagonally back toward intersection center
    const rotY = Math.atan2(sz, -sx);
    out.push({ x, z, rotY });
  };

  // Lingkar Utara (Z = -75)
  [-68, -38, -26, 26, 42, 68].forEach((ix) => addCorner(ix, -75, ix > 0 ? -1 : 1, 1));
  // Perempatan Sekolah (Z = -38; skip X=0 covered by Main Street lamps)
  [-68, -38, -26, 26, 42, 68].forEach((ix) => addCorner(ix, -38, ix > 0 ? -1 : 1, -1));
  // Sambung Barat (Z = 21) & Sambung Timur (Z = 22)
  [-68, -38, -26].forEach((ix) => addCorner(ix, 21, 1, -1));
  [26, 42, 68].forEach((ix) => addCorner(ix, 22, -1, -1));
  // Jl. Rongawi Barat / Timur outer intersections (skip Bundaran core X: -15..+15)
  [-68, -38, 22, 42, 68].forEach((ix) => addCorner(ix, 45, ix > 0 ? -1 : 1, 1));
  // Lingkar Selatan (Z = 80)
  [-68, -38, 0, 22, 42, 68].forEach((ix) => addCorner(ix, 80, ix > 0 ? -1 : 1, -1));

  // Mid-span lamps on long outer arteries (local arm reaches +X when rotY=0)
  [-56, -8, 62].forEach((z) => {
    out.push({ x: -68 + 3.85, z, rotY: Math.PI }); // Pinggir Barat east sidewalk -> arm -X
    out.push({ x: -38 - 3.85, z, rotY: 0 }); // Blok EE west sidewalk -> arm +X
    out.push({ x: 42 + 3.85, z, rotY: Math.PI }); // Rongawi Raya east sidewalk -> arm -X
    out.push({ x: 68 - 3.85, z, rotY: 0 }); // Pinggir Timur west sidewalk -> arm +X
  });
  [-53, 55].forEach((x) => {
    out.push({ x, z: -38 + 3.85, rotY: Math.PI / 2 }); // Perempatan Sekolah -> arm -Z
    out.push({ x, z: -75 + 3.85, rotY: Math.PI / 2 }); // Lingkar Utara -> arm -Z
    out.push({ x, z: 80 - 3.85, rotY: -Math.PI / 2 }); // Lingkar Selatan -> arm +Z
  });
  out.push({ x: 0, z: -75 + 3.85, rotY: Math.PI / 2 });
  out.push({ x: -19, z: 80 - 3.85, rotY: -Math.PI / 2 });
  return out;
})();

let networkPoolTex: THREE.CanvasTexture | null = null;
function getNetworkPoolTexture(): THREE.CanvasTexture {
  if (networkPoolTex) return networkPoolTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255, 224, 158, 0.44)");
  g.addColorStop(0.38, "rgba(255, 200, 118, 0.18)");
  g.addColorStop(0.75, "rgba(255, 182, 96, 0.04)");
  g.addColorStop(1.0, "rgba(255, 170, 82, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  networkPoolTex = new THREE.CanvasTexture(c);
  return networkPoolTex;
}

/** Instanced intersection & arterial streetlights (zero pointLights, 3-4 draw calls total). */
const NetworkStreetLamps: React.FC<{ nightMode: boolean; duskMode: boolean }> = ({
  nightMode,
  duskMode,
}) => {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);

  const poleGeo = useMemo(() => new THREE.BoxGeometry(0.12, 5.2, 0.12), []);
  const armGeo = useMemo(() => new THREE.BoxGeometry(1.2, 0.09, 0.09), []);
  const headGeo = useMemo(() => new THREE.BoxGeometry(0.45, 0.1, 0.22), []);
  const poolGeo = useMemo(() => new THREE.PlaneGeometry(6.8, 6.8), []);

  const poleMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#52565c", roughness: 0.62, metalness: 0.45 }), []);
  // Keep material identity stable so R3F never recreates headRef with identity matrices at [0,0,0].
  const headMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#dcd8cc", roughness: 0.25 }),
    [],
  );
  useEffect(() => {
    const lit = nightMode || duskMode;
    headMat.color.set(lit ? "#fff2cc" : "#dcd8cc");
    headMat.emissive.set(lit ? "#ffd180" : "#000000");
    headMat.emissiveIntensity = nightMode ? 2.1 : duskMode ? 0.85 : 0;
    const nextToneMapped = !lit;
    if (headMat.toneMapped !== nextToneMapped) {
      headMat.toneMapped = nextToneMapped;
      headMat.needsUpdate = true;
    }
  }, [headMat, nightMode, duskMode]);
  const poolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: getNetworkPoolTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    NETWORK_LAMPS.forEach((l, i) => {
      const c = Math.cos(l.rotY);
      const s = Math.sin(l.rotY);

      dummy.position.set(l.x, 2.6, l.z);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + c * 0.55, 5.15, l.z - s * 0.55);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.updateMatrix();
      armRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + c * 1.05, 5.08, l.z - s * 1.05);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.updateMatrix();
      headRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + c * 1.25, 0.042, l.z - s * 1.25);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      poolRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (armRef.current) armRef.current.instanceMatrix.needsUpdate = true;
    if (headRef.current) headRef.current.instanceMatrix.needsUpdate = true;
    if (poolRef.current) poolRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const n = NETWORK_LAMPS.length;
  return (
    <group>
      <instancedMesh ref={poleRef} args={[poleGeo, poleMat, n]} frustumCulled={false} />
      <instancedMesh ref={armRef} args={[armGeo, poleMat, n]} frustumCulled={false} />
      <instancedMesh ref={headRef} args={[headGeo, headMat, n]} frustumCulled={false} />
      <instancedMesh ref={poolRef} args={[poolGeo, poolMat, n]} visible={nightMode} frustumCulled={false} />
    </group>
  );
};

/** Computes instanced center dashed markings across all road segments, skipping intersections. */
function buildDashMatrices(): { pos: [number, number, number]; rotY: number }[] {
  const dashes: { pos: [number, number, number]; rotY: number }[] = [];
  for (const seg of ROAD_SEGMENTS) {
    const cuts: [number, number][] = [];
    for (const other of ROAD_SEGMENTS) {
      if (other.axis === seg.axis) continue;
      if (other.coord < seg.start - 0.5 || other.coord > seg.end + 0.5) continue;
      if (seg.coord >= other.start - 0.5 && seg.coord <= other.end + 0.5) {
        cuts.push([other.coord - 4.4, other.coord + 4.4]);
      }
    }
    if (seg.axis === "x" && Math.abs(seg.coord + 38) < 0.1) {
      cuts.push([-4.4, 4.4]); // skip Main Street crossing at Z = -38
    }
    const spans = subtractIntervals([seg.start + 1.8, seg.end - 1.8], cuts);
    for (const [a, b] of spans) {
      for (let d = a + DASH_LEN * 0.5; d + DASH_LEN * 0.5 <= b; d += DASH_STEP) {
        if (seg.axis === "x") {
          dashes.push({ pos: [d, 0.025, seg.coord], rotY: Math.PI / 2 });
        } else {
          dashes.push({ pos: [seg.coord, 0.025, d], rotY: 0 });
        }
      }
    }
  }
  return dashes;
}

/** Scales a BoxGeometry's UV coordinates so world-space tiling matches individual RoadStrip meshes. */
function makeTiledBoxGeo(
  sx: number,
  sy: number,
  sz: number,
  px: number,
  py: number,
  pz: number,
  repeatX: number,
  repeatY: number,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * repeatX, uv.getY(i) * repeatY);
  }
  uv.needsUpdate = true;
  geo.translate(px, py, pz);
  return geo;
}

/** Merges all 15 road asphalt slabs into 1 draw call and all split sidewalk slabs into 1 draw call. */
function buildMergedRoadGeometries(): {
  asphaltGeo: THREE.BufferGeometry;
  sidewalkGeo: THREE.BufferGeometry;
} {
  const asphaltParts: THREE.BufferGeometry[] = [];
  const swParts: THREE.BufferGeometry[] = [];

  for (const seg of ROAD_SEGMENTS) {
    const extStart = seg.trimStartCap ? 0 : SIDEWALK_OUTER_W;
    const extEnd = seg.trimEndCap ? 0 : SIDEWALK_OUTER_W;
    const asphaltStart = seg.trimStartCap ? seg.start : seg.start - ROAD_HALF_W;
    const asphaltEnd = seg.trimEndCap ? seg.end : seg.end + ROAD_HALF_W;
    const asphaltLen = asphaltEnd - asphaltStart;
    const asphaltCenter = (asphaltStart + asphaltEnd) * 0.5;
    const swStart = seg.start - extStart;
    const swEnd = seg.end + extEnd;

    const aTiles = Math.max(1, Math.round(asphaltLen / 5.2));
    // 0.5mm stagger between horizontal & vertical prevents z-fighting at intersections
    const asphaltY = seg.axis === "x" ? -0.0005 : -0.001;
    if (seg.axis === "x") {
      asphaltParts.push(makeTiledBoxGeo(asphaltLen, 0.04, ROAD_HALF_W * 2, asphaltCenter, asphaltY, seg.coord, aTiles, 1));
    } else {
      asphaltParts.push(makeTiledBoxGeo(ROAD_HALF_W * 2, 0.04, asphaltLen, seg.coord, asphaltY, asphaltCenter, 1, aTiles));
    }

    for (const side of [-1, 1] as (1 | -1)[]) {
      const cuts = getSidewalkCuts(seg, side);
      const spans = subtractIntervals([swStart, swEnd], cuts);
      const rail = seg.coord + side * (ROAD_HALF_W + 0.75);
      for (const [a, b] of spans) {
        const len = b - a;
        const center = (a + b) * 0.5;
        const tiles = Math.max(1, Math.round(len / 3.0));
        if (seg.axis === "x") {
          swParts.push(makeTiledBoxGeo(len, 0.12, 1.5, center, 0.06, rail, tiles, 2));
        } else {
          swParts.push(makeTiledBoxGeo(1.5, 0.12, len, rail, 0.06, center, 2, tiles));
        }
      }
    }
  }

  const asphaltGeo = mergeGeometries(asphaltParts, false);
  const sidewalkGeo = mergeGeometries(swParts, false);
  asphaltParts.forEach((g) => g.dispose());
  swParts.forEach((g) => g.dispose());
  if (!asphaltGeo || !sidewalkGeo) {
    throw new Error("Failed to merge RoadNetworkZone geometries");
  }
  return { asphaltGeo, sidewalkGeo };
}

/**
 * Renders the full Kota Rongawi road skeleton (`136 x 155 m` grid).
 * Uses merged asphalt + sidewalk geometries (2 draw calls), instanced center dashes (1 draw call),
 * and instanced intersection streetlights (3-4 draw calls, zero pointLights).
 */
export const RoadNetworkZone: React.FC<{
  nightMode?: boolean;
  duskMode?: boolean;
}> = ({ nightMode = false, duskMode = false }) => {
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const dashes = useMemo(() => buildDashMatrices(), []);
  const { asphaltGeo, sidewalkGeo } = useMemo(() => buildMergedRoadGeometries(), []);
  const asphaltMat = useMemo(() => asphaltMaterial([1, 1]), []);
  const sidewalkMat = useMemo(() => paverMaterial([1, 1]), []);
  const dashGeo = useMemo(() => new THREE.BoxGeometry(0.12, 0.01, DASH_LEN), []);
  const dashMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e0dcd1", roughness: 0.82 }), []);

  useEffect(() => {
    return () => {
      asphaltGeo.dispose();
      sidewalkGeo.dispose();
    };
  }, [asphaltGeo, sidewalkGeo]);

  useEffect(() => {
    const mesh = dashRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    dashes.forEach((d, i) => {
      dummy.position.set(d.pos[0], d.pos[1], d.pos[2]);
      dummy.rotation.set(0, d.rotY, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [dashes]);

  return (
    <group>
      <mesh geometry={asphaltGeo} material={asphaltMat} receiveShadow />
      <mesh geometry={sidewalkGeo} material={sidewalkMat} receiveShadow />
      <instancedMesh ref={dashRef} args={[dashGeo, dashMat, dashes.length]} frustumCulled={false} />
      <NetworkStreetLamps nightMode={nightMode} duskMode={duskMode} />

      {/* Street name signs at key outer intersections (offset clear of corner lamp poles) */}
      <StreetNameSign position={[-4.2, 0.12, -41.9]} rotY={Math.PI} label="JL. PEREMPATAN SEKOLAH" />
      <StreetNameSign position={[46.0, 0.12, 41.2]} rotY={Math.PI} label="JL. RONGAWI RAYA" />
      <StreetNameSign position={[-42.1, 0.12, -33.9]} rotY={Math.PI} label="JL. BLOK EE" />
      <StreetNameSign position={[4.2, 0.12, -70.9]} rotY={Math.PI} label="JL. LINGKAR UTARA" />
      <StreetNameSign position={[-4.2, 0.12, 75.9]} rotY={Math.PI} label="JL. LINGKAR SELATAN" />

      {/* Sheltered bus stops clear of sidewalks, fences & trees */}
      <BusStop pos={[-7.8, 0.12, -43.4]} rotY={0} />
      <BusStop pos={[-53.0, 0.12, 39.2]} rotY={0} />
    </group>
  );
};
