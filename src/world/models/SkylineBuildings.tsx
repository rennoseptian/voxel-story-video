import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { paverMaterial } from "../../engine/materials/textures";
import {
  SKYLINE_LOTS,
  SKYLINE_PODIUM_H,
  SKYLINE_PODIUM_PAD,
  SkylineBuildingSpec,
} from "../skylineData";
import { seededRand } from "./shared";

type BoxEntry = {
  pos: [number, number, number];
  scale: [number, number, number];
  color?: string;
};

type WindowEntry = {
  pos: [number, number, number];
  rotY: number;
  sx: number;
  sy: number;
  litDusk: boolean;
  litNight: boolean;
  warm: boolean;
};

function populateBoxes(
  mesh: THREE.InstancedMesh | null,
  entries: BoxEntry[],
  withColor = false,
): void {
  if (!mesh || entries.length === 0) return;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  entries.forEach((e, i) => {
    dummy.position.set(e.pos[0], e.pos[1], e.pos[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(e.scale[0], e.scale[1], e.scale[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (withColor && e.color) {
      col.set(e.color);
      mesh.setColorAt(i, col);
    }
  });
  mesh.count = entries.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (withColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/**
 * Ultra-lightweight instanced skyline district (zero pointLights).
 * All 8 towers, podiums, canopies, spandrels, rooftop penthouses, HVAC, water tanks,
 * antennas, beacons, and 4-sided window grids render in ~14 draw calls total.
 */
export const SkylineBuildings: React.FC<{
  buildings: SkylineBuildingSpec[];
  nightMode: boolean;
  duskMode: boolean;
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
}> = ({ buildings, nightMode, duskMode, tSec, timeRef }) => {
  const towerRef = useRef<THREE.InstancedMesh>(null);
  const podiumRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const ledgeRef = useRef<THREE.InstancedMesh>(null);
  const parapetRef = useRef<THREE.InstancedMesh>(null);
  const penthouseRef = useRef<THREE.InstancedMesh>(null);
  const hvacRef = useRef<THREE.InstancedMesh>(null);
  const tankRef = useRef<THREE.InstancedMesh>(null);
  const antennaRef = useRef<THREE.InstancedMesh>(null);
  const lobbyGlassRef = useRef<THREE.InstancedMesh>(null);
  const winDarkRef = useRef<THREE.InstancedMesh>(null);
  const winWarmRef = useRef<THREE.InstancedMesh>(null);
  const winCoolRef = useRef<THREE.InstancedMesh>(null);

  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const unitCyl = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), []);
  const winGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const lotMats = useMemo(
    () => SKYLINE_LOTS.map((l) => paverMaterial([Math.round((l.maxX - l.minX) / 3), Math.round((l.maxZ - l.minZ) / 3)])),
    [],
  );

  // Neutral matte architectural materials tinted per-instance (avoids UV stretching across heights)
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88, metalness: 0.04 }), []);
  const podiumMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.86, metalness: 0.05 }), []);
  const accentMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72, metalness: 0.16 }), []);
  const hvacMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9cdd1", roughness: 0.68, metalness: 0.2 }), []);
  const tankMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d96b27", roughness: 0.48, metalness: 0.06 }), []);
  const metalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#76808a", roughness: 0.48, metalness: 0.6 }), []);

  const litAny = nightMode || duskMode;
  // Keep material identities stable so R3F never recreates instancedMesh buffers at [0,0,0].
  const winDarkMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#3a546b", roughness: 0.24, metalness: 0.35 }),
    [],
  );
  const winWarmMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffebb8",
        emissive: "#ffb85c",
        emissiveIntensity: 0,
        roughness: 0.28,
      }),
    [],
  );
  const winCoolMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#dff0ff",
        emissive: "#8ec5f5",
        emissiveIntensity: 0,
        roughness: 0.28,
      }),
    [],
  );
  const lobbyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#2f4352",
        emissive: "#000000",
        emissiveIntensity: 0,
        roughness: 0.22,
        metalness: 0.25,
      }),
    [],
  );
  useEffect(() => {
    const nextToneMapped = !litAny;
    winDarkMat.color.set(nightMode ? "#1b2838" : duskMode ? "#3b495c" : "#3a546b");
    winWarmMat.emissiveIntensity = nightMode ? 1.45 : duskMode ? 1.05 : 0;
    winCoolMat.emissiveIntensity = nightMode ? 1.15 : duskMode ? 0.65 : 0;
    lobbyMat.color.set(litAny ? "#ffe4ad" : "#2f4352");
    lobbyMat.emissive.set(litAny ? "#ffbb66" : "#000000");
    lobbyMat.emissiveIntensity = nightMode ? 1.35 : duskMode ? 0.85 : 0;
    for (const mat of [winWarmMat, winCoolMat, lobbyMat]) {
      if (mat.toneMapped !== nextToneMapped) {
        mat.toneMapped = nextToneMapped;
        mat.needsUpdate = true;
      }
    }
  }, [nightMode, duskMode, litAny, winDarkMat, winWarmMat, winCoolMat, lobbyMat]);

  // Build static architectural arrays once
  const data = useMemo(() => {
    const towers: BoxEntry[] = [];
    const podiums: BoxEntry[] = [];
    const canopies: BoxEntry[] = [];
    const ledges: BoxEntry[] = [];
    const parapets: BoxEntry[] = [];
    const penthouses: BoxEntry[] = [];
    const hvacs: BoxEntry[] = [];
    const tanks: BoxEntry[] = [];
    const antennas: BoxEntry[] = [];
    const lobbyGlasses: BoxEntry[] = [];
    const beacons: [number, number, number][] = [];
    const windows: WindowEntry[] = [];

    for (const b of buildings) {
      const rnd = seededRand(b.seed);
      const [bx, by, bz] = b.pos;
      const pw = b.w + SKYLINE_PODIUM_PAD * 2;
      const pd = b.d + SKYLINE_PODIUM_PAD * 2;
      const towerH = b.h - SKYLINE_PODIUM_H;

      // Ground-floor commercial podium & entrance canopy (faces +Z toward town)
      podiums.push({ pos: [bx, by + SKYLINE_PODIUM_H * 0.5, bz], scale: [pw, SKYLINE_PODIUM_H, pd], color: b.podiumColor });
      canopies.push({
        pos: [bx, by + SKYLINE_PODIUM_H + 0.08, bz + pd * 0.5 + 0.28],
        scale: [pw * 0.72, 0.16, 0.72],
        color: b.accentColor,
      });
      lobbyGlasses.push({
        pos: [bx, by + 1.45, bz + pd * 0.5 + 0.03],
        scale: [pw * 0.74, 2.35, 0.06],
      });
      lobbyGlasses.push({
        pos: [bx, by + 1.45, bz - pd * 0.5 - 0.03],
        scale: [pw * 0.58, 2.1, 0.06],
      });

      // Main tower shaft above podium
      towers.push({
        pos: [bx, by + SKYLINE_PODIUM_H + towerH * 0.5, bz],
        scale: [b.w, towerH, b.d],
        color: b.wallColor,
      });

      // Rooftop parapet collar + elevator core penthouse
      parapets.push({
        pos: [bx, by + b.h + 0.34, bz],
        scale: [b.w + 0.34, 0.68, b.d + 0.34],
        color: b.accentColor,
      });
      const coreW = b.w * 0.44;
      const coreD = b.d * 0.42;
      const coreH = b.style === "tower" ? 2.6 : 1.7;
      penthouses.push({
        pos: [bx - b.w * 0.12, by + b.h + 0.68 + coreH * 0.5, bz - b.d * 0.1],
        scale: [coreW, coreH, coreD],
        color: b.accentColor,
      });

      // Rooftop HVAC chiller boxes
      hvacs.push({
        pos: [bx + b.w * 0.22, by + b.h + 0.68 + 0.45, bz + b.d * 0.2],
        scale: [1.35, 0.9, 1.05],
      });
      if (b.style === "tower" || b.style === "office") {
        hvacs.push({
          pos: [bx + b.w * 0.22, by + b.h + 0.68 + 0.4, bz + b.d * 0.02],
          scale: [1.0, 0.8, 0.9],
        });
      }

      // Optional iconic orange rooftop water tank (toren air)
      if (b.hasWaterTank) {
        tanks.push({
          pos: [bx + b.w * 0.24, by + b.h + 0.68 + 0.75, bz - b.d * 0.22],
          scale: [1.25, 1.5, 1.25],
        });
      }

      // Optional telecom/spire mast & red aviation beacon
      if (b.hasAntenna) {
        const antH = b.hasBeacon ? 5.2 : 3.2;
        const ax = bx - b.w * 0.12;
        const az = bz - b.d * 0.1;
        antennas.push({
          pos: [ax, by + b.h + 0.68 + coreH + antH * 0.5, az],
          scale: [0.16, antH, 0.16],
        });
        if (b.hasBeacon) {
          beacons.push([ax, by + b.h + 0.68 + coreH + antH + 0.16, az]);
        }
      }

      // Horizontal floor spandrel bands + 4-sided window grid
      const upperFloors = Math.max(2, b.floors - 1);
      const floorH = towerH / upperFloors;
      const winW = b.style === "office" || b.style === "tower" ? 1.15 : 0.92;
      const winH = Math.min(floorH * 0.56, 1.55);
      const stepX = b.style === "tower" || b.style === "office" ? 1.75 : 2.05;
      const stepZ = b.style === "tower" || b.style === "office" ? 1.85 : 2.15;
      const colsX = Math.max(2, Math.floor((b.w - 1.1) / stepX));
      const colsZ = Math.max(2, Math.floor((b.d - 1.1) / stepZ));

      for (let f = 0; f < upperFloors; f++) {
        const wy = by + SKYLINE_PODIUM_H + (f + 0.52) * floorH;
        if (f > 0) {
          ledges.push({
            pos: [bx, by + SKYLINE_PODIUM_H + f * floorH, bz],
            scale: [b.w + 0.16, 0.16, b.d + 0.16],
            color: b.accentColor,
          });
        }
        // Front (+Z) and Back (-Z) facades
        for (let cx = 0; cx < colsX; cx++) {
          const lx = (cx - (colsX - 1) * 0.5) * stepX;
          for (const side of [1, -1] as const) {
            const roll = rnd();
            windows.push({
              pos: [bx + lx, wy, bz + side * (b.d * 0.5 + 0.03)],
              rotY: side === 1 ? 0 : Math.PI,
              sx: winW,
              sy: winH,
              litNight: roll < 0.54,
              litDusk: roll < 0.34,
              warm: rnd() < 0.72,
            });
          }
        }
        // East (+X) and West (-X) facades
        for (let cz = 0; cz < colsZ; cz++) {
          const lz = (cz - (colsZ - 1) * 0.5) * stepZ;
          for (const side of [1, -1] as const) {
            const roll = rnd();
            windows.push({
              pos: [bx + side * (b.w * 0.5 + 0.03), wy, bz + lz],
              rotY: side === 1 ? Math.PI / 2 : -Math.PI / 2,
              sx: winW,
              sy: winH,
              litNight: roll < 0.5,
              litDusk: roll < 0.3,
              warm: rnd() < 0.72,
            });
          }
        }
      }
    }

    return {
      towers,
      podiums,
      canopies,
      ledges,
      parapets,
      penthouses,
      hvacs,
      tanks,
      antennas,
      lobbyGlasses,
      beacons,
      windows,
    };
  }, [buildings]);

  useEffect(() => {
    populateBoxes(towerRef.current, data.towers, true);
    populateBoxes(podiumRef.current, data.podiums, true);
    populateBoxes(canopyRef.current, data.canopies, true);
    populateBoxes(ledgeRef.current, data.ledges, true);
    populateBoxes(parapetRef.current, data.parapets, true);
    populateBoxes(penthouseRef.current, data.penthouses, true);
    populateBoxes(hvacRef.current, data.hvacs);
    populateBoxes(tankRef.current, data.tanks);
    populateBoxes(antennaRef.current, data.antennas);
    populateBoxes(lobbyGlassRef.current, data.lobbyGlasses);
  }, [data]);

  // Sort window instances cleanly into dark, warm lit, and cool lit batches
  useEffect(() => {
    const dark: WindowEntry[] = [];
    const warm: WindowEntry[] = [];
    const cool: WindowEntry[] = [];
    for (const w of data.windows) {
      const lit = nightMode ? w.litNight : duskMode ? w.litDusk : false;
      if (!lit) dark.push(w);
      else if (w.warm) warm.push(w);
      else cool.push(w);
    }

    const flush = (mesh: THREE.InstancedMesh | null, list: WindowEntry[]) => {
      if (!mesh) return;
      const dummy = new THREE.Object3D();
      list.forEach((e, i) => {
        dummy.position.set(e.pos[0], e.pos[1], e.pos[2]);
        dummy.rotation.set(0, e.rotY, 0);
        dummy.scale.set(e.sx, e.sy, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.count = list.length;
      mesh.instanceMatrix.needsUpdate = true;
    };

    flush(winDarkRef.current, dark);
    flush(winWarmRef.current, warm);
    flush(winCoolRef.current, cool);
  }, [data.windows, nightMode, duskMode]);

  const maxWins = Math.max(1, data.windows.length);
  const beaconPulse = Math.sin(tSec * 2.2) > 0.2 ? 2.4 : 0.3;
  const beaconMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ff5555",
        emissive: "#ff2a2a",
        emissiveIntensity: nightMode ? beaconPulse : duskMode ? beaconPulse * 0.7 : 0.3,
        toneMapped: !litAny,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nightMode, duskMode, litAny],
  );
  useEffect(() => {
    if (!timeRef) {
      beaconMat.emissiveIntensity = nightMode ? beaconPulse : duskMode ? beaconPulse * 0.7 : 0.3;
    }
  }, [beaconMat, nightMode, duskMode, beaconPulse, timeRef]);
  useFrame(() => {
    if (!timeRef) return;
    const pulse = Math.sin(timeRef.current * 2.2) > 0.2 ? 2.4 : 0.3;
    beaconMat.emissiveIntensity = nightMode ? pulse : duskMode ? pulse * 0.7 : 0.3;
  });

  return (
    <group>
      {/* Paved urban block plazas flush beneath Kav. NW & Kav. NE towers */}
      {SKYLINE_LOTS.map((l, i) => (
        <mesh
          key={l.id}
          position={[(l.minX + l.maxX) * 0.5, 0.04, (l.minZ + l.maxZ) * 0.5]}
          material={lotMats[i]}
          receiveShadow
        >
          <boxGeometry args={[l.maxX - l.minX, 0.08, l.maxZ - l.minZ]} />
        </mesh>
      ))}

      <instancedMesh ref={towerRef} args={[unitBox, wallMat, data.towers.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={podiumRef} args={[unitBox, podiumMat, data.podiums.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={canopyRef} args={[unitBox, accentMat, data.canopies.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={ledgeRef} args={[unitBox, accentMat, Math.max(1, data.ledges.length)]} frustumCulled={false} />
      <instancedMesh ref={parapetRef} args={[unitBox, accentMat, data.parapets.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={penthouseRef} args={[unitBox, accentMat, data.penthouses.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={hvacRef} args={[unitBox, hvacMat, Math.max(1, data.hvacs.length)]} frustumCulled={false} />
      <instancedMesh ref={tankRef} args={[unitCyl, tankMat, Math.max(1, data.tanks.length)]} frustumCulled={false} />
      <instancedMesh ref={antennaRef} args={[unitCyl, metalMat, Math.max(1, data.antennas.length)]} frustumCulled={false} />
      <instancedMesh ref={lobbyGlassRef} args={[unitBox, lobbyMat, data.lobbyGlasses.length]} frustumCulled={false} />

      <instancedMesh ref={winDarkRef} args={[winGeo, winDarkMat, maxWins]} frustumCulled={false} />
      <instancedMesh ref={winWarmRef} args={[winGeo, winWarmMat, maxWins]} frustumCulled={false} visible={litAny} />
      <instancedMesh ref={winCoolRef} args={[winGeo, winCoolMat, maxWins]} frustumCulled={false} visible={litAny} />

      {/* Pulsing red aviation warning beacons atop the tallest NW & NE towers (zero pointLights) */}
      {data.beacons.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} material={beaconMat}>
          <sphereGeometry args={[0.24, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
};
