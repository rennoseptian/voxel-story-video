import React, { useMemo } from "react";
import { paverMaterial } from "../../engine/materials/textures";
import { MATS } from "../../engine/materials/proceduralMaterials";
import { DustMotes, VolumetricLightShaft } from "../../Rongawi/RongawiProps";
import { ProceduralFutureHome } from "../ProceduralCityModels";
import { CITY } from "../cityData";

/** Future Home plot walkway, building, hinged door, light shaft & dust motes. */
export const FutureHomeZone: React.FC<{
  tSec: number;
  active: boolean;
  doorAngle: number;
  nightMode: boolean;
  porchLit: boolean;
}> = ({ tSec, active, doorAngle, nightMode, porchLit }) => {
  const mats = useMemo(
    () => ({
      alleyPave: paverMaterial([3, 2]),
      doorOak: MATS.deskOak(),
    }),
    [],
  );

  return (
    <group>
      <mesh position={[6.0, 0.03, 11.2]} material={mats.alleyPave} receiveShadow>
        <boxGeometry args={[3.6, 0.06, 2.0]} />
      </mesh>
      <group position={CITY.futureHome.pos} rotation={[0, CITY.futureHome.rotY, 0]}>
        <ProceduralFutureHome
          nightMode={nightMode}
          porchLit={porchLit}
          castLight={porchLit}
        />
        {/* Hinged Light-Oak Front Door inside X[-2.33..-1.27], Z=3.50 */}
        <group position={[-2.29, 0, 3.5]} rotation={[0, doorAngle, 0]}>
          <mesh position={[0.49, 1.08, 0]} material={mats.doorOak} castShadow>
            <boxGeometry args={[0.98, 2.15, 0.08]} />
          </mesh>
          <mesh position={[0.86, 1.02, -0.05]}>
            <boxGeometry args={[0.06, 0.14, 0.06]} />
            <meshStandardMaterial color="#f5c542" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
        {active && (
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
    </group>
  );
};
