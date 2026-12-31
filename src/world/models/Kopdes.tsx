import React, { useMemo } from "react";
import * as THREE from "three";
import {
  corrugatedMaterial,
  paverMaterial,
  plasterMaterial,
} from "../../engine/materials/textures";
import { makeGableGeo, V3 } from "./shared";
import { getKopdesBannerTexture, getKopdesLogoTexture } from "./kopdesTextures";
import { KOPDES, KopdesInterior } from "./KopdesInterior";

const FD2_BAYS: [number, number][] = [
  [KOPDES.G1, KOPDES.G2],
  [KOPDES.G2, KOPDES.G3],
  [KOPDES.G3, KOPDES.G4],
  [KOPDES.G4, KOPDES.G5],
  [KOPDES.G5, KOPDES.G6],
  [KOPDES.G6, KOPDES.G7],
];

/**
 * Full procedural Koperasi Desa Merah Putih (Kopdes Rongawi) based on blueprint KMP.A.01.01–01.16.
 * Scaled 0.65x horizontally (19.5 x 13.0 m + 5.85 m front parking), ergonomic vertical heights.
 * Front facade faces local +Z; Grid 1 on local -X (left looking at facade), Grid 9 on local +X (right).
 */
export const ProceduralKopdes: React.FC<{
  position: V3;
  rotY?: number;
  doorsOpen?: boolean;
  nightMode?: boolean;
  duskMode?: boolean;
  disableLights?: boolean;
}> = ({ position, rotY = 0, doorsOpen = true, nightMode = false, duskMode = false, disableLights = false }) => {
  const { G1, G2, G3, G4, G5, G6, G7, G8, G9, GE, GD, GC, GB, GA, Y_PARK, Y_WH, Y_TOKO, Y_EAVES, Y_RIDGE } = KOPDES;
  const lit = nightMode || duskMode;
  const W = G9 - G1; // 19.50 m
  const D = GA - GE; // 13.00 m
  const roofRise = Y_RIDGE - Y_EAVES; // 2.24 m
  const roofAngle = Math.atan2(roofRise, D * 0.5); // ~19°
  const roofRun = D * 0.5 + 0.72; // 7.22 m overhang
  const roofSlant = Math.hypot(roofRun, roofRun * Math.tan(roofAngle));
  const roofHalfSpanY = roofRun * 0.5 * Math.tan(roofAngle);

  const wallWhite = useMemo(() => plasterMaterial("#f4f2ec", [4, 2]), []);
  const wallRed = useMemo(() => plasterMaterial("#b91c1c", [3, 1]), []);
  const cladRed = useMemo(() => corrugatedMaterial("#b91c1c", [10, 1], 0.52), []);
  const cladRedSide = useMemo(() => corrugatedMaterial("#b91c1c", [7, 1], 0.52), []);
  const roofRed = useMemo(() => corrugatedMaterial("#9e1f1f", [12, 2], 0.48), []);
  const canopyRed = useMemo(() => corrugatedMaterial("#b91c1c", [9, 1], 0.46), []);
  const foldDoorMat = useMemo(() => corrugatedMaterial("#374151", [3, 1], 0.42), []);
  const whDoorMat = useMemo(() => corrugatedMaterial("#27303c", [4, 1], 0.42), []);
  const parkingMat = useMemo(() => paverMaterial([10, 3]), []);
  const bannerTex = useMemo(() => getKopdesBannerTexture(), []);
  const logoTex = useMemo(() => getKopdesLogoTexture(), []);
  const gableGeo = useMemo(() => makeGableGeo(D * 0.5, roofRise, 0.22), [D, roofRise]);

  const trimBlue = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1d4f91", roughness: 0.55 }), []);
  const steelDark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2d333b", roughness: 0.55, metalness: 0.5 }), []);
  const glassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: lit ? "#ffe6b0" : "#7fa9c9",
        emissive: lit ? "#ffc066" : "#000000",
        emissiveIntensity: lit ? 0.42 : 0,
        transparent: true,
        opacity: lit ? 0.38 : 0.28,
        roughness: 0.15,
      }),
    [lit],
  );

  // Exterior wall heights: lower white concrete pedestal (Y_PARK..2.02) + upper red corrugated UPVC (2.02..Y_EAVES)
  const lowerH = 1.9;
  const upperH = Y_EAVES - 2.02;
  const frontDoorTop = Y_TOKO + 2.35; // 2.69
  const whDoorTop = Y_WH + 3.18; // 3.46

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* --- PARKING LOT APRON (local Z: +6.50..+12.35, flush with sidewalk Y = 0.12) --- */}
      <mesh position={[0, Y_PARK - 0.04, GA + 2.925]} material={parkingMat} receiveShadow>
        <boxGeometry args={[W + 1.0, 0.08, 5.85]} />
      </mesh>
      {/* Parking slot white lines */}
      {[-7.2, -4.4, -1.6, 1.2, 4.0].map((px) => (
        <mesh key={px} position={[px, Y_PARK + 0.008, GA + 3.5]}>
          <boxGeometry args={[0.1, 0.01, 3.6]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.85} />
        </mesh>
      ))}
      {/* Front entry step from parking to Toko (G1..G8) & wide sloped Loading Ramp to Warehouse (G8..G9) */}
      <mesh position={[(G1 + G8) * 0.5, (Y_PARK + Y_TOKO) * 0.5, GA + 0.42]} receiveShadow>
        <boxGeometry args={[G8 - G1, Y_TOKO - Y_PARK, 0.84]} />
        <meshStandardMaterial color="#d4cfc4" roughness={0.88} />
      </mesh>
      <mesh position={[(G8 + G9) * 0.5, 0.19, GA + 1.1]} rotation={[0.075, 0, 0]} receiveShadow>
        <boxGeometry args={[G9 - G8 - 0.2, 0.06, 2.2]} />
        <meshStandardMaterial color="#9ea3a8" roughness={0.9} />
      </mesh>

      {/* Flagpole with Merah Putih in front parking corner */}
      <group position={[-8.8, Y_PARK, GA + 4.9]}>
        <mesh position={[0, 0.22, 0]} material={wallRed} castShadow>
          <boxGeometry args={[0.68, 0.44, 0.68]} />
        </mesh>
        <mesh position={[0, 3.1, 0]} material={steelDark} castShadow>
          <cylinderGeometry args={[0.04, 0.055, 5.6, 8]} />
        </mesh>
        <mesh position={[0.48, 5.58, 0]}>
          <boxGeometry args={[0.92, 0.3, 0.02]} />
          <meshStandardMaterial color="#c81e1e" roughness={0.85} />
        </mesh>
        <mesh position={[0.48, 5.28, 0]}>
          <boxGeometry args={[0.92, 0.3, 0.02]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
      </group>

      {/* --- BACK WALL (Grid E, Z = GE) --- */}
      <mesh position={[0, Y_PARK + lowerH * 0.5, GE]} material={wallWhite} castShadow receiveShadow>
        <boxGeometry args={[W, lowerH, 0.22]} />
      </mesh>
      <mesh position={[0, 2.02 + upperH * 0.5, GE]} material={cladRed} castShadow receiveShadow>
        <boxGeometry args={[W, upperH, 0.22]} />
      </mesh>

      {/* --- LEFT & RIGHT SIDE WALLS (Grid 1 X=G1, Grid 9 X=G9) --- */}
      {[G1, G9].map((gx) => (
        <React.Fragment key={gx}>
          <mesh position={[gx, Y_PARK + lowerH * 0.5, 0]} material={wallWhite} castShadow receiveShadow>
            <boxGeometry args={[0.22, lowerH, D]} />
          </mesh>
          <mesh position={[gx, 2.02 + upperH * 0.5, 0]} material={cladRedSide} castShadow receiveShadow>
            <boxGeometry args={[0.22, upperH, D]} />
          </mesh>
          {/* Extruded red corrugated gable triangles */}
          <mesh
            geometry={gableGeo}
            material={cladRedSide}
            position={[gx, Y_EAVES, 0]}
            rotation={[0, Math.PI / 2, 0]}
            castShadow
          />
        </React.Fragment>
      ))}

      {/* --- FRONT FACADE (Grid A, Z = GA) --- */}
      {/* Structural white concrete columns on Grid 1..9 */}
      {[G1, G2, G3, G4, G5, G6, G7, G8, G9].map((gx) => (
        <mesh key={`col-${gx}`} position={[gx, Y_PARK + (Y_EAVES - Y_PARK) * 0.5, GA]} material={wallWhite} castShadow>
          <boxGeometry args={[0.24, Y_EAVES - Y_PARK, 0.26]} />
        </mesh>
      ))}
      {/* Continuous upper red corrugated front header band above canopy (G1..G9) */}
      <mesh position={[0, 3.72, GA]} material={cladRed} castShadow receiveShadow>
        <boxGeometry args={[W, Y_EAVES - 3.02, 0.24]} />
      </mesh>
      {/* Thin official Blue accent stripe along top fascia */}
      <mesh position={[0, Y_EAVES - 0.1, GA + 0.14]} material={trimBlue}>
        <boxGeometry args={[W + 0.08, 0.14, 0.06]} />
      </mesh>

      {/* Grid 1–7: Header strip above Fd2 doors + 6 animated folding steel doors + storefront glass */}
      <mesh position={[(G1 + G7) * 0.5, 2.86, GA]} material={wallWhite}>
        <boxGeometry args={[G7 - G1, 0.34, 0.22]} />
      </mesh>
      {FD2_BAYS.map(([x0, x1], i) => {
        const bw = x1 - x0 - 0.24; // clear width between columns
        const cx = (x0 + x1) * 0.5;
        const dh = frontDoorTop - Y_TOKO;
        return (
          <React.Fragment key={`fd2-${i}`}>
            {/* Subtle glazed transom/interior view behind open folding doors */}
            {doorsOpen ? (
              <>
                {/* Folded shutter stacks tucked neatly on left & right pillars */}
                <mesh position={[x0 + 0.22, Y_TOKO + dh * 0.5, GA - 0.02]} material={foldDoorMat} castShadow>
                  <boxGeometry args={[0.22, dh, 0.14]} />
                </mesh>
                <mesh position={[x1 - 0.22, Y_TOKO + dh * 0.5, GA - 0.02]} material={foldDoorMat} castShadow>
                  <boxGeometry args={[0.22, dh, 0.14]} />
                </mesh>
                <mesh position={[cx, frontDoorTop - 0.18, GA - 0.04]} material={glassMat}>
                  <boxGeometry args={[bw, 0.32, 0.04]} />
                </mesh>
              </>
            ) : (
              <mesh position={[cx, Y_TOKO + dh * 0.5, GA]} material={foldDoorMat} castShadow>
                <boxGeometry args={[bw, dh, 0.08]} />
              </mesh>
            )}
          </React.Fragment>
        );
      })}

      {/* Grid 7–8: Solid White Wall featuring the Iconic KOPDES MERAH PUTIH Logo! */}
      <mesh position={[(G7 + G8) * 0.5, Y_PARK + (3.02 - Y_PARK) * 0.5, GA]} material={wallWhite} castShadow receiveShadow>
        <boxGeometry args={[G8 - G7 - 0.16, 3.02 - Y_PARK, 0.22]} />
      </mesh>
      <mesh position={[(G7 + G8) * 0.5, 1.72, GA + 0.13]} castShadow>
        <boxGeometry args={[2.12, 2.12, 0.05]} />
        <meshStandardMaterial map={logoTex} roughness={0.46} />
      </mesh>

      {/* Grid 8–9: Large Warehouse Folding Door Fd1 (loading bay entrance) */}
      <mesh position={[(G8 + G9) * 0.5, 3.68, GA]} material={wallRed}>
        <boxGeometry args={[G9 - G8, 0.44, 0.22]} />
      </mesh>
      {doorsOpen ? (
        <>
          <mesh position={[G8 + 0.26, Y_WH + (whDoorTop - Y_WH) * 0.5, GA - 0.02]} material={whDoorMat} castShadow>
            <boxGeometry args={[0.3, whDoorTop - Y_WH, 0.2]} />
          </mesh>
          <mesh position={[G9 - 0.26, Y_WH + (whDoorTop - Y_WH) * 0.5, GA - 0.02]} material={whDoorMat} castShadow>
            <boxGeometry args={[0.3, whDoorTop - Y_WH, 0.2]} />
          </mesh>
        </>
      ) : (
        <mesh position={[(G8 + G9) * 0.5, Y_WH + (whDoorTop - Y_WH) * 0.5, GA]} material={whDoorMat} castShadow>
          <boxGeometry args={[G9 - G8 - 0.24, whDoorTop - Y_WH, 0.1]} />
        </mesh>
      )}

      {/* Front Red Canopy (Grid 1..7) + Horizontal Official KDMP Banner above Canopy */}
      <mesh position={[(G1 + G7) * 0.5, 3.02, GA + 0.58]} rotation={[0.18, 0, 0]} material={canopyRed} castShadow>
        <boxGeometry args={[G7 - G1 + 0.3, 0.08, 1.32]} />
      </mesh>
      {/* Wide Banner (Red top / White bottom / Blue frame) facing +Z — fits cleanly below roof eaves */}
      <mesh position={[(G1 + G7) * 0.5, 3.69, GA + 0.18]} castShadow>
        <boxGeometry args={[G7 - G1 - 0.35, 1.14, 0.08]} />
        <meshStandardMaterial map={bannerTex} roughness={0.44} />
      </mesh>

      {/* --- RED CORRUGATED GABLE ROOF (19°, exact eaves overhang clearing interior walls!) --- */}
      <mesh
        position={[0, Y_RIDGE - roofHalfSpanY + 0.12, roofRun * 0.5]}
        rotation={[roofAngle, 0, 0]}
        material={roofRed}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[W + 1.0, 0.12, roofSlant]} />
      </mesh>
      <mesh
        position={[0, Y_RIDGE - roofHalfSpanY + 0.12, -roofRun * 0.5]}
        rotation={[-roofAngle, 0, 0]}
        material={roofRed}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[W + 1.0, 0.12, roofSlant]} />
      </mesh>
      {/* Roof ridge cap */}
      <mesh position={[0, Y_RIDGE + 0.18, 0]} material={wallRed} castShadow>
        <boxGeometry args={[W + 1.05, 0.16, 0.36]} />
      </mesh>

      {/* Structural side pedestal columns along Grid A..E */}
      {[GD, GC, GB].map((gz) => (
        <React.Fragment key={`scol-${gz}`}>
          <mesh position={[G1, Y_PARK + (Y_EAVES - Y_PARK) * 0.5, gz]} material={wallWhite}>
            <boxGeometry args={[0.26, Y_EAVES - Y_PARK, 0.26]} />
          </mesh>
          <mesh position={[G9, Y_PARK + (Y_EAVES - Y_PARK) * 0.5, gz]} material={wallWhite}>
            <boxGeometry args={[0.26, Y_EAVES - Y_PARK, 0.26]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Complete walkable interior rooms & furnishings (skipped in distant upside-down mirror copy) */}
      {!disableLights && <KopdesInterior lit={lit} disableLights={disableLights} />}
    </group>
  );
};
