import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  brickMaterial,
  plasterMaterial,
  roofTileMaterial,
  woodPlankMaterial,
} from "../../engine/materials/textures";
import {
  DrainPipe,
  getPorchHaloTexture,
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

export type InstancedHouseInput = {
  pos: V3;
  rotY: number;
  scale?: number;
  variant: number;
  porchLit: boolean;
  castLight: boolean;
};

type MatEntry = { matrix: THREE.Matrix4; color?: string };

function fillMatEntries(mesh: THREE.InstancedMesh | null, items: MatEntry[], withColor = false) {
  if (!mesh) return;
  const col = new THREE.Color();
  items.forEach((it, i) => {
    mesh.setMatrixAt(i, it.matrix);
    if (withColor && it.color) {
      col.set(it.color);
      mesh.setColorAt(i, col);
    }
  });
  mesh.count = items.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (withColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/**
 * Instanced Main Street single-story houses (collapses ~378 meshes across 9 houses into ~24 draw calls).
 * Renders walls, roofs, gables, doors, windows, PLN meters, drain pipes, trash bins & porch lamps identically.
 */
export const InstancedSariHouses: React.FC<{
  houses: InstancedHouseInput[];
  nightMode: boolean;
}> = ({ houses, nightMode }) => {
  const refs = {
    brick: useRef<THREE.InstancedMesh>(null),
    wall: useRef<THREE.InstancedMesh>(null),
    dado: useRef<THREE.InstancedMesh>(null),
    trim: useRef<THREE.InstancedMesh>(null),
    gable: useRef<THREE.InstancedMesh>(null),
    roof: useRef<THREE.InstancedMesh>(null),
    door: useRef<THREE.InstancedMesh>(null),
    darkFrame: useRef<THREE.InstancedMesh>(null),
    winGlass: useRef<THREE.InstancedMesh>(null),
    solidColor: useRef<THREE.InstancedMesh>(null),
    metalKnob: useRef<THREE.InstancedMesh>(null),
    bush: useRef<THREE.InstancedMesh>(null),
    pipeCyl: useRef<THREE.InstancedMesh>(null),
    binBody: useRef<THREE.InstancedMesh>(null),
    binLid: useRef<THREE.InstancedMesh>(null),
    bulbLit: useRef<THREE.InstancedMesh>(null),
    bulbDim: useRef<THREE.InstancedMesh>(null),
    halo: useRef<THREE.InstancedMesh>(null),
  };

  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const unitCyl = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 8), []);
  const binBodyGeo = useMemo(() => new THREE.CylinderGeometry(0.2, 0.16, 0.56, 10), []);
  const binLidGeo = useMemo(() => new THREE.CylinderGeometry(0.22, 0.21, 0.06, 10), []);
  const bushGeo = useMemo(() => new THREE.DodecahedronGeometry(0.26, 0), []);
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.068, 10, 8), []);
  const haloGeo = useMemo(() => new THREE.PlaneGeometry(1.65, 1.65), []);
  const gableGeo = useMemo(() => makeGableGeo(2.6, 1.42, 0.18), []);

  const mats = useMemo(
    () => ({
      brick: brickMaterial([2, 0.6]),
      wall: plasterMaterial("#ffffff", [2, 1]).clone(),
      dado: plasterMaterial("#ffffff", [2, 0.5]).clone(),
      trim: plasterMaterial("#ffffff", [1, 1]).clone(),
      roof: roofTileMaterial("#f0f0f0", [3.5, 1.8]).clone(),
      door: woodPlankMaterial("#e8e8e8", [1, 2]).clone(),
      darkFrame: new THREE.MeshStandardMaterial({ color: "#3c2d23", roughness: 0.8 }),
      solidColor: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78 }),
      knob: new THREE.MeshStandardMaterial({ color: "#d4af37", metalness: 0.7, roughness: 0.3 }),
      bush: new THREE.MeshStandardMaterial({ color: "#4f7d3a", roughness: 0.9 }),
      pipeCyl: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75 }),
      binBody: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.68 }),
      binLid: new THREE.MeshStandardMaterial({ color: "#1f292e", roughness: 0.7 }),
      bulbLit: new THREE.MeshStandardMaterial({
        color: "#fff4d4",
        emissive: "#ffae42",
        emissiveIntensity: 2.1,
        roughness: 0.2,
      }),
      bulbDim: new THREE.MeshStandardMaterial({
        color: "#fff4d4",
        emissive: "#ffae42",
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
      halo: new THREE.MeshBasicMaterial({
        map: getPorchHaloTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    }),
    [],
  );

  const winGlassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#c8dceb",
        emissive: "#ffcf8c",
        emissiveIntensity: 0.14,
        roughness: 0.3,
      }),
    [],
  );
  useEffect(() => {
    winGlassMat.color.set(nightMode ? "#ffdfad" : "#c8dceb");
    winGlassMat.emissive.set(nightMode ? "#ffb347" : "#ffcf8c");
    winGlassMat.emissiveIntensity = nightMode ? 1.15 : 0.14;
  }, [winGlassMat, nightMode]);

  // Build static matrix batches once
  const data = useMemo(() => {
    const brick: MatEntry[] = [];
    const wall: MatEntry[] = [];
    const dado: MatEntry[] = [];
    const trim: MatEntry[] = [];
    const gable: MatEntry[] = [];
    const roof: MatEntry[] = [];
    const door: MatEntry[] = [];
    const darkFrame: MatEntry[] = [];
    const winGlass: MatEntry[] = [];
    const solidColor: MatEntry[] = [];
    const metalKnob: MatEntry[] = [];
    const bush: MatEntry[] = [];
    const pipeCyl: MatEntry[] = [];
    const binBody: MatEntry[] = [];
    const binLid: MatEntry[] = [];
    const lightPositions: V3[] = [];

    const angle = 0.48;
    const halfLen = 1.725;
    const slopeZ = halfLen * Math.cos(angle);
    const slopeY = 4.18 - halfLen * Math.sin(angle);

    const parent = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sVec = new THREE.Vector3();
    const pVec = new THREE.Vector3();
    const local = new THREE.Matrix4();

    const push = (
      arr: MatEntry[],
      lx: number,
      ly: number,
      lz: number,
      sx: number,
      sy: number,
      sz: number,
      rx?: number,
      ry?: number,
      color?: string,
    ) => {
      e.set(rx ?? 0, ry ?? 0, 0);
      q.setFromEuler(e);
      pVec.set(lx, ly, lz);
      sVec.set(sx, sy, sz);
      local.compose(pVec, q, sVec);
      arr.push({ matrix: parent.clone().multiply(local), color });
    };

    houses.forEach((h) => {
      const pal = HOUSE_PALETTES[Math.abs(h.variant) % HOUSE_PALETTES.length];
      const sc = h.scale ?? 1;
      e.set(0, h.rotY, 0);
      q.setFromEuler(e);
      pVec.set(h.pos[0], h.pos[1], h.pos[2]);
      sVec.set(sc, sc, sc);
      parent.compose(pVec, q, sVec);

      // Plinth + entry walkway
      push(brick, 0, 0.1, 0.2, 6.4, 0.2, 6.2);
      push(brick, -1.4, 0.03, 3.65, 1.2, 0.06, 1.35);

      // Main body, dado, pillars, gables
      push(wall, 0, 1.5, -0.1, 6.0, 2.6, 5.2, 0, 0, pal.wall);
      push(dado, 0, 0.55, -0.1, 6.04, 0.7, 5.24, 0, 0, pal.dado);
      push(trim, -2.85, 1.32, 3.22, 0.16, 2.28, 0.16, 0, 0, pal.trim);
      push(trim, 2.85, 1.32, 3.22, 0.16, 2.28, 0.16, 0, 0, pal.trim);
      push(gable, -2.92, 2.76, -0.1, 1, 1, 1, 0, Math.PI / 2, pal.wall);
      push(gable, 2.92, 2.76, -0.1, 1, 1, 1, 0, Math.PI / 2, pal.wall);

      // Terrace overhang + both pitched roof slopes + ridge cap
      push(roof, 0, 2.52, 2.95, 6.3, 0.14, 1.2, 0, 0, pal.roof);
      push(roof, 0, slopeY, -0.1 - slopeZ, 6.7, 0.18, halfLen * 2, -angle, 0, pal.roof);
      push(roof, 0, slopeY, -0.1 + slopeZ, 6.7, 0.18, halfLen * 2, angle, 0, pal.roof);
      push(solidColor, 0, 4.2, -0.1, 6.76, 0.18, 0.34, 0, 0, "#6e3225");

      // Front door frame, plank panel & brass knob
      push(darkFrame, -1.4, 1.2, 2.52, 1.05, 2.0, 0.08);
      push(door, -1.4, 1.2, 2.55, 0.92, 1.9, 0.05, 0, 0, pal.door);
      push(metalKnob, -1.07, 1.16, 2.6, 0.06, 0.12, 0.05);

      // Front windows (frame + glass + cross mullions)
      for (const wx of [0.7, 2.0]) {
        push(darkFrame, wx, 1.45, 2.52, 1.02, 1.06, 0.08);
        push(winGlass, wx, 1.45, 2.555, 0.84, 0.88, 0.02);
        push(darkFrame, wx, 1.45, 2.57, 0.86, 0.05, 0.025);
        push(darkFrame, wx, 1.45, 2.57, 0.05, 0.9, 0.025);
      }

      // Porch planter pot & bush
      push(solidColor, 2.25, 0.35, 2.95, 0.46, 0.3, 0.46, 0, 0, "#9c5a3c");
      push(bush, 2.25, 0.63, 2.95, 1, 1, 1);

      // PlnMeter at [-2.35, 1.35, 2.56]
      push(solidColor, -2.35, 1.35, 2.56, 0.24, 0.34, 0.12, 0, 0, "#e3dfd4");
      push(solidColor, -2.35, 1.4, 2.622, 0.16, 0.12, 0.01, 0, 0, "#202a30");
      push(solidColor, -2.35, 1.26, 2.622, 0.08, 0.05, 0.015, 0, 0, "#c9362b");
      push(pipeCyl, -2.35, 2.07, 2.54, 0.036, 1.15, 0.036, 0, 0, "#2b2e33");

      // DrainPipe at [2.95, 0.2, 2.56], height 2.3
      push(pipeCyl, 2.95, 1.35, 2.56, 0.084, 2.3, 0.084, 0, 0, "#9ea4a8");
      for (const cy of [0.45, 2.3 * 0.55, 2.05]) {
        push(pipeCyl, 2.95, 0.2 + cy, 2.56, 0.108, 0.05, 0.108, 0, 0, "#5c6266");
      }
      push(pipeCyl, 2.95, 0.26, 2.64, 0.084, 0.2, 0.084, Math.PI / 3, 0, "#8d9498");

      // PorchLamp hardware at [-0.65, 2.08, 2.5]
      push(solidColor, -0.65, 2.12, 2.515, 0.11, 0.18, 0.03, 0, 0, "#2a2d31");
      push(solidColor, -0.65, 2.155, 2.565, 0.04, 0.03, 0.1, 0, 0, "#2a2d31");
      push(pipeCyl, -0.65, 2.135, 2.61, 0.205, 0.05, 0.205, 0, 0, "#2a2d31");

      // TrashBin at [-2.55, 0, 3.65]
      push(binBody, -2.55, 0.28, 3.65, 1, 1, 1, 0, 0, h.variant % 2 === 0 ? "#2f6b47" : "#2d5c8a");
      push(binLid, -2.55, 0.58, 3.65, 1, 1, 1);

      if (h.castLight) {
        const lp = new THREE.Vector3(-0.65, 2.03, 2.92).applyMatrix4(parent);
        lightPositions.push([lp.x, lp.y, lp.z]);
      }
    });

    return {
      brick,
      wall,
      dado,
      trim,
      gable,
      roof,
      door,
      darkFrame,
      winGlass,
      solidColor,
      metalKnob,
      bush,
      pipeCyl,
      binBody,
      binLid,
      lightPositions,
    };
  }, [houses]);

  // Dynamic porch lamp lit/dim bulbs & soft wall halos (toggled cleanly by dusk/night)
  const { litBulbs, dimBulbs, halos } = useMemo(() => {
    const lb: MatEntry[] = [];
    const db: MatEntry[] = [];
    const hl: MatEntry[] = [];
    const parent = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pVec = new THREE.Vector3();
    const sVec = new THREE.Vector3();
    const local = new THREE.Matrix4();
    const idQ = new THREE.Quaternion();
    const unit = new THREE.Vector3(1, 1, 1);

    houses.forEach((h) => {
      const sc = h.scale ?? 1;
      e.set(0, h.rotY, 0);
      q.setFromEuler(e);
      pVec.set(h.pos[0], h.pos[1], h.pos[2]);
      sVec.set(sc, sc, sc);
      parent.compose(pVec, q, sVec);

      local.compose(new THREE.Vector3(-0.65, 2.065, 2.61), idQ, unit);
      const bulbMat = parent.clone().multiply(local);
      if (h.porchLit) {
        lb.push({ matrix: bulbMat });
        local.compose(new THREE.Vector3(-0.65, 1.94, 2.522), idQ, unit);
        hl.push({ matrix: parent.clone().multiply(local) });
      } else {
        db.push({ matrix: bulbMat });
      }
    });
    return { litBulbs: lb, dimBulbs: db, halos: hl };
  }, [houses]);

  useEffect(() => {
    fillMatEntries(refs.brick.current, data.brick);
    fillMatEntries(refs.wall.current, data.wall, true);
    fillMatEntries(refs.dado.current, data.dado, true);
    fillMatEntries(refs.trim.current, data.trim, true);
    fillMatEntries(refs.gable.current, data.gable, true);
    fillMatEntries(refs.roof.current, data.roof, true);
    fillMatEntries(refs.door.current, data.door, true);
    fillMatEntries(refs.darkFrame.current, data.darkFrame);
    fillMatEntries(refs.winGlass.current, data.winGlass);
    fillMatEntries(refs.solidColor.current, data.solidColor, true);
    fillMatEntries(refs.metalKnob.current, data.metalKnob);
    fillMatEntries(refs.bush.current, data.bush);
    fillMatEntries(refs.pipeCyl.current, data.pipeCyl, true);
    fillMatEntries(refs.binBody.current, data.binBody, true);
    fillMatEntries(refs.binLid.current, data.binLid);
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fillMatEntries(refs.bulbLit.current, litBulbs);
    fillMatEntries(refs.bulbDim.current, dimBulbs);
    fillMatEntries(refs.halo.current, halos);
  }, [litBulbs, dimBulbs, halos]); // eslint-disable-line react-hooks/exhaustive-deps

  const maxN = Math.max(1, houses.length);
  return (
    <group>
      <instancedMesh ref={refs.brick} args={[unitBox, mats.brick, data.brick.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={refs.wall} args={[unitBox, mats.wall, data.wall.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={refs.dado} args={[unitBox, mats.dado, data.dado.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={refs.trim} args={[unitBox, mats.trim, data.trim.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={refs.gable} args={[gableGeo, mats.wall, data.gable.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={refs.roof} args={[unitBox, mats.roof, data.roof.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={refs.door} args={[unitBox, mats.door, data.door.length]} frustumCulled={false} />
      <instancedMesh ref={refs.darkFrame} args={[unitBox, mats.darkFrame, data.darkFrame.length]} frustumCulled={false} />
      <instancedMesh ref={refs.winGlass} args={[unitBox, winGlassMat, data.winGlass.length]} frustumCulled={false} />
      <instancedMesh ref={refs.solidColor} args={[unitBox, mats.solidColor, data.solidColor.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={refs.metalKnob} args={[unitBox, mats.knob, data.metalKnob.length]} frustumCulled={false} />
      <instancedMesh ref={refs.bush} args={[bushGeo, mats.bush, data.bush.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={refs.pipeCyl} args={[unitCyl, mats.pipeCyl, data.pipeCyl.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={refs.binBody} args={[binBodyGeo, mats.binBody, data.binBody.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={refs.binLid} args={[binLidGeo, mats.binLid, data.binLid.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={refs.bulbLit} args={[bulbGeo, mats.bulbLit, maxN]} visible={litBulbs.length > 0} frustumCulled={false} />
      <instancedMesh ref={refs.bulbDim} args={[bulbGeo, mats.bulbDim, maxN]} visible={dimBulbs.length > 0} frustumCulled={false} />
      <instancedMesh ref={refs.halo} args={[haloGeo, mats.halo, maxN]} visible={halos.length > 0} frustumCulled={false} />

      {data.lightPositions.map((lp, idx) => (
        <pointLight key={idx} position={lp} color="#ffc275" intensity={5.5} distance={14} decay={1.5} />
      ))}
    </group>
  );
};
