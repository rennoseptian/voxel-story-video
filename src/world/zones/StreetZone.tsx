import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  asphaltMaterial,
  brickMaterial,
  paverMaterial,
  plasterMaterial,
} from "../../engine/materials/textures";
import { MATS } from "../../engine/materials/proceduralMaterials";
import { LampPost } from "../../engine/scenes/StreetKit";
import { FallingLeaves } from "../../engine/scenes/SceneryLife";
import { HouseWindowSilhouettes, RongawiGate } from "../../Rongawi/RongawiProps";
import {
  InstancedSariHouses,
  ProceduralCar,
  ProceduralFlowers,
  ProceduralGrass,
  ProceduralShrubs,
  ProceduralTrees,
} from "../ProceduralCityModels";
import { StreetNameSign } from "../IndonesianProps";
import {
  CITY,
  FLOWER_SPOTS,
  GRASS_SCATTER,
  GRASS_SPOTS,
  isDuskLampOn,
  SARI_HOUSE_SPOTS,
  SHRUB_SPOTS,
  TREE_SPOTS,
  V3,
} from "../cityData";

/** Overhead power poles & sagging catenary wires along Main Street East sidewalk (instanced -> 3 draw calls). */
const StreetUtilityPoles: React.FC = () => {
  const poleZs = useMemo(() => [-43.0, -24, -7.5, 8.5, 24.5], []);
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const cableRef = useRef<THREE.InstancedMesh>(null);

  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.075, 0.095, 5.5, 8), []);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cableMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1c1f24" }), []);
  const poleMat = useMemo(() => MATS.paintedMetal("#3e434a", "utility_pole"), []);

  const spans = useMemo(() => {
    const segs: { pos: V3; rotX: number; len: number }[] = [];
    for (let i = 0; i < poleZs.length - 1; i++) {
      const z0 = poleZs[i];
      const z1 = poleZs[i + 1];
      const steps = 6;
      for (let s = 0; s < steps; s++) {
        const u0 = s / steps;
        const u1 = (s + 1) / steps;
        const za = z0 + (z1 - z0) * u0;
        const zb = z0 + (z1 - z0) * u1;
        const sag0 = -Math.sin(u0 * Math.PI) * 0.45;
        const sag1 = -Math.sin(u1 * Math.PI) * 0.45;
        const dz = zb - za;
        const dy = sag1 - sag0;
        segs.push({
          pos: [4.18, 5.15 + (sag0 + sag1) * 0.5, (za + zb) * 0.5],
          rotX: -Math.atan2(dy, dz),
          len: Math.hypot(dz, dy) + 0.02,
        });
      }
    }
    return segs;
  }, [poleZs]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    poleZs.forEach((z, i) => {
      dummy.position.set(4.18, 2.75, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(4.18, 5.2, z);
      dummy.scale.set(0.75, 0.07, 0.07);
      dummy.updateMatrix();
      armRef.current?.setMatrixAt(i, dummy.matrix);
    });
    spans.forEach((s, i) => {
      dummy.position.set(s.pos[0] - 0.24, s.pos[1], s.pos[2]);
      dummy.rotation.set(s.rotX, 0, 0);
      dummy.scale.set(0.018, 0.018, s.len);
      dummy.updateMatrix();
      cableRef.current?.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(s.pos[0] + 0.24, s.pos[1] - 0.1, s.pos[2]);
      dummy.rotation.set(s.rotX, 0, 0);
      dummy.scale.set(0.018, 0.018, s.len);
      dummy.updateMatrix();
      cableRef.current?.setMatrixAt(i * 2 + 1, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (armRef.current) armRef.current.instanceMatrix.needsUpdate = true;
    if (cableRef.current) cableRef.current.instanceMatrix.needsUpdate = true;
  }, [poleZs, spans]);

  return (
    <group>
      <instancedMesh ref={poleRef} args={[poleGeo, poleMat, poleZs.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={armRef} args={[unitBox, poleMat, poleZs.length]} frustumCulled={false} />
      <instancedMesh ref={cableRef} args={[unitBox, cableMat, spans.length * 2]} frustumCulled={false} />
    </group>
  );
};

const FENCE_SPANS: { x: number; z0: number; z1: number }[] = [
  { x: -4.35, z0: -46.2, z1: -42.25 },
  { x: -4.35, z0: -33.75, z1: -25.2 },
  { x: -4.35, z0: -23.2, z1: -19.65 },
  { x: -4.35, z0: -15.35, z1: 0.6 },
  { x: -4.35, z0: 2.6, z1: 18.6 },
  { x: -4.35, z0: 20.6, z1: 26.0 },
  { x: 4.35, z0: -46.2, z1: -42.25 },
  { x: 4.35, z0: -33.75, z1: -28.0 },
  { x: 4.35, z0: -26.0, z1: -19.2 },
  { x: 4.35, z0: -17.2, z1: -11.4 },
  { x: 4.35, z0: -9.4, z1: -5.62 },
  { x: 4.35, z0: -1.0, z1: 1.4 },
  { x: 4.35, z0: 3.4, z1: 10.1 },
  { x: 4.35, z0: 12.3, z1: 22.1 },
  { x: 4.35, z0: 24.1, z1: 28.0 },
];

/** Instanced masonry boundary walls & iron top rails for all 15 Main Street fence spans (3 draw calls). */
const StreetBoundaryFences: React.FC = () => {
  const wallRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const railRef = useRef<THREE.InstancedMesh>(null);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const wallMat = useMemo(() => plasterMaterial("#cfc9bd", [2, 1]), []);
  const capMat = useMemo(() => brickMaterial([2, 1]), []);
  const railMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#343a40", roughness: 0.6, metalness: 0.4 }), []);

  const { wallItems, capItems, railItems } = useMemo(() => {
    const walls: { pos: V3; scale: V3 }[] = [];
    const caps: { pos: V3; scale: V3 }[] = [];
    const rails: { pos: V3; scale: V3 }[] = [];
    for (const sp of FENCE_SPANS) {
      const len = sp.z1 - sp.z0;
      const zc = (sp.z0 + sp.z1) * 0.5;
      walls.push({ pos: [sp.x, 0.38, zc], scale: [0.14, 0.76, len] });
      caps.push({ pos: [sp.x, 0.78, zc], scale: [0.18, 0.06, len] });
      rails.push({ pos: [sp.x, 1.04, zc], scale: [0.05, 0.05, Math.max(0.2, len - 0.2)] });
      const pillars = Math.max(2, Math.round(len / 2.6) + 1);
      for (let i = 0; i < pillars; i++) {
        const dz = -len * 0.5 + (len * i) / (pillars - 1);
        walls.push({ pos: [sp.x, 0.56, zc + dz], scale: [0.24, 1.12, 0.24] });
      }
    }
    return { wallItems: walls, capItems: caps, railItems: rails };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (mesh: THREE.InstancedMesh | null, list: { pos: V3; scale: V3 }[]) => {
      if (!mesh) return;
      list.forEach((it, i) => {
        dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    fill(wallRef.current, wallItems);
    fill(capRef.current, capItems);
    fill(railRef.current, railItems);
  }, [wallItems, capItems, railItems]);

  return (
    <group>
      <instancedMesh ref={wallRef} args={[unitBox, wallMat, wallItems.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={capRef} args={[unitBox, capMat, capItems.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={railRef} args={[unitBox, railMat, railItems.length]} castShadow frustumCulled={false} />
    </group>
  );
};

/** Instanced Main Street dashes, zebra crossings & speed bumps (2 draw calls total). */
const StreetMarkingsAndBumps: React.FC = () => {
  const markRef = useRef<THREE.InstancedMesh>(null);
  const bumpRef = useRef<THREE.InstancedMesh>(null);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const markMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e3dfd4", roughness: 0.8 }), []);
  const bumpMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }), []);

  const { marks, bumps } = useMemo(() => {
    const m: { pos: V3; scale: V3 }[] = [];
    for (let i = 0; i < 19; i++) {
      const z = -43 + i * 3.6;
      if (z >= -41.5 && z <= -34.5) continue;
      m.push({ pos: [0, 0.025, z], scale: [0.12, 0.01, 1.65] });
    }
    for (const zz of [-42.5, -13.0]) {
      for (const x of [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]) {
        m.push({ pos: [x, 0.025, zz], scale: [0.45, 0.01, 2.2] });
      }
    }
    const b: { pos: V3; scale: V3; color: string }[] = [];
    for (const z of [-44.6, -8.2]) {
      [-2.2, -1.46, -0.73, 0, 0.73, 1.46, 2.2].forEach((x, i) => {
        b.push({
          pos: [x, 0.055, z],
          scale: [0.72, 0.06, 0.52],
          color: i % 2 === 0 ? "#e6b822" : "#222428",
        });
      });
    }
    return { marks: m, bumps: b };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    marks.forEach((it, i) => {
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
      dummy.updateMatrix();
      markRef.current?.setMatrixAt(i, dummy.matrix);
    });
    bumps.forEach((it, i) => {
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
      dummy.updateMatrix();
      bumpRef.current?.setMatrixAt(i, dummy.matrix);
      col.set(it.color);
      bumpRef.current?.setColorAt(i, col);
    });
    if (markRef.current) markRef.current.instanceMatrix.needsUpdate = true;
    if (bumpRef.current) {
      bumpRef.current.instanceMatrix.needsUpdate = true;
      if (bumpRef.current.instanceColor) bumpRef.current.instanceColor.needsUpdate = true;
    }
  }, [marks, bumps]);

  return (
    <group>
      <instancedMesh ref={markRef} args={[unitBox, markMat, marks.length]} frustumCulled={false} />
      <instancedMesh ref={bumpRef} args={[unitBox, bumpMat, bumps.length]} receiveShadow frustumCulled={false} />
    </group>
  );
};

const ALL_GRASS_SPOTS = [...GRASS_SPOTS, ...GRASS_SCATTER];

const TRAFFIC_SPAN = 66;
const wrapTrafficZ = (z0: number, v: number, curT: number) => {
  const raw = (z0 + curT * v) % TRAFFIC_SPAN;
  return raw < -44 ? raw + TRAFFIC_SPAN : raw > 22 ? raw - TRAFFIC_SPAN : raw;
};
const TRAFFIC_LANES = [
  { x: 1.45, z0: -25, v: 3.6, rotY: Math.PI, variant: 0 },
  { x: 1.45, z0: -48, v: 3.6, rotY: Math.PI, variant: 1 },
  { x: -1.45, z0: -12, v: -3.4, rotY: 0, variant: 2 },
  { x: -1.45, z0: -36, v: -3.4, rotY: 0, variant: 3 },
];

/** Traffic cars updated directly via group refs in useFrame when timeRef is given (60 fps, 0 re-renders). */
const TrafficCars: React.FC<{ tSec: number; timeRef?: React.MutableRefObject<number> }> = ({
  tSec,
  timeRef,
}) => {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    if (!timeRef) return;
    const curT = timeRef.current;
    for (let i = 0; i < TRAFFIC_LANES.length; i++) {
      const g = refs.current[i];
      if (!g) continue;
      const lane = TRAFFIC_LANES[i];
      g.position.z = wrapTrafficZ(lane.z0, lane.v, curT);
    }
  });
  const initT = timeRef ? timeRef.current : tSec;
  return (
    <group>
      {TRAFFIC_LANES.map((c, idx) => (
        <group
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          position={[c.x, 0.02, wrapTrafficZ(c.z0, c.v, initT)]}
          rotation={[0, c.rotY, 0]}
        >
          <ProceduralCar position={[0, 0, 0]} rotationY={0} variant={c.variant} />
        </group>
      ))}
    </group>
  );
};

export const StreetZone: React.FC<{
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
  traffic: boolean;
  nightMode: boolean;
  duskMode: boolean;
  duskSeed: number;
  sariGlow: number;
  sariSilhouettes: boolean;
  windowSilhouettes: boolean;
  disableLights?: boolean;
}> = React.memo(({
  tSec,
  timeRef,
  traffic,
  nightMode,
  duskMode,
  duskSeed,
  sariGlow,
  sariSilhouettes,
  windowSilhouettes,
  disableLights = false,
}) => {
  const mats = useMemo(
    () => ({
      road: asphaltMaterial([1, 15]),
      pave: paverMaterial([2, 26]),
      alleyPave: paverMaterial([3, 2]),
    }),
    [],
  );

  // Real grass: tiled procedural blade texture + bump instead of one flat green colour.
  const grassGround = useMemo(() => {
    const m = MATS.grass().clone();
    const tile = (t: THREE.Texture | null) => {
      if (!t) return null;
      const c = t.clone();
      c.wrapS = THREE.RepeatWrapping;
      c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(210, 210);
      c.needsUpdate = true;
      return c;
    };
    m.map = tile(m.map);
    m.bumpMap = tile(m.bumpMap);
    m.bumpScale = 0.05;
    m.color.setRGB(1.5, 1.55, 1.3);
    m.emissiveMap = m.map;
    m.emissive.setRGB(1, 1, 1);
    m.emissiveIntensity = 0.3;
    m.needsUpdate = true;
    return m;
  }, []);

  const sariHouses = useMemo(
    () =>
      SARI_HOUSE_SPOTS.map((h, i) => {
        const porchLit = nightMode || (duskMode && isDuskLampOn(i, duskSeed));
        const castLight =
          !disableLights &&
          ((nightMode && (i === 1 || i === 5 || i === 7)) ||
            (duskMode && porchLit && (i === 1 || i === 5 || i === 6)));
        return { pos: h.pos, rotY: h.rotY, scale: h.scale, variant: i, porchLit, castLight };
      }),
    [nightMode, duskMode, duskSeed, disableLights],
  );

  return (
    <group>
      {/* Continuous city soil/grass base (Y = -0.04, expanded for full road network) */}
      <mesh position={[0, -0.04, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 320]} />
        <primitive object={grassGround} attach="material" />
      </mesh>

      {/* Main Street Asphalt & Sidewalks (Z: -46.2 .. +26.0 joining School Gate cleanly) */}
      <mesh position={[0, 0.0, -10.1]} material={mats.road} receiveShadow>
        <boxGeometry args={[5.5, 0.04, 72.2]} />
      </mesh>
      {/* Main Street Sidewalks split cleanly at Z=-38 Perempatan Sekolah (-40.75..-35.25 open!) */}
      {[-3.5, 3.5].map((sx) => (
        <React.Fragment key={sx}>
          <mesh position={[sx, 0.06, -43.475]} material={paverMaterial([2, 2])} receiveShadow>
            <boxGeometry args={[1.5, 0.12, 5.45]} />
          </mesh>
          <mesh position={[sx, 0.06, -4.625]} material={mats.pave} receiveShadow>
            <boxGeometry args={[1.5, 0.12, 61.25]} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[0, 0.0, -49.85]} material={mats.pave} receiveShadow>
        <boxGeometry args={[7.2, 0.04, 7.3]} />
      </mesh>

      {/* Road center dashes, pedestrian zebra crossings & speed bumps (instanced -> 2 draw calls) */}
      <StreetMarkingsAndBumps />

      {/* Streetlamps, Overhead Utility Poles & Gang Sign (clear of Z=-38 crossing!) */}
      {[-43.2, -26, -12, 2, 16].map((z, idx) => (
        <React.Fragment key={z}>
          <LampPost pos={[-4.1, 0, z]} arm={1} lit={nightMode} castLight={!disableLights && idx % 2 === 0} />
          <LampPost pos={[4.1, 0, z === -43.2 ? -32.2 : z + 3]} arm={-1} lit={nightMode} castLight={!disableLights && idx % 2 === 1} />
        </React.Fragment>
      ))}
      <StreetUtilityPoles />
      <StreetNameSign position={[4.55, 0.12, -5.85]} rotY={Math.PI * 0.5} label="GANG AMBATU" />

      {/* Continuous Masonry Neighborhood Fences along |X| = 4.35 (instanced -> 3 draw calls) */}
      <StreetBoundaryFences />

      {/* Sari's Gate at X = -4.35, Z = -17.5 + walkway */}
      <RongawiGate position={CITY.sariGatePos} rotationY={Math.PI / 2} />
      <mesh position={[-4.85, 0.04, -17.5]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[1.4, 0.08, 1.8]} />
      </mesh>

      {/* Procedural neighborhood houses (instanced -> ~18 draw calls for all 9 houses!) */}
      <InstancedSariHouses nightMode={nightMode} houses={sariHouses} />

      {/* Sari's Front Window + Tense Parent Silhouettes */}
      <HouseWindowSilhouettes
        position={CITY.sariHouse.toWorld([1.1, 1.575, 2.9])}
        rotationY={CITY.sariHouse.rotY}
        glow={sariGlow}
        tSec={tSec}
        moving={sariSilhouettes}
        width={1.28}
        height={1.04}
      />
      {!disableLights && sariSilhouettes && (
        <pointLight position={[-2.2, 2.0, -17.2]} color="#ffbe80" intensity={2.4} distance={7} decay={1.5} />
      )}

      {/* Other Neighborhood Glowing Windows & Family Silhouettes */}
      {windowSilhouettes && (
        <>
          <HouseWindowSilhouettes position={[-6.3, 1.655, -26.7]} rotationY={Math.PI / 2} glow={0.78} tSec={tSec} width={1.28} height={1.04} />
          <HouseWindowSilhouettes position={[6.3, 1.655, -15.7]} rotationY={-Math.PI / 2} glow={0.74} tSec={tSec} moving width={1.28} height={1.04} />
          <HouseWindowSilhouettes position={[-6.3, 1.655, -0.9]} rotationY={Math.PI / 2} glow={0.72} tSec={tSec} width={1.28} height={1.04} />
          <HouseWindowSilhouettes position={[6.5, 1.655, 4.7]} rotationY={-Math.PI / 2} glow={0.76} tSec={tSec} moving width={1.28} height={1.04} />
        </>
      )}

      {/* Lightweight instanced procedural Trees, Shrubs, Lush Grass Tufts & Wildflowers */}
      <ProceduralTrees instances={TREE_SPOTS} tSec={tSec} timeRef={timeRef} swayAmp={0.025} />
      <ProceduralShrubs instances={SHRUB_SPOTS} />
      {!disableLights && <ProceduralGrass instances={ALL_GRASS_SPOTS} />}
      {!disableLights && <ProceduralFlowers instances={FLOWER_SPOTS} />}

      {/* Upright Procedural Traffic on Main Street Lanes Only */}
      {traffic && <TrafficCars tSec={tSec} timeRef={timeRef} />}

      {!disableLights && <FallingLeaves t={tSec} timeRef={timeRef} box={{ x: [-8, 8], y: [0.5, 4.8], z: [-36, 16] }} count={22} />}
    </group>
  );
});
