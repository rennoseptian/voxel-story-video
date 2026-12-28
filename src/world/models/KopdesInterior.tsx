import React, { useMemo } from "react";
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

/** Stocked supermarket gondola display rack (rak display sembako). */
const DisplayRack: React.FC<{ pos: [number, number, number]; length: number; seed: number }> = ({
  pos,
  length,
  seed,
}) => {
  const colors = ["#d94b3d", "#f0b429", "#2b6cb0", "#38a169", "#f8f4e8", "#ed8936"];
  const shelves = [0.35, 0.78, 1.22, 1.62];
  return (
    <group position={pos}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 1.8, 0.42]} />
        <meshStandardMaterial color="#eceae4" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.82, 0]}>
        <boxGeometry args={[length + 0.04, 0.08, 0.46]} />
        <meshStandardMaterial color="#c81e1e" roughness={0.55} />
      </mesh>
      {shelves.map((sy, si) => {
        const count = Math.max(4, Math.floor(length / 0.62));
        return Array.from({ length: count }, (_, i) => {
          const bx = -length * 0.44 + (i / (count - 1)) * (length * 0.88);
          const col = colors[(seed + si * 3 + i) % colors.length];
          return (
            <React.Fragment key={`${si}-${i}`}>
              <mesh position={[bx, sy, 0.21]}>
                <boxGeometry args={[0.38, 0.28, 0.14]} />
                <meshStandardMaterial color={col} roughness={0.72} />
              </mesh>
              <mesh position={[bx, sy, -0.21]}>
                <boxGeometry args={[0.38, 0.28, 0.14]} />
                <meshStandardMaterial color={colors[(seed + si + i + 2) % colors.length]} roughness={0.72} />
              </mesh>
            </React.Fragment>
          );
        });
      })}
    </group>
  );
};

/** Full Kopdes interior: R. Tunggu, R. Praktek, Gas & Galon (wiremesh), 2 Toilets, Gerai, Kasir/Apotek/Simpan Pinjam, Warehouse & Steel Trusses. */
export const KopdesInterior: React.FC<{ lit: boolean }> = ({ lit }) => {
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

      {/* Interior Partition Walls (exact openings left open for walking!) */}
      {/* Between R. Tunggu (G1–G2) and Gerai (G2–G7): open doorway near center */}
      <mesh position={[G2, Y_TOKO + ROOM_WALL_H * 0.5, 4.0]} material={partMat} castShadow receiveShadow>
        <boxGeometry args={[0.12, ROOM_WALL_H, 1.45]} />
      </mesh>
      <mesh position={[G2, Y_TOKO + ROOM_WALL_H * 0.5, 5.95]} material={partMat} castShadow receiveShadow>
        <boxGeometry args={[0.12, ROOM_WALL_H, 1.1]} />
      </mesh>
      {/* Between R. Tunggu and R. Praktek (Z = GB, open doorway X = -8.6..-7.8) */}
      <mesh position={[-9.15, Y_TOKO + ROOM_WALL_H * 0.5, GB]} material={partMat} castShadow>
        <boxGeometry args={[1.18, ROOM_WALL_H, 0.12]} />
      </mesh>
      {/* R. Praktek east wall (X = G2, doorway open at Z = 0.6..1.5) & north wall (Z = GC) */}
      <mesh position={[G2, Y_TOKO + ROOM_WALL_H * 0.5, 2.38]} material={partMat} castShadow>
        <boxGeometry args={[0.12, ROOM_WALL_H, 1.72]} />
      </mesh>
      <mesh position={[G2, Y_TOKO + ROOM_WALL_H * 0.5, 0.3]} material={partMat} castShadow>
        <boxGeometry args={[0.12, ROOM_WALL_H, 0.6]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5, Y_TOKO + ROOM_WALL_H * 0.5, GC]} material={partMat} castShadow>
        <boxGeometry args={[G2 - G1, ROOM_WALL_H, 0.12]} />
      </mesh>
      {/* Rear Gerai / Gudang wall separating Gerai from Warehouse (Z = GB, doorway open X = 1.9..2.9) */}
      <mesh position={[-2.78, Y_TOKO + ROOM_WALL_H * 0.5, GB]} material={partMat} castShadow receiveShadow>
        <boxGeometry args={[9.38, ROOM_WALL_H, 0.14]} />
      </mesh>
      <mesh position={[5.68, Y_TOKO + ROOM_WALL_H * 0.5, GB]} material={partMat} castShadow receiveShadow>
        <boxGeometry args={[1.64, ROOM_WALL_H, 0.14]} />
      </mesh>
      {/* Note: gap at X = 1.92..2.92 (P1 door to Warehouse) and X = 2.92..4.86 covered below */}
      <mesh position={[3.89, Y_TOKO + ROOM_WALL_H * 0.5, GB]} material={partMat} castShadow>
        <boxGeometry args={[1.94, ROOM_WALL_H, 0.14]} />
      </mesh>
      {/* Between Gerai/Office (G7) and Loading Bay (G8–G9) at X = G8, doorway P3 open at Z = 4.3..5.2 */}
      <mesh position={[G8, Y_TOKO + ROOM_WALL_H * 0.5, 3.78]} material={partMat} castShadow>
        <boxGeometry args={[0.14, ROOM_WALL_H, 1.06]} />
      </mesh>
      <mesh position={[G8, Y_TOKO + ROOM_WALL_H * 0.5, 5.85]} material={partMat} castShadow>
        <boxGeometry args={[0.14, ROOM_WALL_H, 1.3]} />
      </mesh>
      {/* Between Office/Simpan Pinjam (G6–G7) and Gudang Depan (G7–G8) */}
      <mesh position={[G7, Y_TOKO + ROOM_WALL_H * 0.5, 4.9]} material={partMat} castShadow>
        <boxGeometry args={[0.12, ROOM_WALL_H, 3.2]} />
      </mesh>

      {/* --- 1. GERAI / TOKO FURNISHINGS (Rak Display, Chiller, Kasir, Apotek, Simpan Pinjam) --- */}
      <DisplayRack pos={[-1.8, Y_TOKO, 3.92]} length={5.6} seed={1} />
      <DisplayRack pos={[-1.8, Y_TOKO, 5.18]} length={5.6} seed={4} />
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
      {/* Green LPG 3kg cylinders */}
      {[-0.6, -1.1, -1.6].map((gz) => (
        <React.Fragment key={`lpg-${gz}`}>
          <mesh position={[-9.2, Y_WH + 0.24, gz]} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.44, 10]} />
            <meshStandardMaterial color="#3c9a42" roughness={0.5} />
          </mesh>
          <mesh position={[-8.78, Y_WH + 0.24, gz]} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.44, 10]} />
            <meshStandardMaterial color="#3c9a42" roughness={0.5} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Blue 19L water gallon jugs */}
      {[-2.3, -2.75].map((gz) => (
        <React.Fragment key={`gal-${gz}`}>
          <mesh position={[-9.2, Y_WH + 0.28, gz]} castShadow>
            <cylinderGeometry args={[0.16, 0.17, 0.52, 10]} />
            <meshStandardMaterial color="#2b82d9" roughness={0.25} metalness={0.1} />
          </mesh>
          <mesh position={[-8.78, Y_WH + 0.28, gz]} castShadow>
            <cylinderGeometry args={[0.16, 0.17, 0.52, 10]} />
            <meshStandardMaterial color="#2b82d9" roughness={0.25} metalness={0.1} />
          </mesh>
        </React.Fragment>
      ))}

      {/* --- 5. TWO TOILETS + WASTAFEL (NW corner Grid 1–2, D–E) --- */}
      <mesh position={[G2, Y_TOILET + ROOM_WALL_H * 0.5, (GE + GD) * 0.5]} material={partMat} castShadow>
        <boxGeometry args={[0.12, ROOM_WALL_H, GD - GE]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5, Y_TOILET + ROOM_WALL_H * 0.5, -4.9]} material={partMat} castShadow>
        <boxGeometry args={[G2 - G1, ROOM_WALL_H, 0.12]} />
      </mesh>
      <mesh position={[(G1 + G2) * 0.5 - 0.55, Y_TOILET + 0.85, -3.9]} material={partMat}>
        <boxGeometry args={[0.6, 0.1, 0.45]} />
      </mesh>
      <Plaque label="TOILET" pos={[G2 + 0.08, Y_TOKO + 2.15, -4.9]} rotY={Math.PI / 2} bg="#475569" w={0.95} />

      {/* --- 6. WAREHOUSE PALLETS, RICE SACKS & STEEL ROOF TRUSSES --- */}
      {[
        { x: -3.8, z: -4.2, color: "#e8dfc8", h: 0.95 },
        { x: -1.2, z: -4.2, color: "#d6b78c", h: 1.15 },
        { x: 1.6, z: -4.2, color: "#f0e8d5", h: 0.85 },
        { x: 5.2, z: -4.0, color: "#c2925b", h: 1.25 },
        { x: 7.8, z: -3.8, color: "#e8dfc8", h: 0.9 },
        { x: -3.6, z: -1.0, color: "#c99a63", h: 0.8 },
        { x: 1.8, z: -0.9, color: "#dfe5d6", h: 1.05 },
      ].map((p, idx) => (
        <group key={idx} position={[p.x, Y_WH, p.z]}>
          {/* Wooden pallet */}
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[1.65, 0.14, 1.3]} />
            <meshStandardMaterial color="#8a6239" roughness={0.9} />
          </mesh>
          {/* Stacked sacks/cartons */}
          <mesh position={[-0.36, 0.14 + p.h * 0.5, 0]} castShadow>
            <boxGeometry args={[0.72, p.h, 1.08]} />
            <meshStandardMaterial color={p.color} roughness={0.86} />
          </mesh>
          <mesh position={[0.42, 0.14 + p.h * 0.36, 0]} castShadow>
            <boxGeometry args={[0.68, p.h * 0.72, 1.02]} />
            <meshStandardMaterial color="#d8c3a0" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Exposed steel roof truss chords spanning Z across warehouse */}
      {[G2, G3, G4, G5, G6, G7, G8].map((gx) => (
        <group key={`tr-${gx}`} position={[gx, Y_EAVES - 0.12, 0]}>
          <mesh material={steelMat}>
            <boxGeometry args={[0.14, 0.14, GA - GE - 0.3]} />
          </mesh>
          <mesh position={[0, 1.0, 0]} material={steelMat}>
            <boxGeometry args={[0.12, 2.0, 0.12]} />
          </mesh>
        </group>
      ))}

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
      {lit && (
        <>
          <pointLight position={[-1.0, Y_CEIL - 0.35, 4.85]} color="#fff1d4" intensity={11} distance={16} decay={1.5} />
          <pointLight position={[2.2, Y_EAVES - 0.6, -1.5]} color="#ffecc7" intensity={14} distance={24} decay={1.45} />
        </>
      )}
    </group>
  );
};
