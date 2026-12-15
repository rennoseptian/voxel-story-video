import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { continueRender, delayRender, staticFile } from "remotion";
import { sway } from "../engine/choreography/wind";
import { asphaltMaterial, brickMaterial, paverMaterial, plasterMaterial } from "../engine/materials/textures";
import { MATS } from "../engine/materials/proceduralMaterials";
import { ContactShadow, FallingLeaves } from "../engine/scenes/SceneryLife";

const glbCache = new Map<string, Promise<THREE.Group>>();

function applyBoxUvsIfMissing(geom: THREE.BufferGeometry, tileScale = 0.45): void {
  const posAttr = geom.getAttribute("position");
  if (!posAttr) return;
  const g = geom.index ? geom : geom;
  const count = posAttr.count;
  const uvs = new Float32Array(count * 2);
  const idx = g.index;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const n = new THREE.Vector3();
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(count / 3);
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(posAttr, i0);
    b.fromBufferAttribute(posAttr, i1);
    c.fromBufferAttribute(posAttr, i2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    n.crossVectors(ab, ac).normalize();
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    for (const vi of [i0, i1, i2]) {
      const vx = posAttr.getX(vi);
      const vy = posAttr.getY(vi);
      const vz = posAttr.getZ(vi);
      if (ay >= ax && ay >= az) {
        uvs[vi * 2] = vx * tileScale;
        uvs[vi * 2 + 1] = vz * tileScale;
      } else if (ax >= az) {
        uvs[vi * 2] = vz * tileScale;
        uvs[vi * 2 + 1] = vy * tileScale;
      } else {
        uvs[vi * 2] = vx * tileScale;
        uvs[vi * 2 + 1] = vy * tileScale;
      }
    }
  }
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

type GlbEnhanceMats = {
  plaster: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
};

const ARCH_MATERIAL_PROPS = [
  { match: ["wall", "gable", "dado", "part", "ceil", "plaster"], map: null, bumpScale: 0, roughness: 0.92 },
  { match: ["brick", "plinth", "roof"], map: "brick" as const, bumpScale: 0.022, roughness: 0.9 },
  { match: ["wood", "door", "tbl", "chair", "step"], map: "wood" as const, bumpScale: 0.014, roughness: 0.8 },
];

function enhanceGlbMaterial(m: THREE.Material, isTree: boolean, maps: GlbEnhanceMats): void {
  const std = m as THREE.MeshStandardMaterial;
  if (std.map && (std.transparent || std.alphaTest > 0)) {
    std.alphaTest = isTree ? 0.2 : 0.42;
    std.transparent = false;
    std.depthWrite = true;
    std.side = THREE.DoubleSide;
    if (isTree) {
      std.normalMap = null;
      std.roughnessMap = null;
      std.roughness = 0.84;
    }
  }
  const mn = m.name.toLowerCase();
  if (mn.includes("lamp")) {
    std.emissive = new THREE.Color("#fff5d8");
    std.emissiveIntensity = 1.25;
    std.roughness = 0.35;
    std.needsUpdate = true;
    return;
  }
  const rule = ARCH_MATERIAL_PROPS.find((r) => r.match.some((k) => mn.includes(k)));
  if (rule) {
    if (rule.map) {
      std.bumpMap = maps[rule.map].bumpMap;
      std.bumpScale = rule.bumpScale;
    }
    std.roughness = rule.roughness;
    std.metalness = 0;
  }
  std.needsUpdate = true;
}

export function loadGlbOnce(url: string): Promise<THREE.Group> {
  let p = glbCache.get(url);
  if (!p) {
    const loader = new GLTFLoader();
    const isArchCity = url.includes("models/city/") && !url.includes("tree") && !url.includes("grass");
    const isTree = url.includes("tree");
    p = loader.loadAsync(url).then((gltf) => {
      const maps: GlbEnhanceMats = {
        plaster: plasterMaterial("#cfcac0", [1, 1]),
        brick: brickMaterial([1.5, 1.5]),
        wood: MATS.deskOak(),
      };

      gltf.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = !isTree && !url.includes("grass");
        mesh.receiveShadow = !isTree;
        if (isArchCity && mesh.geometry) {
          applyBoxUvsIfMissing(mesh.geometry, 0.5);
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m) enhanceGlbMaterial(m, isTree, maps);
        });
      });
      return gltf.scene;
    });
    glbCache.set(url, p);
  }
  return p;
}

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

/** Voxel ice-cream cone clearly visible in child's hand in Adegan 2 */
export const IceCreamCone: React.FC<{ position?: [number, number, number]; flavor?: "pink" | "vanilla" | "choco" }> = ({
  position = [0, 0, 0],
  flavor = "pink",
}) => {
  const scoopColor = flavor === "pink" ? "#f48fb1" : flavor === "choco" ? "#6d4c41" : "#fff8e1";
  return (
    <group position={position} scale={[1.35, 1.35, 1.35]}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <boxGeometry args={[0.07, 0.14, 0.07]} />
        <meshStandardMaterial color="#d79b5b" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <boxGeometry args={[0.1, 0.095, 0.1]} />
        <meshStandardMaterial color={scoopColor} roughness={0.5} />
      </mesh>
    </group>
  );
};

/** Voxel school backpack hugged by Sari (with pocket, zip, and straps) */
export const VoxelBackpack: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], color = "#c95b6b" }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[0.26, 0.32, 0.15]} />
      <meshStandardMaterial color={color} roughness={0.82} />
    </mesh>
    <mesh position={[0, -0.05, 0.085]} castShadow>
      <boxGeometry args={[0.2, 0.15, 0.04]} />
      <meshStandardMaterial color="#a64453" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.03, 0.085]}>
      <boxGeometry args={[0.18, 0.025, 0.02]} />
      <meshStandardMaterial color="#e0c097" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.18, 0]} castShadow>
      <boxGeometry args={[0.09, 0.04, 0.04]} />
      <meshStandardMaterial color="#3b2f2f" roughness={0.9} />
    </mesh>
  </group>
);

/** Soft volumetric-style light shaft using a lightweight CanvasTexture gradient */
export const VolumetricLightShaft: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  color?: string;
  opacity?: number;
  tSec: number;
}> = ({ position, rotation = [0, 0, 0], size = [1.4, 3.2], color = "#ffd9a0", opacity = 0.22, tSec }) => {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(64, 64);
    for (let y = 0; y < 64; y++) {
      const vy = y / 63;
      const fadeY = Math.min(1, vy / 0.2) * Math.min(1, (1 - vy) / 0.85);
      for (let x = 0; x < 64; x++) {
        const edgeX = Math.sin((x / 63) * Math.PI);
        const a = Math.round(edgeX * edgeX * fadeY * 255);
        const i = (y * 64 + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = 255;
        img.data[i + 2] = 255;
        img.data[i + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.needsUpdate = true;
    return t;
  }, []);

  const shimmer = 0.9 + 0.1 * Math.sin(tSec * 1.1);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        map={tex}
        color={color}
        transparent
        opacity={opacity * shimmer}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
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

/** Closed house gate (Pagar Rumah) for Sari's house — grounded pillars, caps & iron bars */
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

/** Textured neighborhood fence segment with brick/plaster pillars and wooden/iron rails */
const NeighborhoodFenceSegment: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  const wallMat = useMemo(() => plasterMaterial("#cfc9bd", [2, 1]), []);
  const capMat = useMemo(() => brickMaterial([2, 1]), []);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.38, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.76, 7.6]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={capMat} castShadow>
        <boxGeometry args={[0.18, 0.06, 7.6]} />
      </mesh>
      <mesh position={[0, 1.04, 0]} castShadow>
        <boxGeometry args={[0.05, 0.05, 7.4]} />
        <meshStandardMaterial color="#343a40" roughness={0.6} metalness={0.4} />
      </mesh>
      {[-3.6, -1.2, 1.2, 3.6].map((dz) => (
        <mesh key={dz} position={[0, 0.56, dz]} material={wallMat} castShadow>
          <boxGeometry args={[0.24, 1.12, 0.24]} />
        </mesh>
      ))}
    </group>
  );
};

/** Root-planted treepack1 realistic bark + dense leafy branch canopy (zero dead branches, zero cube foliage) */
export const RongawiTree: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  tSec: number;
  variant?: number;
}> = ({ position, rotationY = 0, scale = 1, tSec, variant = 0 }) => {
  const s = sway(tSec, position[0], position[2], variant * 1.1, 0.02);
  const treeFile = "models/city/tree3.glb";
  return (
    <group position={position}>
      <group rotation={[0, rotationY, s]} scale={[scale, scale, scale]}>
        <GlbAsset path={treeFile} position={[0, 0, 0]} />
      </group>
      <ContactShadow radius={2.0 * scale} opacity={0.42} pos={[0, 0.01, 0]} />
    </group>
  );
};

/** Glowing window with quiet/tense family silhouettes for Rongawi houses */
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

/**
 * Physics-checked Rongawi Street & Neighborhood:
 * - Road strictly x: -2.7..2.7, upright textured cars on lanes x = +-1.45
 * - Pavements x: +-2.7..+-4.2 at y = 0.12
 * - Houses & trees strictly behind fence line |x| >= 5.8
 */
export const RongawiNeighborhood: React.FC<{
  tSec: number;
  traffic?: boolean;
  sariGlow?: number;
  sariSilhouettes?: boolean;
  windowSilhouettes?: boolean;
}> = ({ tSec, traffic = true, sariGlow = 0.25, sariSilhouettes = false, windowSilhouettes = false }) => {
  const roadMat = useMemo(() => asphaltMaterial([1, 14]), []);
  const paveMat = useMemo(() => paverMaterial([2, 24]), []);

  const span = 64;
  const wrapZ = (z0: number, v: number) => {
    const raw = (z0 + tSec * v) % span;
    return raw < -44 ? raw + span : raw > 20 ? raw - span : raw;
  };

  // Start cars well clear of camera opening frames (-28, -8, -18, 12)
  const cars = [
    { path: "models/rongawi/car1.glb", x: 1.45, z: wrapZ(-26, 3.6), rotY: 0 },
    { path: "models/rongawi/car2.glb", x: 1.45, z: wrapZ(-48, 3.6), rotY: 0 },
    { path: "models/rongawi/car3.glb", x: -1.45, z: wrapZ(-10, -3.4), rotY: Math.PI },
    { path: "models/rongawi/car4.glb", x: -1.45, z: wrapZ(-36, -3.4), rotY: Math.PI },
  ];

  return (
    <group>
      <mesh position={[0, -0.02, -10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[84, 96]} />
        <meshStandardMaterial color="#4b6b3c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.0, -10]} material={roadMat} receiveShadow>
        <boxGeometry args={[5.4, 0.04, 68]} />
      </mesh>
      <mesh position={[-3.45, 0.06, -10]} material={paveMat} receiveShadow>
        <boxGeometry args={[1.5, 0.12, 68]} />
      </mesh>
      <mesh position={[3.45, 0.06, -10]} material={paveMat} receiveShadow>
        <boxGeometry args={[1.5, 0.12, 68]} />
      </mesh>

      {Array.from({ length: 18 }, (_, i) => -40 + i * 3.5).map((z) => (
        <mesh key={z} position={[0, 0.025, z]}>
          <boxGeometry args={[0.12, 0.01, 1.6]} />
          <meshStandardMaterial color="#e0dcd1" roughness={0.8} />
        </mesh>
      ))}
      {[-2.0, -1.2, -0.4, 0.4, 1.2, 2.0].map((x) => (
        <mesh key={x} position={[x, 0.025, -7.5]}>
          <boxGeometry args={[0.45, 0.01, 2.2]} />
          <meshStandardMaterial color="#e6e2d8" roughness={0.8} />
        </mesh>
      ))}

      {/* Textured neighborhood fences along |x| = 4.35 */}
      {[-28, -20, -12, -3.5, 4.5, 12.5].map((z) => (
        <React.Fragment key={z}>
          {Math.abs(z - -3.5) > 0.5 && <NeighborhoodFenceSegment x={-4.35} z={z} />}
          <NeighborhoodFenceSegment x={4.35} z={z} />
        </React.Fragment>
      ))}

      {/* Left side houses */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[-9.0, 0, -24]} rotation={[0, Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/ambatu_house_ext.glb" position={[-8.8, 0, -13.5]} rotation={[0, Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[-8.4, 0, -3.5]} rotation={[0, Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/cottage.glb" position={[-9.0, 0, 7.0]} rotation={[0, Math.PI / 2, 0]} />

      {/* Sari's window + visible silhouettes when arguing */}
      <HouseWindowSilhouettes
        position={[-5.65, 1.62, -3.5]}
        rotationY={Math.PI / 2}
        glow={sariGlow}
        tSec={tSec}
        moving={sariSilhouettes}
      />

      {/* Quiet family silhouettes behind neighborhood windows for Adegan 20 */}
      {windowSilhouettes && (
        <>
          <HouseWindowSilhouettes position={[-5.78, 1.65, -11.75]} rotationY={Math.PI / 2} glow={0.75} tSec={tSec} />
          <HouseWindowSilhouettes position={[-5.78, 1.65, -15.25]} rotationY={Math.PI / 2} glow={0.65} tSec={tSec} moving />
          <HouseWindowSilhouettes position={[5.65, 1.65, -11.5]} rotationY={-Math.PI / 2} glow={0.7} tSec={tSec} />
        </>
      )}

      {/* Right side houses */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[9.0, 0, -22]} rotation={[0, -Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[8.4, 0, -11.5]} rotation={[0, -Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/cottage.glb" position={[9.0, 0, -1.0]} rotation={[0, -Math.PI / 2, 0]} />
      <GlbAsset path="models/rongawi/cottage.glb" position={[9.0, 0, 9.5]} rotation={[0, -Math.PI / 2, 0]} />

      {/* Horizon houses closing the street */}
      <GlbAsset path="models/rongawi/cottage.glb" position={[-3.4, 0, -39]} rotation={[0, 0, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[4.5, 0, -39]} rotation={[0, 0, 0]} />

      {/* Treepack1 trees strictly in yards between houses */}
      {[
        { pos: [-6.0, 0, -18.8] as [number, number, number], rotY: 0.4, s: 0.9 },
        { pos: [-6.0, 0, -8.2] as [number, number, number], rotY: 1.8, s: 0.85 },
        { pos: [-6.0, 0, 1.8] as [number, number, number], rotY: 2.7, s: 0.95 },
        { pos: [6.0, 0, -16.8] as [number, number, number], rotY: 1.1, s: 0.92 },
        { pos: [6.0, 0, -6.2] as [number, number, number], rotY: 2.2, s: 0.88 },
        { pos: [6.0, 0, 4.2] as [number, number, number], rotY: 0.7, s: 0.95 },
        { pos: [0.0, 0, -35.0] as [number, number, number], rotY: 0.9, s: 1.05 },
      ].map((tr, i) => (
        <RongawiTree key={i} position={tr.pos} rotationY={tr.rotY} scale={tr.s} tSec={tSec} variant={i % 3} />
      ))}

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
 * Off the road so zero cars can ever enter or clip through the house.
 */
export const AmbatuYardScene: React.FC<{
  tSec: number;
  doorAngle: number;
  flicker: number;
  showSilhouettes: boolean;
}> = ({ tSec, doorAngle, flicker, showSilhouettes }) => {
  const doorMat = useMemo(() => MATS.deskOak(), []);
  const paveMat = useMemo(() => paverMaterial([2, 3]), []);

  return (
    <group>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial color="#4b6b3c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.02, 2.2]} material={paveMat} receiveShadow>
        <boxGeometry args={[2.0, 0.04, 6.0]} />
      </mesh>

      <GlbAsset path="models/rongawi/ambatu_house_ext.glb" position={[0, 0, -2.6]} rotation={[0, 0, 0]} />

      {/* Hinged front door inside Sculta doorway cutout */}
      <group position={[-0.48, 0.24, 0.36]} rotation={[0, -doorAngle, 0]}>
        <mesh position={[0.48, 1.05, 0]} material={doorMat} castShadow receiveShadow>
          <boxGeometry args={[0.96, 2.08, 0.08]} />
        </mesh>
        <mesh position={[0.48, 1.48, 0.045]}>
          <boxGeometry args={[0.64, 0.68, 0.02]} />
          <meshStandardMaterial color="#4e3422" roughness={0.82} />
        </mesh>
        <mesh position={[0.48, 0.62, 0.045]}>
          <boxGeometry args={[0.64, 0.68, 0.02]} />
          <meshStandardMaterial color="#4e3422" roughness={0.82} />
        </mesh>
        <mesh position={[0.84, 1.0, 0.06]} castShadow>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Bright glowing front window + arguing parent silhouettes */}
      <HouseWindowSilhouettes
        position={[1.75, 1.65, 0.38]}
        rotationY={0}
        glow={0.65 + flicker * 0.9}
        tSec={tSec}
        moving={showSilhouettes}
      />

      <GlbAsset path="models/rongawi/cottage.glb" position={[-9.5, 0, -3.0]} rotation={[0, 0, 0]} />
      <GlbAsset path="models/rongawi/sari_house.glb" position={[9.2, 0, -3.2]} rotation={[0, 0, 0]} />
      <RongawiTree position={[-4.6, 0, -0.4]} rotationY={0.6} scale={0.95} tSec={tSec} variant={0} />
      <RongawiTree position={[4.8, 0, -0.8]} rotationY={1.9} scale={0.9} tSec={tSec} variant={1} />

      <pointLight position={[0, 2.3, 1.2]} color="#ffca80" intensity={1.8} distance={7} decay={2} />
      <pointLight position={[1.75, 1.6, 0.8]} color={flicker > 0.35 ? "#ff8a65" : "#ffb74d"} intensity={1.5 + flicker * 2.2} distance={6} decay={2} />
      <FallingLeaves t={tSec} box={{ x: [-5, 5], y: [0.5, 4.0], z: [-4, 4] }} count={14} />
    </group>
  );
};

/**
 * Ambatu's 2-story interior with loteng & staircase (Adegan 10, 11, 12).
 */
export const AmbatuInteriorScene: React.FC<{
  tSec: number;
  doorAngle?: number;
  stairFlicker?: number;
  nightMode?: boolean;
}> = ({ tSec, doorAngle = 0, stairFlicker = 0, nightMode = false }) => {
  const woodMat = useMemo(() => MATS.deskOak(), []);

  return (
    <group>
      <GlbAsset path="models/rongawi/ambatu_house_int.glb" position={[0, 0, 0]} />

      {/* Shaded porch backdrop right outside the front door (no bare sky leak!) */}
      <mesh position={[-2.2, -0.05, 5.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial color="#6e6a63" roughness={0.92} />
      </mesh>
      <mesh position={[-2.2, 2.65, 4.6]}>
        <boxGeometry args={[4.0, 0.14, 1.6]} />
        <meshStandardMaterial color="#5d3226" roughness={0.85} />
      </mesh>
      <mesh position={[-2.2, 1.3, 6.2]}>
        <boxGeometry args={[6.0, 2.8, 0.2]} />
        <meshStandardMaterial color="#8c8881" roughness={0.9} />
      </mesh>

      {/* Hinged front door */}
      <group position={[-2.68, 0, 3.8]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0.48, 1.05, 0]} material={woodMat} castShadow>
          <boxGeometry args={[0.96, 2.1, 0.08]} />
        </mesh>
        <mesh position={[0.84, 1.0, -0.06]}>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Sandals neatly placed near the door */}
      <mesh position={[-1.4, 0.03, 3.3]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.26]} />
        <meshStandardMaterial color="#3e5c76" roughness={0.85} />
      </mesh>
      <mesh position={[-1.22, 0.03, 3.32]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.26]} />
        <meshStandardMaterial color="#3e5c76" roughness={0.85} />
      </mesh>

      {/* Dining plate with realistic rice + fried egg + glass + pendant lamp */}
      <group position={[1.5, 0, 0.6]}>
        <mesh position={[0, 0.81, 0.2]} castShadow>
          <boxGeometry args={[0.28, 0.025, 0.28]} />
          <meshStandardMaterial color="#f5f5f5" roughness={0.25} />
        </mesh>
        <mesh position={[-0.04, 0.84, 0.2]}>
          <boxGeometry args={[0.12, 0.045, 0.12]} />
          <meshStandardMaterial color="#fffdf5" roughness={0.65} />
        </mesh>
        <mesh position={[0.06, 0.835, 0.22]}>
          <boxGeometry args={[0.09, 0.02, 0.09]} />
          <meshStandardMaterial color="#fbc02d" roughness={0.45} />
        </mesh>
        <mesh position={[0.26, 0.86, 0.18]}>
          <boxGeometry args={[0.08, 0.14, 0.08]} />
          <meshStandardMaterial color="#b3e5fc" transparent opacity={0.65} roughness={0.15} />
        </mesh>
        <mesh position={[0, 3.4, 0]}>
          <boxGeometry args={[0.03, 2.8, 0.03]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh position={[0, 2.0, 0]}>
          <boxGeometry args={[0.36, 0.16, 0.36]} />
          <meshStandardMaterial color="#e6c88a" emissive="#ffb74d" emissiveIntensity={nightMode ? 0.15 : 0.7} roughness={0.4} />
        </mesh>
        <pointLight position={[0, 1.85, 0]} color="#ffd599" intensity={nightMode ? 0.45 : 2.6} distance={7} decay={2} />
        <ContactShadow radius={1.0} opacity={0.35} pos={[0, 0.01, 0]} />
      </group>

      {/* Living room flickering warm/reddish doorway spill onto the stairs */}
      <pointLight
        position={[0.2, 1.25, -1.0]}
        color={stairFlicker > 0.35 ? "#ff7043" : "#ffca80"}
        intensity={nightMode ? 1.8 + stairFlicker * 4.5 : 0.9 + stairFlicker * 1.5}
        distance={8}
        decay={2}
      />
      {nightMode && (
        <>
          <pointLight position={[-2.3, 2.4, 0.2]} color="#6b85b8" intensity={0.85} distance={6} decay={2} />
          <pointLight position={[-1.5, 1.5, 0.4]} color="#ffd099" intensity={2.0} distance={5} decay={2} />
        </>
      )}
      <DustMotes tSec={tSec} center={[0, 1.4, 0.5]} spread={[5, 2.2, 5]} count={18} opacity={nightMode ? 0.22 : 0.32} />
    </group>
  );
};

/** Warm sunlit Future Home interior (Adegan 21) — distinct from old dim house */
export const FutureHomeScene: React.FC<{
  tSec: number;
  doorAngle: number;
}> = ({ tSec, doorAngle }) => {
  const doorMat = useMemo(() => MATS.deskOak(), []);
  return (
    <group>
      <GlbAsset path="models/rongawi/future_home_int.glb" position={[0, 0, 0]} />

      {/* Hinged light-wood door opening effortlessly */}
      <group position={[-2.72, 0, 3.8]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0.5, 1.08, 0]} material={doorMat} castShadow>
          <boxGeometry args={[1.0, 2.16, 0.08]} />
        </mesh>
        <mesh position={[0.88, 1.02, -0.06]}>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color="#f5c542" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* Lush green garden & tree outside the sunlit doorway */}
      <mesh position={[-2.2, -0.04, 7.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 10]} />
        <meshStandardMaterial color="#689f4e" roughness={0.9} />
      </mesh>
      <RongawiTree position={[-3.4, 0, 8.0]} rotationY={0.5} scale={0.9} tSec={tSec} variant={0} />
      <mesh position={[-2.2, 2.4, 11.5]}>
        <planeGeometry args={[18, 7]} />
        <meshBasicMaterial color="#ffe8bc" />
      </mesh>

      <pointLight position={[-1.8, 2.2, 2.0]} color="#ffe0a3" intensity={5.2} distance={10} decay={2} />
      <pointLight position={[0.8, 2.4, -0.5]} color="#fff3d6" intensity={4.0} distance={10} decay={2} />
      <VolumetricLightShaft
        position={[-2.1, 1.5, 2.6]}
        rotation={[0.25, 0.35, 0]}
        size={[1.6, 3.2]}
        color="#ffe1a8"
        opacity={0.3}
        tSec={tSec}
      />
      <DustMotes tSec={tSec} center={[-1.4, 1.4, 1.6]} spread={[3.5, 2.2, 3.5]} count={32} color="#fff0cc" opacity={0.55} />
    </group>
  );
};
