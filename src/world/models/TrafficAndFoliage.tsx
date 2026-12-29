import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sway } from "../../engine/choreography/wind";
import {
  barkMaterial,
  FlowerVariant,
  flowerTuftMaterial,
  grassTuftMaterial,
  leafCardMaterial,
} from "../../engine/materials/textures";
import { seededRand, SpotSpec, V3 } from "./shared";

const CAR_COLORS = ["#d64545", "#2d7ec4", "#e3a634", "#eae8e2"];

/** Stylized low-poly voxel car (front faces -Z in model space). */
export const ProceduralCar: React.FC<{
  position: V3;
  rotationY: number;
  variant?: number;
}> = ({ position, rotationY, variant = 0 }) => {
  const color = CAR_COLORS[Math.abs(variant) % CAR_COLORS.length];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.62, 3.7]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.06, 0.25]} castShadow>
        <boxGeometry args={[1.45, 0.58, 1.95]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.05, 0.25]}>
        <boxGeometry args={[1.48, 0.42, 1.72]} />
        <meshStandardMaterial color="#2c3e50" roughness={0.15} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.05, 0.25]}>
        <boxGeometry args={[1.3, 0.42, 2.0]} />
        <meshStandardMaterial color="#2c3e50" roughness={0.15} metalness={0.3} />
      </mesh>
      {[-0.55, 0.55].map((hx) => (
        <mesh key={hx} position={[hx, 0.55, -1.86]}>
          <boxGeometry args={[0.32, 0.16, 0.04]} />
          <meshStandardMaterial color="#fff8d6" emissive="#ffefb3" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {[-0.55, 0.55].map((tx) => (
        <mesh key={tx} position={[tx, 0.55, 1.86]}>
          <boxGeometry args={[0.32, 0.16, 0.04]} />
          <meshStandardMaterial color="#c92a2a" emissive="#ff3b3b" emissiveIntensity={0.45} />
        </mesh>
      ))}
      {[
        [-0.78, -1.12],
        [0.78, -1.12],
        [-0.78, 1.12],
        [0.78, 1.12],
      ].map(([wx, wz], i) => (
        <mesh key={i} position={[wx, 0.28, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.22, 12]} />
          <meshStandardMaterial color="#22252a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

const TREE_TINTS = ["#84b86a", "#6ba154", "#98c46e", "#5d914b", "#a3c26e", "#76a85d"];
const GRASS_TINTS = ["#90c962", "#79b452", "#add672", "#6ea34b", "#bdd174"];

/**
 * Merges two crossed alpha-cut planes into ONE BufferGeometry with upward-facing normals.
 * Cuts draw calls in half AND eliminates harsh dark X-cross shadows in golden-hour sunlight.
 */
function makeCrossCardGeo(w: number, h: number): THREE.BufferGeometry {
  const planes: { ry: number; rx: number }[] = [
    { ry: 0, rx: 0.07 },
    { ry: Math.PI / 2, rx: -0.07 },
  ];
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();

  planes.forEach((pl, pIdx) => {
    const base = pIdx * 4;
    euler.set(pl.rx, pl.ry, 0);
    q.setFromEuler(euler);
    const corners: [number, number, number, number][] = [
      [-w / 2, 0, 0, 0],
      [w / 2, 0, 1, 0],
      [-w / 2, h, 0, 1],
      [w / 2, h, 1, 1],
    ];
    for (const [cx, cy, u, v] of corners) {
      tmp.set(cx, cy, 0).applyQuaternion(q);
      pos.push(tmp.x, tmp.y, tmp.z);
      // Soft upward normal catches sunlight & sky bounce uniformly from every viewing angle
      norm.push(0, 1, 0);
      uv.push(u, v);
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * Lightweight instanced procedural trees:
 * Textured bark trunk + 2 fork branches + 10 alpha-cut foliage branch cards per tree.
 */
export const ProceduralTrees: React.FC<{
  instances: SpotSpec[];
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
  swayAmp?: number;
}> = ({ instances, tSec, timeRef, swayAmp = 0.025 }) => {
  const CARDS_PER_TREE = 10;
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const branchRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const barkMat = useMemo(() => barkMaterial(), []);
  const leafMat = useMemo(() => leafCardMaterial(), []);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.15, 0.28, 3.0, 8), []);
  const branchGeo = useMemo(() => new THREE.CylinderGeometry(0.06, 0.12, 1.8, 6), []);
  const cardGeo = useMemo(() => new THREE.PlaneGeometry(2.8, 2.8), []);

  const cardOffsets = useMemo(
    () => [
      { y: 2.85, r: 0.9, ang: 0.0, tilt: 0.65, scale: 1.05 },
      { y: 2.95, r: 0.9, ang: 1.25, tilt: 0.62, scale: 1.0 },
      { y: 2.8, r: 0.95, ang: 2.5, tilt: 0.68, scale: 1.08 },
      { y: 2.9, r: 0.85, ang: 3.75, tilt: 0.6, scale: 0.98 },
      { y: 2.85, r: 0.9, ang: 5.0, tilt: 0.64, scale: 1.04 },
      { y: 3.75, r: 0.55, ang: 0.6, tilt: 0.48, scale: 0.96 },
      { y: 3.85, r: 0.55, ang: 2.1, tilt: 0.52, scale: 0.92 },
      { y: 3.7, r: 0.5, ang: 3.6, tilt: 0.46, scale: 0.95 },
      { y: 3.8, r: 0.55, ang: 5.2, tilt: 0.5, scale: 0.9 },
      { y: 4.55, r: 0.1, ang: 0.4, tilt: 0.28, scale: 0.98 },
    ],
    [],
  );

  useEffect(() => {
    const mesh = leafRef.current;
    if (!mesh) return;
    const r = seededRand(9001);
    const col = new THREE.Color();
    instances.forEach((_s, i) => {
      const baseHex = TREE_TINTS[Math.floor(r() * TREE_TINTS.length)];
      for (let c = 0; c < CARDS_PER_TREE; c++) {
        col.set(baseHex);
        const heightBoost = c >= 9 ? 1.12 : c >= 5 ? 1.03 : 0.9;
        col.multiplyScalar(heightBoost * (0.94 + r() * 0.12));
        mesh.setColorAt(i * CARDS_PER_TREE + c, col);
      }
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [instances]);

  const updatePose = useCallback(
    (curT: number) => {
      instances.forEach((s, i) => {
        const sw = swayAmp > 0 ? sway(curT, s.pos[0], s.pos[2], (i % 3) * 1.1, swayAmp) : 0;

        if (trunkRef.current) {
          dummy.position.set(s.pos[0], s.pos[1] + 1.5 * s.scale, s.pos[2]);
          dummy.rotation.set(0, s.rotY, sw * 0.25);
          dummy.scale.setScalar(s.scale);
          dummy.updateMatrix();
          trunkRef.current.setMatrixAt(i, dummy.matrix);
        }

        if (branchRef.current) {
          for (let b = 0; b < 2; b++) {
            const ba = s.rotY + b * Math.PI + 0.4;
            dummy.position.set(
              s.pos[0] + Math.sin(ba) * 0.45 * s.scale,
              s.pos[1] + 2.65 * s.scale,
              s.pos[2] + Math.cos(ba) * 0.45 * s.scale,
            );
            dummy.rotation.set(Math.cos(ba) * 0.55, ba, sw * 0.5 - Math.sin(ba) * 0.55);
            dummy.scale.setScalar(s.scale);
            dummy.updateMatrix();
            branchRef.current.setMatrixAt(i * 2 + b, dummy.matrix);
          }
        }

        if (leafRef.current) {
          cardOffsets.forEach((co, c) => {
            const a = s.rotY + co.ang;
            dummy.position.set(
              s.pos[0] + Math.sin(a) * co.r * s.scale,
              s.pos[1] + co.y * s.scale,
              s.pos[2] + Math.cos(a) * co.r * s.scale,
            );
            dummy.rotation.set(co.tilt + sw * 0.6, a + Math.PI * 0.15, sw * 1.2);
            dummy.scale.setScalar(s.scale * co.scale);
            dummy.updateMatrix();
            leafRef.current!.setMatrixAt(i * CARDS_PER_TREE + c, dummy.matrix);
          });
        }
      });
      if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
      if (branchRef.current) branchRef.current.instanceMatrix.needsUpdate = true;
      if (leafRef.current) leafRef.current.instanceMatrix.needsUpdate = true;
    },
    [instances, swayAmp, cardOffsets, dummy],
  );

  useEffect(() => {
    updatePose(timeRef ? timeRef.current : tSec);
  }, [updatePose, tSec, timeRef]);

  useFrame(() => {
    if (timeRef) updatePose(timeRef.current);
  });

  if (instances.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[trunkGeo, barkMat, instances.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={branchRef} args={[branchGeo, barkMat, instances.length * 2]} castShadow frustumCulled={false} />
      <instancedMesh
        ref={leafRef}
        args={[cardGeo, leafMat, instances.length * CARDS_PER_TREE]}
        castShadow
        frustumCulled={false}
      />
    </group>
  );
};

/** Single-draw-call instanced lush alpha-cut grass tufts with upward normals & sunlit tints. */
export const ProceduralGrass: React.FC<{
  instances: SpotSpec[];
}> = ({ instances }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => makeCrossCardGeo(0.72, 0.48), []);
  const mat = useMemo(() => grassTuftMaterial(), []);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const r = seededRand(4242);
    const col = new THREE.Color();
    instances.forEach((s, i) => {
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(s.scale, s.scale * (0.85 + r() * 0.35), s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(GRASS_TINTS[Math.floor(r() * GRASS_TINTS.length)]).multiplyScalar(0.9 + r() * 0.22);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [instances]);

  if (instances.length === 0) return null;

  return <instancedMesh ref={ref} args={[geo, mat, instances.length]} frustumCulled={false} />;
};

export type FlowerSpec = SpotSpec & { variant?: FlowerVariant };

const FlowerBatch: React.FC<{ variant: FlowerVariant; instances: SpotSpec[] }> = ({
  variant,
  instances,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => makeCrossCardGeo(0.56, 0.44), []);
  const mat = useMemo(() => flowerTuftMaterial(variant), [variant]);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    instances.forEach((s, i) => {
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [instances]);

  if (instances.length === 0) return null;

  return <instancedMesh ref={ref} args={[geo, mat, instances.length]} frustumCulled={false} />;
};

/** 3-draw-call instanced meadow wildflowers (white daisies, pink blossoms, butter-yellow flowers). */
export const ProceduralFlowers: React.FC<{
  instances: FlowerSpec[];
}> = ({ instances }) => {
  const grouped = useMemo(() => {
    const out: Record<FlowerVariant, SpotSpec[]> = { white: [], pink: [], yellow: [] };
    instances.forEach((f, i) => {
      const v: FlowerVariant = f.variant ?? (i % 3 === 0 ? "white" : i % 3 === 1 ? "pink" : "yellow");
      out[v].push(f);
    });
    return out;
  }, [instances]);

  if (instances.length === 0) return null;

  return (
    <group>
      <FlowerBatch variant="white" instances={grouped.white} />
      <FlowerBatch variant="pink" instances={grouped.pink} />
      <FlowerBatch variant="yellow" instances={grouped.yellow} />
    </group>
  );
};

const SHRUB_TINTS = ["#3f7537", "#4f8a42", "#356330", "#619949", "#467a3b"];

/** Single-draw-call instanced tropical bush/hedge clusters for empty city corners & parks. */
export const ProceduralShrubs: React.FC<{
  instances: SpotSpec[];
}> = ({ instances }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.DodecahedronGeometry(0.5, 0), []);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92, flatShading: true }),
    [],
  );

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const r = seededRand(6161);
    const col = new THREE.Color();
    instances.forEach((s, i) => {
      dummy.position.set(s.pos[0], s.pos[1] + 0.3 * s.scale, s.pos[2]);
      dummy.rotation.set(r() * 0.25, s.rotY, r() * 0.25);
      dummy.scale.set(s.scale * (1.05 + r() * 0.25), s.scale * 0.72, s.scale * (0.95 + r() * 0.25));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(SHRUB_TINTS[Math.floor(r() * SHRUB_TINTS.length)]).multiplyScalar(0.92 + r() * 0.16);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [instances]);

  if (instances.length === 0) return null;

  return <instancedMesh ref={ref} args={[geo, mat, instances.length]} frustumCulled={false} />;
};
