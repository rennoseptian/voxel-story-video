import React, { useMemo } from "react";
import * as THREE from "three";

const signCache = new Map<string, THREE.CanvasTexture>();

function getSignTexture(text: string, bg: string, fg: string, border: string): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}|${border}`;
  if (signCache.has(key)) return signCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fg;
  ctx.font = "bold 46px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  signCache.set(key, tex);
  return tex;
}

/** Iconic Indonesian PLN electric meter box mounted on exterior wall. */
export const PlnMeter: React.FC<{ position: [number, number, number]; rotY?: number }> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {/* Meter housing */}
    <mesh castShadow>
      <boxGeometry args={[0.24, 0.34, 0.12]} />
      <meshStandardMaterial color="#e3dfd4" roughness={0.65} />
    </mesh>
    {/* Dark glass reading window */}
    <mesh position={[0, 0.05, 0.062]}>
      <boxGeometry args={[0.16, 0.12, 0.01]} />
      <meshStandardMaterial color="#202a30" roughness={0.2} metalness={0.3} />
    </mesh>
    {/* Blue/red MCB switch accent */}
    <mesh position={[0, -0.09, 0.062]}>
      <boxGeometry args={[0.08, 0.05, 0.015]} />
      <meshStandardMaterial color="#c9362b" roughness={0.6} />
    </mesh>
    {/* Conduit pipe running upward */}
    <mesh position={[0, 0.72, -0.02]}>
      <cylinderGeometry args={[0.018, 0.018, 1.15, 6]} />
      <meshStandardMaterial color="#2b2e33" roughness={0.85} />
    </mesh>
  </group>
);

/** Grey PVC rainwater downspout pipe (pipa paralon) along house corner. */
export const DrainPipe: React.FC<{ position: [number, number, number]; height?: number }> = ({
  position,
  height = 2.55,
}) => (
  <group position={position}>
    <mesh position={[0, height / 2, 0]} castShadow>
      <cylinderGeometry args={[0.042, 0.042, height, 8]} />
      <meshStandardMaterial color="#9ea4a8" roughness={0.72} />
    </mesh>
    {/* Clamps */}
    {[0.45, height * 0.55, height - 0.25].map((cy, i) => (
      <mesh key={i} position={[0, cy, 0]}>
        <cylinderGeometry args={[0.054, 0.054, 0.05, 8]} />
        <meshStandardMaterial color="#5c6266" roughness={0.8} />
      </mesh>
    ))}
    {/* Curved exit spout at foot */}
    <mesh position={[0, 0.06, 0.08]} rotation={[Math.PI / 3, 0, 0]}>
      <cylinderGeometry args={[0.042, 0.042, 0.2, 8]} />
      <meshStandardMaterial color="#8d9498" roughness={0.75} />
    </mesh>
  </group>
);

let porchHaloTex: THREE.CanvasTexture | null = null;
export function getPorchHaloTexture(): THREE.CanvasTexture {
  if (porchHaloTex) return porchHaloTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 52, 2, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255, 214, 138, 0.58)");
  g.addColorStop(0.32, "rgba(255, 190, 102, 0.24)");
  g.addColorStop(0.68, "rgba(255, 170, 82, 0.06)");
  g.addColorStop(1.0, "rgba(255, 160, 72, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  porchHaloTex = new THREE.CanvasTexture(c);
  return porchHaloTex;
}

/**
 * Wall-mounted warm porch lamp (mount at exact exterior wall face Z=0; backplate sits flush on wall).
 * `lit` adds a silky soft radial glow halo & optional real pointLight for night mood.
 */
export const PorchLamp: React.FC<{
  position: [number, number, number];
  lit?: boolean;
  castLight?: boolean;
}> = ({ position, lit = false, castLight = false }) => {
  const haloTex = useMemo(() => (lit ? getPorchHaloTexture() : null), [lit]);
  return (
    <group position={position}>
      {/* Flush wall mounting backplate (zero gap against wall!) */}
      <mesh position={[0, 0.04, 0.015]}>
        <boxGeometry args={[0.11, 0.18, 0.03]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.65} metalness={0.4} />
      </mesh>
      {/* Horizontal bracket arm */}
      <mesh position={[0, 0.075, 0.065]}>
        <boxGeometry args={[0.04, 0.03, 0.1]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.65} metalness={0.4} />
      </mesh>
      {/* Lamp hood cap */}
      <mesh position={[0, 0.055, 0.11]}>
        <cylinderGeometry args={[0.09, 0.115, 0.05, 10]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.6} metalness={0.4} />
      </mesh>
      {/* Glowing warm bulb */}
      <mesh position={[0, -0.015, 0.11]}>
        <sphereGeometry args={[0.068, 10, 8]} />
        <meshStandardMaterial
          color="#fff4d4"
          emissive="#ffae42"
          emissiveIntensity={lit ? 2.1 : 0.9}
          roughness={0.2}
        />
      </mesh>
      {lit && haloTex && (
        <>
          {/* Soft radial wall halo (zero hard circle edge) */}
          <mesh position={[0, -0.14, 0.022]}>
            <planeGeometry args={[1.65, 1.65]} />
            <meshBasicMaterial
              map={haloTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          {castLight && (
            <pointLight
              position={[0, -0.05, 0.42]}
              color="#ffc275"
              intensity={5.5}
              distance={14}
              decay={1.5}
            />
          )}
        </>
      )}
    </group>
  );
};

/** Classic green/blue Indonesian plastic trash bin tucked near front gate. */
export const TrashBin: React.FC<{
  position: [number, number, number];
  color?: string;
}> = ({ position, color = "#2f6b47" }) => (
  <group position={position}>
    <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.2, 0.16, 0.56, 10]} />
      <meshStandardMaterial color={color} roughness={0.68} />
    </mesh>
    <mesh position={[0, 0.58, 0]} castShadow>
      <cylinderGeometry args={[0.22, 0.21, 0.06, 10]} />
      <meshStandardMaterial color="#1f292e" roughness={0.7} />
    </mesh>
  </group>
);

/** Pair of asymmetrical terracotta planters with foliage. */
export const HousePlanters: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.16, 0.36, 8]} />
        <meshStandardMaterial color="#a65a3d" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#467a34" roughness={0.9} flatShading />
      </mesh>
    </group>
    <group position={[0.42, 0, -0.1]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.12, 0.24, 8]} />
        <meshStandardMaterial color="#8f4e36" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.32, 0]} castShadow>
        <dodecahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#5b913f" roughness={0.9} flatShading />
      </mesh>
    </group>
  </group>
);

/** Small corrugated zinc canopy over a window (kanopi seng). */
export const TinAwning: React.FC<{
  position: [number, number, number];
  width?: number;
}> = ({ position, width = 1.55 }) => (
  <group position={position}>
    <mesh rotation={[0.32, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, 0.04, 0.65]} />
      <meshStandardMaterial color="#5e6b73" roughness={0.55} metalness={0.45} />
    </mesh>
    {[-width / 2 + 0.12, width / 2 - 0.12].map((bx) => (
      <mesh key={bx} position={[bx, -0.14, -0.16]} rotation={[-0.6, 0, 0]}>
        <boxGeometry args={[0.04, 0.38, 0.04]} />
        <meshStandardMaterial color="#3c4246" roughness={0.7} metalness={0.4} />
      </mesh>
    ))}
  </group>
);

/** Simple folding clothesline (jemuran) with colorful hanging clothes. */
export const Clothesline: React.FC<{
  position: [number, number, number];
  rotY?: number;
}> = ({ position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {[-0.65, 0.65].map((px) => (
      <mesh key={px} position={[px, 0.55, 0]} castShadow>
        <boxGeometry args={[0.04, 1.1, 0.04]} />
        <meshStandardMaterial color="#9ea4a8" metalness={0.4} roughness={0.5} />
      </mesh>
    ))}
    <mesh position={[0, 1.05, 0]}>
      <boxGeometry args={[1.38, 0.03, 0.03]} />
      <meshStandardMaterial color="#b0b6ba" metalness={0.4} roughness={0.5} />
    </mesh>
    {[
      { x: -0.38, h: 0.48, w: 0.32, color: "#e68e7a" },
      { x: 0.02, h: 0.42, w: 0.3, color: "#78a6c9" },
      { x: 0.38, h: 0.52, w: 0.28, color: "#f0e8d5" },
    ].map((c, i) => (
      <mesh key={i} position={[c.x, 1.05 - c.h / 2, 0]} castShadow>
        <boxGeometry args={[c.w, c.h, 0.03]} />
        <meshStandardMaterial color={c.color} roughness={0.92} />
      </mesh>
    ))}
  </group>
);

/** Crisp canvas-painted Indonesian school signboard (SDN RONGAWI 01). */
export const SchoolSignboard: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const map = useMemo(() => getSignTexture("SDN RONGAWI 01", "#f4f2ec", "#1b365d", "#1b365d"), []);
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={[2.5, 0.58, 0.08]} />
      <meshStandardMaterial map={map} roughness={0.65} />
    </mesh>
  );
};

/** Iconic blue-and-white Indonesian street alley sign pole (e.g. GANG AMBATU). */
export const StreetNameSign: React.FC<{
  position: [number, number, number];
  rotY?: number;
  label: string;
}> = ({ position, rotY = 0, label }) => {
  const map = useMemo(() => getSignTexture(label, "#1e5aa8", "#ffffff", "#e6eef8"), [label]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.045, 2.7, 8]} />
        <meshStandardMaterial color="#4c5258" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0.42, 2.48, 0]} castShadow>
        <boxGeometry args={[1.05, 0.28, 0.04]} />
        <meshStandardMaterial map={map} roughness={0.45} />
      </mesh>
    </group>
  );
};

/** Yellow-and-black striped Indonesian speed bump (polisi tidur). */
export const SpeedBump: React.FC<{ z: number }> = ({ z }) => (
  <group position={[0, 0.025, z]}>
    {[-2.2, -1.46, -0.73, 0, 0.73, 1.46, 2.2].map((x, i) => (
      <mesh key={i} position={[x, 0.03, 0]} receiveShadow>
        <boxGeometry args={[0.72, 0.06, 0.52]} />
        <meshStandardMaterial color={i % 2 === 0 ? "#e6b822" : "#222428"} roughness={0.85} />
      </mesh>
    ))}
  </group>
);
