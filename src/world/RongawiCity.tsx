import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import { sway } from "../engine/choreography/wind";
import {
  asphaltMaterial,
  brickMaterial,
  paverMaterial,
  plasterMaterial,
} from "../engine/materials/textures";
import { getCheatNoteMaterial, getWhiteboardMaterial, MATS } from "../engine/materials/proceduralMaterials";
import { DESK_POSITIONS } from "../engine/scenes/RongawiClassroom";
import { LampPost } from "../engine/scenes/StreetKit";
import { ContactShadow, FallingLeaves } from "../engine/scenes/SceneryLife";
import {
  DustMotes,
  GlbAsset,
  HouseWindowSilhouettes,
  loadGlbOnce,
  RongawiGate,
  VolumetricLightShaft,
} from "../Rongawi/RongawiProps";

export type V3 = [number, number, number];

type TransformAnchor = {
  pos: V3;
  rotY: number;
  toWorld: (local: V3) => V3;
};

function makeAnchor(pos: V3, rotY: number): TransformAnchor {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    pos,
    rotY,
    toWorld: (local: V3): V3 => [
      pos[0] + local[0] * c + local[2] * s,
      pos[1] + local[1],
      pos[2] - local[0] * s + local[2] * c,
    ],
  };
}

/** Fixed persistent coordinates for Kota Rongawi — every story only moves cameras & characters here. */
export const CITY = {
  school: makeAnchor([0, 0, -58], 0),
  sariHouse: makeAnchor([-9.2, 0.08, -17.5], Math.PI / 2),
  sariGatePos: [-4.35, 0.12, -17.5] as V3,
  ambatuHouse: makeAnchor([16.5, 0.12, -3.2], -Math.PI / 2),
  futureHome: makeAnchor([11.5, 0.08, 13.0], -Math.PI / 2),
  streetY: 0.12,
  roadY: 0.02,
  seatWorld: (i: number): V3 => [DESK_POSITIONS[i][0], 0, DESK_POSITIONS[i][2] - 58 + 0.52],
} as const;

export type RongawiCityProps = {
  tSec: number;
  activeZone?: "street" | "school" | "ambatu" | "future";
  traffic?: boolean;
  whiteboardMode?: "normal" | "avg90" | "avg41" | "exambro";
  clockMinute?: number;
  showCheatNoteOnDesk?: boolean;
  alarmFlash?: number;
  schoolDoorAngle?: number;
  ambatuDoorAngle?: number;
  ambatuFlicker?: number;
  ambatuSilhouettes?: boolean;
  ambatuStairFlicker?: number;
  ambatuNightMode?: boolean;
  sariGlow?: number;
  sariSilhouettes?: boolean;
  windowSilhouettes?: boolean;
  futureDoorAngle?: number;
};

type GrassInstance = { pos: V3; rotY: number; scale: number };

const GRASS_SPOTS: GrassInstance[] = [
  // Schoolyard tree bases & fence edges
  ...[-17.2, -11.5].flatMap((x, i) => [
    { pos: [x - 0.6, -0.03, -61.5 + i * 0.4] as V3, rotY: 0.4 + i, scale: 1.05 },
    { pos: [x + 0.6, -0.03, -61.0 + i * 0.4] as V3, rotY: 1.9 + i, scale: 0.9 },
  ]),
  { pos: [-17.0, -0.03, -51.1], rotY: 0.8, scale: 1.1 },
  { pos: [-16.3, -0.03, -52.0], rotY: 2.2, scale: 0.95 },
  { pos: [-10.8, -0.03, -64.4], rotY: 1.3, scale: 1.0 },
  { pos: [9.4, -0.03, -58.2], rotY: 0.6, scale: 1.05 },
  { pos: [9.6, -0.03, -49.3], rotY: 2.1, scale: 1.0 },
  // School front lawn & yard edge
  ...[-15.5, -13.0, -10.5, -8.0, -5.5, 5.5, 8.0, 10.5].map((x, i) => ({
    pos: [x, -0.03, -45.6 + (i % 2) * 0.35] as V3,
    rotY: i * 0.9,
    scale: 0.85 + (i % 3) * 0.12,
  })),
  // Main Street West & East yard tufts behind fences (|x| = 4.6..5.4)
  ...[-36, -31, -27, -23, -20.5, -14.2, -10.5, -6.5, -2.5, 2.5, 7.0, 11.5, 16.0, 21.0].flatMap((z, i) => {
    const out: GrassInstance[] = [
      { pos: [-4.75, -0.03, z] as V3, rotY: i * 1.1, scale: 0.9 + (i % 3) * 0.1 },
    ];
    if (z < -5.8 || z > -0.6) {
      out.push({ pos: [4.75, -0.03, z + 0.5] as V3, rotY: i * 1.7 + 0.5, scale: 0.9 + ((i + 1) % 3) * 0.1 });
    }
    return out;
  }),
  // Gang Ambatu edges & Ambatu yard plinth tufts
  { pos: [12.4, -0.03, -5.7], rotY: 0.4, scale: 1.0 },
  { pos: [12.4, -0.03, -1.6], rotY: 1.8, scale: 0.95 },
  { pos: [14.8, -0.03, -9.4], rotY: 0.9, scale: 1.1 },
  // Future Home front garden
  { pos: [6.4, -0.03, 9.6], rotY: 0.7, scale: 1.05 },
  { pos: [6.2, -0.03, 14.8], rotY: 1.9, scale: 1.0 },
  { pos: [7.2, -0.03, 16.5], rotY: 2.6, scale: 1.15 },
];

type GlbInstanceSpec = { pos: V3; rotY: number; scale: number };

const SARI_HOUSE_SPOTS: GlbInstanceSpec[] = [
  { pos: [-9.2, 0.08, -25.6], rotY: Math.PI / 2, scale: 1 },
  { pos: CITY.sariHouse.pos, rotY: CITY.sariHouse.rotY, scale: 1 },
  { pos: [-9.2, 0.08, 0.2], rotY: Math.PI / 2, scale: 1 },
  { pos: [-9.2, 0.08, 18.2], rotY: Math.PI / 2, scale: 1 },
  { pos: [9.2, 0.08, -25.6], rotY: -Math.PI / 2, scale: 1 },
  { pos: [9.2, 0.08, -16.8], rotY: -Math.PI / 2, scale: 1 },
  { pos: [8.4, 0.08, -9.2], rotY: -Math.PI / 2, scale: 0.85 },
  { pos: [8.4, 0.08, 3.6], rotY: -Math.PI / 2, scale: 0.85 },
  { pos: [4.5, 0.08, 29.5], rotY: Math.PI, scale: 1 },
  { pos: [-24.0, 0.08, -22.0], rotY: Math.PI / 2, scale: 1 },
  { pos: [25.0, 0.08, -18.0], rotY: -Math.PI / 2, scale: 1 },
];

const COTTAGE_SPOTS: GlbInstanceSpec[] = [
  { pos: [-10.6, 0.02, -34.0], rotY: Math.PI / 2, scale: 0.62 },
  { pos: [-10.6, 0.02, -8.8], rotY: Math.PI / 2, scale: 0.62 },
  { pos: [-10.6, 0.02, 9.2], rotY: Math.PI / 2, scale: 0.62 },
  { pos: [10.6, 0.02, -34.0], rotY: -Math.PI / 2, scale: 0.62 },
  { pos: [10.6, 0.02, 22.0], rotY: -Math.PI / 2, scale: 0.62 },
  { pos: [-4.5, 0.02, 29.5], rotY: Math.PI, scale: 0.62 },
  { pos: [-24.0, 0.02, -6.0], rotY: Math.PI / 2, scale: 0.65 },
  { pos: [25.0, 0.02, 8.0], rotY: -Math.PI / 2, scale: 0.65 },
];

const TREE_SPOTS: GlbInstanceSpec[] = [
  // Schoolyard trees (seen out classroom windows!)
  { pos: [-17.2, 0, -61.5], rotY: 0.4, scale: 0.72 },
  { pos: [-17.0, 0, -51.5], rotY: 1.8, scale: 0.78 },
  { pos: [-11.5, 0, -64.8], rotY: 2.5, scale: 0.75 },
  { pos: [9.5, 0, -58.0], rotY: 0.9, scale: 0.75 },
  { pos: [9.5, 0, -49.5], rotY: 2.2, scale: 0.78 },
  // School front lawns
  { pos: [-11.5, 0, -42.5], rotY: 0.7, scale: 0.76 },
  { pos: [9.5, 0, -42.5], rotY: 1.9, scale: 0.74 },
  // Ambatu's yard accent & behind-house skyline trees
  { pos: [12.8, 0, -9.2], rotY: 1.2, scale: 0.64 },
  { pos: [-14.5, 0, -21.5], rotY: 0.8, scale: 0.78 },
  { pos: [14.5, 0, -21.5], rotY: 1.9, scale: 0.78 },
  { pos: [-17.5, 0, -29.0], rotY: 0.5, scale: 0.85 },
  { pos: [-17.5, 0, -13.0], rotY: 2.1, scale: 0.88 },
  { pos: [-17.5, 0, 4.5], rotY: 1.1, scale: 0.86 },
  { pos: [-17.5, 0, 21.0], rotY: 2.8, scale: 0.84 },
  { pos: [17.5, 0, -29.0], rotY: 1.5, scale: 0.85 },
  { pos: [17.5, 0, 22.0], rotY: 0.3, scale: 0.84 },
  // Future Home sunny front yard accent & horizon treeline
  { pos: [5.8, 0, 18.2], rotY: 0.6, scale: 0.62 },
  { pos: [0.0, 0, 34.0], rotY: 1.1, scale: 0.92 },
  { pos: [0.0, 0, -69.5], rotY: 2.0, scale: 0.95 },
];

const splitByZ = (list: GlbInstanceSpec[]) => ({
  north: list.filter((s) => s.pos[2] < -22),
  mid: list.filter((s) => s.pos[2] >= -22 && s.pos[2] <= 5),
  south: list.filter((s) => s.pos[2] > 5),
});

const SARI_CHUNKS = splitByZ(SARI_HOUSE_SPOTS);
const COTTAGE_CHUNKS = splitByZ(COTTAGE_SPOTS);
const TREE_CHUNKS = splitByZ(TREE_SPOTS);

type GlbPart = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  localMatrix: THREE.Matrix4;
  castShadow: boolean;
  receiveShadow: boolean;
};

/** Dense lawn tufts scattered (seeded, identical on every shard) over the yards, away from roads, alleys and houses. */
const GRASS_SCATTER: GrassInstance[] = (() => {
  const blocked: [number, number, number, number][] = [];
  const addRect = (pos: V3, rotY: number, s: number, b: [number, number, number, number]) => {
    const c = Math.cos(rotY);
    const sn = Math.sin(rotY);
    const xs: number[] = [];
    const zs: number[] = [];
    for (const lx of [b[0], b[1]]) {
      for (const lz of [b[2], b[3]]) {
        xs.push(pos[0] + lx * s * c + lz * s * sn);
        zs.push(pos[2] - lx * s * sn + lz * s * c);
      }
    }
    blocked.push([Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1]);
  };
  SARI_HOUSE_SPOTS.forEach((h) => addRect(h.pos, h.rotY, h.scale ?? 1, [-3.7, 3.7, -3.2, 4.2]));
  COTTAGE_SPOTS.forEach((h) => addRect(h.pos, h.rotY, h.scale ?? 1, [-4.79, 4.79, -5.64, 5.65]));
  addRect(CITY.ambatuHouse.pos, CITY.ambatuHouse.rotY, 1, [-3.9, 3.9, -3.6, 5.28]);
  addRect(CITY.futureHome.pos, CITY.futureHome.rotY, 1, [-4.1, 4.1, -3.8, 5.0]);
  let a = 20260101;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: GrassInstance[] = [];
  for (let i = 0; i < 1400 && out.length < 420; i++) {
    const x = -27 + rnd() * 54;
    const z = -44 + rnd() * 75;
    if (Math.abs(x) < 5.0) continue; // street, sidewalks, fences
    if (x > 3.9 && x < 12.5 && z > -6.0 && z < -0.4) continue; // Gang Ambatu
    if (blocked.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3])) continue;
    out.push({ pos: [x, -0.03, z], rotY: rnd() * Math.PI * 2, scale: 0.9 + rnd() * 0.7 });
  }
  return out;
})();

/** Batched instanced renderer for repeated static or wind-swayed GLB assets. */
const InstancedGlb: React.FC<{
  path: string;
  instances: (GlbInstanceSpec | GrassInstance)[];
  tSec?: number;
  swayAmp?: number;
  forceNoCast?: boolean;
}> = ({ path, instances, tSec = 0, swayAmp = 0, forceNoCast = false }) => {
  const [parts, setParts] = useState<GlbPart[] | null>(null);
  const [handle] = useState(() => delayRender(`Load instanced ${path}`));
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);

  useEffect(() => {
    let alive = true;
    loadGlbOnce(staticFile(path))
      .then((group) => {
        if (!alive) return;
        group.updateMatrixWorld(true);
        const collected: GlbPart[] = [];
        group.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (!m.isMesh || !m.geometry) return;
          collected.push({
            geometry: m.geometry,
            material: m.material,
            localMatrix: m.matrixWorld.clone(),
            castShadow: !forceNoCast && m.castShadow,
            receiveShadow: m.receiveShadow,
          });
        });
        setParts(collected);
      })
      .catch((err) => console.error("Instanced GLB load failed:", path, err))
      .finally(() => continueRender(handle));
    return () => {
      alive = false;
    };
  }, [path, handle, forceNoCast]);

  useEffect(() => {
    if (!parts) return;
    const dummy = new THREE.Object3D();
    const worldM = new THREE.Matrix4();
    parts.forEach((part, pi) => {
      const inst = refs.current[pi];
      if (!inst) return;
      instances.forEach((s, i) => {
        const sw = swayAmp > 0 ? sway(tSec, s.pos[0], s.pos[2], (i % 3) * 1.1, swayAmp) : 0;
        dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
        dummy.rotation.set(0, s.rotY, sw);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        worldM.copy(dummy.matrix).multiply(part.localMatrix);
        inst.setMatrixAt(i, worldM);
      });
      inst.instanceMatrix.needsUpdate = true;
    });
  }, [parts, instances, swayAmp, tSec]);

  if (!parts) return null;
  return (
    <group>
      {parts.map((part, pi) => (
        <instancedMesh
          key={pi}
          ref={(el) => {
            refs.current[pi] = el;
          }}
          args={[part.geometry, part.material, instances.length]}
          castShadow={part.castShadow}
          receiveShadow={part.receiveShadow}
          // InstancedMesh culls with ONE bounding sphere computed before the instance matrices are set,
          // which made whole rows of houses/trees vanish and blink as the camera moved.
          frustumCulled={false}
        />
      ))}
    </group>
  );
};

/** Overhead power poles & sagging catenary wires along Main Street East sidewalk. */
const StreetUtilityPoles: React.FC = () => {
  const poleZs = [-41, -24, -7.5, 8.5, 24.5];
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

/** Classroom interior props & Sculta schoolyard mounted cleanly at CITY.school */
const SchoolDistrict: React.FC<{
  tSec: number;
  lightsOn: boolean;
  whiteboardMode: "normal" | "avg90" | "avg41" | "exambro";
  clockMinute: number;
  showCheatNoteOnDesk: boolean;
  alarmFlash: number;
  doorAngle: number;
}> = ({ tSec, lightsOn, whiteboardMode, clockMinute, showCheatNoteOnDesk, alarmFlash, doorAngle }) => {
  const mats = useMemo(
    () => ({
      oak: MATS.deskOak(),
      teak: MATS.teacherTeak(),
      metal: MATS.paintedMetal("#484c52", "desk_frame"),
      frame: MATS.paintedMetal("#888c92", "board_frame"),
      bookRed: MATS.fabric("#c2322b", "book_red", 0.12),
      bookBlue: MATS.fabric("#2759a8", "book_blue", 0.12),
      clockFace: MATS.paper(),
      clockHand: MATS.hair("#171717", "clock_hand"),
      sock: MATS.fabric("#eceae4", "sock", 0.26),
      cheatNote: getCheatNoteMaterial(),
      court: paverMaterial([6, 8]),
      brick: brickMaterial([3, 1]),
      plaster: plasterMaterial("#ded7c6", [2, 1]),
    }),
    [],
  );
  const whiteboardMat = useMemo(() => getWhiteboardMaterial(whiteboardMode), [whiteboardMode]);
  const flagWave = Math.sin(tSec * 4.5) * 0.08;

  return (
    <group position={CITY.school.pos} rotation={[0, CITY.school.rotY, 0]}>
      {/* Main Sculta Classroom & Veranda */}
      <GlbAsset path="models/city/rongawi_school.glb" position={[0, 0, 0]} />

      {/* Crisp whiteboard sitting neatly inside Sculta wb_frame (X[-1.35..1.35], Y[1.11..2.39], Z=-4.03) */}
      <mesh position={[0, 1.75, -4.02]} material={whiteboardMat} receiveShadow>
        <boxGeometry args={[2.54, 1.14, 0.025]} />
      </mesh>
      <mesh position={[0, 1.12, -3.99]} material={mats.frame} castShadow>
        <boxGeometry args={[2.62, 0.05, 0.09]} />
      </mesh>

      {/* Wall clock above whiteboard */}
      <group position={[0, 2.75, -4.07]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.frame} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.05, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]} material={mats.clockFace}>
          <cylinderGeometry args={[0.18, 0.18, 0.01, 24]} />
        </mesh>
        <mesh position={[0, 0.04, 0.036]} rotation={[0, 0, -((clockMinute / 60) * Math.PI * 2)]} material={mats.clockHand}>
          <boxGeometry args={[0.018, 0.12, 0.01]} />
        </mesh>
      </group>

      {/* Clear window glass panes inside left Sculta window frames (X = -3.50, Z = -2.4, 0, +2.4) */}
      {[-2.4, 0, 2.4].map((cz) => (
        <group key={cz} position={[-3.5, 1.7, cz]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.48, 1.48]} />
            <meshPhysicalMaterial
              color="#d8ecff"
              transparent
              opacity={0.09}
              roughness={0.05}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Hinged classroom corridor door inside right Sculta doorway (X = 3.50, Z = 1.69..2.71) */}
      <group position={[3.5, 0, 1.7]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0, 1.07, 0.5]} material={mats.oak} castShadow>
          <boxGeometry args={[0.07, 2.13, 0.99]} />
        </mesh>
        <mesh position={[-0.045, 1.0, 0.86]}>
          <boxGeometry args={[0.05, 0.14, 0.05]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Teacher's Desk & stacked books flush on desktop */}
      <group position={[-1.85, 0, -2.85]}>
        <mesh position={[0, 0.44, 0]} material={mats.teak} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.88, 0.82]} />
        </mesh>
        <mesh position={[-0.45, 0.93, 0.1]} material={mats.bookBlue} castShadow>
          <boxGeometry args={[0.28, 0.1, 0.36]} />
        </mesh>
        <mesh position={[-0.45, 1.025, 0.08]} rotation={[0, 0.12, 0]} material={mats.bookRed} castShadow>
          <boxGeometry args={[0.26, 0.09, 0.34]} />
        </mesh>
      </group>

      {/* 3x3 Student Desks & Chairs */}
      {DESK_POSITIONS.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 0.72, 0]} material={mats.oak} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.06, 0.62]} />
          </mesh>
          {[
            [-0.46, -0.25],
            [0.46, -0.25],
            [-0.46, 0.25],
            [0.46, 0.25],
          ].map(([lx, lz], k) => (
            <mesh key={k} position={[lx, 0.35, lz]} material={mats.metal} castShadow>
              <boxGeometry args={[0.06, 0.7, 0.06]} />
            </mesh>
          ))}
          <group position={[0, 0, 0.56]}>
            <mesh position={[0, 0.42, 0]} material={mats.oak} castShadow receiveShadow>
              <boxGeometry args={[0.52, 0.05, 0.46]} />
            </mesh>
            <mesh position={[0, 0.74, 0.2]} material={mats.oak} castShadow receiveShadow>
              <boxGeometry args={[0.52, 0.52, 0.05]} />
            </mesh>
            {[
              [-0.22, -0.18],
              [0.22, -0.18],
              [-0.22, 0.18],
              [0.22, 0.18],
            ].map(([cx, cz], k) => (
              <mesh key={k} position={[cx, 0.21, cz]} material={mats.metal} castShadow>
                <boxGeometry args={[0.045, 0.42, 0.045]} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {showCheatNoteOnDesk && (
        <group position={[-1.48, 0.76, -1.2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0.22]} material={mats.cheatNote} castShadow>
            <boxGeometry args={[0.24, 0.18, 0.012]} />
          </mesh>
          <mesh position={[-0.24, 0.03, 0.05]} rotation={[0, 0.4, 0]} material={mats.sock} castShadow>
            <boxGeometry args={[0.14, 0.06, 0.28]} />
          </mesh>
        </group>
      )}

      {/* Classroom ceiling illumination (single efficient light + optional alarm pulse) */}
      {lightsOn && (
        <>
          <pointLight position={[0, 2.8, -0.3]} color="#fff5e0" intensity={3.8} distance={15} decay={1.5} />
          {alarmFlash > 0.1 && (
            <pointLight position={[-1.5, 1.15, -1.1]} color="#ff2626" intensity={alarmFlash * 2.2} distance={5} />
          )}
        </>
      )}

      {/* Schoolyard outside the left windows (X: -16.5..-4.2, Z: -6.5..11.0 relative = world -64.5..-47.0) */}
      <mesh position={[-10.4, -0.01, 2.2]} material={mats.court} receiveShadow>
        <boxGeometry args={[12.2, 0.04, 17.5]} />
      </mesh>
      {/* Court perimeter lines */}
      <mesh position={[-10.4, 0.015, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.5, 28]} />
        <meshBasicMaterial color="#ebe6d8" />
      </mesh>
      {/* Basketball hoop at far west edge of court (clearly visible through classroom windows!) */}
      <group position={[-15.4, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.65, -0.2]} material={mats.frame} castShadow>
          <boxGeometry args={[0.16, 3.3, 0.16]} />
        </mesh>
        <mesh position={[0, 3.05, 0.12]} material={mats.frame} castShadow>
          <boxGeometry args={[0.12, 0.12, 0.6]} />
        </mesh>
        <mesh position={[0, 3.15, 0.45]}>
          <boxGeometry args={[1.25, 0.88, 0.06]} />
          <meshStandardMaterial color="#f5f3ec" roughness={0.6} />
        </mesh>
        <mesh position={[0, 3.15, 0.49]}>
          <boxGeometry args={[0.52, 0.4, 0.02]} />
          <meshStandardMaterial color="#c9362b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.86, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.025, 8, 20]} />
          <meshStandardMaterial color="#d94f26" roughness={0.45} />
        </mesh>
      </group>

      {/* Flagpole with Merah-Putih Indonesian flag on schoolyard */}
      <group position={[-8.2, 0, 4.8]}>
        <mesh position={[0, 0.2, 0]} material={mats.brick} castShadow>
          <boxGeometry args={[0.9, 0.4, 0.9]} />
        </mesh>
        <mesh position={[0, 3.1, 0]} material={mats.frame} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 5.8, 10]} />
        </mesh>
        <group position={[0.58, 5.55, 0]} rotation={[0, flagWave, 0]}>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[1.1, 0.36, 0.02]} />
            <meshStandardMaterial color="#cf2323" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[1.1, 0.36, 0.02]} />
            <meshStandardMaterial color="#f4f3ee" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Front School Fence with Wide Gate opening onto Main Street (world Z = -46 -> local Z = +12) */}
      <group position={[0, 0, 11.8]}>
        <mesh position={[-9.5, 0.72, 0]} material={mats.plaster} castShadow receiveShadow>
          <boxGeometry args={[13.0, 1.44, 0.22]} />
        </mesh>
        <mesh position={[8.6, 0.72, 0]} material={mats.plaster} castShadow receiveShadow>
          <boxGeometry args={[11.2, 1.44, 0.22]} />
        </mesh>
        <mesh position={[-2.95, 0.95, 0]} material={mats.brick} castShadow>
          <boxGeometry args={[0.45, 1.9, 0.45]} />
        </mesh>
        <mesh position={[2.95, 0.95, 0]} material={mats.brick} castShadow>
          <boxGeometry args={[0.45, 1.9, 0.45]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Persistent unified 3D city "Kota Rongawi".
 * Every building, road, sidewalk, utility pole, fence, tree, grass tuft, and car
 * resides at permanent non-intersecting world coordinates.
 */
export const RongawiCity: React.FC<RongawiCityProps> = ({
  tSec,
  activeZone = "street",
  traffic = true,
  whiteboardMode = "normal",
  clockMinute = 14,
  showCheatNoteOnDesk = false,
  alarmFlash = 0,
  schoolDoorAngle = 0,
  ambatuDoorAngle = 0,
  ambatuFlicker = 0.2,
  ambatuSilhouettes = false,
  ambatuStairFlicker = 0.2,
  ambatuNightMode = false,
  sariGlow = 0.25,
  sariSilhouettes = false,
  windowSilhouettes = false,
  futureDoorAngle = 0,
}) => {
  const mats = useMemo(
    () => ({
      road: asphaltMaterial([1, 15]),
      pave: paverMaterial([2, 26]),
      alleyPave: paverMaterial([3, 2]),
      doorOak: MATS.deskOak(),
      plasterWall: plasterMaterial("#cfc9bd", [3, 1]),
      brickCap: brickMaterial([2, 1]),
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
      c.repeat.set(120, 120); // ~1.5 m per tile so the tile grid is not visible from far away
      c.needsUpdate = true;
      return c;
    };
    m.map = tile(m.map);
    m.bumpMap = tile(m.bumpMap);
    m.bumpScale = 0.05;
    // Sun is low (elev ~16 deg) so flat ground only gets ~27% of its light and read near-black: add self-glow from the texture itself.
    m.color.setRGB(1.5, 1.55, 1.3);
    m.emissiveMap = m.map;
    m.emissive.setRGB(1, 1, 1);
    m.emissiveIntensity = 0.3;
    m.needsUpdate = true;
    return m;
  }, []);

  // Cars strictly inside Main Street asphalt lanes (X = +-1.45, Y = 0.02); car front faces -Z in model space
  const span = 66;
  const wrapZ = (z0: number, v: number) => {
    const raw = (z0 + tSec * v) % span;
    return raw < -44 ? raw + span : raw > 22 ? raw - span : raw;
  };
  const cars = [
    { path: "models/rongawi/car1.glb", x: 1.45, z: wrapZ(-25, 3.6), rotY: Math.PI },
    { path: "models/rongawi/car2.glb", x: 1.45, z: wrapZ(-48, 3.6), rotY: Math.PI },
    { path: "models/rongawi/car3.glb", x: -1.45, z: wrapZ(-12, -3.4), rotY: 0 },
    { path: "models/rongawi/car4.glb", x: -1.45, z: wrapZ(-36, -3.4), rotY: 0 },
  ];

  return (
    <group>
      {/* Continuous city soil/grass base (Y = -0.04 so every floor & pavement clears terrain without Z-fighting) */}
      <mesh position={[0, -0.04, -22]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <primitive object={grassGround} attach="material" />
      </mesh>

      {/* Main Street Asphalt & Sidewalks (Z: -46.2 .. +26.0 joining School Gate cleanly) */}
      <mesh position={[0, 0.0, -10.1]} material={mats.road} receiveShadow>
        <boxGeometry args={[5.5, 0.04, 72.2]} />
      </mesh>
      <mesh position={[-3.5, 0.06, -10.1]} material={mats.pave} receiveShadow>
        <boxGeometry args={[1.5, 0.12, 72.2]} />
      </mesh>
      <mesh position={[3.5, 0.06, -10.1]} material={mats.pave} receiveShadow>
        <boxGeometry args={[1.5, 0.12, 72.2]} />
      </mesh>
      {/* Paved School Entrance Apron inside gate (Z: -53.5..-46.2) */}
      <mesh position={[0, 0.0, -49.85]} material={mats.pave} receiveShadow>
        <boxGeometry args={[7.2, 0.04, 7.3]} />
      </mesh>

      {/* Road center dashes & pedestrian zebra crossings */}
      {Array.from({ length: 19 }, (_, i) => -43 + i * 3.6).map((z) => (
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

      {/* Streetlamps & Overhead Utility Poles */}
      {[-40, -26, -12, 2, 16].map((z) => (
        <React.Fragment key={z}>
          <LampPost pos={[-4.1, 0, z]} arm={1} />
          <LampPost pos={[4.1, 0, z + 3]} arm={-1} />
        </React.Fragment>
      ))}
      <StreetUtilityPoles />

      {/* Continuous Masonry Neighborhood Fences along |X| = 4.35 joining School Front Fence (Z = -46.2) */}
      <YardBoundarySpan x={-4.35} z0={-46.2} z1={-19.65} />
      <YardBoundarySpan x={-4.35} z0={-15.35} z1={24.5} />
      <YardBoundarySpan x={4.35} z0={-46.2} z1={-5.4} />
      <YardBoundarySpan x={4.35} z0={-1.0} z1={10.1} />
      <YardBoundarySpan x={4.35} z0={12.3} z1={24.5} />

      {/* Sari's Gate at X = -4.35, Z = -17.5 + walkway onto Sari's porch */}
      <RongawiGate position={CITY.sariGatePos} rotationY={Math.PI / 2} />
      <mesh position={[-4.85, 0.04, -17.5]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[1.4, 0.08, 1.8]} />
      </mesh>

      {/* School District at Z = -58 */}
      <SchoolDistrict
        tSec={tSec}
        lightsOn={activeZone === "school"}
        whiteboardMode={whiteboardMode}
        clockMinute={clockMinute}
        showCheatNoteOnDesk={showCheatNoteOnDesk}
        alarmFlash={alarmFlash}
        doorAngle={schoolDoorAngle}
      />

      {/* District-chunked instanced neighborhood houses (auto frustum-culled by Three.js) */}
      <InstancedGlb path="models/city/sari_house_unified.glb" instances={SARI_CHUNKS.north} />
      <InstancedGlb path="models/city/sari_house_unified.glb" instances={SARI_CHUNKS.mid} />
      <InstancedGlb path="models/city/sari_house_unified.glb" instances={SARI_CHUNKS.south} />
      <InstancedGlb path="models/rongawi/cottage.glb" instances={COTTAGE_CHUNKS.north} />
      <InstancedGlb path="models/rongawi/cottage.glb" instances={COTTAGE_CHUNKS.mid} />
      <InstancedGlb path="models/rongawi/cottage.glb" instances={COTTAGE_CHUNKS.south} />

      {/* Sari's Front Window + Tense Parent Silhouettes (World [-6.30, 1.655, -18.60]) */}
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

      {/* Other Neighborhood Glowing Windows & Family Silhouettes (Adegan 20) */}
      {windowSilhouettes && (
        <>
          <HouseWindowSilhouettes position={[-6.3, 1.655, -26.7]} rotationY={Math.PI / 2} glow={0.78} tSec={tSec} width={1.28} height={1.04} />
          <HouseWindowSilhouettes position={[6.3, 1.655, -15.7]} rotationY={-Math.PI / 2} glow={0.74} tSec={tSec} moving width={1.28} height={1.04} />
          <HouseWindowSilhouettes position={[-6.3, 1.655, -0.9]} rotationY={Math.PI / 2} glow={0.72} tSec={tSec} width={1.28} height={1.04} />
          <HouseWindowSilhouettes position={[6.5, 1.655, 4.7]} rotationY={-Math.PI / 2} glow={0.76} tSec={tSec} moving width={1.28} height={1.04} />
        </>
      )}

      {/* Gang Ambatu Pedestrian Alleyway (X: 4.25..11.8, Z: -5.2..-1.2) leading straight to Ambatu's House */}
      <mesh position={[8.0, 0.02, -3.2]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[7.8, 0.08, 4.0]} />
      </mesh>
      <mesh position={[8.3, 0.45, -5.35]} material={mats.plasterWall} castShadow receiveShadow>
        <boxGeometry args={[8.0, 0.9, 0.16]} />
      </mesh>
      <mesh position={[8.3, 0.93, -5.35]} material={mats.brickCap}>
        <boxGeometry args={[8.04, 0.06, 0.2]} />
      </mesh>
      <mesh position={[8.3, 0.45, -1.05]} material={mats.plasterWall} castShadow receiveShadow>
        <boxGeometry args={[8.0, 0.9, 0.16]} />
      </mesh>
      <mesh position={[8.3, 0.93, -1.05]} material={mats.brickCap}>
        <boxGeometry args={[8.04, 0.06, 0.2]} />
      </mesh>

      {/* AMBATU'S 2-STORY LOTENG HOUSE (Permanent Anchor at CITY.ambatuHouse = [16.5, 0.12, -3.2]) */}
      <group position={CITY.ambatuHouse.pos} rotation={[0, CITY.ambatuHouse.rotY, 0]}>
        <GlbAsset path="models/city/ambatu_house_unified.glb" position={[0, 0, 0]} />

        {/* Hinged Oak Front Door inside Sculta door_frame (local X: -2.28..-1.30, Z = 3.40) */}
        <group position={[-2.28, 0, 3.4]} rotation={[0, ambatuDoorAngle, 0]}>
          <mesh position={[0.48, 1.06, 0]} material={mats.doorOak} castShadow receiveShadow>
            <boxGeometry args={[0.96, 2.12, 0.08]} />
          </mesh>
          <mesh position={[0.48, 1.48, 0.045]}>
            <boxGeometry args={[0.64, 0.68, 0.02]} />
            <meshStandardMaterial color="#4e3422" roughness={0.82} />
          </mesh>
          <mesh position={[0.48, 0.62, 0.045]}>
            <boxGeometry args={[0.64, 0.68, 0.02]} />
            <meshStandardMaterial color="#4e3422" roughness={0.82} />
          </mesh>
          <mesh position={[0.84, 1.0, 0.06]} castShadow>
            <boxGeometry args={[0.06, 0.14, 0.06]} />
            <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0.84, 1.0, -0.06]} castShadow>
            <boxGeometry args={[0.06, 0.14, 0.06]} />
            <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>

        {/* Front Window + Animated Parent Silhouettes fitted flush in X[0.58..1.82], Y[1.05..2.10], Z=3.40 */}
        <HouseWindowSilhouettes
          position={[1.2, 1.575, 3.4]}
          rotationY={0}
          glow={0.45 + ambatuFlicker * 0.9}
          tSec={tSec}
          moving={ambatuSilhouettes}
          width={1.24}
          height={1.04}
        />

        {/* Upper 2nd-floor Loteng Attic Window (local X[-0.48..0.48], Y[3.45..4.27], Z=2.50) */}
        <group position={[0, 3.86, 2.5]}>
          <mesh>
            <boxGeometry args={[0.98, 0.84, 0.08]} />
            <meshStandardMaterial color="#3b281c" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[0.84, 0.7]} />
            <meshStandardMaterial color="#d4a76a" emissive="#ffb74d" emissiveIntensity={0.28} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.052]}>
            <boxGeometry args={[0.86, 0.05, 0.03]} />
            <meshStandardMaterial color="#3b281c" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.052]}>
            <boxGeometry args={[0.05, 0.72, 0.03]} />
            <meshStandardMaterial color="#3b281c" roughness={0.85} />
          </mesh>
        </group>

        {/* Stairwell side window midnight glazing so night stairs never show bright daytime horizon */}
        {ambatuNightMode && (
          <mesh position={[-3.48, 1.55, -0.2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.15, 1.04]} />
            <meshStandardMaterial color="#0b1528" emissive="#1b3158" emissiveIntensity={0.4} roughness={0.25} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Sandals placed inside entryway */}
        <mesh position={[-1.4, 0.25, 2.55]} castShadow>
          <boxGeometry args={[0.14, 0.05, 0.26]} />
          <meshStandardMaterial color="#3e5c76" roughness={0.85} />
        </mesh>
        <mesh position={[-1.22, 0.25, 2.57]} castShadow>
          <boxGeometry args={[0.14, 0.05, 0.26]} />
          <meshStandardMaterial color="#3e5c76" roughness={0.85} />
        </mesh>

        {/* Dining plate, rice, fried egg, glass & pendant lamp centered over tbl_top ([1.40, 0.79, 0.90]) */}
        <group position={[1.4, 0, 0.9]}>
          <mesh position={[0, 0.805, 0]} castShadow>
            <boxGeometry args={[0.28, 0.025, 0.28]} />
            <meshStandardMaterial color="#f5f5f5" roughness={0.25} />
          </mesh>
          <mesh position={[-0.04, 0.835, 0]}>
            <boxGeometry args={[0.12, 0.045, 0.12]} />
            <meshStandardMaterial color="#fffdf5" roughness={0.65} />
          </mesh>
          <mesh position={[0.06, 0.83, 0.02]}>
            <boxGeometry args={[0.09, 0.02, 0.09]} />
            <meshStandardMaterial color="#fbc02d" roughness={0.45} />
          </mesh>
          <mesh position={[0.26, 0.86, -0.02]}>
            <boxGeometry args={[0.08, 0.14, 0.08]} />
            <meshStandardMaterial color="#b3e5fc" transparent opacity={0.65} roughness={0.15} />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <boxGeometry args={[0.03, 0.8, 0.03]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, 1.92, 0]}>
            <boxGeometry args={[0.36, 0.14, 0.36]} />
            <meshStandardMaterial
              color="#e6c88a"
              emissive="#ffb74d"
              emissiveIntensity={ambatuNightMode ? 0.18 : 0.75}
              roughness={0.4}
            />
          </mesh>
          <ContactShadow radius={0.9} opacity={0.3} pos={[0, 0.01, 0]} />
        </group>

        {/* Efficient zone-scoped lighting for Ambatu's house (max 2 active point lights) */}
        {activeZone === "ambatu" && !ambatuNightMode && (
          <pointLight
            position={[-0.6, 2.0, 2.8]}
            color={ambatuStairFlicker > 0.35 ? "#ff8a65" : "#ffd08a"}
            intensity={2.4 + ambatuStairFlicker * 1.4}
            distance={10}
            decay={1.5}
          />
        )}
        {activeZone === "ambatu" && ambatuNightMode && (
          <>
            <pointLight
              position={[0.1, 1.35, -0.8]}
              color={ambatuStairFlicker > 0.35 ? "#ff7043" : "#ffca80"}
              intensity={4.2 + ambatuStairFlicker * 3.2}
              distance={9}
              decay={1.6}
            />
            <pointLight position={[-1.7, 2.2, 0.4]} color="#88a8dc" intensity={3.4} distance={8} decay={1.5} />
            <pointLight position={[-1.0, 1.5, 1.4]} color="#a9c0ea" intensity={3.0} distance={8} decay={1.4} />
          </>
        )}
        <DustMotes tSec={tSec} center={[0, 1.4, 0.5]} spread={[4.5, 2.0, 4.5]} count={16} opacity={ambatuNightMode ? 0.22 : 0.28} />
      </group>

      {/* FUTURE HOME PLOT (Permanent Anchor at CITY.futureHome = [11.5, 0.08, 13.0]) */}
      <mesh position={[6.0, 0.03, 11.2]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[3.6, 0.06, 2.0]} />
      </mesh>
      <group position={CITY.futureHome.pos} rotation={[0, CITY.futureHome.rotY, 0]}>
        <GlbAsset path="models/city/future_home_unified.glb" position={[0, 0, 0]} />
        {/* Hinged Light-Oak Front Door inside X[-2.33..-1.27], Z=3.50 */}
        <group position={[-2.29, 0, 3.5]} rotation={[0, futureDoorAngle, 0]}>
          <mesh position={[0.49, 1.08, 0]} material={mats.doorOak} castShadow>
            <boxGeometry args={[0.98, 2.15, 0.08]} />
          </mesh>
          <mesh position={[0.86, 1.02, -0.05]}>
            <boxGeometry args={[0.06, 0.14, 0.06]} />
            <meshStandardMaterial color="#f5c542" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
        {activeZone === "future" && (
          <pointLight position={[-0.8, 2.3, 1.1]} color="#ffe8ba" intensity={4.0} distance={10} decay={1.8} />
        )}
        <VolumetricLightShaft
          position={[-1.85, 1.35, 2.45]}
          rotation={[0.22, 0.32, 0]}
          size={[0.9, 2.4]}
          color="#ffe1a8"
          opacity={0.1}
          tSec={tSec}
        />
        <DustMotes tSec={tSec} center={[-1.2, 1.4, 1.6]} spread={[3.2, 2.2, 3.2]} count={28} color="#fff0cc" opacity={0.5} />
      </group>

      {/* District-chunked instanced Treepack1 Trees & 3D Grass Tufts */}
      <InstancedGlb path="models/city/tree3.glb" instances={TREE_CHUNKS.north} tSec={tSec} swayAmp={0.02} forceNoCast />
      <InstancedGlb path="models/city/tree3.glb" instances={TREE_CHUNKS.mid} tSec={tSec} swayAmp={0.02} forceNoCast />
      <InstancedGlb path="models/city/tree3.glb" instances={TREE_CHUNKS.south} tSec={tSec} swayAmp={0.02} forceNoCast />
      <InstancedGlb path="models/city/grass_patch.glb" instances={[...GRASS_SPOTS, ...GRASS_SCATTER]} forceNoCast />

      {/* Upright Textured Traffic on Main Street Lanes Only */}
      {traffic &&
        cars.map((c, idx) => (
          <GlbAsset key={idx} path={c.path} position={[c.x, 0.02, c.z]} rotation={[0, c.rotY, 0]} />
        ))}

      <FallingLeaves t={tSec} box={{ x: [-8, 8], y: [0.5, 4.8], z: [-36, 16] }} count={22} />
    </group>
  );
};
