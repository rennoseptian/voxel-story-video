import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { brickMaterial, plasterMaterial } from "../engine/materials/textures";

/** Deterministic floating dust motes driven by timeRef (60 fps Explorer) or tSec (Remotion). */
export const DustMotes: React.FC<{
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
  center?: [number, number, number];
  spread?: [number, number, number];
  count?: number;
  color?: string;
  opacity?: number;
}> = ({ tSec, timeRef, center = [0, 1.5, 0], spread = [4, 2.5, 4], count = 28, color = "#ffe8c2", opacity = 0.45 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 - 0.5,
        y: (((Math.sin(i * 78.233) * 24634.6345) % 1) + 1) % 1 - 0.5,
        z: (((Math.sin(i * 39.425) * 19283.173) % 1) + 1) % 1 - 0.5,
        speed: 0.25 + (i % 5) * 0.08,
        phase: i * 1.37,
        scale: 0.012 + (i % 3) * 0.006,
      })),
    [count],
  );

  useFrame(() => {
    const m = meshRef.current;
    if (!m) return;
    const curT = timeRef ? timeRef.current : tSec;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      dummy.position.set(
        center[0] + s.x * spread[0] + Math.sin(curT * s.speed + s.phase) * 0.14,
        center[1] + s.y * spread[1] + Math.cos(curT * s.speed * 0.8 + s.phase) * 0.1,
        center[2] + s.z * spread[2] + Math.sin(curT * s.speed * 0.6 + s.phase) * 0.12,
      );
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
};

/** Closed house gate (Pagar Rumah) for Sari's house — grounded pillars, caps & iron bars. */
export const RongawiGate: React.FC<{
  position?: [number, number, number];
  rotationY?: number;
}> = ({ position = [0, 0, 0], rotationY = 0 }) => {
  const wallMat = useMemo(() => plasterMaterial("#c7c2b8", [2, 1]), []);
  const capMat = useMemo(() => brickMaterial([2, 1]), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[-1.05, 0.75, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.5, 0.32]} />
      </mesh>
      <mesh position={[1.05, 0.75, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.5, 0.32]} />
      </mesh>
      <mesh position={[-1.05, 1.54, 0]} material={capMat} castShadow>
        <boxGeometry args={[0.38, 0.08, 0.38]} />
      </mesh>
      <mesh position={[1.05, 1.54, 0]} material={capMat} castShadow>
        <boxGeometry args={[0.38, 0.08, 0.38]} />
      </mesh>
      <mesh position={[-2.2, 0.55, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.1, 0.18]} />
      </mesh>
      <mesh position={[2.2, 0.55, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.1, 0.18]} />
      </mesh>
      <mesh position={[-2.2, 1.13, 0]} material={capMat} castShadow>
        <boxGeometry args={[2.04, 0.06, 0.22]} />
      </mesh>
      <mesh position={[2.2, 1.13, 0]} material={capMat} castShadow>
        <boxGeometry args={[2.04, 0.06, 0.22]} />
      </mesh>

      <mesh position={[0, 1.24, 0]} castShadow>
        <boxGeometry args={[1.82, 0.06, 0.06]} />
        <meshStandardMaterial color="#2f353b" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[1.82, 0.06, 0.06]} />
        <meshStandardMaterial color="#2f353b" metalness={0.5} roughness={0.6} />
      </mesh>
      {[-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.72, 0]} castShadow>
          <boxGeometry args={[0.045, 1.08, 0.045]} />
          <meshStandardMaterial color="#2f353b" metalness={0.5} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/** Glowing window with quiet/tense family silhouettes for Rongawi houses. */
export const HouseWindowSilhouettes: React.FC<{
  position: [number, number, number];
  rotationY: number;
  glow: number;
  tSec: number;
  moving?: boolean;
  width?: number;
  height?: number;
}> = ({ position, rotationY, glow, tSec, moving = false, width = 1.24, height = 1.05 }) => {
  const swing = moving ? Math.sin(tSec * 5.2) * 0.14 : Math.sin(tSec * 1.1) * 0.02;
  const innerW = width - 0.12;
  const innerH = height - 0.12;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <boxGeometry args={[width, height, 0.08]} />
        <meshStandardMaterial color="#3b281c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[innerW, innerH]} />
        <meshStandardMaterial
          color={moving && glow > 0.4 ? "#ff8a65" : "#ffd180"}
          emissive={moving && glow > 0.4 ? "#ff7043" : "#ffb74d"}
          emissiveIntensity={glow}
          transparent
          opacity={0.82}
        />
      </mesh>
      {/* Window "+" frame */}
      <mesh position={[0, 0, 0.055]}>
        <boxGeometry args={[innerW + 0.02, 0.05, 0.03]} />
        <meshStandardMaterial color="#3b281c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.055]}>
        <boxGeometry args={[0.05, innerH + 0.02, 0.03]} />
        <meshStandardMaterial color="#3b281c" roughness={0.85} />
      </mesh>
      {/* Family silhouettes visible right behind the glass */}
      <group position={[0, -0.16, 0.05]}>
        <mesh position={[-0.22, 0, 0]} rotation={[0, 0, swing]}>
          <boxGeometry args={[0.18, 0.48, 0.02]} />
          <meshBasicMaterial color="#1a1210" />
        </mesh>
        <mesh position={[-0.22, 0.31, 0]}>
          <boxGeometry args={[0.14, 0.14, 0.02]} />
          <meshBasicMaterial color="#1a1210" />
        </mesh>
        <mesh position={[0.22, -0.02, 0]} rotation={[0, 0, -swing]}>
          <boxGeometry args={[0.17, 0.45, 0.02]} />
          <meshBasicMaterial color="#1a1210" />
        </mesh>
        <mesh position={[0.22, 0.28, 0]}>
          <boxGeometry args={[0.13, 0.13, 0.02]} />
          <meshBasicMaterial color="#1a1210" />
        </mesh>
      </group>
    </group>
  );
};
