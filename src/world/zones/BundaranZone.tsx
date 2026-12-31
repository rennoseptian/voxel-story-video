import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { asphaltMaterial, brickMaterial, paverMaterial, plasterMaterial } from "../../engine/materials/textures";
import { LampPost } from "../../engine/scenes/StreetKit";
import { StreetNameSign } from "../IndonesianProps";
import { ProceduralFlowers, ProceduralGrass } from "../ProceduralCityModels";
import { CITY, FlowerEntry, InstanceSpec, V3 } from "../cityData";

export const BUNDARAN_INNER_R = 5.5;
export const BUNDARAN_OUTER_R = 11.5;
export const BUNDARAN_SIDEWALK_R = 13.0;
const ROAD_HALF_W = 2.75; // matches Main Street (5.5m wide)
const SW_OUTER_W = 4.25; // matches Main Street sidewalk outer edge (1.5m sidewalk each side)
const NORTH_END = 19.0; // local -Z edge -> world Z = 45 - 19 = 26.0 (joins Main Street cleanly!)
const SOUTH_END = 15.0; // local +Z stub -> world Z = 60.0 (joins RoadNetworkZone Jl. Rongawi Selatan)
const WEST_END = 15.0; // local -X stub -> world X = -15.0 (joins RoadNetworkZone Jl. Rongawi Barat)
const EAST_END = 15.0; // local +X stub -> world X = +15.0 (joins RoadNetworkZone Jl. Rongawi Timur)

const C_ARM = Math.sqrt(BUNDARAN_OUTER_R * BUNDARAN_OUTER_R - ROAD_HALF_W * ROAD_HALF_W); // ~11.166
const C_SW_IN = Math.sqrt(BUNDARAN_SIDEWALK_R * BUNDARAN_SIDEWALK_R - ROAD_HALF_W * ROAD_HALF_W); // ~12.706
const C_SW_OUT = Math.sqrt(BUNDARAN_SIDEWALK_R * BUNDARAN_SIDEWALK_R - SW_OUTER_W * SW_OUTER_W); // ~12.286
const THETA_ARM = Math.asin(ROAD_HALF_W / BUNDARAN_OUTER_R);
const THETA_SW_OUT = Math.asin(SW_OUTER_W / BUNDARAN_SIDEWALK_R);

/**
 * Builds one seamless ExtrudeGeometry for the roundabout ring + all 4 asphalt arms.
 * Drawn in (sx = x, sy = -z) CCW so rotating [-PI/2, 0, 0] produces top at Y = +0.020 with zero seams/z-fighting.
 */
function buildAsphaltGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(EAST_END, -ROAD_HALF_W);
  s.lineTo(EAST_END, ROAD_HALF_W);
  s.lineTo(C_ARM, ROAD_HALF_W);
  s.absarc(0, 0, BUNDARAN_OUTER_R, THETA_ARM, Math.PI / 2 - THETA_ARM, false);
  s.lineTo(ROAD_HALF_W, NORTH_END);
  s.lineTo(-ROAD_HALF_W, NORTH_END);
  s.lineTo(-ROAD_HALF_W, C_ARM);
  s.absarc(0, 0, BUNDARAN_OUTER_R, Math.PI / 2 + THETA_ARM, Math.PI - THETA_ARM, false);
  s.lineTo(-WEST_END, ROAD_HALF_W);
  s.lineTo(-WEST_END, -ROAD_HALF_W);
  s.lineTo(-C_ARM, -ROAD_HALF_W);
  s.absarc(0, 0, BUNDARAN_OUTER_R, Math.PI + THETA_ARM, (3 * Math.PI) / 2 - THETA_ARM, false);
  s.lineTo(-ROAD_HALF_W, -SOUTH_END);
  s.lineTo(ROAD_HALF_W, -SOUTH_END);
  s.lineTo(ROAD_HALF_W, -C_ARM);
  s.absarc(0, 0, BUNDARAN_OUTER_R, (3 * Math.PI) / 2 + THETA_ARM, Math.PI * 2 - THETA_ARM, false);
  s.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, BUNDARAN_INNER_R, 0, Math.PI * 2, true);
  s.holes.push(hole);

  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 32 });
}

/** One exact quadrant sidewalk curb (x > 0, sy > 0) joining branch sidewalks cleanly at C_SW_IN. */
function buildSidewalkQuadrantGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(C_ARM, ROAD_HALF_W);
  s.absarc(0, 0, BUNDARAN_OUTER_R, THETA_ARM, Math.PI / 2 - THETA_ARM, false);
  s.lineTo(ROAD_HALF_W, C_SW_IN);
  s.lineTo(SW_OUTER_W, C_SW_IN);
  s.lineTo(SW_OUTER_W, C_SW_OUT);
  s.absarc(0, 0, BUNDARAN_SIDEWALK_R, Math.PI / 2 - THETA_SW_OUT, THETA_SW_OUT, true);
  s.lineTo(C_SW_IN, SW_OUTER_W);
  s.lineTo(C_SW_IN, ROAD_HALF_W);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 24 });
}

/** Alternating black & cream painted concrete curb blocks around the roundabout island (classic Indonesian kanstin). */
const IslandCurbBlocks: React.FC = () => {
  const count = 32;
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1.12, 0.2, 0.26), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0 }), []);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const cream = new THREE.Color("#e8e2d5");
    const dark = new THREE.Color("#2b2e33");
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = BUNDARAN_INNER_R - 0.12;
      dummy.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r);
      dummy.rotation.set(0, -a + Math.PI / 2, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, i % 2 === 0 ? cream : dark);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  return <instancedMesh ref={ref} args={[geo, mat, count]} receiveShadow castShadow />;
};

/** Iconic low-poly monument ("Tugu Rongawi") standing in the center of the roundabout island. */
const TuguRongawi: React.FC<{ lit: boolean; disableLights?: boolean }> = ({ lit, disableLights = false }) => {
  const stoneMat = useMemo(() => plasterMaterial("#d9d3c7", [2, 1]), []);
  const brickMat = useMemo(() => brickMaterial([2, 1]), []);
  const metalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#343a40", roughness: 0.55, metalness: 0.5 }), []);
  const shrubRef = useRef<THREE.InstancedMesh>(null);
  const shrubGeo = useMemo(() => new THREE.DodecahedronGeometry(0.32, 0), []);
  const shrubMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92, flatShading: true }), []);

  useEffect(() => {
    const mesh = shrubRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const green = new THREE.Color("#3f7039");
    const pink = new THREE.Color("#c76c7d");
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      dummy.position.set(Math.cos(a) * 1.48, 0.42, Math.sin(a) * 1.48);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, i % 2 === 0 ? green : pink);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  return (
    <group position={[0, 0.16, 0]}>
      {/* Raised circular flower bed planter ring */}
      <mesh position={[0, 0.14, 0]} material={brickMat} castShadow receiveShadow>
        <cylinderGeometry args={[2.15, 2.25, 0.28, 12]} />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[1.9, 1.9, 0.08, 12]} />
        <meshStandardMaterial color="#4f7a44" roughness={0.95} />
      </mesh>
      {/* Accent shrubs around planter (instanced -> 1 draw call) */}
      <instancedMesh ref={shrubRef} args={[shrubGeo, shrubMat, 8]} castShadow />
      {/* Stepped pedestal */}
      <mesh position={[0, 0.42, 0]} material={stoneMat} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.44, 1.65]} />
      </mesh>
      <mesh position={[0, 0.72, 0]} material={brickMat} castShadow receiveShadow>
        <boxGeometry args={[1.22, 0.18, 1.22]} />
      </mesh>
      {/* Main tapered obelisk pillar */}
      <mesh position={[0, 2.15, 0]} material={stoneMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.46, 2.68, 4]} />
      </mesh>
      {/* Decorative collar ring & lantern beacon */}
      <mesh position={[0, 3.55, 0]} material={metalMat} castShadow>
        <boxGeometry args={[0.68, 0.12, 0.68]} />
      </mesh>
      <mesh position={[0, 3.92, 0]}>
        <octahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial
          color={lit ? "#ffe7ad" : "#f2e2b6"}
          emissive={lit ? "#ffca6e" : "#b8965a"}
          emissiveIntensity={lit ? 2.2 : 0.25}
          roughness={0.25}
          toneMapped={!lit}
        />
      </mesh>
      <mesh position={[0, 4.38, 0]} material={metalMat} castShadow>
        <coneGeometry args={[0.16, 0.42, 4]} />
      </mesh>
      {/* Single real warm light for the whole roundabout monument (low GPU cost) */}
      {lit && !disableLights && <pointLight position={[0, 4.1, 0]} color="#ffd28a" intensity={16} distance={26} decay={1.4} />}
    </group>
  );
};

/** Instanced park bollard lights around the island rim (12 meshes -> 3 draw calls). */
const IslandBollards: React.FC<{ lit: boolean }> = ({ lit }) => {
  const postRef = useRef<THREE.InstancedMesh>(null);
  const lampRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const angles = useMemo(() => [0.4, Math.PI / 2 + 0.4, Math.PI + 0.4, (3 * Math.PI) / 2 + 0.4], []);

  const postGeo = useMemo(() => new THREE.CylinderGeometry(0.07, 0.085, 0.84, 8), []);
  const lampGeo = useMemo(() => new THREE.CylinderGeometry(0.085, 0.085, 0.16, 8), []);
  const capGeo = useMemo(() => new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8), []);
  const postMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#343a40", roughness: 0.6, metalness: 0.45 }), []);
  const capMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#272b30", roughness: 0.6, metalness: 0.5 }), []);
  // Keep material identity stable so R3F never recreates lampRef with identity matrices at [0,0,0].
  const lampMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#d8d6ce", roughness: 0.35 }),
    [],
  );
  useEffect(() => {
    lampMat.color.set(lit ? "#fff1c7" : "#d8d6ce");
    lampMat.emissive.set(lit ? "#ffcb72" : "#000000");
    lampMat.emissiveIntensity = lit ? 1.8 : 0;
    const nextToneMapped = !lit;
    if (lampMat.toneMapped !== nextToneMapped) {
      lampMat.toneMapped = nextToneMapped;
      lampMat.needsUpdate = true;
    }
  }, [lampMat, lit]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    angles.forEach((a, i) => {
      const bx = Math.cos(a) * 4.75;
      const bz = Math.sin(a) * 4.75;
      dummy.position.set(bx, 0.16 + 0.42, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      postRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, 0.16 + 0.9, bz);
      dummy.updateMatrix();
      lampRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, 0.16 + 1.01, bz);
      dummy.updateMatrix();
      capRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (postRef.current) postRef.current.instanceMatrix.needsUpdate = true;
    if (lampRef.current) lampRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;
  }, [angles]);

  return (
    <group>
      <instancedMesh ref={postRef} args={[postGeo, postMat, angles.length]} castShadow />
      <instancedMesh ref={lampRef} args={[lampGeo, lampMat, angles.length]} />
      <instancedMesh ref={capRef} args={[capGeo, capMat, angles.length]} />
    </group>
  );
};

/** Instanced roundabout lane dashes & 4 approach zebra crossings (41 meshes -> 1 draw call). */
const BundaranMarkings: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e4e0d6", roughness: 0.82 }), []);

  const items = useMemo(() => {
    const out: { pos: V3; rotY: number; scale: V3 }[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      out.push({ pos: [Math.cos(a) * 8.5, 0.025, Math.sin(a) * 8.5], rotY: -a, scale: [0.12, 0.01, 1.45] });
    }
    out.push({ pos: [0, 0.025, -16.0], rotY: 0, scale: [0.12, 0.01, 1.65] });
    const xs = [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0];
    for (const z of [-13.8, 13.8]) {
      for (const x of xs) out.push({ pos: [x, 0.025, z], rotY: 0, scale: [0.45, 0.01, 2.1] });
    }
    for (const px of [-13.8, 13.8]) {
      for (const x of xs) out.push({ pos: [px, 0.025, -x], rotY: Math.PI / 2, scale: [0.45, 0.01, 2.1] });
    }
    return out;
  }, []);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    items.forEach((it, i) => {
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      dummy.rotation.set(0, it.rotY, 0);
      dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [items]);

  return <instancedMesh ref={ref} args={[unitBox, mat, items.length]} frustumCulled={false} />;
};

export const BundaranZone: React.FC<{
  nightMode: boolean;
  duskMode: boolean;
  disableLights?: boolean;
}> = ({ nightMode, duskMode, disableLights = false }) => {
  const [bx, , bz] = CITY.bundaran.pos;
  const beaconLit = nightMode || duskMode;

  const asphaltGeo = useMemo(() => buildAsphaltGeo(), []);
  const swQuadGeo = useMemo(() => buildSidewalkQuadrantGeo(), []);

  const mats = useMemo(
    () => ({
      asphaltWorld: asphaltMaterial([0.2, 0.2]),
      paveWorld: paverMaterial([0.45, 0.45]),
      paveNS: paverMaterial([2, 3]),
      paveEW: paverMaterial([10, 2]),
      paveSouth: paverMaterial([2, 7]),
      islandGrass: new THREE.MeshStandardMaterial({ color: "#4f7a44", roughness: 0.96, metalness: 0 }),
    }),
    [],
  );

  // Lush meadow grass tufts & wildflowers decorating the roundabout center island
  const { islandTufts, islandFlowers } = useMemo(() => {
    const tufts: InstanceSpec[] = [];
    for (let i = 0; i < 54; i++) {
      const a = (i / 54) * Math.PI * 2 + (i % 3) * 0.11;
      const r = 2.45 + ((i * 7) % 11) * 0.24;
      tufts.push({ pos: [Math.cos(a) * r, 0.15, Math.sin(a) * r], rotY: a * 1.9, scale: 0.8 + (i % 4) * 0.16 });
    }
    const flowers: FlowerEntry[] = [];
    const vs: ("white" | "pink" | "yellow")[] = ["white", "pink", "yellow"];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + 0.18;
      const r = 2.55 + ((i * 5) % 9) * 0.26;
      flowers.push({
        pos: [Math.cos(a) * r, 0.15, Math.sin(a) * r],
        rotY: a * 2.3,
        scale: 0.68 + (i % 3) * 0.16,
        variant: vs[i % 3],
      });
    }
    return { islandTufts: tufts, islandFlowers: flowers };
  }, []);

  // Straight branch sidewalk segments starting cleanly at C_SW_IN (~12.706)
  const northSwLen = NORTH_END - C_SW_IN; // 6.294
  const southSwLen = SOUTH_END - C_SW_IN; // 18.294
  const ewSwLen = WEST_END - C_SW_IN; // 29.294

  return (
    <group position={[bx, 0, bz]}>
      {/* Unified seamless asphalt (ring + North connector + West/East/South branches) */}
      <mesh
        geometry={asphaltGeo}
        material={mats.asphaltWorld}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        receiveShadow
      />

      {/* 4 exact rounded sidewalk quadrants leaving flush 5.5m road openings */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, idx) => (
        <mesh
          key={idx}
          geometry={swQuadGeo}
          material={mats.paveWorld}
          rotation={[-Math.PI / 2, 0, ang]}
          position={[0, 0, 0]}
          receiveShadow
        />
      ))}

      {/* North connector sidewalks (join Main Street seamlessly at local Z = -19 -> world Z = 26) */}
      <mesh position={[-3.5, 0.06, -(C_SW_IN + northSwLen / 2)]} material={mats.paveNS} receiveShadow>
        <boxGeometry args={[1.5, 0.12, northSwLen]} />
      </mesh>
      <mesh position={[3.5, 0.06, -(C_SW_IN + northSwLen / 2)]} material={mats.paveNS} receiveShadow>
        <boxGeometry args={[1.5, 0.12, northSwLen]} />
      </mesh>

      {/* South branch sidewalks (Jl. Rongawi Selatan) */}
      <mesh position={[-3.5, 0.06, C_SW_IN + southSwLen / 2]} material={mats.paveSouth} receiveShadow>
        <boxGeometry args={[1.5, 0.12, southSwLen]} />
      </mesh>
      <mesh position={[3.5, 0.06, C_SW_IN + southSwLen / 2]} material={mats.paveSouth} receiveShadow>
        <boxGeometry args={[1.5, 0.12, southSwLen]} />
      </mesh>

      {/* West & East branch sidewalks (Jl. Rongawi Barat & Timur) */}
      {[-1, 1].map((side) => (
        <React.Fragment key={side}>
          <mesh position={[side * (C_SW_IN + ewSwLen / 2), 0.06, -3.5]} material={mats.paveEW} receiveShadow>
            <boxGeometry args={[ewSwLen, 0.12, 1.5]} />
          </mesh>
          <mesh position={[side * (C_SW_IN + ewSwLen / 2), 0.06, 3.5]} material={mats.paveEW} receiveShadow>
            <boxGeometry args={[ewSwLen, 0.12, 1.5]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Dashed road markings & 4 approach zebra crossings (instanced -> 1 draw call) */}
      <BundaranMarkings />

      {/* Center island: grass disc, alternating painted kanstin curbs, monument, bollard lights & tufts */}
      <mesh position={[0, 0.08, 0]} material={mats.islandGrass} receiveShadow>
        <cylinderGeometry args={[BUNDARAN_INNER_R - 0.18, BUNDARAN_INNER_R - 0.18, 0.16, 32]} />
      </mesh>
      <IslandCurbBlocks />
      <TuguRongawi lit={beaconLit} disableLights={disableLights} />
      <IslandBollards lit={beaconLit} />
      {!disableLights && <ProceduralGrass instances={islandTufts} />}
      {!disableLights && <ProceduralFlowers instances={islandFlowers} />}

      {/* Streetlamps along approaches & branch roads (clear of X=-38 intersection!) */}
      <LampPost pos={[-4.05, 0, -15.5]} arm={1} lit={nightMode} castLight={!disableLights} />
      <LampPost pos={[4.05, 0, 18.0]} arm={-1} lit={nightMode} castLight={false} />
      <LampPost pos={[-4.05, 0, 27.5]} arm={1} lit={nightMode} castLight={!disableLights} />
      <LampPost pos={[-22.0, 0, -4.05]} arm={1} rotY={-Math.PI / 2} lit={nightMode} castLight={false} />
      <LampPost pos={[-32.5, 0, 4.05]} arm={1} rotY={Math.PI / 2} lit={nightMode} castLight={false} />
      <LampPost pos={[22.0, 0, -4.05]} arm={1} rotY={-Math.PI / 2} lit={nightMode} castLight={false} />
      <LampPost pos={[35.0, 0, 4.05]} arm={1} rotY={Math.PI / 2} lit={nightMode} castLight={false} />

      {/* Blue-and-white Indonesian street name signs */}
      <StreetNameSign position={[-13.8, 0.12, -4.2]} rotY={0} label="JL. RONGAWI BARAT" />
      <StreetNameSign position={[13.8, 0.12, -4.2]} rotY={Math.PI} label="JL. RONGAWI TIMUR" />
      <StreetNameSign position={[4.2, 0.12, 14.5]} rotY={Math.PI / 2} label="JL. RONGAWI SELATAN" />
    </group>
  );
};
