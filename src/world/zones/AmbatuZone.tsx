import React, { useMemo } from "react";
import * as THREE from "three";
import {
  brickMaterial,
  paverMaterial,
  plasterMaterial,
} from "../../engine/materials/textures";
import { MATS } from "../../engine/materials/proceduralMaterials";
import { ContactShadow } from "../../engine/scenes/SceneryLife";
import { DustMotes, HouseWindowSilhouettes } from "../../Rongawi/RongawiProps";
import { ProceduralAmbatuHouse } from "../ProceduralCityModels";
import { CITY } from "../cityData";

/** Gang Ambatu alleyway + Ambatu's 2-story Loteng house, door, windows & interior props. */
export const AmbatuZone: React.FC<{
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
  active: boolean;
  doorAngle: number;
  flicker: number;
  silhouettes: boolean;
  stairFlicker: number;
  nightMode: boolean;
  porchLit: boolean;
}> = React.memo(({ tSec, timeRef, active, doorAngle, flicker, silhouettes, stairFlicker, nightMode, porchLit }) => {
  const mats = useMemo(
    () => ({
      alleyPave: paverMaterial([3, 2]),
      doorOak: MATS.deskOak(),
      plasterWall: plasterMaterial("#cfc9bd", [3, 1]),
      brickCap: brickMaterial([2, 1]),
    }),
    [],
  );

  return (
    <group>
      {/* Gang Ambatu Pedestrian Alleyway (X: 4.25..11.57, Z: -5.54..-1.13) meeting Ambatu's front fence flush */}
      <mesh position={[7.91, 0.02, -3.335]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[7.32, 0.08, 4.41]} />
      </mesh>
      <mesh position={[7.96, 0.54, -5.62]} material={mats.plasterWall} castShadow receiveShadow>
        <boxGeometry args={[7.22, 0.84, 0.16]} />
      </mesh>
      <mesh position={[7.96, 0.99, -5.62]} material={mats.brickCap}>
        <boxGeometry args={[7.22, 0.06, 0.22]} />
      </mesh>
      <mesh position={[7.96, 0.54, -1.05]} material={mats.plasterWall} castShadow receiveShadow>
        <boxGeometry args={[7.22, 0.84, 0.16]} />
      </mesh>
      <mesh position={[7.96, 0.99, -1.05]} material={mats.brickCap}>
        <boxGeometry args={[7.22, 0.06, 0.22]} />
      </mesh>

      {/* AMBATU'S 2-STORY LOTENG HOUSE */}
      <group position={CITY.ambatuHouse.pos} rotation={[0, CITY.ambatuHouse.rotY, 0]}>
        <ProceduralAmbatuHouse
          nightMode={nightMode}
          porchLit={porchLit}
          castLight={porchLit}
        />

        {/* Hinged Oak Front Door */}
        <group position={[-2.28, 0, 3.4]} rotation={[0, doorAngle, 0]}>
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

        {/* Front Window + Animated Parent Silhouettes */}
        <HouseWindowSilhouettes
          position={[1.2, 1.575, 3.4]}
          rotationY={0}
          glow={0.45 + flicker * 0.9}
          tSec={tSec}
          moving={silhouettes}
          width={1.24}
          height={1.04}
        />

        {/* Upper 2nd-floor Loteng Attic Window */}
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

        {/* Stairwell side window midnight glazing */}
        {nightMode && (
          <mesh position={[-3.48, 1.55, -0.2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.15, 1.04]} />
            <meshStandardMaterial color="#0b1528" emissive="#1b3158" emissiveIntensity={0.4} roughness={0.25} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Sandals inside entryway */}
        <mesh position={[-1.4, 0.25, 2.55]} castShadow>
          <boxGeometry args={[0.14, 0.05, 0.26]} />
          <meshStandardMaterial color="#3e5c76" roughness={0.85} />
        </mesh>
        <mesh position={[-1.22, 0.25, 2.57]} castShadow>
          <boxGeometry args={[0.14, 0.05, 0.26]} />
          <meshStandardMaterial color="#3e5c76" roughness={0.85} />
        </mesh>

        {/* Dining plate, rice, fried egg, glass & pendant lamp */}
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
              emissiveIntensity={nightMode ? 0.18 : 0.75}
              roughness={0.4}
            />
          </mesh>
          <ContactShadow radius={0.9} opacity={0.3} pos={[0, 0.01, 0]} />
        </group>

        {/* Zone-scoped interior lighting */}
        {active && !nightMode && (
          <pointLight
            position={[-0.6, 2.0, 2.8]}
            color={stairFlicker > 0.35 ? "#ff8a65" : "#ffd08a"}
            intensity={2.4 + stairFlicker * 1.4}
            distance={10}
            decay={1.5}
          />
        )}
        {active && nightMode && (
          <>
            <pointLight
              position={[0.1, 1.35, -0.8]}
              color={stairFlicker > 0.35 ? "#ff7043" : "#ffca80"}
              intensity={4.2 + stairFlicker * 3.2}
              distance={9}
              decay={1.6}
            />
            <pointLight position={[-1.7, 2.2, 0.4]} color="#88a8dc" intensity={3.4} distance={8} decay={1.5} />
            <pointLight position={[-1.0, 1.5, 1.4]} color="#a9c0ea" intensity={3.0} distance={8} decay={1.4} />
          </>
        )}
        <DustMotes tSec={tSec} timeRef={timeRef} center={[0, 1.4, 0.5]} spread={[4.5, 2.0, 4.5]} count={16} opacity={nightMode ? 0.22 : 0.28} />
      </group>
    </group>
  );
});
