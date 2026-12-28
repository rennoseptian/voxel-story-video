import React, { useMemo } from "react";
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
  ProceduralCar,
  ProceduralFlowers,
  ProceduralGrass,
  ProceduralSariHouse,
  ProceduralTrees,
} from "../ProceduralCityModels";
import { SpeedBump, StreetNameSign } from "../IndonesianProps";
import {
  CITY,
  FLOWER_SPOTS,
  GRASS_SCATTER,
  GRASS_SPOTS,
  isDuskLampOn,
  SARI_HOUSE_SPOTS,
  TREE_SPOTS,
  V3,
} from "../cityData";

/** Overhead power poles & sagging catenary wires along Main Street East sidewalk. */
const StreetUtilityPoles: React.FC = () => {
  const poleZs = [-43.0, -24, -7.5, 8.5, 24.5];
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group>
      {poleZs.map((z) => (
        <group key={z} position={[4.18, 0, z]}>
          <mesh position={[0, 2.75, 0]} material={poleMat} castShadow>
            <cylinderGeometry args={[0.075, 0.095, 5.5, 8]} />
          </mesh>
          <mesh position={[0, 5.2, 0]} material={poleMat}>
            <boxGeometry args={[0.75, 0.07, 0.07]} />
          </mesh>
        </group>
      ))}
      {spans.map((s, idx) => (
        <React.Fragment key={idx}>
          <mesh position={[s.pos[0] - 0.24, s.pos[1], s.pos[2]]} rotation={[s.rotX, 0, 0]} material={cableMat}>
            <boxGeometry args={[0.018, 0.018, s.len]} />
          </mesh>
          <mesh position={[s.pos[0] + 0.24, s.pos[1] - 0.1, s.pos[2]]} rotation={[s.rotX, 0, 0]} material={cableMat}>
            <boxGeometry args={[0.018, 0.018, s.len]} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
};

/** Continuous brick/plaster neighborhood boundary wall (no overlapping gate/alley spans). */
const YardBoundarySpan: React.FC<{ x: number; z0: number; z1: number }> = ({ x, z0, z1 }) => {
  const wallMat = useMemo(() => plasterMaterial("#cfc9bd", [2, 1]), []);
  const capMat = useMemo(() => brickMaterial([2, 1]), []);
  const len = z1 - z0;
  const zc = (z0 + z1) * 0.5;
  const pillars = Math.max(2, Math.round(len / 2.6) + 1);
  return (
    <group position={[x, 0, zc]}>
      <mesh position={[0, 0.38, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.76, len]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={capMat} castShadow>
        <boxGeometry args={[0.18, 0.06, len]} />
      </mesh>
      <mesh position={[0, 1.04, 0]} castShadow>
        <boxGeometry args={[0.05, 0.05, Math.max(0.2, len - 0.2)]} />
        <meshStandardMaterial color="#343a40" roughness={0.6} metalness={0.4} />
      </mesh>
      {Array.from({ length: pillars }).map((_, i) => {
        const dz = -len * 0.5 + (len * i) / (pillars - 1);
        return (
          <mesh key={i} position={[0, 0.56, dz]} material={wallMat} castShadow>
            <boxGeometry args={[0.24, 1.12, 0.24]} />
          </mesh>
        );
      })}
    </group>
  );
};

export const StreetZone: React.FC<{
  tSec: number;
  traffic: boolean;
  nightMode: boolean;
  duskMode: boolean;
  duskSeed: number;
  sariGlow: number;
  sariSilhouettes: boolean;
  windowSilhouettes: boolean;
}> = ({
  tSec,
  traffic,
  nightMode,
  duskMode,
  duskSeed,
  sariGlow,
  sariSilhouettes,
  windowSilhouettes,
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

  // Cars strictly inside Main Street asphalt lanes (X = +-1.45, Y = 0.02)
  const span = 66;
  const wrapZ = (z0: number, v: number) => {
    const raw = (z0 + tSec * v) % span;
    return raw < -44 ? raw + span : raw > 22 ? raw - span : raw;
  };
  const cars = [
    { x: 1.45, z: wrapZ(-25, 3.6), rotY: Math.PI, variant: 0 },
    { x: 1.45, z: wrapZ(-48, 3.6), rotY: Math.PI, variant: 1 },
    { x: -1.45, z: wrapZ(-12, -3.4), rotY: 0, variant: 2 },
    { x: -1.45, z: wrapZ(-36, -3.4), rotY: 0, variant: 3 },
  ];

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

      {/* Road center dashes & pedestrian zebra crossings (skip Z=-38 crossing) */}
      {Array.from({ length: 19 }, (_, i) => -43 + i * 3.6)
        .filter((z) => z < -41.5 || z > -34.5)
        .map((z) => (
        <mesh key={z} position={[0, 0.025, z]}>
          <boxGeometry args={[0.12, 0.01, 1.65]} />
          <meshStandardMaterial color="#e0dcd1" roughness={0.8} />
        </mesh>
      ))}
      {[-42.5, -13.0].map((zz) => (
        <React.Fragment key={zz}>
          {[-2.0, -1.2, -0.4, 0.4, 1.2, 2.0].map((x) => (
            <mesh key={x} position={[x, 0.025, zz]}>
              <boxGeometry args={[0.45, 0.01, 2.2]} />
              <meshStandardMaterial color="#e6e2d8" roughness={0.8} />
            </mesh>
          ))}
        </React.Fragment>
      ))}

      {/* Streetlamps, Overhead Utility Poles, Gang Sign & Speed Bumps (clear of Z=-38 crossing!) */}
      {[-43.2, -26, -12, 2, 16].map((z, idx) => (
        <React.Fragment key={z}>
          <LampPost pos={[-4.1, 0, z]} arm={1} lit={nightMode} castLight={idx % 2 === 0} />
          <LampPost pos={[4.1, 0, z === -43.2 ? -32.2 : z + 3]} arm={-1} lit={nightMode} castLight={idx % 2 === 1} />
        </React.Fragment>
      ))}
      <StreetUtilityPoles />
      <StreetNameSign position={[4.55, 0.12, -5.85]} rotY={Math.PI * 0.5} label="GANG AMBATU" />
      <SpeedBump z={-44.6} />
      <SpeedBump z={-8.2} />

      {/* Continuous Masonry Neighborhood Fences along |X| = 4.35 (split at Z=-38 Perempatan Sekolah) */}
      <YardBoundarySpan x={-4.35} z0={-46.2} z1={-42.25} />
      <YardBoundarySpan x={-4.35} z0={-33.75} z1={-25.2} />
      <YardBoundarySpan x={-4.35} z0={-23.2} z1={-19.65} />
      <YardBoundarySpan x={-4.35} z0={-15.35} z1={0.6} />
      <YardBoundarySpan x={-4.35} z0={2.6} z1={18.6} />
      <YardBoundarySpan x={-4.35} z0={20.6} z1={26.0} />
      <YardBoundarySpan x={4.35} z0={-46.2} z1={-42.25} />
      <YardBoundarySpan x={4.35} z0={-33.75} z1={-28.0} />
      <YardBoundarySpan x={4.35} z0={-26.0} z1={-19.2} />
      <YardBoundarySpan x={4.35} z0={-17.2} z1={-11.4} />
      <YardBoundarySpan x={4.35} z0={-9.4} z1={-5.62} />
      <YardBoundarySpan x={4.35} z0={-1.0} z1={1.4} />
      <YardBoundarySpan x={4.35} z0={3.4} z1={10.1} />
      <YardBoundarySpan x={4.35} z0={12.3} z1={22.1} />
      <YardBoundarySpan x={4.35} z0={24.1} z1={28.0} />

      {/* Sari's Gate at X = -4.35, Z = -17.5 + walkway */}
      <RongawiGate position={CITY.sariGatePos} rotationY={Math.PI / 2} />
      <mesh position={[-4.85, 0.04, -17.5]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[1.4, 0.08, 1.8]} />
      </mesh>

      {/* Procedural neighborhood houses with varied pastel Indonesian palettes */}
      {SARI_HOUSE_SPOTS.map((h, i) => {
        const porchLit = nightMode || (duskMode && isDuskLampOn(i, duskSeed));
        const castPorchLight =
          (nightMode && (i === 1 || i === 5 || i === 7)) ||
          (duskMode && porchLit && (i === 1 || i === 5 || i === 6));
        return (
          <ProceduralSariHouse
            key={i}
            position={h.pos}
            rotY={h.rotY}
            scale={h.scale}
            variant={i}
            nightMode={nightMode}
            porchLit={porchLit}
            castLight={castPorchLight}
            hideFrontFence
          />
        );
      })}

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
      {sariSilhouettes && (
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

      {/* Lightweight instanced procedural Trees, Lush Grass Tufts & Wildflowers */}
      <ProceduralTrees instances={TREE_SPOTS} tSec={tSec} swayAmp={0.025} />
      <ProceduralGrass instances={[...GRASS_SPOTS, ...GRASS_SCATTER]} />
      <ProceduralFlowers instances={FLOWER_SPOTS} />

      {/* Upright Procedural Traffic on Main Street Lanes Only */}
      {traffic &&
        cars.map((c, idx) => (
          <ProceduralCar key={idx} position={[c.x, 0.02, c.z]} rotationY={c.rotY} variant={c.variant} />
        ))}

      <FallingLeaves t={tSec} box={{ x: [-8, 8], y: [0.5, 4.8], z: [-36, 16] }} count={22} />
    </group>
  );
};
