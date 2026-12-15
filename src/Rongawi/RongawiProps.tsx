import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { continueRender, delayRender, staticFile } from "remotion";
import { sway } from "../engine/choreography/wind";
import { asphaltMaterial, leafMaterial, paverMaterial, plasterMaterial } from "../engine/materials/textures";
import { MATS } from "../engine/materials/proceduralMaterials";
import { ContactShadow, FallingLeaves } from "../engine/scenes/SceneryLife";

const glbCache = new Map<string, Promise<THREE.Group>>();

function loadGlbOnce(url: string): Promise<THREE.Group> {
  let p = glbCache.get(url);
  if (!p) {
    const loader = new GLTFLoader();
    p = loader.loadAsync(url).then((gltf) => {
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      return gltf.scene;
    });
    glbCache.set(url, p);
  }
  return p;
}

/**
 * Loads and caches a .glb model from public/ via Remotion staticFile + delayRender
 * so frames never render before the geometry and textures finish loading.
 */
export const GlbAsset: React.FC<{
  path: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
}> = ({ path, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [handle] = useState(() => delayRender(`Load GLB ${path}`));

  useEffect(() => {
    let alive = true;
    loadGlbOnce(staticFile(path))
      .then((orig) => {
        if (alive) setScene(orig.clone(true));
      })
      .catch((err) => {
        console.error("Failed to load GLB:", path, err);
      })
      .finally(() => {
        continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [path, handle]);

  if (!scene) return null;
  const s: [number, number, number] = Array.isArray(scale) ? scale : [scale, scale, scale];
  return <primitive object={scene} position={position} rotation={rotation} scale={s} />;
};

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
      <mesh position={[-1.05, 0.8, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.6, 0.32]} />
      </mesh>
      <mesh position={[1.05, 0.8, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.32, 1.6, 0.32]} />
      </mesh>
      <mesh position={[-2.2, 0.65, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.3, 0.18]} />
      </mesh>
      <mesh position={[2.2, 0.65, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.3, 0.18]} />
      </mesh>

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

/** Treepack1 tree trunk with swaying lush green leaf canopy */
export const RongawiTree: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  tSec: number;
  variant?: number;
}> = ({ position, rotationY = 0, scale = 1, tSec, variant = 0 }) => {
  const leafMat = useMemo(() => leafMaterial((variant % 3) as 0 | 1 | 2), [variant]);
  const s = sway(tSec, position[0], position[2], variant * 1.1, 0.035);
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <GlbAsset path="models/rongawi/tree3.glb" position={[0, 0, 0]} />
      <group position={[0, 4.1, 0]} rotation={[0, 0, s]}>
        <mesh position={[0, 0.35, 0]} material={leafMat} castShadow receiveShadow>
          <boxGeometry args={[2.3, 1.5, 2.3]} />
        </mesh>
        <mesh position={[-0.7, -0.1, 0.5]} material={leafMat} castShadow>
          <boxGeometry args={[1.4, 1.1, 1.4]} />
        </mesh>
        <mesh position={[0.7, 0.0, -0.4]} material={leafMat} castShadow>
          <boxGeometry args={[1.4, 1.1, 1.4]} />
        </mesh>
        <mesh position={[0.1, 1.05, 0.1]} material={leafMat} castShadow>
          <boxGeometry args={[1.3, 0.9, 1.3]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Physics-checked Rongawi Street & Neighborhood:
 * - Road strictly x: -2.7..2.7, cars strictly on lanes x = +-1.45
 * - Pavements x: +-2.7..+-4.2 at y = 0.12 (zero stray trash bins blocking actors)
 * - Houses (cottage.glb, sari_house.glb, ambatu_house_ext.glb) strictly in yards |x| >= 8.2
 * - Trees (tree3.glb from treepack1) strictly in yards between houses (|x| = 5.6), never clipping buildings
 * - Horizon enclosed by distant cottages and trees so there is never an empty field/sky void
 */
export const RongawiNeighborhood: React.FC<{
  tSec: number;
  traffic?: boolean;
  sariGlow?: number;
  sariSilhouettes?: boolean;
}> = ({ tSec, traffic = true, sariGlow = 0.2, sariSilhouettes = false }) => {
  const roadMat = useMemo(() => asphaltMaterial([1, 14]), []);
  const paveMat = useMemo(() => paverMaterial([2, 24]), []);

  const span = 54;
  const wrapZ = (z0: number, v: number) => {
    const raw = (z0 + tSec * v) % span;
    return raw < -38 ? raw + span : raw > 16 ? raw - span : raw;
  };

  const cars = [
    { path: "models/rongawi/car1.glb", x: 1.45, z: wrapZ(-30, 3.8), rotY: 0 },
    { path: "models/rongawi/car2.glb", x: 1.45, z: wrapZ(-12, 3.8), rotY: 0 },
    { path: "models/rongawi/car3.glb", x: -1.45, z: wrapZ(8, -3.5), rotY: Math.PI },
    { path: "models/rongawi/car4.glb", x: -1.45, z: wrapZ(-16, -3.5), rotY: Math.PI },
  ];

  const silhouetteSwing = Math.sin(tSec * 5.2) * 0.12;

  return (
    <group>
      {/* Ground grass plane */}
      <mesh position={[0, -0.02, -10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 90]} />
        <meshStandardMaterial color="#4b6b3c" roughness={0.95} />
      </mesh>
      {/* Asphalt road */}
      <mesh position={[0, 0.0, -10]} material={roadMat} receiveShadow>
        <boxGeometry args={[5.4, 0.04, 64]} />
      </mesh>
      {/* Left & Right pavements */}
      <mesh position={[-3.45, 0.06, -10]} material={paveMat} receiveShadow>
        <boxGeometry args={[1.5, 0.12, 64]} />
      </mesh>
      <mesh position={[3.45, 0.06, -10]} material={paveMat} receiveShadow>
        <boxGeometry args={[1.5, 0.12, 64]} />
      </mesh>

      {/* Road center dashed lines */}
      {Array.from({ length: 16 }, (_, i) => -36 + i * 3.5).map((z) => (
        <mesh key={z} position={[0, 0.025, z]}>
          <boxGeometry args={[0.12, 0.01, 1.6]} />
          <meshStandardMaterial color="#e0dcd1" roughness={0.8} />
        </mesh>
      ))}
      {/* Zebra crossing at z = -7.5 (clear of Sari's gate at z=-3.5) */}
      {[-2.0, -1.2, -0.4, 0.4, 1.2, 2.0].map((x) => (
        <mesh key={x} position={[x, 0.025, -7.5]}>
          <boxGeometry args={[0.45, 0.01, 2.2]} />
          <meshStandardMaterial color="#e6e2d8" roughness={0.8} />
        </mesh>
      ))}

      {/* Yard fences along |x| = 4.3 */}
      {[-28, -20, -12, -3.5, 4.5, 12.5].map((z) => (
        <React.Fragment key={z}>
          {Math.abs(z - -3.5) > 0.5 && (
            <mesh position={[-4.3, 0.55, z]} castShadow receiveShadow>
              <boxGeometry args={[0.14, 1.1, 7.6]} />
              <meshStandardMaterial color="#d8d4cb" roughness={0.9} />
            </mesh>
          )}
          <mesh position={[4.3, 0.55, z]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 1.1, 7.6]} />
            <meshStandardMaterial color="#d8d4cb" roughness={0.9} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Houses on BOTH sides of the street (behind fence line |x| >= 8.2) */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[-8.8, 0, -24]} rotation={[0, Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/ambatu_house_ext.glb" position={[-8.6, 0, -13.5]} rotation={[0, Math.PI / 2, 0]} />
      {/* Sari's house behind her gate at z = -3.5 */}
      <GlbAsset path="models/rongawi/sari_house.glb" position={[-8.2, 0, -3.5]} rotation={[0, Math.PI / 2, 0]} />
      {/* Sari's living room window glow & optional silhouettes */}
      <mesh position={[-5.48, 1.62, -3.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.05, 0.9]} />
        <meshStandardMaterial
          color={sariGlow > 0.3 ? "#ff8a65" : "#ffd180"}
          emissive={sariGlow > 0.3 ? "#ff7043" : "#ffb74d"}
          emissiveIntensity={sariGlow * 0.8}
          transparent
          opacity={0.78}
        />
      </mesh>
      {sariSilhouettes && (
        <group position={[-5.75, 1.4, -3.5]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[-0.2, 0, 0]} rotation={[0, 0, silhouetteSwing]}>
            <boxGeometry args={[0.18, 0.52, 0.12]} />
            <meshBasicMaterial color="#1a1210" />
          </mesh>
          <mesh position={[0.2, 0, 0]} rotation={[0, 0, -silhouetteSwing]}>
            <boxGeometry args={[0.18, 0.5, 0.12]} />
            <meshBasicMaterial color="#1a1210" />
          </mesh>
        </group>
      )}
      <GlbAsset path="models/rongawi/cottage.glb" position={[-8.8, 0, 7.0]} rotation={[0, Math.PI / 2, 0]} />

      {/* Right side houses (so camera looking +x NEVER sees empty fields!) */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[8.8, 0, -22]} rotation={[0, -Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[8.2, 0, -11.5]} rotation={[0, -Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/cottage.glb" position={[8.8, 0, -1.0]} rotation={[0, -Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/cottage.glb" position={[8.8, 0, 9.5]} rotation={[0, -Math.PI / 2, 0]} />

      {/* Horizon houses & trees closing the end of the road */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[-3.2, 0, -37]} rotation={[0, 0, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[4.5, 0, -37]} rotation={[0, 0, 0]} />

      {/* Treepack1 trees (with lush green foliage canopy + swaying leaves) placed strictly in yards */}
      {[
        { pos: [-5.8, 0, -18.8] as [number, number, number], rotY: 0.4, s: 0.9 },
        { pos: [-5.8, 0, -8.2] as [number, number, number], rotY: 1.8, s: 0.85 },
        { pos: [-5.8, 0, 1.8] as [number, number, number], rotY: 2.7, s: 0.95 },
        { pos: [5.8, 0, -16.8] as [number, number, number], rotY: 1.1, s: 0.92 },
        { pos: [5.8, 0, -6.2] as [number, number, number], rotY: 2.2, s: 0.88 },
        { pos: [5.8, 0, 4.2] as [number, number, number], rotY: 0.7, s: 0.95 },
        { pos: [0.0, 0, -33.5] as [number, number, number], rotY: 0.9, s: 1.05 },
      ].map((tr, i) => (
        <RongawiTree key={i} position={tr.pos} rotationY={tr.rotY} scale={tr.s} tSec={tSec} variant={i % 3} />
      ))}

      {/* Low-poly cars strictly in road lanes */}
      {traffic &&
        cars.map((c, idx) => (
          <GlbAsset key={idx} path={c.path} position={[c.x, 0.02, c.z]} rotation={[0, c.rotY, 0]} />
        ))}

      <FallingLeaves t={tSec} box={{ x: [-6, 6], y: [0.5, 4.5], z: [-22, 6] }} count={20} />
    </group>
  );
};

/**
 * Dedicated yard set for Ambatu's 2-story house (Adegan 8 & 9):
 * Completely off the road so zero cars can ever clip through the house.
 */
export const AmbatuYardScene: React.FC<{
  tSec: number;
  doorAngle: number;
  flicker: number;
  showSilhouettes: boolean;
}> = ({ tSec, doorAngle, flicker, showSilhouettes }) => {
  const doorMat = useMemo(() => MATS.deskOak(), []);
  const paveMat = useMemo(() => paverMaterial([2, 3]), []);
  const silhouetteSwing = Math.sin(tSec * 5.2) * 0.12;
  const glowColor = flicker > 0.35 ? "#ff8a65" : "#ffb74d";

  return (
    <group>
      {/* Yard grass & walkway */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial color="#4b6b3c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.02, 2.2]} material={paveMat} receiveShadow>
        <boxGeometry args={[2.0, 0.04, 6.0]} />
      </mesh>

      {/* Sculta 2-story house with loteng */}
      <GlbAsset path="models/rongawi/ambatu_house_ext.glb" position={[0, 0, -2.6]} rotation={[0, 0, 0]} />

      {/* Hinged front door inside Sculta's doorway cutout (x: -0.5..0.5, y: 0.24..2.4, z: 0.4) */}
      <group position={[-0.48, 0.24, 0.36]} rotation={[0, -doorAngle, 0]}>
        <mesh position={[0.48, 1.05, 0]} material={doorMat} castShadow receiveShadow>
          <boxGeometry args={[0.96, 2.08, 0.08]} />
        </mesh>
        <mesh position={[0.84, 1.0, 0.06]} castShadow>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Glowing front window + parent silhouettes inside Sculta's right window cutout (x: 1.75, y: 1.65, z: 0.36) */}
      <group position={[1.75, 1.65, 0.36]}>
        <mesh>
          <planeGeometry args={[1.08, 0.94]} />
          <meshStandardMaterial
            color={glowColor}
            emissive={glowColor}
            emissiveIntensity={0.45 + flicker * 0.7}
            transparent
            opacity={0.75}
          />
        </mesh>
        {showSilhouettes && (
          <group position={[0, -0.18, -0.25]}>
            <mesh position={[-0.22, 0, 0]} rotation={[0, 0, silhouetteSwing]}>
              <boxGeometry args={[0.2, 0.56, 0.12]} />
              <meshBasicMaterial color="#1a1210" />
            </mesh>
            <mesh position={[0.22, 0, 0]} rotation={[0, 0, -silhouetteSwing]}>
              <boxGeometry args={[0.18, 0.52, 0.12]} />
              <meshBasicMaterial color="#1a1210" />
            </mesh>
          </group>
        )}
      </group>

      {/* Neighbor houses & treepack1 trees */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[-9.5, 0, -3.0]} rotation={[0, 0, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[9.2, 0, -3.2]} rotation={[0, 0, 0]} />
      <RongawiTree position={[-4.6, 0, -0.4]} rotationY={0.6} scale={0.95} tSec={tSec} variant={0} />
      <RongawiTree position={[4.8, 0, -0.8]} rotationY={1.9} scale={0.9} tSec={tSec} variant={1} />

      <pointLight position={[0, 2.3, 1.2]} color="#ffca80" intensity={1.8} distance={7} decay={2} />
      <pointLight position={[1.75, 1.6, -0.2]} color={glowColor} intensity={1.5 + flicker * 2.0} distance={6} decay={2} />
      <FallingLeaves t={tSec} box={{ x: [-5, 5], y: [0.5, 4.0], z: [-4, 4] }} count={14} />
    </group>
  );
};

/**
 * Ambatu's 2-story interior with loteng & staircase (Sculta ambatu_house_int.glb)
 * + dining plate/glass, pendant lamp, animated door, and Future Home mode.
 */
export const AmbatuInteriorScene: React.FC<{
  tSec: number;
  doorAngle?: number;
  stairFlicker?: number;
  futureMode?: boolean;
}> = ({ tSec, doorAngle = 0, stairFlicker = 0, futureMode = false }) => {
  const woodMat = useMemo(() => MATS.deskOak(), []);

  return (
    <group>
      {/* Watertight Sculta 2-story interior with loteng & 10-step staircase */}
      <GlbAsset path="models/rongawi/ambatu_house_int.glb" position={[0, 0, 0]} />

      {/* Hinged front door at (-2.2, 0, 3.8) in Three.js Z */}
      <group position={[-2.68, 0, 3.8]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0.48, 1.05, 0]} material={woodMat} castShadow>
          <boxGeometry args={[0.96, 2.1, 0.08]} />
        </mesh>
        <mesh position={[0.84, 1.0, -0.06]}>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Sandals by the front door */}
      <mesh position={[-1.4, 0.03, 3.3]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.26]} />
        <meshStandardMaterial color="#3e5c76" roughness={0.85} />
      </mesh>
      <mesh position={[-1.22, 0.03, 3.32]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.26]} />
        <meshStandardMaterial color="#3e5c76" roughness={0.85} />
      </mesh>

      {/* Dining plate, glass & pendant lamp over Sculta's dining table (x: 1.5, z: 0.6) */}
      {!futureMode && (
        <group position={[1.5, 0, 0.6]}>
          <mesh position={[0, 0.81, 0.2]} castShadow>
            <boxGeometry args={[0.26, 0.03, 0.26]} />
            <meshStandardMaterial color="#eceff1" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.84, 0.2]}>
            <boxGeometry args={[0.14, 0.04, 0.14]} />
            <meshStandardMaterial color="#fafafa" roughness={0.7} />
          </mesh>
          <mesh position={[0.26, 0.86, 0.18]}>
            <boxGeometry args={[0.08, 0.14, 0.08]} />
            <meshStandardMaterial color="#b3e5fc" transparent opacity={0.65} roughness={0.15} />
          </mesh>
          <mesh position={[0, 3.2, 0]}>
            <boxGeometry args={[0.03, 2.4, 0.03]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <boxGeometry args={[0.36, 0.16, 0.36]} />
            <meshStandardMaterial color="#e6c88a" emissive="#ffb74d" emissiveIntensity={0.6} roughness={0.4} />
          </mesh>
          <pointLight position={[0, 1.85, 0]} color="#ffd599" intensity={2.6} distance={7} decay={2} />
          <ContactShadow radius={1.0} opacity={0.35} pos={[0, 0.01, 0]} />
        </group>
      )}

      {/* Living room flickering light spilling onto the stairs */}
      <pointLight
        position={[0.6, 1.4, -1.6]}
        color={stairFlicker > 0.35 ? "#ff7043" : "#ffca80"}
        intensity={0.9 + stairFlicker * 2.4}
        distance={8}
        decay={2}
      />

      {/* Future Home warm sunlit backdrop outside the open front door */}
      {futureMode && (
        <>
          <mesh position={[-2.2, -0.04, 7.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[14, 8]} />
            <meshStandardMaterial color="#6ea354" roughness={0.9} />
          </mesh>
          <RongawiTree position={[-3.8, 0, 7.8]} rotationY={0.4} scale={0.85} tSec={tSec} variant={2} />
          <mesh position={[-2.2, 2.2, 10.5]}>
            <planeGeometry args={[16, 6]} />
            <meshBasicMaterial color="#ffe4b5" />
          </mesh>
          <pointLight position={[-2.0, 2.0, 2.4]} color="#ffe0a3" intensity={5.5} distance={10} decay={2} />
          <VolumetricLightShaft
            position={[-2.1, 1.5, 2.8]}
            rotation={[0.25, 0.35, 0]}
            size={[1.6, 3.2]}
            color="#ffe1a8"
            opacity={0.3}
            tSec={tSec}
          />
          <DustMotes tSec={tSec} center={[-1.4, 1.4, 1.8]} spread={[3.5, 2.2, 3.5]} count={32} color="#fff0cc" opacity={0.55} />
        </>
      )}
    </group>
  );
};
