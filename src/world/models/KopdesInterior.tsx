import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ceramicTileMaterial, wiremeshMaterial } from "../../engine/materials/textures";
import { getKopdesRoomSignTexture } from "./kopdesTextures";

/** Shared Kopdes scaled 0.65x horizontal grid coordinates & ergonomic vertical heights. */
export const KOPDES = {
  G1: -9.75,
  G2: -7.475,
  G3: -5.2,
  G4: -2.925,
  G5: -0.65,
  G6: 1.625,
  G7: 3.9,
  G8: 6.5,
  G9: 9.75,
  GE: -6.5,
  GD: -3.25,
  GC: 0.0,
  GB: 3.25,
  GA: 6.5,
  Y_PARK: 0.12,
  Y_WH: 0.28, // warehouse floor (-0.10 rel)
  Y_TOKO: 0.34, // main toko/gerai/clinic floor (±0.00 rel)
  Y_TOILET: 0.31,
  Y_CEIL: 2.94, // 2.60m clear ceiling in enclosed rooms
  Y_EAVES: 4.42,
  Y_RIDGE: 6.66, // 19° gable rise over 6.5m half-span
} as const;

const ROOM_WALL_H = KOPDES.Y_CEIL - KOPDES.Y_TOKO; // 2.60m

const Plaque: React.FC<{
  label: string;
  pos: [number, number, number];
  rotY?: number;
  bg?: string;
  w?: number;
  h?: number;
}> = ({ label, pos, rotY = 0, bg = "#b91c1c", w = 1.15, h = 0.28 }) => {
  const tex = useMemo(() => getKopdesRoomSignTexture(label, bg), [label, bg]);
  return (
    <mesh position={pos} rotation={[0, rotY, 0]}>
      <boxGeometry args={[w, h, 0.03]} />
      <meshStandardMaterial map={tex} roughness={0.5} />
    </mesh>
  );
};

type InstBox = { pos: [number, number, number]; scale: [number, number, number]; color?: string };
type InstCyl = { pos: [number, number, number]; scale: [number, number, number] };

function fillInstancedBoxes(mesh: THREE.InstancedMesh | null, items: InstBox[], withColor = false) {
  if (!mesh || items.length === 0) return;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  items.forEach((it, i) => {
    dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (withColor && it.color) {
      col.set(it.color);
      mesh.setColorAt(i, col);
    }
  });
  mesh.count = items.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (withColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function fillInstancedCyls(mesh: THREE.InstancedMesh | null, items: InstCyl[]) {
  if (!mesh || items.length === 0) return;
  const dummy = new THREE.Object3D();
  items.forEach((it, i) => {
    dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.count = items.length;
  mesh.instanceMatrix.needsUpdate = true;
}

const RACK_SPECS = [
  { pos: [-1.8, KOPDES.Y_TOKO, 3.92] as [number, number, number], length: 5.6, seed: 1 },
  { pos: [-1.8, KOPDES.Y_TOKO, 5.18] as [number, number, number], length: 5.6, seed: 4 },
];
const RACK_COLORS = ["#d94b3d", "#f0b429", "#2b6cb0", "#38a169", "#f8f4e8", "#ed8936"];
const RACK_SHELVES = [0.35, 0.78, 1.22, 1.62];

const WH_PALLETS = [
  { x: -3.8, z: -4.2, color: "#e8dfc8", h: 0.95 },
  { x: -1.2, z: -4.2, color: "#d6b78c", h: 1.15 },
  { x: 1.6, z: -4.2, color: "#f0e8d5", h: 0.85 },
  { x: 5.2, z: -4.0, color: "#c2925b", h: 1.25 },
  { x: 7.8, z: -3.8, color: "#e8dfc8", h: 0.9 },
  { x: -3.6, z: -1.0, color: "#c99a63", h: 0.8 },
  { x: 1.8, z: -0.9, color: "#dfe5d6", h: 1.05 },
];

/** Instanced supermarket gondola display racks (collapses ~148 product/frame boxes into 3 draw calls). */
const InstancedDisplayRacks: React.FC = () => {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const topRef = useRef<THREE.InstancedMesh>(null);
  const prodRef = useRef<THREE.InstancedMesh>(null);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#eceae4", roughness: 0.65 }), []);
  const topMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c81e1e", roughness: 0.55 }), []);
  const prodMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72 }), []);

  const { bodies, tops, prods } = useMemo(() => {
    const b: InstBox[] = [];
    const t: InstBox[] = [];
    const p: InstBox[] = [];
    for (const r of RACK_SPECS) {
      const [rx, ry, rz] = r.pos;
      b.push({ pos: [rx, ry + 0.9, rz], scale: [r.length, 1.8, 0.42] });
      t.push({ pos: [rx, ry + 1.82, rz], scale: [r.length + 0.04, 0.08, 0.46] });
      const count = Math.max(4, Math.floor(r.length / 0.62));
      RACK_SHELVES.forEach((sy, si) => {
        for (let i = 0; i < count; i++) {
          const bx = rx - r.length * 0.44 + (i / (count - 1)) * (r.length * 0.88);
          p.push({
            pos: [bx, ry + sy, rz + 0.21],
            scale: [0.38, 0.28, 0.14],
            color: RACK_COLORS[(r.seed + si * 3 + i) % RACK_COLORS.length],
          });
          p.push({
            pos: [bx, ry + sy, rz - 0.21],
            scale: [0.38, 0.28, 0.14],
            color: RACK_COLORS[(r.seed + si + i + 2) % RACK_COLORS.length],
          });
        }
      });
    }
    return { bodies: b, tops: t, prods: p };
  }, []);

  useEffect(() => {
    fillInstancedBoxes(bodyRef.current, bodies);
    fillInstancedBoxes(topRef.current, tops);
    fillInstancedBoxes(prodRef.current, prods, true);
  }, [bodies, tops, prods]);

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[unitBox, bodyMat, bodies.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={topRef} args={[unitBox, topMat, tops.length]} frustumCulled={false} />
      <instancedMesh ref={prodRef} args={[unitBox, prodMat, prods.length]} frustumCulled={false} />
    </group>
  );
};

/** Full Kopdes interior: R. Tunggu, R. Praktek, Gas & Galon (wiremesh), 2 Toilets, Gerai, Kasir/Apotek/Simpan Pinjam, Warehouse & Steel Trusses. */
export const KopdesInterior: React.FC<{ lit: boolean; disableLights?: boolean }> = ({
  lit,
  disableLights = false,
}) => {
  const { G1, G2, G3, G4, G5, G6, G7, G8, G9, GE, GD, GC, GB, GA, Y_TOKO, Y_WH, Y_TOILET, Y_CEIL, Y_EAVES } = KOPDES;
  const partMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f3f1eb", roughness: 0.88 }), []);
  const trimRed = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.65 }), []);
  const trimBlue = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1d4f91", roughness: 0.62 }), []);
  const steelMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4a525c", roughness: 0.52, metalness: 0.58 }), []);
  const meshMat = useMemo(() => wiremeshMaterial([4, 3]), []);
  const tokoTile = useMemo(() => ceramicTileMaterial("#ece9e1", [10, 4]), []);
  const whFloor = useMemo(() => ceramicTileMaterial("#b8bcc0", [12, 8]), []);
  const toiletTile = useMemo(() => ceramicTileMaterial("#d4dde2", [3, 3]), []);
  const ceilMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#eae8e2", roughness: 0.92 }), []);
  const glowTube = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: lit ? "#fffdf2" : "#d8dde3",
        emissive: lit ? "#fff0c4" : "#000000",
        emissiveIntensity: lit ? 1.8 : 0,
        toneMapped: !lit,
      }),
    [lit],
  );

  const partRef = useRef<THREE.InstancedMesh>(null);
  const lpgRef = useRef<THREE.InstancedMesh>(null);
  const galRef = useRef<THREE.InstancedMesh>(null);
  const palletRef = useRef<THREE.InstancedMesh>(null);
  const sackRef = useRef<THREE.InstancedMesh>(null);
  const trussRef = useRef<THREE.InstancedMesh>(null);

  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const unitCyl = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const lpgMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3c9a42", roughness: 0.5 }), []);
  const galMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b82d9", roughness: 0.25, metalness: 0.1 }), []);
  const palletMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8a6239", roughness: 0.9 }), []);
  const sackMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.87 }), []);

  const instData = useMemo(() => {
    const walls: InstBox[] = [
      { pos: [G2, Y_TOKO + ROOM_WALL_H * 0.5, 4.0], scale: [0.12, ROOM_WALL_H, 1.45] },
      { pos: [G2, Y_TOKO + ROOM_WALL_H * 0.5, 5.95], scale: [0.12, ROOM_WALL_H, 1.1] },
      { pos: [-9.15, Y_TOKO + ROOM_WALL_H * 0.5, GB], scale: [1.18, ROOM_WALL_H, 0.12] },
      { pos: [G2, Y_TOKO + ROOM_WALL_H * 0.5, 2.38], scale: [0.12, ROOM_WALL_H, 1.72] },
      { pos: [G2, Y_TOKO + ROOM_WALL_H * 0.5, 0.3], scale: [0.12, ROOM_WALL_H, 0.6] },
      { pos: [(G1 + G2) * 0.5, Y_TOKO + ROOM_WALL_H * 0.5, GC], scale: [G2 - G1, ROOM_WALL_H, 0.12] },
      { pos: [-2.78, Y_TOKO + ROOM_WALL_H * 0.5, GB], scale: [9.38, ROOM_WALL_H, 0.14] },
      { pos: [5.68, Y_TOKO + ROOM_WALL_H * 0.5, GB], scale: [1.64, ROOM_WALL_H, 0.14] },
      { pos: [3.89, Y_TOKO + ROOM_WALL_H * 0.5, GB], scale: [1.94, ROOM_WALL_H, 0.14] },
      { pos: [G8, Y_TOKO + ROOM_WALL_H * 0.5, 3.78], scale: [0.14, ROOM_WALL_H, 1.06] },
      { pos: [G8, Y_TOKO + ROOM_WALL_H * 0.5, 5.85], scale: [0.14, ROOM_WALL_H, 1.3] },
      { pos: [G7, Y_TOKO + ROOM_WALL_H * 0.5, 4.9], scale: [0.12, ROOM_WALL_H, 3.2] },
      { pos: [G2, Y_TOILET + ROOM_WALL_H * 0.5, (GE + GD) * 0.5], scale: [0.12, ROOM_WALL_H, GD - GE] },
      { pos: [(G1 + G2) * 0.5, Y_TOILET + ROOM_WALL_H * 0.5, -4.9], scale: [G2 - G1, ROOM_WALL_H, 0.12] },
    ];
    const lpgs: InstCyl[] = [];
    for (const gz of [-0.6, -1.1, -1.6]) {
      lpgs.push({ pos: [-9.2, Y_WH + 0.24, gz], scale: [0.34, 0.44, 0.34] });
      lpgs.push({ pos: [-8.78, Y_WH + 0.24, gz], scale: [0.34, 0.44, 0.34] });
    }
    const gals: InstCyl[] = [];
    for (const gz of [-2.3, -2.75]) {
      gals.push({ pos: [-9.2, Y_WH + 0.28, gz], scale: [0.33, 0.52, 0.33] });
      gals.push({ pos: [-8.78, Y_WH + 0.28, gz], scale: [0.33, 0.52, 0.33] });
    }
    const pallets: InstBox[] = [];
    const sacks: InstBox[] = [];
    for (const p of WH_PALLETS) {
      pallets.push({ pos: [p.x, Y_WH + 0.07, p.z], scale: [1.65, 0.14, 1.3] });
      sacks.push({ pos: [p.x - 0.36, Y_WH + 0.14 + p.h * 0.5, p.z], scale: [0.72, p.h, 1.08], color: p.color });
      sacks.push({ pos: [p.x + 0.42, Y_WH + 0.14 + p.h * 0.36, p.z], scale: [0.68, p.h * 0.72, 1.02], color: "#d8c3a0" });
    }
    const trusses: InstBox[] = [];
    for (const gx of [G2, G3, G4, G5, G6, G7, G8]) {
      trusses.push({ pos: [gx, Y_EAVES - 0.12, 0], scale: [0.14, 0.14, GA - GE - 0.3] });
      trusses.push({ pos: [gx, Y_EAVES + 0.88, 0], scale: [0.12, 2.0, 0.12] });
    }
    return { walls, lpgs, gals, pallets, sacks, trusses };
  }, [G1, G2, G3, G4, G5, G6, G7, G8, GE, GD, GC, GB, GA, Y_TOKO, Y_WH, Y_TOILET, Y_EAVES]);

  useEffect(() => {
    fillInstancedBoxes(partRef.current, instData.walls);
    fillInstancedCyls(lpgRef.current, instData.lpgs);
    fillInstancedCyls(galRef.current, instData.gals);
    fillInstancedBoxes(palletRef.current, instData.pallets);
    fillInstancedBoxes(sackRef.current, instData.sacks, true);
    fillInstancedBoxes(trussRef.current, instData.trusses);
  }, [instData]);

  return (
    <group>
      {/* Floor slabs */}
      {/* Warehouse slab (Grid 2..9 B..E + Grid 8..9 A..B) */}
      <mesh position={[(G2 + G9) * 0.5, Y_WH - 0.1, (GE + GB) * 0.5]} material={whFloor} receiveShadow>
        <boxGeometry args={[G9 - G2, 0.2, GB - GE]} />
      </mesh>
      <mesh position={[(G8 + G9) * 0.5, Y_WH - 0.1, (GB + GA) * 0.5]} material={whFloor} receiveShadow>
        <boxGeometry args={[G9 - G8, 0.2, GA - GB]} />
      </mesh>
      {/* Gas & Galon slab + West service wing slab */}
      <mesh position={[(G1 + G2) * 0.5, Y_WH - 0.1, (GD + GC) * 0.5]} material={whFloor} receiveShadow>
        <boxGeometry args={[G2 - G1, 0.2, GC - GD]} />
      </mesh>
      {/* Main Toko / Gerai / Office / R. Tunggu / R. Praktek raised tile floor */}
      <mesh position={[(G1 + G8) * 0.5, Y_TOKO - 0.11, (GB + GA) * 0.5]} material={tokoTile} receiveShadow>
        <boxGeometry args={[G8 - G1, 0.22, GA - GB]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5, Y_TOKO - 0.11, (GC + GB) * 0.5]} material={tokoTile} receiveShadow>
        <boxGeometry args={[G2 - G1, 0.22, GB - GC]} />
      </mesh>
      {/* Toilet tiled floor (-0.03 rel) */}
      <mesh position={[(G1 + G2) * 0.5, Y_TOILET - 0.095, (GE + GD) * 0.5]} material={toiletTile} receiveShadow>
        <boxGeometry args={[G2 - G1, 0.19, GD - GE]} />
      </mesh>

      {/* Drop ceilings (plafond) over enclosed front rooms & toilet */}
      <mesh position={[(G1 + G8) * 0.5, Y_CEIL, (GB + GA) * 0.5]} material={ceilMat}>
        <boxGeometry args={[G8 - G1, 0.08, GA - GB]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5, Y_CEIL, (GC + GB) * 0.5]} material={ceilMat}>
        <boxGeometry args={[G2 - G1, 0.08, GB - GC]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5, Y_CEIL, (GE + GD) * 0.5]} material={ceilMat}>
        <boxGeometry args={[G2 - G1, 0.08, GD - GE]} />
      </mesh>

      {/* Interior Partition Walls (instanced, exact doorway gaps left open for walking!) */}
      <instancedMesh ref={partRef} args={[unitBox, partMat, instData.walls.length]} castShadow receiveShadow frustumCulled={false} />

      {/* --- 1. GERAI / TOKO FURNISHINGS (Instanced Rak Display, Chiller, Kasir, Apotek, Simpan Pinjam) --- */}
      <InstancedDisplayRacks />
      {/* Upright Drink Chiller / Kulkas along G2 */}
      <group position={[G2 + 0.36, Y_TOKO, 5.1]}>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[0.62, 2.0, 1.1]} />
          <meshStandardMaterial color="#e8edf2" roughness={0.35} />
        </mesh>
        <mesh position={[0.315, 1.02, 0]}>
          <boxGeometry args={[0.02, 1.62, 0.92]} />
          <meshStandardMaterial
            color="#a7d8f5"
            emissive={lit ? "#63b3ed" : "#2b6cb0"}
            emissiveIntensity={lit ? 0.55 : 0.08}
            roughness={0.2}
          />
        </mesh>
      </group>
      {/* Kasir counter */}
      <group position={[2.8, Y_TOKO, 5.7]}>
        <mesh position={[0, 0.48, 0]} material={trimRed} castShadow>
          <boxGeometry args={[1.65, 0.96, 0.56]} />
        </mesh>
        <mesh position={[0, 0.98, 0]} material={partMat}>
          <boxGeometry args={[1.72, 0.06, 0.62]} />
        </mesh>
        <mesh position={[-0.3, 1.18, 0]}>
          <boxGeometry args={[0.36, 0.28, 0.22]} />
          <meshStandardMaterial color="#2d3748" roughness={0.4} />
        </mesh>
      </group>
      {/* Apotek & Simpan Pinjam counters at east side of Gerai (G6–G7) */}
      <group position={[3.35, Y_TOKO, 4.35]}>
        <mesh position={[0, 0.5, 0]} material={trimBlue} castShadow>
          <boxGeometry args={[0.62, 1.0, 1.65]} />
        </mesh>
        <mesh position={[0, 1.02, 0]} material={partMat}>
          <boxGeometry args={[0.68, 0.06, 1.72]} />
        </mesh>
      </group>
      <Plaque label="KASIR" pos={[2.8, Y_TOKO + 2.22, 3.35]} bg="#c81e1e" w={1.0} />
      <Plaque label="APOTEK" pos={[3.8, Y_TOKO + 2.22, 4.35]} rotY={-Math.PI / 2} bg="#166534" w={1.1} />
      <Plaque label="SIMPAN PINJAM" pos={[3.8, Y_TOKO + 1.88, 4.35]} rotY={-Math.PI / 2} bg="#1d4f91" w={1.38} h={0.24} />

      {/* --- 2. R. TUNGGU (Waiting Bench) --- */}
      <group position={[-8.8, Y_TOKO, 4.85]}>
        <mesh position={[0, 0.42, 0]} material={trimBlue} castShadow>
          <boxGeometry args={[0.52, 0.08, 1.6]} />
        </mesh>
        <mesh position={[-0.22, 0.72, 0]} material={trimBlue} castShadow>
          <boxGeometry args={[0.08, 0.44, 1.6]} />
        </mesh>
        <mesh position={[0, 0.21, -0.65]} material={steelMat}>
          <boxGeometry args={[0.42, 0.42, 0.08]} />
        </mesh>
        <mesh position={[0, 0.21, 0.65]} material={steelMat}>
          <boxGeometry args={[0.42, 0.42, 0.08]} />
        </mesh>
      </group>
      <Plaque label="R. TUNGGU" pos={[-8.6, Y_TOKO + 2.2, GB + 0.09]} bg="#1d4f91" w={1.15} />

      {/* --- 3. R. PRAKTEK (Clinic Bed & Doctor Desk) --- */}
      <group position={[-8.85, Y_TOKO, 1.95]}>
        <mesh position={[0, 0.48, 0]} material={steelMat} castShadow>
          <boxGeometry args={[0.78, 0.14, 1.65]} />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[0.74, 0.14, 1.58]} />
          <meshStandardMaterial color="#e2f2ee" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.72, -0.58]}>
          <boxGeometry args={[0.52, 0.1, 0.3]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
      </group>
      <Plaque label="R. PRAKTEK" pos={[-7.55, Y_TOKO + 2.2, 1.65]} rotY={Math.PI / 2} bg="#166534" w={1.2} />

      {/* --- 4. GAS & GALON (Wiremesh Partition + Green 3kg LPG & Blue 19L Gallons) --- */}
      <mesh position={[G2, Y_WH + 1.25, -1.625]} material={meshMat}>
        <boxGeometry args={[0.04, 2.5, GC - GD]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5, Y_WH + 1.25, GD]} material={meshMat}>
        <boxGeometry args={[G2 - G1, 2.5, 0.04]} />
      </mesh>
      {/* Green LPG 3kg cylinders & blue 19L water gallon jugs (instanced) */}
      <instancedMesh ref={lpgRef} args={[unitCyl, lpgMat, instData.lpgs.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={galRef} args={[unitCyl, galMat, instData.gals.length]} castShadow frustumCulled={false} />

      {/* --- 5. TWO TOILETS + WASTAFEL (NW corner Grid 1–2, D–E) --- */}
      <mesh position={[(G1 + G2) * 0.5 - 0.55, Y_TOILET + 0.85, -3.9]} material={partMat}>
        <boxGeometry args={[0.6, 0.1, 0.45]} />
      </mesh>
      <Plaque label="TOILET" pos={[G2 + 0.08, Y_TOKO + 2.15, -4.9]} rotY={Math.PI / 2} bg="#475569" w={0.95} />

      {/* --- 6. WAREHOUSE PALLETS, RICE SACKS & STEEL ROOF TRUSSES (instanced) --- */}
      <instancedMesh ref={palletRef} args={[unitBox, palletMat, instData.pallets.length]} frustumCulled={false} />
      <instancedMesh ref={sackRef} args={[unitBox, sackMat, instData.sacks.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={trussRef} args={[unitBox, steelMat, instData.trusses.length]} frustumCulled={false} />

      {/* Ceiling LED tube fixtures (emissive, only 2 real pointLights total for laptop performance!) */}
      {[-3.2, 1.5].map((lx) => (
        <mesh key={`tube-g-${lx}`} position={[lx, Y_CEIL - 0.08, 4.9]} material={glowTube}>
          <boxGeometry args={[1.2, 0.06, 0.18]} />
        </mesh>
      ))}
      {[-2.5, 3.8].map((lx) => (
        <mesh key={`tube-w-${lx}`} position={[lx, Y_EAVES - 0.25, -1.8]} material={glowTube}>
          <boxGeometry args={[1.6, 0.07, 0.22]} />
        </mesh>
      ))}
      {lit && !disableLights && (
        <>
          <pointLight position={[-1.0, Y_CEIL - 0.35, 4.85]} color="#fff1d4" intensity={11} distance={16} decay={1.5} />
          <pointLight position={[2.2, Y_EAVES - 0.6, -1.5]} color="#ffecc7" intensity={14} distance={24} decay={1.45} />
        </>
      )}
    </group>
  );
};
