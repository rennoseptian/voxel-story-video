import React, { useMemo } from "react";
import {
  brickMaterial,
  plasterMaterial,
  roofTileMaterial,
  woodPlankMaterial,
} from "../../engine/materials/textures";
import {
  DrainPipe,
  PlnMeter,
  PorchLamp,
  TrashBin,
} from "../IndonesianProps";
import { makeGableGeo, V3 } from "./shared";

const HOUSE_PALETTES = [
  { wall: "#efe6d5", trim: "#c7b89e", roof: "#b3543d", door: "#6b4730", dado: "#a79d8e" }, // warm cream
  { wall: "#dde6dc", trim: "#b2c2b0", roof: "#9c4e3d", door: "#5c4132", dado: "#8fa38e" }, // soft sage
  { wall: "#e8dfd5", trim: "#c2b0a1", roof: "#6e4d42", door: "#4f3728", dado: "#9e8e80" }, // muted sandstone
  { wall: "#dce3ea", trim: "#adb9c4", roof: "#4f5f70", door: "#574033", dado: "#8a99a8" }, // dusty blue
  { wall: "#f0e1cf", trim: "#c9b399", roof: "#a85636", door: "#61422c", dado: "#b0967b" }, // soft peach
  { wall: "#e6e0d2", trim: "#bdb5a2", roof: "#85523b", door: "#593e2b", dado: "#99907d" }, // pale ochre
];

/** Stylized Indonesian single-story neighborhood house (pure Three.js + procedural canvas textures). */
export const ProceduralSariHouse: React.FC<{
  position: V3;
  rotY: number;
  scale?: number;
  variant?: number;
  nightMode?: boolean;
  porchLit?: boolean;
  castLight?: boolean;
  hideFrontFence?: boolean;
}> = ({
  position,
  rotY,
  scale = 1,
  variant = 0,
  nightMode = false,
  porchLit,
  castLight = false,
  hideFrontFence = false,
}) => {
  const isPorchLit = porchLit ?? nightMode;
  const pal = HOUSE_PALETTES[Math.abs(variant) % HOUSE_PALETTES.length];
  const mats = useMemo(
    () => ({
      wall: plasterMaterial(pal.wall, [2, 1]),
      dado: plasterMaterial(pal.dado, [2, 0.5]),
      trim: plasterMaterial(pal.trim, [1, 1]),
      roof: roofTileMaterial(pal.roof, [3.5, 1.8]),
      door: woodPlankMaterial(pal.door, [1, 2]),
      brick: brickMaterial([2, 0.6]),
    }),
    [pal],
  );
  const gableGeo = useMemo(() => makeGableGeo(2.6, 1.42, 0.18), []);

  // Roof math: ridge at [0, 4.18, -0.1], angle ±0.48 rad
  const angle = 0.48;
  const halfLen = 1.725;
  const slopeZ = halfLen * Math.cos(angle);
  const slopeY = 4.18 - halfLen * Math.sin(angle);

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {/* Raised plinth */}
      <mesh position={[0, 0.1, 0.2]} material={mats.brick} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.2, 6.2]} />
      </mesh>
      {/* Main body */}
      <mesh position={[0, 1.5, -0.1]} material={mats.wall} castShadow receiveShadow>
        <boxGeometry args={[6.0, 2.6, 5.2]} />
      </mesh>
      {/* Lower dado band */}
      <mesh position={[0, 0.55, -0.1]} material={mats.dado} receiveShadow>
        <boxGeometry args={[6.04, 0.7, 5.24]} />
      </mesh>
      {/* Front terrace overhang & pillars */}
      <mesh position={[0, 2.52, 2.95]} material={mats.roof} castShadow receiveShadow>
        <boxGeometry args={[6.3, 0.14, 1.2]} />
      </mesh>
      {[-2.85, 2.85].map((px) => (
        <mesh key={px} position={[px, 1.32, 3.22]} material={mats.trim} castShadow>
          <boxGeometry args={[0.16, 2.28, 0.16]} />
        </mesh>
      ))}
      {/* Front door */}
      <group position={[-1.4, 0.2, 2.52]}>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[1.05, 2.0, 0.08]} />
          <meshStandardMaterial color="#3c2b20" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.0, 0.03]} material={mats.door}>
          <boxGeometry args={[0.92, 1.9, 0.05]} />
        </mesh>
        <mesh position={[0.33, 0.96, 0.08]}>
          <boxGeometry args={[0.06, 0.12, 0.05]} />
          <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      {/* Front windows */}
      {[0.7, 2.0].map((wx) => (
        <group key={wx} position={[wx, 1.45, 2.52]}>
          <mesh>
            <boxGeometry args={[1.02, 1.06, 0.08]} />
            <meshStandardMaterial color="#3c2f27" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[0.84, 0.88]} />
            <meshStandardMaterial
              color={nightMode ? "#ffdfad" : "#c8dceb"}
              emissive={nightMode ? "#ffb347" : "#ffcf8c"}
              emissiveIntensity={nightMode ? 1.15 : 0.14}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[0.86, 0.05, 0.025]} />
            <meshStandardMaterial color="#3c2f27" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[0.05, 0.9, 0.025]} />
            <meshStandardMaterial color="#3c2f27" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Fixed Pitched Indonesian tiled roof (back -Z slopes down with -angle, front +Z slopes down with +angle) */}
      <mesh position={[0, slopeY, -0.1 - slopeZ]} rotation={[-angle, 0, 0]} material={mats.roof} castShadow receiveShadow>
        <boxGeometry args={[6.7, 0.18, halfLen * 2]} />
      </mesh>
      <mesh position={[0, slopeY, -0.1 + slopeZ]} rotation={[angle, 0, 0]} material={mats.roof} castShadow receiveShadow>
        <boxGeometry args={[6.7, 0.18, halfLen * 2]} />
      </mesh>
      {/* Roof ridge cap */}
      <mesh position={[0, 4.2, -0.1]} castShadow>
        <boxGeometry args={[6.76, 0.18, 0.34]} />
        <meshStandardMaterial color="#6e3225" roughness={0.85} />
      </mesh>
      {/* Flush triangular gable walls (left & right ends) */}
      {[-2.92, 2.92].map((gx) => (
        <mesh
          key={gx}
          geometry={gableGeo}
          position={[gx, 2.76, -0.1]}
          rotation={[0, Math.PI / 2, 0]}
          material={mats.wall}
          castShadow
          receiveShadow
        />
      ))}
      {/* Porch planter */}
      <group position={[2.25, 0.35, 2.95]}>
        <mesh castShadow>
          <boxGeometry args={[0.46, 0.3, 0.46]} />
          <meshStandardMaterial color="#9c5a3c" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <dodecahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color="#4f7d3a" roughness={0.9} />
        </mesh>
      </group>

      {/* Stone entry walkway from yard gate/fence to front door */}
      <mesh position={[-1.4, 0.03, 3.65]} material={mats.brick} receiveShadow>
        <boxGeometry args={[1.2, 0.06, 1.35]} />
      </mesh>

      {/* Low front yard fence & gate (hidden when Main Street outer fence/RongawiGate serves as fence) */}
      {!hideFrontFence && (
        <group>
          <mesh position={[-2.65, 0.42, 4.0]} material={mats.wall} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.84, 0.16]} />
          </mesh>
          <mesh position={[-2.65, 0.87, 4.0]} material={mats.brick}>
            <boxGeometry args={[1.24, 0.06, 0.22]} />
          </mesh>
          <mesh position={[1.25, 0.42, 4.0]} material={mats.wall} castShadow receiveShadow>
            <boxGeometry args={[4.0, 0.84, 0.16]} />
          </mesh>
          <mesh position={[1.25, 0.87, 4.0]} material={mats.brick}>
            <boxGeometry args={[4.04, 0.06, 0.22]} />
          </mesh>
          {[-3.25, 3.25].map((sx) => (
            <group key={sx}>
              <mesh position={[sx, 0.42, 3.25]} material={mats.wall} castShadow receiveShadow>
                <boxGeometry args={[0.16, 0.84, 1.5]} />
              </mesh>
              <mesh position={[sx, 0.87, 3.25]} material={mats.brick}>
                <boxGeometry args={[0.22, 0.06, 1.54]} />
              </mesh>
            </group>
          ))}
          {[-2.02, -0.78].map((px) => (
            <group key={px} position={[px, 0, 4.0]}>
              <mesh position={[0, 0.56, 0]} material={mats.trim} castShadow>
                <boxGeometry args={[0.28, 1.12, 0.28]} />
              </mesh>
              <mesh position={[0, 1.15, 0]} material={mats.brick}>
                <boxGeometry args={[0.34, 0.08, 0.34]} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Indonesian neighborhood micro-details */}
      <PlnMeter position={[-2.35, 1.35, 2.56]} />
      <PorchLamp position={[-0.65, 2.08, 2.5]} lit={isPorchLit} castLight={castLight} />
      <DrainPipe position={[2.95, 0.2, 2.56]} height={2.3} />
      <TrashBin position={[-2.55, 0, 3.65]} color={variant % 2 === 0 ? "#2f6b47" : "#2d5c8a"} />
    </group>
  );
};
