import React, { useMemo } from "react";
import {
  ceramicTileMaterial,
  plasterMaterial,
  woodPlankMaterial,
} from "../../engine/materials/textures";
import { HousePlanters, PorchLamp } from "../IndonesianProps";

/** Procedural Future Home (pure Three.js + procedural textures). */
export const ProceduralFutureHome: React.FC<{
  nightMode?: boolean;
  porchLit?: boolean;
  castLight?: boolean;
}> = ({ nightMode = false, porchLit, castLight }) => {
  const isPorchLit = porchLit ?? nightMode;
  const shouldCast = castLight ?? isPorchLit;
  const mats = useMemo(
    () => ({
      wall: plasterMaterial("#f2ece1", [2.5, 1.2]),
      floor: ceramicTileMaterial("#d9d2c7", [4, 4]),
      wood: woodPlankMaterial("#c99a69", [2, 2]),
    }),
    [],
  );

  return (
    <group>
      {/* Raised floor plinth */}
      <mesh position={[0, 0.11, 0.1]} material={mats.floor} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.22, 6.8]} />
      </mesh>
      {/* Warm wooden porch deck */}
      <mesh position={[0, 0.06, 4.05]} material={mats.wood} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.12, 1.2]} />
      </mesh>
      {/* Back & side walls */}
      <mesh position={[0, 1.62, -3.2]} material={mats.wall} castShadow receiveShadow>
        <boxGeometry args={[7.4, 2.84, 0.2]} />
      </mesh>
      {[-3.6, 3.6].map((sx) => (
        <mesh key={sx} position={[sx, 1.62, 0.15]} material={mats.wall} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2.84, 6.9]} />
        </mesh>
      ))}
      {/* Front wall (Z = 3.50) with doorway X[-2.33..-1.27] */}
      <mesh position={[-2.96, 1.62, 3.5]} material={mats.wall} castShadow receiveShadow>
        <boxGeometry args={[1.28, 2.84, 0.2]} />
      </mesh>
      <mesh position={[-1.8, 2.58, 3.5]} material={mats.wall} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.88, 0.2]} />
      </mesh>
      <mesh position={[1.15, 1.62, 3.5]} material={mats.wall} castShadow receiveShadow>
        <boxGeometry args={[4.9, 2.84, 0.2]} />
      </mesh>
      {/* Wood slat accent panel next to door */}
      {[-0.8, -0.56, -0.32, -0.08].map((wx) => (
        <mesh key={wx} position={[wx, 1.6, 3.62]} material={mats.wood} castShadow>
          <boxGeometry args={[0.12, 2.6, 0.08]} />
        </mesh>
      ))}
      {/* Large warm picture window */}
      <group position={[1.4, 1.55, 3.62]}>
        <mesh>
          <boxGeometry args={[2.1, 1.45, 0.08]} />
          <meshStandardMaterial color="#3c4248" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.92, 1.28]} />
          <meshStandardMaterial
            color={nightMode ? "#ffe4b5" : "#d9eaf7"}
            emissive={nightMode ? "#ffb85c" : "#ffe2ad"}
            emissiveIntensity={nightMode ? 1.25 : 0.22}
            roughness={0.2}
          />
        </mesh>
      </group>
      {/* Modern cantilevered overhang & roof */}
      <mesh position={[0, 3.12, 0.45]} castShadow receiveShadow>
        <boxGeometry args={[8.1, 0.26, 8.2]} />
        <meshStandardMaterial color="#3f4a56" roughness={0.72} />
      </mesh>
      <mesh position={[0, 3.28, 0.45]} material={mats.wood}>
        <boxGeometry args={[8.14, 0.08, 8.24]} />
      </mesh>
      {/* Cozy sofa inside */}
      <group position={[1.0, 0.22, 0.4]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[2.0, 0.44, 0.85]} />
          <meshStandardMaterial color="#6a8579" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.56, -0.32]} castShadow>
          <boxGeometry args={[2.0, 0.5, 0.22]} />
          <meshStandardMaterial color="#587065" roughness={0.88} />
        </mesh>
      </group>

      {/* Modern minimalist front yard fence & entry gate aligned with oak door X[-2.33..-1.27] */}
      <group>
        <mesh position={[-3.12, 0.42, 4.95]} material={mats.wall} castShadow receiveShadow>
          <boxGeometry args={[1.36, 0.84, 0.16]} />
        </mesh>
        <mesh position={[-3.12, 0.87, 4.95]} material={mats.wood}>
          <boxGeometry args={[1.4, 0.06, 0.2]} />
        </mesh>
        <mesh position={[1.28, 0.42, 4.95]} material={mats.wall} castShadow receiveShadow>
          <boxGeometry args={[4.86, 0.84, 0.16]} />
        </mesh>
        <mesh position={[1.28, 0.87, 4.95]} material={mats.wood}>
          <boxGeometry args={[4.9, 0.06, 0.2]} />
        </mesh>
        {[-2.42, -1.16].map((px) => (
          <group key={px} position={[px, 0, 4.95]}>
            <mesh position={[0, 0.56, 0]} material={mats.wall} castShadow>
              <boxGeometry args={[0.26, 1.12, 0.26]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={mats.wood}>
              <boxGeometry args={[0.32, 0.07, 0.32]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-1.8, 0.03, 4.7]} material={mats.floor} receiveShadow>
          <boxGeometry args={[1.25, 0.06, 0.9]} />
        </mesh>
      </group>

      {/* Future Home micro-details */}
      <PorchLamp position={[-1.02, 2.15, 3.6]} lit={isPorchLit} castLight={shouldCast} />
      <HousePlanters position={[2.6, 0.12, 4.12]} />
    </group>
  );
};
