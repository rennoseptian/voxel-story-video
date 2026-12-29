import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  brickMaterial,
  paverMaterial,
  plasterMaterial,
} from "../../engine/materials/textures";
import { getCheatNoteMaterial, getWhiteboardMaterial, MATS } from "../../engine/materials/proceduralMaterials";
import { DESK_POSITIONS } from "../../engine/scenes/RongawiClassroom";
import { ProceduralSchool } from "../ProceduralCityModels";
import { CITY } from "../cityData";

/** Instanced 3x3 classroom desks & chairs (99 meshes -> 2 draw calls). */
const InstancedStudentDesks: React.FC<{ oakMat: THREE.Material; metalMat: THREE.Material }> = ({
  oakMat,
  metalMat,
}) => {
  const oakRef = useRef<THREE.InstancedMesh>(null);
  const metalRef = useRef<THREE.InstancedMesh>(null);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  const { oakBoxes, metalBoxes } = useMemo(() => {
    const oak: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    const metal: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    for (const [dx, dy, dz] of DESK_POSITIONS) {
      // Desk top + chair seat + chair backrest
      oak.push({ pos: [dx, dy + 0.72, dz], scale: [1.05, 0.06, 0.62] });
      oak.push({ pos: [dx, dy + 0.42, dz + 0.56], scale: [0.52, 0.05, 0.46] });
      oak.push({ pos: [dx, dy + 0.74, dz + 0.76], scale: [0.52, 0.52, 0.05] });
      // 4 desk legs
      for (const [lx, lz] of [[-0.46, -0.25], [0.46, -0.25], [-0.46, 0.25], [0.46, 0.25]]) {
        metal.push({ pos: [dx + lx, dy + 0.35, dz + lz], scale: [0.06, 0.7, 0.06] });
      }
      // 4 chair legs
      for (const [cx, cz] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) {
        metal.push({ pos: [dx + cx, dy + 0.21, dz + 0.56 + cz], scale: [0.045, 0.42, 0.045] });
      }
    }
    return { oakBoxes: oak, metalBoxes: metal };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (mesh: THREE.InstancedMesh | null, list: typeof oakBoxes) => {
      if (!mesh) return;
      list.forEach((it, i) => {
        dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    fill(oakRef.current, oakBoxes);
    fill(metalRef.current, metalBoxes);
  }, [oakBoxes, metalBoxes]);

  return (
    <group>
      <instancedMesh ref={oakRef} args={[unitBox, oakMat, oakBoxes.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={metalRef} args={[unitBox, metalMat, metalBoxes.length]} castShadow frustumCulled={false} />
    </group>
  );
};

/** Classroom interior props, schoolyard court, flagpole, canteen & perimeter fences at CITY.school */
export const SchoolZone: React.FC<{
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
  lightsOn: boolean;
  whiteboardMode: "normal" | "avg90" | "avg41" | "exambro";
  clockMinute: number;
  showCheatNoteOnDesk: boolean;
  alarmFlash: number;
  doorAngle: number;
}> = React.memo(({ tSec, timeRef, lightsOn, whiteboardMode, clockMinute, showCheatNoteOnDesk, alarmFlash, doorAngle }) => {
  const flagRef = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      oak: MATS.deskOak(),
      teak: MATS.teacherTeak(),
      metal: MATS.paintedMetal("#484c52", "desk_frame"),
      frame: MATS.paintedMetal("#888c92", "board_frame"),
      bookRed: MATS.fabric("#c2322b", "book_red", 0.12),
      bookBlue: MATS.fabric("#2759a8", "book_blue", 0.12),
      clockFace: MATS.paper(),
      clockHand: MATS.hair("#171717", "clock_hand"),
      sock: MATS.fabric("#eceae4", "sock", 0.26),
      cheatNote: getCheatNoteMaterial(),
      court: paverMaterial([6, 8]),
      brick: brickMaterial([3, 1]),
      plaster: plasterMaterial("#ded7c6", [2, 1]),
    }),
    [],
  );
  const whiteboardMat = useMemo(() => getWhiteboardMaterial(whiteboardMode), [whiteboardMode]);
  const flagWave = Math.sin((timeRef ? timeRef.current : tSec) * 4.5) * 0.08;
  useFrame(() => {
    if (timeRef && flagRef.current) {
      flagRef.current.rotation.y = Math.sin(timeRef.current * 4.5) * 0.08;
    }
  });

  return (
    <group position={CITY.school.pos} rotation={[0, CITY.school.rotY, 0]}>
      <ProceduralSchool />

      {/* Whiteboard */}
      <mesh position={[0, 1.75, -4.02]} material={whiteboardMat} receiveShadow>
        <boxGeometry args={[2.54, 1.14, 0.025]} />
      </mesh>
      <mesh position={[0, 1.12, -3.99]} material={mats.frame} castShadow>
        <boxGeometry args={[2.62, 0.05, 0.09]} />
      </mesh>

      {/* Wall clock above whiteboard */}
      <group position={[0, 2.75, -4.07]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.frame} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.05, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]} material={mats.clockFace}>
          <cylinderGeometry args={[0.18, 0.18, 0.01, 24]} />
        </mesh>
        <mesh position={[0, 0.04, 0.036]} rotation={[0, 0, -((clockMinute / 60) * Math.PI * 2)]} material={mats.clockHand}>
          <boxGeometry args={[0.018, 0.12, 0.01]} />
        </mesh>
      </group>

      {/* Left window glass panes */}
      {[-2.4, 0, 2.4].map((cz) => (
        <group key={cz} position={[-3.5, 1.7, cz]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.48, 1.48]} />
            <meshPhysicalMaterial
              color="#d8ecff"
              transparent
              opacity={0.09}
              roughness={0.05}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Hinged classroom corridor door */}
      <group position={[3.5, 0, 1.7]} rotation={[0, doorAngle, 0]}>
        <mesh position={[0, 1.07, 0.5]} material={mats.oak} castShadow>
          <boxGeometry args={[0.07, 2.13, 0.99]} />
        </mesh>
        <mesh position={[-0.045, 1.0, 0.86]}>
          <boxGeometry args={[0.05, 0.14, 0.05]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      {/* Teacher's Desk & stacked books */}
      <group position={[-1.85, 0, -2.85]}>
        <mesh position={[0, 0.44, 0]} material={mats.teak} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.88, 0.82]} />
        </mesh>
        <mesh position={[-0.45, 0.93, 0.1]} material={mats.bookBlue} castShadow>
          <boxGeometry args={[0.28, 0.1, 0.36]} />
        </mesh>
        <mesh position={[-0.45, 1.025, 0.08]} rotation={[0, 0.12, 0]} material={mats.bookRed} castShadow>
          <boxGeometry args={[0.26, 0.09, 0.34]} />
        </mesh>
      </group>

      {/* 3x3 Student Desks & Chairs (instanced -> 2 draw calls) */}
      <InstancedStudentDesks oakMat={mats.oak} metalMat={mats.metal} />

      {showCheatNoteOnDesk && (
        <group position={[-1.48, 0.76, -1.2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0.22]} material={mats.cheatNote} castShadow>
            <boxGeometry args={[0.24, 0.18, 0.012]} />
          </mesh>
          <mesh position={[-0.24, 0.03, 0.05]} rotation={[0, 0.4, 0]} material={mats.sock} castShadow>
            <boxGeometry args={[0.14, 0.06, 0.28]} />
          </mesh>
        </group>
      )}

      {lightsOn && (
        <>
          <pointLight position={[0, 2.8, -0.3]} color="#fff5e0" intensity={3.8} distance={15} decay={1.5} />
          {alarmFlash > 0.1 && (
            <pointLight position={[-1.5, 1.15, -1.1]} color="#ff2626" intensity={alarmFlash * 2.2} distance={5} />
          )}
        </>
      )}

      {/* Schoolyard court & basketball hoop */}
      <mesh position={[-10.4, -0.01, 2.2]} material={mats.court} receiveShadow>
        <boxGeometry args={[12.2, 0.04, 17.5]} />
      </mesh>
      <mesh position={[-10.4, 0.015, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.5, 28]} />
        <meshBasicMaterial color="#ebe6d8" />
      </mesh>
      <group position={[-15.4, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.65, -0.2]} material={mats.frame} castShadow>
          <boxGeometry args={[0.16, 3.3, 0.16]} />
        </mesh>
        <mesh position={[0, 3.05, 0.12]} material={mats.frame} castShadow>
          <boxGeometry args={[0.12, 0.12, 0.6]} />
        </mesh>
        <mesh position={[0, 3.15, 0.45]}>
          <boxGeometry args={[1.25, 0.88, 0.06]} />
          <meshStandardMaterial color="#f5f3ec" roughness={0.6} />
        </mesh>
        <mesh position={[0, 3.15, 0.49]}>
          <boxGeometry args={[0.52, 0.4, 0.02]} />
          <meshStandardMaterial color="#c9362b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.86, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.025, 8, 20]} />
          <meshStandardMaterial color="#d94f26" roughness={0.45} />
        </mesh>
      </group>

      {/* Flagpole with Merah-Putih Indonesian flag */}
      <group position={[-8.2, 0, 4.8]}>
        <mesh position={[0, 0.2, 0]} material={mats.brick} castShadow>
          <boxGeometry args={[0.9, 0.4, 0.9]} />
        </mesh>
        <mesh position={[0, 3.1, 0]} material={mats.frame} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 5.8, 10]} />
        </mesh>
        <group ref={flagRef} position={[0.58, 5.55, 0]} rotation={[0, flagWave, 0]}>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[1.1, 0.36, 0.02]} />
            <meshStandardMaterial color="#cf2323" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[1.1, 0.36, 0.02]} />
            <meshStandardMaterial color="#f4f3ee" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* East schoolyard Kantin Sekolah booth & benches */}
      <group position={[9.4, 0, 1.5]}>
        <mesh position={[-1.4, 0.01, 0]} material={mats.court} receiveShadow>
          <boxGeometry args={[5.4, 0.04, 6.2]} />
        </mesh>
        <mesh position={[0.4, 0.55, 0]} material={mats.brick} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1.1, 4.8]} />
        </mesh>
        <mesh position={[0.95, 1.8, 0]} material={mats.plaster} castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.6, 4.8]} />
        </mesh>
        {[-2.25, 2.25].map((pz) => (
          <mesh key={pz} position={[-0.6, 1.85, pz]} material={mats.plaster} castShadow>
            <boxGeometry args={[0.22, 1.5, 0.22]} />
          </mesh>
        ))}
        <mesh position={[-0.68, 1.12, 0]} material={mats.oak} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.08, 4.88]} />
        </mesh>
        <mesh position={[-0.1, 2.75, 0]} rotation={[0, 0, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[3.9, 0.12, 5.4]} />
          <meshStandardMaterial color="#4e6b58" roughness={0.62} metalness={0.22} />
        </mesh>
        {[-1.3, 1.3].map((bz) => (
          <group key={bz} position={[-2.15, 0, bz]}>
            <mesh position={[0, 0.42, 0]} material={mats.oak} castShadow receiveShadow>
              <boxGeometry args={[0.52, 0.07, 1.75]} />
            </mesh>
            {[-0.68, 0.68].map((lz) => (
              <mesh key={lz} position={[0, 0.21, lz]} material={mats.metal} castShadow>
                <boxGeometry args={[0.42, 0.42, 0.08]} />
              </mesh>
            ))}
          </group>
        ))}
        {[
          { z: -1.4, c: "#e06d53" },
          { z: -0.9, c: "#f2c14e" },
          { z: 0.8, c: "#6db38b" },
        ].map((j, i) => (
          <mesh key={i} position={[-0.62, 1.28, j.z]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.24, 8]} />
            <meshStandardMaterial color={j.c} roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* Front School Fence with Wide Gate */}
      <group position={[0, 0, 11.8]}>
        <mesh position={[-9.5, 0.72, 0]} material={mats.plaster} castShadow receiveShadow>
          <boxGeometry args={[13.0, 1.44, 0.22]} />
        </mesh>
        <mesh position={[8.6, 0.72, 0]} material={mats.plaster} castShadow receiveShadow>
          <boxGeometry args={[11.2, 1.44, 0.22]} />
        </mesh>
        <mesh position={[-2.95, 0.95, 0]} material={mats.brick} castShadow>
          <boxGeometry args={[0.45, 1.9, 0.45]} />
        </mesh>
        <mesh position={[2.95, 0.95, 0]} material={mats.brick} castShadow>
          <boxGeometry args={[0.45, 1.9, 0.45]} />
        </mesh>
      </group>

      {/* Enclosed School Compound Perimeter Fences */}
      <mesh position={[-16.0, 0.72, 1.15]} material={mats.plaster} castShadow receiveShadow>
        <boxGeometry args={[0.22, 1.44, 21.3]} />
      </mesh>
      <mesh position={[14.2, 0.72, 1.15]} material={mats.plaster} castShadow receiveShadow>
        <boxGeometry args={[0.22, 1.44, 21.3]} />
      </mesh>
      <mesh position={[-0.9, 0.72, -9.5]} material={mats.plaster} castShadow receiveShadow>
        <boxGeometry args={[30.2, 1.44, 0.22]} />
      </mesh>
    </group>
  );
});
