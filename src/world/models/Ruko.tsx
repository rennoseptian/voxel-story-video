import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { paverMaterial, plasterMaterial } from "../../engine/materials/textures";
import { V3 } from "./shared";

export type RukoSpec = {
  title: string;
  subtitle: string;
  wallColor: string;
  accentColor: string;
  signBg: string;
  signFg: string;
  awningA: string;
  awningB: string;
  hasWaterTank?: boolean;
};

const rukoSignCache = new Map<string, THREE.CanvasTexture>();
const awningCache = new Map<string, THREE.CanvasTexture>();

function getRukoSignTexture(spec: RukoSpec): THREE.CanvasTexture {
  const key = `${spec.title}|${spec.subtitle}|${spec.signBg}|${spec.signFg}`;
  if (rukoSignCache.has(key)) return rukoSignCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = spec.signBg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = spec.signFg;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.globalAlpha = 1;
  ctx.fillStyle = spec.signFg;
  ctx.font = "bold 44px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(spec.title, 256, 52);
  ctx.font = "600 22px system-ui, Arial, sans-serif";
  ctx.fillText(spec.subtitle, 256, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  rukoSignCache.set(key, tex);
  return tex;
}

function getStripedAwningTexture(a: string, b: string): THREE.CanvasTexture {
  const key = `${a}|${b}`;
  if (awningCache.has(key)) return awningCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const stripes = 8;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.fillRect(i * w, 0, w, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  awningCache.set(key, tex);
  return tex;
}

type BoxItem = { pos: V3; scale: V3; color?: string };

function fillBoxes(mesh: THREE.InstancedMesh | null, items: BoxItem[], withColor = false) {
  if (!mesh) return;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  items.forEach((it, i) => {
    dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (withColor && it.color) {
      col.set(it.color);
      mesh.setColorAt(i, col);
    }
  });
  mesh.count = items.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (withColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

const RukoUnitGraphics: React.FC<{ localX: number; spec: RukoSpec }> = ({ localX, spec }) => {
  const signTex = useMemo(() => getRukoSignTexture(spec), [spec]);
  const awningTex = useMemo(() => getStripedAwningTexture(spec.awningA, spec.awningB), [spec.awningA, spec.awningB]);
  return (
    <group position={[localX, 0, 0]}>
      {/* Striped canvas shop awning */}
      <mesh position={[0, 2.88, 3.92]} rotation={[0.34, 0, 0]} castShadow>
        <boxGeometry args={[4.68, 0.06, 1.28]} />
        <meshStandardMaterial map={awningTex} roughness={0.85} />
      </mesh>
      {/* Signboard fascia above awning */}
      <mesh position={[0, 3.55, 3.48]} castShadow>
        <boxGeometry args={[4.45, 0.96, 0.12]} />
        <meshStandardMaterial map={signTex} roughness={0.5} />
      </mesh>
    </group>
  );
};

/** Continuous row of 2-story Indonesian ruko shophouses, front facing +Z (instanced per material). */
export const RukoRow: React.FC<{
  position: V3;
  rotY?: number;
  shops: RukoSpec[];
  nightMode?: boolean;
  duskMode?: boolean;
}> = ({ position, rotY = 0, shops, nightMode = false, duskMode = false }) => {
  const apronMat = useMemo(() => paverMaterial([shops.length * 2, 1]), [shops.length]);
  const totalW = shops.length * 4.96;

  const wallRef = useRef<THREE.InstancedMesh>(null);
  const accentRef = useRef<THREE.InstancedMesh>(null);
  const solidRef = useRef<THREE.InstancedMesh>(null);
  const shutterRef = useRef<THREE.InstancedMesh>(null);
  const tankRef = useRef<THREE.InstancedMesh>(null);
  const acFanRef = useRef<THREE.InstancedMesh>(null);
  const gLitRef = useRef<THREE.InstancedMesh>(null);
  const gDarkRef = useRef<THREE.InstancedMesh>(null);
  const uLitRef = useRef<THREE.InstancedMesh>(null);
  const uDarkRef = useRef<THREE.InstancedMesh>(null);

  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const unitCyl = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), []);
  const wallMat = useMemo(() => plasterMaterial("#ffffff", [2, 2]).clone(), []);
  const accentMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.76 }), []);
  const solidMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78 }), []);
  const shutterMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6a7178", roughness: 0.55, metalness: 0.45 }), []);
  const tankMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.48 }), []);
  const acFanMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3c4045", roughness: 0.8 }), []);

  const litAny = nightMode || duskMode;
  const gLitMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffe1a3",
        emissive: "#ffaf4f",
        emissiveIntensity: 1.45,
        roughness: 0.25,
        metalness: 0.15,
        toneMapped: false,
      }),
    [],
  );
  const gDarkMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#2f3d47", roughness: 0.25, metalness: 0.15 }),
    [],
  );
  const uLitMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffd596",
        emissive: "#e89844",
        emissiveIntensity: 0.85,
        roughness: 0.3,
        toneMapped: false,
      }),
    [],
  );
  const uDarkMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#2c3942", roughness: 0.3 }),
    [],
  );

  const staticBatches = useMemo(() => {
    const walls: BoxItem[] = [];
    const accents: BoxItem[] = [];
    const solids: BoxItem[] = [];
    const shutters: BoxItem[] = [];
    const tanks: BoxItem[] = [];
    const fans: BoxItem[] = [];
    shops.forEach((spec, i) => {
      const lx = (i - (shops.length - 1) / 2) * 4.96;
      walls.push({ pos: [lx, 3.4, 0], scale: [4.86, 6.8, 6.8], color: spec.wallColor });
      accents.push({ pos: [lx - 2.42, 3.4, 3.38], scale: [0.24, 6.85, 0.26], color: spec.accentColor });
      accents.push({ pos: [lx + 2.42, 3.4, 3.38], scale: [0.24, 6.85, 0.26], color: spec.accentColor });
      accents.push({ pos: [lx, 6.95, 0], scale: [5.02, 0.42, 7.0], color: spec.accentColor });
      solids.push({ pos: [lx, 7.18, 0.1], scale: [4.6, 0.12, 6.4], color: "#6e7378" });
      solids.push({ pos: [lx + 0.92, 1.35, 3.455], scale: [0.06, 2.3, 0.04], color: "#2f3338" });
      solids.push({ pos: [lx, 4.18, 3.68], scale: [4.55, 0.14, 0.65], color: "#cfc9be" });
      solids.push({ pos: [lx, 4.72, 3.96], scale: [4.4, 0.06, 0.06], color: "#2b2e33" });
      solids.push({ pos: [lx + 1.9, 4.68, 3.58], scale: [0.58, 0.42, 0.28], color: "#dcd9d0" });
      shutters.push({ pos: [lx - 1.25, 1.35, 3.42], scale: [1.65, 2.55, 0.08] });
      fans.push({ pos: [lx + 1.82, 4.68, 3.725], scale: [0.28, 0.02, 0.28] });
      if (spec.hasWaterTank) {
        tanks.push({ pos: [lx + 1.1, 7.82, -1.6], scale: [1.08, 1.15, 1.08], color: "#d96b27" });
        tanks.push({ pos: [lx + 1.1, 8.46, -1.6], scale: [0.9, 0.22, 0.9], color: "#c95f1e" });
      }
    });
    return { walls, accents, solids, shutters, tanks, fans };
  }, [shops]);

  const glassBatches = useMemo(() => {
    const gLit: BoxItem[] = [];
    const gDark: BoxItem[] = [];
    const uLit: BoxItem[] = [];
    const uDark: BoxItem[] = [];
    shops.forEach((_spec, i) => {
      const lx = (i - (shops.length - 1) / 2) * 4.96;
      const lit = nightMode || (duskMode && i % 2 === 0);
      (lit ? gLit : gDark).push({ pos: [lx + 0.92, 1.35, 3.42], scale: [2.25, 2.25, 0.06] });
      for (const wx of [-1.1, 1.1]) {
        (lit ? uLit : uDark).push({ pos: [lx + wx, 5.45, 3.42], scale: [1.15, 1.35, 0.06] });
      }
    });
    return { gLit, gDark, uLit, uDark };
  }, [shops, nightMode, duskMode]);

  useEffect(() => {
    fillBoxes(wallRef.current, staticBatches.walls, true);
    fillBoxes(accentRef.current, staticBatches.accents, true);
    fillBoxes(solidRef.current, staticBatches.solids, true);
    fillBoxes(shutterRef.current, staticBatches.shutters);
    fillBoxes(tankRef.current, staticBatches.tanks, true);
    const fanMesh = acFanRef.current;
    if (fanMesh) {
      const dummy = new THREE.Object3D();
      staticBatches.fans.forEach((it, i) => {
        dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
        dummy.updateMatrix();
        fanMesh.setMatrixAt(i, dummy.matrix);
      });
      fanMesh.instanceMatrix.needsUpdate = true;
    }
  }, [staticBatches]);

  useEffect(() => {
    fillBoxes(gLitRef.current, glassBatches.gLit);
    fillBoxes(gDarkRef.current, glassBatches.gDark);
    fillBoxes(uLitRef.current, glassBatches.uLit);
    fillBoxes(uDarkRef.current, glassBatches.uDark);
  }, [glassBatches]);

  const n = Math.max(1, shops.length);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Paved shopfront apron bridging flush to street sidewalk (top Y = 0.12) */}
      <mesh position={[0, -0.02, 4.08]} material={apronMat} receiveShadow>
        <boxGeometry args={[totalW + 0.5, 0.12, 1.68]} />
      </mesh>
      <instancedMesh ref={wallRef} args={[unitBox, wallMat, staticBatches.walls.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={accentRef} args={[unitBox, accentMat, staticBatches.accents.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={solidRef} args={[unitBox, solidMat, staticBatches.solids.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={shutterRef} args={[unitBox, shutterMat, staticBatches.shutters.length]} frustumCulled={false} />
      <instancedMesh ref={tankRef} args={[unitCyl, tankMat, Math.max(1, staticBatches.tanks.length)]} castShadow visible={staticBatches.tanks.length > 0} frustumCulled={false} />
      <instancedMesh ref={acFanRef} args={[unitCyl, acFanMat, staticBatches.fans.length]} frustumCulled={false} />
      <instancedMesh ref={gLitRef} args={[unitBox, gLitMat, n]} visible={litAny && glassBatches.gLit.length > 0} frustumCulled={false} />
      <instancedMesh ref={gDarkRef} args={[unitBox, gDarkMat, n]} visible={glassBatches.gDark.length > 0} frustumCulled={false} />
      <instancedMesh ref={uLitRef} args={[unitBox, uLitMat, n * 2]} visible={litAny && glassBatches.uLit.length > 0} frustumCulled={false} />
      <instancedMesh ref={uDarkRef} args={[unitBox, uDarkMat, n * 2]} visible={glassBatches.uDark.length > 0} frustumCulled={false} />
      {shops.map((spec, i) => (
        <RukoUnitGraphics key={spec.title} localX={(i - (shops.length - 1) / 2) * 4.96} spec={spec} />
      ))}
    </group>
  );
};
