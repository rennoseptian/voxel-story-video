import React, { useMemo } from "react";
import * as THREE from "three";
import {
  ceramicTileMaterial,
  plasterMaterial,
  roofTileMaterial,
} from "../../engine/materials/textures";
import { DrainPipe, SchoolSignboard } from "../IndonesianProps";
import { makeGableGeo } from "./shared";

/**
 * Procedural Rongawi School classroom & veranda (pure Three.js + procedural textures).
 * Closed south entrance wall (Z=+4.15) with wide central doorway & flanking windows.
 */
export const ProceduralSchool: React.FC = () => {
  const mats = useMemo(
    () => ({
      wallUpper: plasterMaterial("#efe6d0", [2.5, 1.2]),
      wallDado: plasterMaterial("#8ea896", [2.5, 0.6]),
      floor: ceramicTileMaterial("#d9d4c7", [5, 5]),
      veranda: ceramicTileMaterial("#c4bfb2", [1.5, 5]),
      roof: roofTileMaterial("#a84c35", [4.5, 2.2]),
      trim: plasterMaterial("#6f7770", [1, 1]),
    }),
    [],
  );
  // Gable matches asymmetric roof ridge at x = +0.55 (relative to center x = 0)
  const gableGeo = useMemo(() => makeGableGeo(3.6, 2.0, 0.2, 0.55), []);

  // Roof math: ridge at [0.55, 5.55, 0], angle ±0.40 rad
  const angle = 0.4;
  const leftHalf = 2.58;
  const rightHalf = 2.7;

  return (
    <group>
      {/* Classroom Floor slab */}
      <mesh position={[0.4, -0.02, 0]} material={mats.floor} receiveShadow>
        <boxGeometry args={[8.4, 0.08, 8.6]} />
      </mesh>
      {/* Outer corridor veranda floor */}
      <mesh position={[4.4, -0.03, 0]} material={mats.veranda} receiveShadow>
        <boxGeometry args={[1.8, 0.06, 8.8]} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 3.55, 0]} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.16, 8.5]} />
        <meshStandardMaterial color="#f2efe8" roughness={0.85} />
      </mesh>

      {/* Front (North) wall behind whiteboard: Z = -4.15 */}
      <mesh position={[0, 2.35, -4.15]} material={mats.wallUpper} castShadow receiveShadow>
        <boxGeometry args={[7.2, 2.4, 0.2]} />
      </mesh>
      <mesh position={[0, 0.58, -4.15]} material={mats.wallDado} castShadow receiveShadow>
        <boxGeometry args={[7.2, 1.16, 0.22]} />
      </mesh>

      {/* South entrance wall (Z = +4.15) with doorway X[-1.1..+1.1] & 2 windows */}
      <mesh position={[-2.35, 0.5, 4.15]} material={mats.wallDado} castShadow receiveShadow>
        <boxGeometry args={[2.5, 1.0, 0.22]} />
      </mesh>
      <mesh position={[2.35, 0.5, 4.15]} material={mats.wallDado} castShadow receiveShadow>
        <boxGeometry args={[2.5, 1.0, 0.22]} />
      </mesh>
      <mesh position={[0, 2.9, 4.15]} material={mats.wallUpper} castShadow receiveShadow>
        <boxGeometry args={[7.2, 1.32, 0.2]} />
      </mesh>
      {[-3.32, -1.35, 1.35, 3.32].map((px) => (
        <mesh key={px} position={[px, 1.62, 4.15]} material={mats.wallUpper} castShadow receiveShadow>
          <boxGeometry args={[0.56, 1.28, 0.2]} />
        </mesh>
      ))}
      <mesh position={[-1.08, 1.12, 4.15]} material={mats.trim}>
        <boxGeometry args={[0.1, 2.24, 0.26]} />
      </mesh>
      <mesh position={[1.08, 1.12, 4.15]} material={mats.trim}>
        <boxGeometry args={[0.1, 2.24, 0.26]} />
      </mesh>
      <mesh position={[0, 2.24, 4.15]} material={mats.trim}>
        <boxGeometry args={[2.26, 0.1, 0.26]} />
      </mesh>
      {[-2.35, 2.35].map((wx) => (
        <group key={wx} position={[wx, 1.62, 4.15]}>
          <mesh position={[0, -0.62, 0]} material={mats.trim}>
            <boxGeometry args={[1.45, 0.06, 0.26]} />
          </mesh>
          <mesh position={[0, 0.62, 0]} material={mats.trim}>
            <boxGeometry args={[1.45, 0.06, 0.26]} />
          </mesh>
          <mesh>
            <planeGeometry args={[1.38, 1.2]} />
            <meshStandardMaterial color="#d8ecff" transparent opacity={0.14} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Left wall (X = -3.50) with 3 window openings at Z = -2.4, 0, +2.4 */}
      <mesh position={[-3.5, 0.48, 0]} material={mats.wallDado} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.96, 8.4]} />
      </mesh>
      <mesh position={[-3.5, 3.0, 0]} material={mats.wallUpper} castShadow receiveShadow>
        <boxGeometry args={[0.2, 1.12, 8.4]} />
      </mesh>
      {[
        [-3.68, 1.06],
        [-1.2, 0.92],
        [1.2, 0.92],
        [3.68, 1.06],
      ].map(([pz, len], idx) => (
        <mesh key={idx} position={[-3.5, 1.7, pz]} material={mats.wallUpper} castShadow receiveShadow>
          <boxGeometry args={[0.2, 1.48, len]} />
        </mesh>
      ))}
      {[-2.4, 0, 2.4].map((wz) => (
        <group key={wz} position={[-3.5, 1.7, wz]}>
          <mesh position={[0, 0.74, 0]} material={mats.trim}>
            <boxGeometry args={[0.26, 0.06, 1.54]} />
          </mesh>
          <mesh position={[0, -0.74, 0]} material={mats.trim}>
            <boxGeometry args={[0.28, 0.07, 1.58]} />
          </mesh>
          <mesh position={[0, 0, -0.74]} material={mats.trim}>
            <boxGeometry args={[0.24, 1.48, 0.06]} />
          </mesh>
          <mesh position={[0, 0, 0.74]} material={mats.trim}>
            <boxGeometry args={[0.24, 1.48, 0.06]} />
          </mesh>
        </group>
      ))}

      {/* Right wall (X = +3.50) with doorway at Z = 1.69..2.71, Y = 0..2.14 */}
      <mesh position={[3.5, 1.78, -1.26]} material={mats.wallUpper} castShadow receiveShadow>
        <boxGeometry args={[0.2, 3.55, 5.9]} />
      </mesh>
      <mesh position={[3.5, 0.58, -1.26]} material={mats.wallDado} receiveShadow>
        <boxGeometry args={[0.22, 1.16, 5.9]} />
      </mesh>
      <mesh position={[3.5, 1.78, 3.45]} material={mats.wallUpper} castShadow receiveShadow>
        <boxGeometry args={[0.2, 3.55, 1.5]} />
      </mesh>
      <mesh position={[3.5, 2.85, 2.2]} material={mats.wallUpper} castShadow receiveShadow>
        <boxGeometry args={[0.2, 1.42, 1.06]} />
      </mesh>

      {/* Veranda columns & fascia */}
      {[-3.8, -1.2, 1.4, 3.8].map((vz) => (
        <mesh key={vz} position={[5.15, 1.75, vz]} castShadow>
          <boxGeometry args={[0.2, 3.5, 0.2]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[4.5, 3.52, 0]} castShadow>
        <boxGeometry args={[1.6, 0.14, 8.6]} />
        <meshStandardMaterial color="#e6e1d5" roughness={0.85} />
      </mesh>

      {/* School signboard & corner rainwater drainpipes */}
      <SchoolSignboard position={[0, 2.72, 4.29]} />
      <DrainPipe position={[-3.52, 0, 4.26]} height={3.5} />
      <DrainPipe position={[3.52, 0, 4.26]} height={3.5} />

      {/* Flush Triangular Gables closing front & back roof triangles */}
      {[-4.15, 4.15].map((gz) => (
        <mesh key={gz} geometry={gableGeo} position={[0, 3.55, gz]} material={mats.wallUpper} castShadow receiveShadow />
      ))}

      {/* School Pitched Roof */}
      <mesh
        position={[0.55 - leftHalf * Math.cos(angle), 5.55 - leftHalf * Math.sin(angle), 0]}
        rotation={[0, 0, angle]}
        material={mats.roof}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[leftHalf * 2, 0.2, 9.6]} />
      </mesh>
      <mesh
        position={[0.55 + rightHalf * Math.cos(angle), 5.55 - rightHalf * Math.sin(angle), 0]}
        rotation={[0, 0, -angle]}
        material={mats.roof}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[rightHalf * 2, 0.2, 9.6]} />
      </mesh>
      <mesh position={[0.55, 5.58, 0]} castShadow>
        <boxGeometry args={[0.38, 0.22, 9.68]} />
        <meshStandardMaterial color="#6e2f21" roughness={0.85} />
      </mesh>
    </group>
  );
};
