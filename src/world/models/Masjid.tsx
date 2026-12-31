import React, { useMemo } from "react";
import * as THREE from "three";
import {
  brickMaterial,
  ceramicTileMaterial,
  plasterMaterial,
  roofTileMaterial,
} from "../../engine/materials/textures";
import { V3 } from "./shared";

const signCache = new Map<string, THREE.CanvasTexture>();

function getMasjidSignTexture(): THREE.CanvasTexture {
  const key = "masjid_al_ikhlas_rongawi";
  if (signCache.has(key)) return signCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#165947";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#e6c36a";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = "#fef6db";
  ctx.font = "bold 36px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MASJID AL-IKHLAS", 256, 48);
  ctx.font = "600 22px system-ui, Arial, sans-serif";
  ctx.fillStyle = "#d9ead3";
  ctx.fillText("KOTA RONGAWI", 256, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  signCache.set(key, tex);
  return tex;
}

/**
 * Iconic Indonesian neighborhood mosque ("Masjid Al-Ikhlas Rongawi"), front facing +Z.
 * Footprint inside local X: -7.5..+7.5, Z: -6.5..+6.5 (matches X:-29..-14, Z:27..40).
 */
export const ProceduralMasjid: React.FC<{
  position: V3;
  rotY?: number;
  nightMode?: boolean;
  duskMode?: boolean;
  disableLights?: boolean;
}> = ({ position, rotY = 0, nightMode = false, duskMode = false, disableLights = false }) => {
  const lit = nightMode || duskMode;
  const wallMat = useMemo(() => plasterMaterial("#f2eee4", [3, 2]), []);
  const trimMat = useMemo(() => plasterMaterial("#1f6b56", [2, 1]), []);
  const roofMat = useMemo(() => roofTileMaterial("#1f6b56", [4, 2]), []);
  const domeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#22785e",
        roughness: 0.42,
        metalness: 0.2,
      }),
    [],
  );
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#e6b94c",
        roughness: 0.3,
        metalness: 0.72,
      }),
    [],
  );
  const floorMat = useMemo(() => ceramicTileMaterial("#e8e4d8", [5, 5]), []);
  const yardMat = useMemo(() => ceramicTileMaterial("#cfd1c8", [6, 5]), []);
  const brickMat = useMemo(() => brickMaterial([2, 1]), []);
  const signTex = useMemo(() => getMasjidSignTexture(), []);
  const winMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: lit ? "#ffe6a8" : "#2d4c49",
        emissive: lit ? "#ffb957" : "#000000",
        emissiveIntensity: lit ? 1.55 : 0,
        roughness: 0.32,
        toneMapped: !lit,
      }),
    [lit],
  );

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Paved courtyard slab inside perimeter fence (top Y = 0.12 flush with sidewalk) */}
      <mesh position={[0, 0.0, 0]} material={yardMat} receiveShadow>
        <boxGeometry args={[14.8, 0.08, 12.8]} />
      </mesh>
      {/* Front gate walkway bridging flush to Jl. Rongawi Barat sidewalk (world Z = 40.75) */}
      <mesh position={[0, 0.0, 6.72]} material={yardMat} receiveShadow>
        <boxGeometry args={[4.8, 0.08, 0.96]} />
      </mesh>

      {/* Raised marble/ceramic main foundation plinth */}
      <mesh position={[0, 0.2, -0.4]} material={floorMat} receiveShadow castShadow>
        <boxGeometry args={[10.8, 0.36, 9.8]} />
      </mesh>
      {/* Front entry steps */}
      <mesh position={[0, 0.1, 4.7]} material={floorMat} receiveShadow>
        <boxGeometry args={[4.4, 0.18, 0.65]} />
      </mesh>

      {/* Main prayer hall walls */}
      <mesh position={[0, 2.38, -1.1]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[9.8, 4.0, 7.6]} />
      </mesh>
      {/* Emerald lower wainscot band & upper cornice */}
      <mesh position={[0, 0.72, -1.1]} material={trimMat} receiveShadow>
        <boxGeometry args={[9.92, 0.68, 7.72]} />
      </mesh>
      <mesh position={[0, 4.4, -1.1]} material={trimMat} castShadow>
        <boxGeometry args={[10.15, 0.28, 7.95]} />
      </mesh>

      {/* Lower hip/tiered Indonesian roof (joglo-inspired skirt) */}
      <mesh position={[0, 4.95, -1.1]} rotation={[0, Math.PI / 4, 0]} material={roofMat} castShadow>
        <cylinderGeometry args={[4.1, 7.9, 0.95, 4]} />
      </mesh>
      {/* Upper square drum supporting main dome */}
      <mesh position={[0, 5.75, -1.1]} material={wallMat} castShadow>
        <boxGeometry args={[4.5, 0.9, 4.5]} />
      </mesh>
      <mesh position={[0, 6.22, -1.1]} material={goldMat}>
        <boxGeometry args={[4.7, 0.14, 4.7]} />
      </mesh>
      {/* Main green dome + golden crescent spire (mustaka) */}
      <mesh position={[0, 6.25, -1.1]} scale={[1, 0.85, 1]} material={domeMat} castShadow>
        <sphereGeometry args={[2.25, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 8.65, -1.1]} material={goldMat} castShadow>
        <cylinderGeometry args={[0.04, 0.08, 1.15, 8]} />
      </mesh>
      <mesh position={[0, 8.42, -1.1]} material={goldMat}>
        <sphereGeometry args={[0.18, 10, 8]} />
      </mesh>
      <mesh position={[0, 9.25, -1.1]} material={goldMat}>
        <torusGeometry args={[0.22, 0.045, 8, 16, Math.PI * 1.4]} />
      </mesh>

      {/* Covered front serambi (porch) with 4 pillars & flat canopy */}
      <mesh position={[0, 3.65, 3.55]} material={trimMat} castShadow receiveShadow>
        <boxGeometry args={[9.4, 0.24, 2.25]} />
      </mesh>
      <mesh position={[0, 3.84, 3.55]} material={goldMat}>
        <boxGeometry args={[9.52, 0.09, 2.38]} />
      </mesh>
      {[-4.2, -1.8, 1.8, 4.2].map((px) => (
        <mesh key={px} position={[px, 2.0, 4.18]} material={wallMat} castShadow>
          <boxGeometry args={[0.34, 3.24, 0.34]} />
        </mesh>
      ))}
      {/* Main double wooden entrance doors */}
      <mesh position={[0, 1.75, 2.73]}>
        <boxGeometry args={[2.1, 2.65, 0.14]} />
        <meshStandardMaterial color="#593a24" roughness={0.78} />
      </mesh>
      <mesh position={[0, 3.12, 2.74]}>
        <boxGeometry args={[2.3, 0.18, 0.16]} />
        <meshStandardMaterial color="#165947" roughness={0.7} />
      </mesh>

      {/* Signboard mounted above serambi fascia */}
      <mesh position={[0, 4.18, 4.62]} castShadow>
        <boxGeometry args={[3.4, 0.72, 0.1]} />
        <meshStandardMaterial map={signTex} roughness={0.55} />
      </mesh>

      {/* Arched-style glowing mosque windows (front flanking + left/right walls) */}
      {[-3.0, 3.0].map((wx) => (
        <group key={`fw-${wx}`} position={[wx, 2.2, 2.72]}>
          <mesh material={winMat}>
            <boxGeometry args={[1.25, 1.75, 0.08]} />
          </mesh>
          <mesh position={[0, 0.9, 0]} material={goldMat}>
            <boxGeometry args={[1.42, 0.12, 0.11]} />
          </mesh>
        </group>
      ))}
      {[-2.8, -0.9, 1.0].map((wz) => (
        <React.Fragment key={`sw-${wz}`}>
          <mesh position={[-4.93, 2.25, wz]} material={winMat}>
            <boxGeometry args={[0.08, 1.7, 1.1]} />
          </mesh>
          <mesh position={[4.93, 2.25, wz]} material={winMat}>
            <boxGeometry args={[0.08, 1.7, 1.1]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Minaret (Menara) on SE corner (local +5.9, +3.6) */}
      <group position={[5.9, 0.08, 3.6]}>
        <mesh position={[0, 0.6, 0]} material={trimMat} castShadow receiveShadow>
          <boxGeometry args={[1.65, 1.2, 1.65]} />
        </mesh>
        <mesh position={[0, 5.2, 0]} material={wallMat} castShadow receiveShadow>
          <boxGeometry args={[1.24, 8.2, 1.24]} />
        </mesh>
        {/* Minaret decorative trim bands */}
        {[4.5, 7.6, 9.2].map((my) => (
          <mesh key={my} position={[0, my, 0]} material={trimMat}>
            <boxGeometry args={[1.42, 0.22, 1.42]} />
          </mesh>
        ))}
        {/* Viewing balcony rail */}
        <mesh position={[0, 9.6, 0]} material={goldMat}>
          <boxGeometry args={[1.72, 0.16, 1.72]} />
        </mesh>
        {/* Upper neck + mini dome + crescent */}
        <mesh position={[0, 10.3, 0]} material={wallMat} castShadow>
          <cylinderGeometry args={[0.48, 0.56, 1.25, 8]} />
        </mesh>
        <mesh position={[0, 10.95, 0]} material={domeMat} castShadow>
          <sphereGeometry args={[0.58, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 11.75, 0]} material={goldMat}>
          <cylinderGeometry args={[0.025, 0.045, 0.65, 6]} />
        </mesh>
        {/* Single soft warm beacon at night */}
        {lit && !disableLights && (
          <pointLight position={[0, 10.3, 0]} color="#ffd991" intensity={11} distance={24} decay={1.5} />
        )}
      </group>

      {/* Simple Tempat Wudhu lean-to shelter on west side */}
      <group position={[-6.05, 0.08, -1.6]}>
        <mesh position={[0, 1.9, 0]} material={trimMat} castShadow>
          <boxGeometry args={[1.7, 0.14, 4.0]} />
        </mesh>
        {[-1.7, 1.7].map((pz) => (
          <mesh key={pz} position={[-0.65, 0.95, pz]} material={wallMat} castShadow>
            <boxGeometry args={[0.16, 1.9, 0.16]} />
          </mesh>
        ))}
        <mesh position={[0.45, 0.45, 0]} material={floorMat} receiveShadow>
          <boxGeometry args={[0.52, 0.9, 3.6]} />
        </mesh>
      </group>

      {/* Low perimeter wall around courtyard (open front gate X: -2.4..+2.4) */}
      <mesh position={[-4.9, 0.55, 6.2]} material={wallMat} castShadow>
        <boxGeometry args={[5.0, 0.98, 0.2]} />
      </mesh>
      <mesh position={[4.9, 0.55, 6.2]} material={wallMat} castShadow>
        <boxGeometry args={[5.0, 0.98, 0.2]} />
      </mesh>
      <mesh position={[-2.4, 0.85, 6.2]} material={brickMat} castShadow>
        <boxGeometry args={[0.42, 1.58, 0.42]} />
      </mesh>
      <mesh position={[2.4, 0.85, 6.2]} material={brickMat} castShadow>
        <boxGeometry args={[0.42, 1.58, 0.42]} />
      </mesh>
      {/* West, East & Back courtyard walls */}
      <mesh position={[-7.3, 0.55, 0]} material={wallMat} castShadow>
        <boxGeometry args={[0.2, 0.98, 12.6]} />
      </mesh>
      <mesh position={[7.3, 0.55, 0]} material={wallMat} castShadow>
        <boxGeometry args={[0.2, 0.98, 12.6]} />
      </mesh>
      <mesh position={[0, 0.55, -6.2]} material={wallMat} castShadow>
        <boxGeometry args={[14.8, 0.98, 0.2]} />
      </mesh>
    </group>
  );
};
