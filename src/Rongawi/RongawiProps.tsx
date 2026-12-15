import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { sway } from "../engine/choreography/wind";
import { brickMaterial, plasterMaterial } from "../engine/materials/textures";
import { MATS } from "../engine/materials/proceduralMaterials";
import { ContactShadow } from "../engine/scenes/SceneryLife";

/** Voxel ice-cream cone held by a child in Adegan 2 */
export const IceCreamCone: React.FC<{ position?: [number, number, number]; flavor?: "pink" | "vanilla" | "choco" }> = ({
  position = [0, 0, 0],
  flavor = "pink",
}) => {
  const scoopColor = flavor === "pink" ? "#f48fb1" : flavor === "choco" ? "#6d4c41" : "#fff8e1";
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <boxGeometry args={[0.06, 0.12, 0.06]} />
        <meshStandardMaterial color="#d79b5b" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[0.085, 0.08, 0.085]} />
        <meshStandardMaterial color={scoopColor} roughness={0.55} />
      </mesh>
    </group>
  );
};

/** Voxel school backpack (e.g. Sari hugging her bag in Adegan 16-19) */
export const VoxelBackpack: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], color = "#c95b6b" }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[0.24, 0.3, 0.14]} />
      <meshStandardMaterial color={color} roughness={0.82} />
    </mesh>
    <mesh position={[0, -0.04, 0.08]} castShadow>
      <boxGeometry args={[0.18, 0.14, 0.04]} />
      <meshStandardMaterial color="#a64453" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.17, 0]} castShadow>
      <boxGeometry args={[0.08, 0.04, 0.04]} />
      <meshStandardMaterial color="#3b2f2f" roughness={0.9} />
    </mesh>
  </group>
);

/** Soft volumetric-style light shaft using a custom GLSL shader (additive, no depthWrite) */
export const VolumetricLightShaft: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  color?: string;
  opacity?: number;
  tSec: number;
}> = ({ position, rotation = [0, 0, 0], size = [1.4, 3.2], color = "#ffd9a0", opacity = 0.22, tSec }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
          uTime: { value: tSec },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            float edgeX = sin(vUv.x * 3.14159265);
            float fadeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
            float shimmer = 0.88 + 0.12 * sin(vUv.x * 8.0 + uTime * 0.9);
            float alpha = edgeX * edgeX * fadeY * uOpacity * shimmer;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame(() => {
    mat.uniforms.uColor.value.set(color);
    mat.uniforms.uOpacity.value = opacity;
    mat.uniforms.uTime.value = tSec;
  });

  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <planeGeometry args={size} />
    </mesh>
  );
};

/** Deterministic floating dust motes driven purely by tSec */
export const DustMotes: React.FC<{
  tSec: number;
  center?: [number, number, number];
  spread?: [number, number, number];
  count?: number;
  color?: string;
  opacity?: number;
}> = ({ tSec, center = [0, 1.5, 0], spread = [4, 2.5, 4], count = 28, color = "#ffe8c2", opacity = 0.45 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 - 0.5,
        y: ((Math.sin(i * 78.233) * 24634.6345) % 1 + 1) % 1 - 0.5,
        z: ((Math.sin(i * 39.425) * 19283.173) % 1 + 1) % 1 - 0.5,
        speed: 0.25 + (i % 5) * 0.08,
        phase: i * 1.37,
        scale: 0.012 + (i % 3) * 0.006,
      })),
    [count],
  );

  useFrame(() => {
    const m = meshRef.current;
    if (!m) return;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      dummy.position.set(
        center[0] + s.x * spread[0] + Math.sin(tSec * s.speed + s.phase) * 0.14,
        center[1] + s.y * spread[1] + Math.cos(tSec * s.speed * 0.8 + s.phase) * 0.1,
        center[2] + s.z * spread[2] + Math.sin(tSec * s.speed * 0.6 + s.phase) * 0.12,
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

/**
 * Indonesian voxel house facade with heavy front door, textured plaster/brick,
 * lit window, and optional silhouette figures arguing behind the window.
 */
export const RongawiHouseFacade: React.FC<{
  position?: [number, number, number];
  rotationY?: number;
  doorAngle?: number;
  flicker?: number;
  showSilhouettes?: boolean;
  tSec: number;
  warmMode?: boolean;
}> = ({
  position = [0, 0, 0],
  rotationY = 0,
  doorAngle = 0,
  flicker = 0,
  showSilhouettes = false,
  tSec,
  warmMode = false,
}) => {
  const wallMat = useMemo(() => plasterMaterial(warmMode ? "#f3e6d0" : "#cfc9be", [2, 1.5]), [warmMode]);
  const brickMat = useMemo(() => brickMaterial([3, 1]), []);
  const doorMat = useMemo(() => MATS.deskOak(), []);
  const roofMat = useMemo(() => MATS.paintedMetal("#8b4a39", "roof_tile"), []);

  const silhouetteSwing = Math.sin(tSec * 5.2) * 0.12;
  const interiorGlow = warmMode ? 2.4 : 0.9 + flicker * 1.1;
  const glowColor = warmMode ? "#ffd180" : flicker > 0.3 ? "#ff8a65" : "#ffb74d";

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Porch & steps */}
      <mesh position={[0, 0.12, 0.45]} receiveShadow>
        <boxGeometry args={[4.8, 0.24, 1.4]} />
        <meshStandardMaterial color="#8c8881" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.05, 1.25]} receiveShadow>
        <boxGeometry args={[1.6, 0.1, 0.45]} />
        <meshStandardMaterial color="#7e7a73" roughness={0.92} />
      </mesh>

      {/* Main wall left & right of doorway (doorway x: -0.5..0.5, y: 0.24..2.34) */}
      <mesh position={[-1.45, 1.64, -0.2]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[1.9, 2.8, 0.3]} />
      </mesh>
      <mesh position={[1.45, 1.64, -0.2]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[1.9, 2.8, 0.3]} />
      </mesh>
      <mesh position={[0, 2.69, -0.2]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.7, 0.3]} />
      </mesh>

      {/* Brick dado */}
      <mesh position={[-1.45, 0.59, -0.18]} material={brickMat} receiveShadow>
        <boxGeometry args={[1.92, 0.7, 0.32]} />
      </mesh>
      <mesh position={[1.45, 0.59, -0.18]} material={brickMat} receiveShadow>
        <boxGeometry args={[1.92, 0.7, 0.32]} />
      </mesh>

      {/* Door frame */}
      <mesh position={[-0.52, 1.29, -0.16]} castShadow>
        <boxGeometry args={[0.08, 2.1, 0.34]} />
        <meshStandardMaterial color="#3b281c" roughness={0.85} />
      </mesh>
      <mesh position={[0.52, 1.29, -0.16]} castShadow>
        <boxGeometry args={[0.08, 2.1, 0.34]} />
        <meshStandardMaterial color="#3b281c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.36, -0.16]} castShadow>
        <boxGeometry args={[1.12, 0.08, 0.34]} />
        <meshStandardMaterial color="#3b281c" roughness={0.85} />
      </mesh>

      {/* Animated Heavy Front Door (hinged on left x = -0.48) */}
      <group position={[-0.48, 0.24, -0.16]} rotation={[0, -doorAngle, 0]}>
        <mesh position={[0.48, 1.04, 0]} material={doorMat} castShadow receiveShadow>
          <boxGeometry args={[0.96, 2.06, 0.08]} />
        </mesh>
        {/* Door panels */}
        <mesh position={[0.48, 1.48, 0.045]}>
          <boxGeometry args={[0.64, 0.68, 0.02]} />
          <meshStandardMaterial color="#5d3f2b" roughness={0.82} />
        </mesh>
        <mesh position={[0.48, 0.62, 0.045]}>
          <boxGeometry args={[0.64, 0.68, 0.02]} />
          <meshStandardMaterial color="#5d3f2b" roughness={0.82} />
        </mesh>
        {/* Brass handle */}
        <mesh position={[0.84, 1.0, 0.07]} castShadow>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Window on the right wall (x: 1.45, y: 1.55) with "+" frame and translucent pane */}
      <group position={[1.45, 1.55, -0.02]}>
        <mesh>
          <boxGeometry args={[0.96, 0.96, 0.05]} />
          <meshStandardMaterial color="#3b281c" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.84, 0.84]} />
          <meshStandardMaterial
            color={glowColor}
            emissive={glowColor}
            emissiveIntensity={interiorGlow * 0.45}
            transparent
            opacity={0.72}
            roughness={0.2}
          />
        </mesh>
        {/* "+" muntin */}
        <mesh position={[0, 0, 0.035]}>
          <boxGeometry args={[0.86, 0.05, 0.03]} />
          <meshStandardMaterial color="#3b281c" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <boxGeometry args={[0.05, 0.86, 0.03]} />
          <meshStandardMaterial color="#3b281c" roughness={0.85} />
        </mesh>
        {/* Silhouette parents behind window */}
        {showSilhouettes && (
          <group position={[0, -0.18, -0.18]}>
            <mesh position={[-0.22, 0, 0]} rotation={[0, 0, silhouetteSwing]}>
              <boxGeometry args={[0.2, 0.56, 0.12]} />
              <meshBasicMaterial color="#1a1210" />
            </mesh>
            <mesh position={[-0.22, 0.36, 0]}>
              <boxGeometry args={[0.16, 0.16, 0.14]} />
              <meshBasicMaterial color="#1a1210" />
            </mesh>
            <mesh position={[0.22, -0.02, 0]} rotation={[0, 0, -silhouetteSwing * 0.8]}>
              <boxGeometry args={[0.18, 0.52, 0.12]} />
              <meshBasicMaterial color="#1a1210" />
            </mesh>
            <mesh position={[0.22, 0.32, 0]}>
              <boxGeometry args={[0.15, 0.15, 0.14]} />
              <meshBasicMaterial color="#1a1210" />
            </mesh>
          </group>
        )}
      </group>

      {/* Porch light & interior spill light */}
      <pointLight position={[0, 2.25, 0.6]} color={warmMode ? "#ffd99a" : "#ffca80"} intensity={warmMode ? 3.5 : 1.4} distance={6} decay={2} />
      <pointLight position={[0, 1.4, -0.6]} color={glowColor} intensity={interiorGlow * 2.2} distance={5} decay={2} />

      {/* Roof overhang */}
      <mesh position={[0, 3.18, 0.2]} rotation={[0.18, 0, 0]} material={roofMat} castShadow>
        <boxGeometry args={[5.2, 0.16, 1.8]} />
      </mesh>
    </group>
  );
};

/** Closed house gate (Pagar Rumah) for Sari's house in Adegan 16-19 */
export const RongawiGate: React.FC<{
  position?: [number, number, number];
  rotationY?: number;
  tSec: number;
}> = ({ position = [0, 0, 0], rotationY = 0, tSec }) => {
  const wallMat = useMemo(() => plasterMaterial("#c7c2b8", [2, 1]), []);
  const bushSway = sway(tSec, position[0], position[2], 0.4, 0.04);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Left & Right concrete pillars */}
      <mesh position={[-1.05, 0.8, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.6, 0.32]} />
      </mesh>
      <mesh position={[1.05, 0.8, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.6, 0.32]} />
      </mesh>
      {/* Side fence walls */}
      <mesh position={[-2.2, 0.65, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.3, 0.18]} />
      </mesh>
      <mesh position={[2.2, 0.65, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.3, 0.18]} />
      </mesh>

      {/* Closed iron/wood gate bars */}
      <mesh position={[0, 1.22, 0]} castShadow>
        <boxGeometry args={[1.82, 0.07, 0.06]} />
        <meshStandardMaterial color="#2f353b" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[1.82, 0.07, 0.06]} />
        <meshStandardMaterial color="#2f353b" metalness={0.5} roughness={0.6} />
      </mesh>
      {[-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.72, 0]} castShadow>
          <boxGeometry args={[0.045, 1.05, 0.045]} />
          <meshStandardMaterial color="#2f353b" metalness={0.5} roughness={0.6} />
        </mesh>
      ))}

      {/* Swaying hedge behind fence */}
      <group position={[-1.8, 1.35, -0.15]} rotation={[0, 0, bushSway]}>
        <mesh castShadow>
          <boxGeometry args={[1.1, 0.38, 0.35]} />
          <meshStandardMaterial color="#3c6e47" roughness={0.9} />
        </mesh>
        <mesh position={[0.2, 0.12, 0.12]}>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshStandardMaterial color="#d85c8a" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Interior set for Ambatu's home (entryway, dining table, wooden stairs)
 * + Future Home mode (Adegan 21).
 */
export const RongawiHouseInterior: React.FC<{
  tSec: number;
  doorAngle?: number;
  stairFlicker?: number;
  futureMode?: boolean;
}> = ({ tSec, doorAngle = 0, stairFlicker = 0, futureMode = false }) => {
  const wallMat = useMemo(() => plasterMaterial(futureMode ? "#f5ebd9" : "#b8b4ac", [3, 2]), [futureMode]);
  const floorMat = useMemo(() => plasterMaterial(futureMode ? "#d8c3a5" : "#8f8b84", [3, 3]), [futureMode]);
  const woodMat = useMemo(() => MATS.deskOak(), []);

  return (
    <group>
      {/* Floor */}
      <mesh position={[0, -0.05, 0]} material={floorMat} receiveShadow>
        <boxGeometry args={[9, 0.1, 9]} />
      </mesh>
      {/* Back & side walls */}
      <mesh position={[0, 1.8, -3.8]} material={wallMat} receiveShadow>
        <boxGeometry args={[9, 3.8, 0.2]} />
      </mesh>
      <mesh position={[-3.8, 1.8, 0]} material={wallMat} receiveShadow>
        <boxGeometry args={[0.2, 3.8, 9]} />
      </mesh>
      <mesh position={[3.8, 1.8, 0]} material={wallMat} receiveShadow>
        <boxGeometry args={[0.2, 3.8, 9]} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 3.65, 0]} receiveShadow>
        <boxGeometry args={[9, 0.15, 9]} />
        <meshStandardMaterial color={futureMode ? "#efe4d2" : "#9c9890"} roughness={0.92} />
      </mesh>

      {/* Front wall right of doorway (encloses dining room so no sky leaks) */}
      <mesh position={[1.7, 1.8, 2.4]} material={wallMat} receiveShadow>
        <boxGeometry args={[4.4, 3.8, 0.2]} />
      </mesh>
      {/* Entry door on front-left (z = 2.4, x = -2.2) */}
      <group position={[-2.2, 0, 2.4]}>
        <mesh position={[-0.95, 1.8, 0]} material={wallMat}>
          <boxGeometry args={[1.1, 3.6, 0.2]} />
        </mesh>
        <mesh position={[0.95, 1.8, 0]} material={wallMat}>
          <boxGeometry args={[1.1, 3.6, 0.2]} />
        </mesh>
        <mesh position={[0, 2.9, 0]} material={wallMat}>
          <boxGeometry args={[1.0, 1.4, 0.2]} />
        </mesh>
        <group position={[-0.48, 0, 0]} rotation={[0, doorAngle, 0]}>
          <mesh position={[0.48, 1.05, 0]} material={woodMat} castShadow>
            <boxGeometry args={[0.96, 2.1, 0.08]} />
          </mesh>
          <mesh position={[0.84, 1.0, -0.06]}>
            <boxGeometry args={[0.06, 0.14, 0.06]} />
            <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
        {/* Sandals near door */}
        <mesh position={[0.9, 0.03, -0.35]} castShadow>
          <boxGeometry args={[0.14, 0.05, 0.26]} />
          <meshStandardMaterial color="#3e5c76" roughness={0.85} />
        </mesh>
        <mesh position={[1.08, 0.03, -0.32]} castShadow>
          <boxGeometry args={[0.14, 0.05, 0.26]} />
          <meshStandardMaterial color="#3e5c76" roughness={0.85} />
        </mesh>
      </group>

      {/* Dining Table & Empty Chairs (center-right x: 1.2, z: -0.6) */}
      {!futureMode && (
        <group position={[1.2, 0, -0.6]}>
          {/* Table top */}
          <mesh position={[0, 0.74, 0]} material={woodMat} castShadow receiveShadow>
            <boxGeometry args={[1.5, 0.07, 1.0]} />
          </mesh>
          {[
            [-0.65, -0.4],
            [0.65, -0.4],
            [-0.65, 0.4],
            [0.65, 0.4],
          ].map(([lx, lz], idx) => (
            <mesh key={idx} position={[lx, 0.37, lz]} material={woodMat} castShadow>
              <boxGeometry args={[0.08, 0.74, 0.08]} />
            </mesh>
          ))}
          {/* Empty chair opposite Ambatu */}
          <group position={[0, 0, -0.72]}>
            <mesh position={[0, 0.44, 0]} material={woodMat} castShadow>
              <boxGeometry args={[0.46, 0.06, 0.46]} />
            </mesh>
            <mesh position={[0, 0.72, -0.2]} material={woodMat} castShadow>
              <boxGeometry args={[0.46, 0.56, 0.06]} />
            </mesh>
            <mesh position={[-0.18, 0.22, -0.18]} material={woodMat}>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
            </mesh>
            <mesh position={[0.18, 0.22, -0.18]} material={woodMat}>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
            </mesh>
            <mesh position={[-0.18, 0.22, 0.18]} material={woodMat}>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
            </mesh>
            <mesh position={[0.18, 0.22, 0.18]} material={woodMat}>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
            </mesh>
          </group>
          {/* Single plate of rice & glass */}
          <mesh position={[0, 0.79, 0.24]} castShadow>
            <boxGeometry args={[0.26, 0.03, 0.26]} />
            <meshStandardMaterial color="#eceff1" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.82, 0.24]}>
            <boxGeometry args={[0.14, 0.04, 0.14]} />
            <meshStandardMaterial color="#fafafa" roughness={0.7} />
          </mesh>
          <mesh position={[0.26, 0.84, 0.22]}>
            <boxGeometry args={[0.08, 0.14, 0.08]} />
            <meshStandardMaterial color="#b3e5fc" transparent opacity={0.65} roughness={0.15} />
          </mesh>
          {/* Pendant lamp */}
          <mesh position={[0, 2.75, 0]}>
            <boxGeometry args={[0.03, 1.5, 0.03]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <boxGeometry args={[0.36, 0.16, 0.36]} />
            <meshStandardMaterial color="#e6c88a" emissive="#ffb74d" emissiveIntensity={0.6} roughness={0.4} />
          </mesh>
          <pointLight position={[0, 1.85, 0]} color="#ffd599" intensity={2.4} distance={6} decay={2} />
          <ContactShadow radius={1.1} opacity={0.38} pos={[0, 0.01, 0]} />
        </group>
      )}

      {/* Wooden Staircase on the left (x: -2.2, z: -2.2) */}
      {!futureMode && (
        <group position={[-2.2, 0, -2.2]}>
          {[0, 1, 2, 3, 4].map((step) => (
            <mesh key={step} position={[0, 0.14 + step * 0.28, -step * 0.38]} material={woodMat} castShadow receiveShadow>
              <boxGeometry args={[1.4, 0.28, 0.42]} />
            </mesh>
          ))}
          {/* Flickering doorway glow from living room */}
          <pointLight
            position={[2.4, 1.2, -1.6]}
            color={stairFlicker > 0.35 ? "#ff7043" : "#ffca80"}
            intensity={0.9 + stairFlicker * 2.2}
            distance={7}
            decay={2}
          />
        </group>
      )}

      {/* Future Home warm sunlit interior (Adegan 21) */}
      {futureMode && (
        <>
          {/* Sunlit garden outside the open front door */}
          <mesh position={[-2.2, -0.06, 5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[10, 6]} />
            <meshStandardMaterial color="#6ea354" roughness={0.9} />
          </mesh>
          <mesh position={[-2.2, 1.8, 7.5]}>
            <planeGeometry args={[12, 5]} />
            <meshBasicMaterial color="#ffe4b5" />
          </mesh>
          <pointLight position={[-2.0, 1.9, 1.4]} color="#ffe0a3" intensity={5.0} distance={9} decay={2} />
          <pointLight position={[0.5, 2.2, -0.5]} color="#fff3d6" intensity={4.0} distance={10} decay={2} />
          <VolumetricLightShaft
            position={[-1.9, 1.4, 1.3]}
            rotation={[0.25, 0.4, 0]}
            size={[1.6, 3.0]}
            color="#ffe1a8"
            opacity={0.28}
            tSec={tSec}
          />
          <DustMotes tSec={tSec} center={[-1.2, 1.4, 0.8]} spread={[3.5, 2.2, 3.5]} count={32} color="#fff0cc" opacity={0.55} />
        </>
      )}
    </group>
  );
};
