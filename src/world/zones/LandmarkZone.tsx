import React, { useMemo } from "react";
import { paverMaterial, roofTileMaterial, woodPlankMaterial } from "../../engine/materials/textures";
import { FoodCart, LampPost } from "../../engine/scenes/StreetKit";
import { TrashBin } from "../IndonesianProps";
import { ProceduralMasjid } from "../models/Masjid";
import { RukoRow, RukoSpec } from "../models/Ruko";
import { CITY } from "../cityData";

const RUKO_TIMUR: RukoSpec[] = [
  {
    title: "WARKOP RONGAWI",
    subtitle: "KOPI • INDOMIE • GORENGAN",
    wallColor: "#efe4cf",
    accentColor: "#4a3324",
    signBg: "#244d38",
    signFg: "#fff4cf",
    awningA: "#2d6b4a",
    awningB: "#f5f1e6",
    hasWaterTank: true,
  },
  {
    title: "GEPREK MAS FUAD",
    subtitle: "PEDAS LEVEL 1–10",
    wallColor: "#f2dfd1",
    accentColor: "#9c3f1d",
    signBg: "#c9421c",
    signFg: "#fff7db",
    awningA: "#e69a28",
    awningB: "#fff7e8",
  },
  {
    title: "FOTOKOPI & ATK",
    subtitle: "PRINT • JILID • LAMINATING",
    wallColor: "#dce6f0",
    accentColor: "#254e7a",
    signBg: "#1e5aa8",
    signFg: "#ffffff",
    awningA: "#246eb9",
    awningB: "#f0f4f8",
  },
  {
    title: "LAUNDRY KINCLONG",
    subtitle: "CUCI SETRIKA EXPRESS",
    wallColor: "#dff0ec",
    accentColor: "#1f6e68",
    signBg: "#177d76",
    signFg: "#f2fffe",
    awningA: "#29a399",
    awningB: "#f7fffd",
    hasWaterTank: true,
  },
];

const RUKO_SELATAN: RukoSpec[] = [
  {
    title: "BENGKEL RONGAWI",
    subtitle: "SERVIS • TAMBAL BAN",
    wallColor: "#d9dde3",
    accentColor: "#394452",
    signBg: "#2c3645",
    signFg: "#ffd452",
    awningA: "#c43b31",
    awningB: "#f0f0f0",
  },
  {
    title: "JAYA ELEKTRONIK",
    subtitle: "LAMPU • KABEL • SERVICE",
    wallColor: "#e4e8f2",
    accentColor: "#1e3d78",
    signBg: "#1a4ea3",
    signFg: "#fff9de",
    awningA: "#2563eb",
    awningB: "#f5f7fc",
    hasWaterTank: true,
  },
  {
    title: "WARUNG BU SARI",
    subtitle: "SEMBAKO • ES TEH",
    wallColor: "#e8ede0",
    accentColor: "#4f6b3c",
    signBg: "#3d6b2d",
    signFg: "#fff6d6",
    awningA: "#d96b38",
    awningB: "#fdf6ec",
  },
];

/** Wooden park bench facing local +Z. */
const ParkBench: React.FC<{ pos: [number, number, number]; rotY: number }> = ({ pos, rotY }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.55, 0.08, 0.46]} />
      <meshStandardMaterial color="#825634" roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.72, -0.2]} rotation={[-0.18, 0, 0]} castShadow>
      <boxGeometry args={[1.55, 0.36, 0.07]} />
      <meshStandardMaterial color="#754c2e" roughness={0.82} />
    </mesh>
    {[-0.62, 0.62].map((lx) => (
      <mesh key={lx} position={[lx, 0.21, 0]} castShadow>
        <boxGeometry args={[0.1, 0.42, 0.4]} />
        <meshStandardMaterial color="#2c3036" roughness={0.65} metalness={0.45} />
      </mesh>
    ))}
  </group>
);

/** Cozy flowering-meadow park ("Taman Rongawi") SW of Bundaran with gazebo, plaza & benches. */
const TamanRongawi: React.FC<{ lit: boolean; disableLights?: boolean }> = ({ lit, disableLights = false }) => {
  const plazaMat = useMemo(() => paverMaterial([4, 4]), []);
  const walkMat = useMemo(() => paverMaterial([1.5, 4]), []);
  const deckMat = useMemo(() => woodPlankMaterial("#8d613b", [2, 2]), []);
  const roofMat = useMemo(() => roofTileMaterial("#9e432c", [3, 2]), []);

  return (
    <group position={CITY.taman.pos}>
      {/* Circular central plaza paving (leaves outer meadow lush & full of flowers!) */}
      <mesh position={[0, 0.02, 0]} material={plazaMat} receiveShadow>
        <cylinderGeometry args={[3.9, 3.9, 0.08, 24]} />
      </mesh>
      {/* Walkway connecting north to Jl. Rongawi Barat sidewalk (world Z = 49.25) */}
      <mesh position={[0, 0.02, -5.85]} material={walkMat} receiveShadow>
        <boxGeometry args={[2.1, 0.08, 4.3]} />
      </mesh>
      {/* Walkway connecting east to Bundaran/Ruko side */}
      <mesh position={[5.6, 0.02, 0]} material={walkMat} receiveShadow>
        <boxGeometry args={[3.8, 0.08, 1.8]} />
      </mesh>

      {/* Cozy wooden gazebo / pendopo in the center */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.1, 0]} material={deckMat} receiveShadow castShadow>
          <boxGeometry args={[3.4, 0.16, 3.4]} />
        </mesh>
        {[-1.45, 1.45].flatMap((px) =>
          [-1.45, 1.45].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, 1.45, pz]} castShadow>
              <boxGeometry args={[0.18, 2.55, 0.18]} />
              <meshStandardMaterial color="#593922" roughness={0.8} />
            </mesh>
          )),
        )}
        {/* Low wooden railings along back/sides (front +Z & -Z open to walk in) */}
        {[-1.45, 1.45].map((sx) => (
          <mesh key={sx} position={[sx, 0.72, 0]} castShadow>
            <boxGeometry args={[0.08, 0.1, 2.72]} />
            <meshStandardMaterial color="#6b4429" roughness={0.82} />
          </mesh>
        ))}
        {/* Pyramid terracotta tile roof */}
        <mesh position={[0, 3.25, 0]} rotation={[0, Math.PI / 4, 0]} material={roofMat} castShadow>
          <cylinderGeometry args={[0.2, 3.15, 1.32, 4]} />
        </mesh>
        {/* Warm hanging pendant lantern inside gazebo */}
        <mesh position={[0, 2.38, 0]}>
          <sphereGeometry args={[0.15, 10, 8]} />
          <meshStandardMaterial
            color={lit ? "#fff1c7" : "#dcd8cc"}
            emissive={lit ? "#ffca6e" : "#000000"}
            emissiveIntensity={lit ? 2.2 : 0}
            toneMapped={!lit}
          />
        </mesh>
        {lit && !disableLights && <pointLight position={[0, 2.15, 0]} color="#ffd28a" intensity={12} distance={18} decay={1.45} />}
      </group>

      {/* 4 benches facing the gazebo plaza */}
      <ParkBench pos={[0, 0.06, 3.15]} rotY={Math.PI} />
      <ParkBench pos={[-3.15, 0.06, 0]} rotY={Math.PI / 2} />
      <ParkBench pos={[3.15, 0.06, -1.9]} rotY={-Math.PI / 2} />
      <ParkBench pos={[-1.95, 0.06, -3.15]} rotY={0} />

      {/* Entrance park streetlamp (non-casting or gentle visual halo to stay light on GPU) */}
      <LampPost pos={[1.55, 0, -6.9]} arm={-1} lit={lit} castLight={false} />
    </group>
  );
};

/**
 * Tahap 2 landmarks around Bundaran Rongawi:
 * Masjid Al-Ikhlas (NW), Taman Rongawi flowering park (SW), Ruko Timur (NE), Ruko Selatan (SE).
 */
export const LandmarkZone: React.FC<{
  nightMode: boolean;
  duskMode: boolean;
  disableLights?: boolean;
}> = ({ nightMode, duskMode, disableLights = false }) => {
  return (
    <group>
      <ProceduralMasjid
        position={CITY.masjid.pos}
        rotY={CITY.masjid.rotY}
        nightMode={nightMode}
        duskMode={duskMode}
        disableLights={disableLights}
      />
      <TamanRongawi lit={nightMode || duskMode} disableLights={disableLights} />
      <RukoRow
        position={CITY.rukoTimur.pos}
        rotY={CITY.rukoTimur.rotY}
        shops={RUKO_TIMUR}
        nightMode={nightMode}
        duskMode={duskMode}
      />
      <RukoRow
        position={CITY.rukoSelatan.pos}
        rotY={CITY.rukoSelatan.rotY}
        shops={RUKO_SELATAN}
        nightMode={nightMode}
        duskMode={duskMode}
      />

      {/* Street-food carts (gerobak kaki lima) & trash bins near activity hubs */}
      <FoodCart pos={[-15.2, 0.08, 55.2]} rotY={-Math.PI * 0.5} />
      <FoodCart pos={[14.2, 0.08, 38.8]} rotY={0} />
      <TrashBin position={[35.9, 0.12, 39.8]} color="#2f6b47" />
      <TrashBin position={[-5.3, 0.12, 60.2]} color="#2c5f8a" />
      <TrashBin position={[-23.2, 0.12, 50.4]} color="#2f6b47" />
      <TrashBin position={[-18.6, 0.12, 40.2]} color="#2f6b47" />
    </group>
  );
};
