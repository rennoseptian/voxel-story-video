import React, { useMemo } from "react";
import {
  brickMaterial,
  ceramicTileMaterial,
  plasterMaterial,
  roofTileMaterial,
  woodPlankMaterial,
} from "../../engine/materials/textures";
import {
  Clothesline,
  DrainPipe,
  HousePlanters,
  PlnMeter,
  PorchLamp,
  TinAwning,
  TrashBin,
} from "../IndonesianProps";
import { makeGableGeo } from "./shared";

/**
 * Procedural Ambatu 2-story Loteng House (pure Three.js + procedural textures).
 * Fixed pitched roof orientation + flush triangular gables!
 */
export const ProceduralAmbatuHouse: React.FC<{
  nightMode?: boolean;
  porchLit?: boolean;
  castLight?: boolean;
}> = ({ nightMode = false, porchLit, castLight }) => {
  const isPorchLit = porchLit ?? nightMode;
  const shouldCast = castLight ?? isPorchLit;
  const mats = useMemo(
    () => ({
      wallOuter: plasterMaterial("#d4ccc0", [2.5, 1.2]),
      wallLower: plasterMaterial("#8e887f", [2.5, 0.6]),
      wallAttic: plasterMaterial("#c4bcb0", [2, 1]),
      floor: ceramicTileMaterial("#b5afa5", [4, 4]),
      wood: woodPlankMaterial("#69462f", [2, 1]),
      woodDark: woodPlankMaterial("#4f3524", [1.5, 1]),
      roof: roofTileMaterial("#8d4736", [4, 2]),
      brick: brickMaterial([2.5, 0.6]),
    }),
    [],
  );
  const gableGeo = useMemo(() => makeGableGeo(2.7, 1.29, 0.2), []);

  // Roof underside over z = -0.2 ± 2.70 is at y = 4.51m; 2nd-floor box top is 4.40m
  const angle = 0.4;
  const halfLen = 1.92;
  const slopeZ = halfLen * Math.cos(angle);
  const slopeY = 5.75 - halfLen * Math.sin(angle);

  return (
    <group>
      {/* Raised interior floor slab (Y = 0..0.22) */}
      <mesh position={[0, 0.11, 0.1]} material={mats.floor} receiveShadow castShadow>
        <boxGeometry args={[7.1, 0.22, 6.6]} />
      </mesh>
      {/* Front entry step */}
      <mesh position={[0, 0.055, 3.85]} material={mats.brick} receiveShadow castShadow>
        <boxGeometry args={[7.1, 0.11, 1.0]} />
      </mesh>

      {/* Back & right walls */}
      <mesh position={[0, 1.56, -3.2]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[7.1, 2.72, 0.2]} />
      </mesh>
      <mesh position={[3.5, 1.56, 0.1]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[0.2, 2.72, 6.8]} />
      </mesh>

      {/* Left wall (X = -3.5) with stairwell window opening at Z = -0.2 */}
      <mesh position={[-3.5, 0.62, 0.1]} material={mats.wallLower} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.82, 6.8]} />
      </mesh>
      <mesh position={[-3.5, 2.5, 0.1]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.86, 6.8]} />
      </mesh>
      <mesh position={[-3.5, 1.55, -2.0]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[0.2, 1.04, 2.45]} />
      </mesh>
      <mesh position={[-3.5, 1.55, 1.9]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[0.2, 1.04, 3.05]} />
      </mesh>

      {/* Front wall (Z = +3.40) with doorway X[-2.28..-1.30] and window X[0.58..1.82], Y[1.05..2.10] */}
      <mesh position={[-2.92, 1.56, 3.4]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[1.28, 2.72, 0.2]} />
      </mesh>
      <mesh position={[-1.79, 2.53, 3.4]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.78, 0.2]} />
      </mesh>
      <mesh position={[-0.36, 1.56, 3.4]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[1.88, 2.72, 0.2]} />
      </mesh>
      <mesh position={[1.2, 0.63, 3.4]} material={mats.wallLower} castShadow receiveShadow>
        <boxGeometry args={[1.24, 0.84, 0.2]} />
      </mesh>
      <mesh position={[1.2, 2.51, 3.4]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[1.24, 0.82, 0.2]} />
      </mesh>
      <mesh position={[2.68, 1.56, 3.4]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[1.72, 2.72, 0.2]} />
      </mesh>

      {/* Front terrace overhang & posts */}
      <mesh position={[0, 2.66, 3.92]} material={mats.roof} castShadow receiveShadow>
        <boxGeometry args={[7.4, 0.14, 1.1]} />
      </mesh>
      {[-3.35, 3.35].map((px) => (
        <mesh key={px} position={[px, 1.38, 4.25]} material={mats.wallLower} castShadow>
          <boxGeometry args={[0.16, 2.56, 0.16]} />
        </mesh>
      ))}

      {/* Dining Table centered at [1.40, 0, 0.90], top surface at Y = 0.79 */}
      <group position={[1.4, 0, 0.9]}>
        <mesh position={[0, 0.76, 0]} material={mats.wood} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.06, 0.95]} />
        </mesh>
        {[
          [-0.58, -0.36],
          [0.58, -0.36],
          [-0.58, 0.36],
          [0.58, 0.36],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.49, lz]} material={mats.woodDark} castShadow>
            <boxGeometry args={[0.08, 0.54, 0.08]} />
          </mesh>
        ))}
        {[-0.55, 0.55].map((cz) => (
          <mesh key={cz} position={[0, 0.42, cz]} material={mats.woodDark} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.42, 0.38]} />
          </mesh>
        ))}
      </group>

      {/* Wooden stairs to 2nd floor loteng along left interior */}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[-2.55, 0.34 + i * 0.25, 0.9 - i * 0.3]} material={mats.wood} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.08, 0.28]} />
        </mesh>
      ))}
      <mesh position={[-2.0, 1.55, -0.45]} rotation={[0.68, 0, 0]} material={mats.woodDark}>
        <boxGeometry args={[0.07, 0.08, 3.6]} />
      </mesh>

      {/* 1st-floor ceiling / 2nd-floor deck */}
      <mesh position={[0, 2.92, 0.1]} material={mats.wallOuter} castShadow receiveShadow>
        <boxGeometry args={[7.2, 0.18, 6.8]} />
      </mesh>

      {/* 2nd-floor Loteng Attic box (Y: 2.98..4.40, tucked under roof eaves at 4.51m) */}
      <mesh position={[0, 3.69, -0.2]} material={mats.wallAttic} castShadow receiveShadow>
        <boxGeometry args={[6.4, 1.42, 5.4]} />
      </mesh>

      {/* Flush Triangular Gables closing roof ends (base Y=4.38, peak Y=5.67) */}
      {[-3.11, 3.11].map((gx) => (
        <mesh
          key={gx}
          geometry={gableGeo}
          position={[gx, 4.38, -0.2]}
          rotation={[0, Math.PI / 2, 0]}
          material={mats.wallAttic}
          castShadow
          receiveShadow
        />
      ))}

      {/* Pitched terracotta roof */}
      <mesh position={[0, slopeY, -0.2 - slopeZ]} rotation={[-angle, 0, 0]} material={mats.roof} castShadow receiveShadow>
        <boxGeometry args={[7.4, 0.2, halfLen * 2]} />
      </mesh>
      <mesh position={[0, slopeY, -0.2 + slopeZ]} rotation={[angle, 0, 0]} material={mats.roof} castShadow receiveShadow>
        <boxGeometry args={[7.4, 0.2, halfLen * 2]} />
      </mesh>
      <mesh position={[0, 5.77, -0.2]} castShadow>
        <boxGeometry args={[7.46, 0.2, 0.36]} />
        <meshStandardMaterial color="#5e2d22" roughness={0.88} />
      </mesh>

      {/* Ambatu low yard fence & entry gate aligned with oak door X[-2.28..-1.30] */}
      <group>
        <mesh position={[-3.05, 0.42, 4.85]} material={mats.wallLower} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.84, 0.16]} />
        </mesh>
        <mesh position={[-3.05, 0.87, 4.85]} material={mats.brick}>
          <boxGeometry args={[1.24, 0.06, 0.22]} />
        </mesh>
        <mesh position={[1.22, 0.42, 4.85]} material={mats.wallLower} castShadow receiveShadow>
          <boxGeometry args={[4.76, 0.84, 0.16]} />
        </mesh>
        <mesh position={[1.22, 0.87, 4.85]} material={mats.brick}>
          <boxGeometry args={[4.8, 0.06, 0.22]} />
        </mesh>
        {[-2.42, -1.18].map((px) => (
          <group key={px} position={[px, 0, 4.85]}>
            <mesh position={[0, 0.56, 0]} material={mats.wallOuter} castShadow>
              <boxGeometry args={[0.28, 1.12, 0.28]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={mats.brick}>
              <boxGeometry args={[0.34, 0.08, 0.34]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-1.8, 0.03, 4.58]} material={mats.brick} receiveShadow>
          <boxGeometry args={[1.25, 0.06, 0.9]} />
        </mesh>
      </group>

      {/* Indonesian home micro-details */}
      <PlnMeter position={[-2.78, 1.4, 3.56]} />
      <PorchLamp position={[-1.02, 2.15, 3.5]} lit={isPorchLit} castLight={shouldCast} />
      <DrainPipe position={[3.42, 0.22, 3.52]} height={2.45} />
      <TinAwning position={[1.2, 2.38, 3.74]} width={1.55} />
      <TrashBin position={[-2.95, 0, 4.45]} color="#3b4c5e" />
      <Clothesline position={[2.2, 0.22, 4.12]} />
      <HousePlanters position={[0.15, 0.22, 3.92]} />
    </group>
  );
};
