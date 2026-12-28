import React, { useMemo } from "react";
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

const RukoUnit: React.FC<{
  localX: number;
  spec: RukoSpec;
  lit: boolean;
}> = ({ localX, spec, lit }) => {
  const wallMat = useMemo(() => plasterMaterial(spec.wallColor, [2, 2]), [spec.wallColor]);
  const signTex = useMemo(() => getRukoSignTexture(spec), [spec]);
  const awningTex = useMemo(() => getStripedAwningTexture(spec.awningA, spec.awningB), [spec.awningA, spec.awningB]);

  const glassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: lit ? "#ffe1a3" : "#2f3d47",
        emissive: lit ? "#ffaf4f" : "#000000",
        emissiveIntensity: lit ? 1.45 : 0,
        roughness: 0.25,
        metalness: 0.15,
        toneMapped: !lit,
      }),
    [lit],
  );

  const upperGlassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: lit ? "#ffd596" : "#2c3942",
        emissive: lit ? "#e89844" : "#000000",
        emissiveIntensity: lit ? 0.85 : 0,
        roughness: 0.3,
        toneMapped: !lit,
      }),
    [lit],
  );

  return (
    <group position={[localX, 0, 0]}>
      {/* Main 2-story concrete shophouse body (width 4.86m, height 6.8m, depth 6.8m) */}
      <mesh position={[0, 3.4, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[4.86, 6.8, 6.8]} />
      </mesh>
      {/* Shared accent pilasters separating units */}
      <mesh position={[-2.42, 3.4, 3.38]}>
        <boxGeometry args={[0.24, 6.85, 0.26]} />
        <meshStandardMaterial color={spec.accentColor} roughness={0.78} />
      </mesh>
      <mesh position={[2.42, 3.4, 3.38]}>
        <boxGeometry args={[0.24, 6.85, 0.26]} />
        <meshStandardMaterial color={spec.accentColor} roughness={0.78} />
      </mesh>

      {/* Rooftop parapet & flat roof lip */}
      <mesh position={[0, 6.95, 0]} castShadow>
        <boxGeometry args={[5.02, 0.42, 7.0]} />
        <meshStandardMaterial color={spec.accentColor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 7.18, 0.1]}>
        <boxGeometry args={[4.6, 0.12, 6.4]} />
        <meshStandardMaterial color="#6e7378" roughness={0.92} />
      </mesh>

      {/* Iconic Indonesian orange rooftop water tank (toren air) on selected units */}
      {spec.hasWaterTank && (
        <group position={[1.1, 7.22, -1.6]}>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.52, 0.56, 1.15, 12]} />
            <meshStandardMaterial color="#d96b27" roughness={0.48} />
          </mesh>
          <mesh position={[0, 1.24, 0]}>
            <cylinderGeometry args={[0.38, 0.52, 0.22, 12]} />
            <meshStandardMaterial color="#c95f1e" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Ground floor storefront: rolling metal shutter side + glowing display glass */}
      <mesh position={[-1.25, 1.35, 3.42]}>
        <boxGeometry args={[1.65, 2.55, 0.08]} />
        <meshStandardMaterial color="#6a7178" roughness={0.55} metalness={0.45} />
      </mesh>
      <mesh position={[0.92, 1.35, 3.42]} material={glassMat}>
        <boxGeometry args={[2.25, 2.25, 0.06]} />
      </mesh>
      {/* Window frame mullions */}
      <mesh position={[0.92, 1.35, 3.455]}>
        <boxGeometry args={[0.06, 2.3, 0.04]} />
        <meshStandardMaterial color="#2f3338" roughness={0.6} />
      </mesh>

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

      {/* 2nd-floor small balcony ledge, rail, two windows & AC outdoor box */}
      <mesh position={[0, 4.18, 3.68]} castShadow>
        <boxGeometry args={[4.55, 0.14, 0.65]} />
        <meshStandardMaterial color="#cfc9be" roughness={0.88} />
      </mesh>
      <mesh position={[0, 4.72, 3.96]}>
        <boxGeometry args={[4.4, 0.06, 0.06]} />
        <meshStandardMaterial color="#2b2e33" roughness={0.6} metalness={0.5} />
      </mesh>
      {[-1.1, 1.1].map((wx) => (
        <mesh key={wx} position={[wx, 5.45, 3.42]} material={upperGlassMat}>
          <boxGeometry args={[1.15, 1.35, 0.06]} />
        </mesh>
      ))}
      {/* AC outdoor condenser box */}
      <group position={[1.9, 4.68, 3.58]}>
        <mesh castShadow>
          <boxGeometry args={[0.58, 0.42, 0.28]} />
          <meshStandardMaterial color="#dcd9d0" roughness={0.65} />
        </mesh>
        <mesh position={[-0.08, 0, 0.145]}>
          <cylinderGeometry args={[0.14, 0.14, 0.02, 10]} />
          <meshStandardMaterial color="#3c4045" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
};

/** Continuous row of 2-story Indonesian ruko shophouses, front facing +Z. */
export const RukoRow: React.FC<{
  position: V3;
  rotY?: number;
  shops: RukoSpec[];
  nightMode?: boolean;
  duskMode?: boolean;
}> = ({ position, rotY = 0, shops, nightMode = false, duskMode = false }) => {
  const apronMat = useMemo(() => paverMaterial([shops.length * 2, 1]), [shops.length]);
  const totalW = shops.length * 4.96;

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Paved shopfront apron bridging flush to street sidewalk (top Y = 0.12) */}
      <mesh position={[0, -0.02, 4.08]} material={apronMat} receiveShadow>
        <boxGeometry args={[totalW + 0.5, 0.12, 1.68]} />
      </mesh>
      {shops.map((spec, i) => {
        const lx = (i - (shops.length - 1) / 2) * 4.96;
        // At dusk some shops are open & lit while others are darker for cozy realism
        const lit = nightMode || (duskMode && i % 2 === 0);
        return <RukoUnit key={spec.title} localX={lx} spec={spec} lit={lit} />;
      })}
    </group>
  );
};
