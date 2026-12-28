import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { asphaltMaterial, paverMaterial } from "../../engine/materials/textures";
import {
  getSidewalkCuts,
  ROAD_HALF_W,
  ROAD_SEGMENTS,
  RoadSegment,
  SIDEWALK_OUTER_W,
  subtractIntervals,
} from "../roadNetworkData";

const DASH_STEP = 3.6;
const DASH_LEN = 1.65;

/** Computes instanced center dashed markings across all road segments, skipping intersections. */
function buildDashMatrices(): { pos: [number, number, number]; rotY: number }[] {
  const dashes: { pos: [number, number, number]; rotY: number }[] = [];
  for (const seg of ROAD_SEGMENTS) {
    const cuts: [number, number][] = [];
    for (const other of ROAD_SEGMENTS) {
      if (other.axis === seg.axis) continue;
      if (other.coord < seg.start - 0.5 || other.coord > seg.end + 0.5) continue;
      if (seg.coord >= other.start - 0.5 && seg.coord <= other.end + 0.5) {
        cuts.push([other.coord - 4.4, other.coord + 4.4]);
      }
    }
    if (seg.axis === "x" && Math.abs(seg.coord + 38) < 0.1) {
      cuts.push([-4.4, 4.4]); // skip Main Street crossing at Z = -38
    }
    const spans = subtractIntervals([seg.start + 1.8, seg.end - 1.8], cuts);
    for (const [a, b] of spans) {
      for (let d = a + DASH_LEN * 0.5; d + DASH_LEN * 0.5 <= b; d += DASH_STEP) {
        if (seg.axis === "x") {
          dashes.push({ pos: [d, 0.025, seg.coord], rotY: Math.PI / 2 });
        } else {
          dashes.push({ pos: [seg.coord, 0.025, d], rotY: 0 });
        }
      }
    }
  }
  return dashes;
}

const RoadStrip: React.FC<{ seg: RoadSegment }> = ({ seg }) => {
  const extStart = seg.trimStartCap ? 0 : SIDEWALK_OUTER_W;
  const extEnd = seg.trimEndCap ? 0 : SIDEWALK_OUTER_W;
  const asphaltStart = seg.trimStartCap ? seg.start : seg.start - ROAD_HALF_W;
  const asphaltEnd = seg.trimEndCap ? seg.end : seg.end + ROAD_HALF_W;
  const asphaltLen = asphaltEnd - asphaltStart;
  const asphaltCenter = (asphaltStart + asphaltEnd) * 0.5;
  const swStart = seg.start - extStart;
  const swEnd = seg.end + extEnd;

  const asphaltMat = useMemo(() => {
    const tiles = Math.max(1, Math.round(asphaltLen / 5.2));
    return asphaltMaterial(seg.axis === "x" ? [tiles, 1] : [1, tiles]);
  }, [asphaltLen, seg.axis]);

  const swPieces = useMemo(() => {
    const pieces: { side: 1 | -1; a: number; b: number }[] = [];
    for (const side of [-1, 1] as (1 | -1)[]) {
      const cuts = getSidewalkCuts(seg, side);
      const spans = subtractIntervals([swStart, swEnd], cuts);
      for (const [a, b] of spans) pieces.push({ side, a, b });
    }
    return pieces;
  }, [seg, swStart, swEnd]);

  // 0.5mm stagger between horizontal (top 0.0195) & vertical (top 0.0190) -> zero z-fighting at intersections
  // Main Street & Bundaran ring stay at 0.0200 on top cleanly!
  const asphaltY = seg.axis === "x" ? -0.0005 : -0.001;

  return (
    <group>
      {/* Asphalt lane */}
      <mesh
        position={seg.axis === "x" ? [asphaltCenter, asphaltY, seg.coord] : [seg.coord, asphaltY, asphaltCenter]}
        material={asphaltMat}
        receiveShadow
      >
        <boxGeometry
          args={seg.axis === "x" ? [asphaltLen, 0.04, ROAD_HALF_W * 2] : [ROAD_HALF_W * 2, 0.04, asphaltLen]}
        />
      </mesh>

      {/* Sidewalk segments split cleanly at every crossing */}
      {swPieces.map((p, idx) => {
        const len = p.b - p.a;
        const center = (p.a + p.b) * 0.5;
        const rail = seg.coord + p.side * (ROAD_HALF_W + 0.75);
        const tiles = Math.max(1, Math.round(len / 3.0));
        return (
          <mesh
            key={`${p.side}-${idx}`}
            position={seg.axis === "x" ? [center, 0.06, rail] : [rail, 0.06, center]}
            material={paverMaterial(seg.axis === "x" ? [tiles, 2] : [2, tiles])}
            receiveShadow
          >
            <boxGeometry args={seg.axis === "x" ? [len, 0.12, 1.5] : [1.5, 0.12, len]} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * Renders the full Kota Rongawi road skeleton blockout (`136 x 155 m` grid).
 * Uses instanced center dashes (1 draw call) and exact sidewalk interval subtraction for crisp corners.
 */
export const RoadNetworkZone: React.FC = () => {
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const dashes = useMemo(() => buildDashMatrices(), []);
  const dashGeo = useMemo(() => new THREE.BoxGeometry(0.12, 0.01, DASH_LEN), []);
  const dashMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e0dcd1", roughness: 0.82 }), []);

  useEffect(() => {
    const mesh = dashRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    dashes.forEach((d, i) => {
      dummy.position.set(d.pos[0], d.pos[1], d.pos[2]);
      dummy.rotation.set(0, d.rotY, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [dashes]);

  return (
    <group>
      {ROAD_SEGMENTS.map((seg) => (
        <RoadStrip key={seg.id} seg={seg} />
      ))}
      <instancedMesh ref={dashRef} args={[dashGeo, dashMat, dashes.length]} frustumCulled={false} />
    </group>
  );
};
