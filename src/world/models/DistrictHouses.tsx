import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  brickMaterial,
  plasterMaterial,
  roofTileMaterial,
  woodPlankMaterial,
} from "../../engine/materials/textures";
import {
  DISTRICT_ROOF_PALETTES,
  DISTRICT_WALL_PALETTES,
  DistrictHouseSpec,
  HOUSE_TYPE_DIMS,
  HouseArchType,
} from "../districtData";

/** Builds a watertight gable roof prism spanning local X (width) with slopes along ±Z. */
function makeGableRoofGeo(width: number, depth: number, height: number): THREE.BufferGeometry {
  const hd = depth * 0.5 + 0.36;
  const s = new THREE.Shape();
  s.moveTo(-hd, 0);
  s.lineTo(hd, 0);
  s.lineTo(0, height);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: width + 0.62, bevelEnabled: false });
  geo.translate(0, 0, -(width + 0.62) * 0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a 4-sided rectangular hip/limas roof spanning local X/Z. */
function makeLimasRoofGeo(width: number, depth: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, height, 4);
  geo.rotateY(Math.PI / 4);
  geo.translate(0, height * 0.5, 0);
  geo.scale(width + 0.72, 1, depth + 0.72);
  geo.computeVertexNormals();
  return geo;
}

const PLINTH_H = 0.22;

/** One window on a wall face: local centre on the wall plane + yaw of the outward normal. */
type WindowSlot = { x: number; y: number; z: number; yaw: number; front: boolean };

/** Front windows (NeighborhoodHouse style) plus one per side wall and two on the back, per floor. */
function makeWindowSlots(type: HouseArchType): WindowSlot[] {
  const { w, d } = HOUSE_TYPE_DIMS[type];
  const hw = w * 0.5;
  const hd = d * 0.5;
  const front = (x: number, y: number): WindowSlot => ({ x, y, z: hd, yaw: 0, front: true });
  const rear = (x: number, y: number, z: number, yaw: number): WindowSlot => ({ x, y, z, yaw, front: false });
  const ground = PLINTH_H + 1.32;
  const upper = PLINTH_H + 3.64;
  const slots = [front(w * 0.1, ground), front(w * 0.34, ground)];
  if (type === 2) slots.push(front(-w * 0.22, upper), front(w * 0.22, upper));
  for (const y of type === 2 ? [ground, upper] : [ground]) {
    slots.push(
      rear(-hw, y, 0, -Math.PI / 2),
      rear(hw, y, -d * 0.22, Math.PI / 2), // shifted back to clear the AC unit
      rear(-w * 0.24, y, -hd, Math.PI),
      rear(w * 0.24, y, -hd, Math.PI),
    );
  }
  return slots;
}

/** Writes the local-space window slot (pushed `off` out of the wall) into the house's world matrix. */
function placeOnWall(obj: THREE.Object3D, h: DistrictHouseSpec, slot: WindowSlot, off: number): THREE.Matrix4 {
  const lx = slot.x + Math.sin(slot.yaw) * off;
  const lz = slot.z + Math.cos(slot.yaw) * off;
  const c = Math.cos(h.rotY);
  const sn = Math.sin(h.rotY);
  obj.position.set(
    h.pos[0] + (lx * c + lz * sn) * h.scale,
    h.pos[1] + slot.y * h.scale,
    h.pos[2] + (-lx * sn + lz * c) * h.scale,
  );
  obj.rotation.set(0, h.rotY + slot.yaw, 0);
  obj.scale.setScalar(h.scale);
  obj.updateMatrix();
  return obj.matrix;
}

const HouseTypeBatch: React.FC<{
  type: HouseArchType;
  houses: DistrictHouseSpec[];
  nightMode: boolean;
  duskMode: boolean;
}> = ({ type, houses, nightMode, duskMode }) => {
  const dims = HOUSE_TYPE_DIMS[type];
  const wallRef = useRef<THREE.InstancedMesh>(null);
  const dadoRef = useRef<THREE.InstancedMesh>(null);
  const plinthRef = useRef<THREE.InstancedMesh>(null);
  const walkwayRef = useRef<THREE.InstancedMesh>(null);
  const roofRef = useRef<THREE.InstancedMesh>(null);
  const ridgeRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const pillarRef = useRef<THREE.InstancedMesh>(null);
  const doorFrameRef = useRef<THREE.InstancedMesh>(null);
  const doorRef = useRef<THREE.InstancedMesh>(null);
  const knobRef = useRef<THREE.InstancedMesh>(null);
  const balconyRef = useRef<THREE.InstancedMesh>(null);
  const railRef = useRef<THREE.InstancedMesh>(null);
  const potRef = useRef<THREE.InstancedMesh>(null);
  const bushRef = useRef<THREE.InstancedMesh>(null);
  const pot2Ref = useRef<THREE.InstancedMesh>(null);
  const bush2Ref = useRef<THREE.InstancedMesh>(null);
  const acBoxRef = useRef<THREE.InstancedMesh>(null);
  const acFanRef = useRef<THREE.InstancedMesh>(null);
  const lampRef = useRef<THREE.InstancedMesh>(null);
  const winFrameRef = useRef<THREE.InstancedMesh>(null);
  const winMullHRef = useRef<THREE.InstancedMesh>(null);
  const winMullVRef = useRef<THREE.InstancedMesh>(null);
  const winLitRef = useRef<THREE.InstancedMesh>(null);
  const winDarkRef = useRef<THREE.InstancedMesh>(null);

  const canopyY = PLINTH_H + 2.38;
  const canopyD = 0.96;
  const pillarH = canopyY - PLINTH_H - 0.05;
  const frontZ = dims.d * 0.5;
  const doorX = -dims.w * 0.25;

  const windowSlots = useMemo(() => makeWindowSlots(type), [type]);

  // Geometries
  const wallGeo = useMemo(() => new THREE.BoxGeometry(dims.w, dims.wallH, dims.d), [dims]);
  const dadoGeo = useMemo(() => new THREE.BoxGeometry(dims.w + 0.04, 0.68, dims.d + 0.04), [dims]);
  const plinthGeo = useMemo(() => new THREE.BoxGeometry(dims.w + 0.4, PLINTH_H, dims.d + 0.85), [dims]);
  const walkwayGeo = useMemo(() => new THREE.BoxGeometry(1.18, 0.06, 1.05), []);
  const roofGeo = useMemo(
    () =>
      type === 1
        ? makeLimasRoofGeo(dims.w, dims.d, dims.roofH)
        : makeGableRoofGeo(dims.w, dims.d, dims.roofH),
    [type, dims],
  );
  const ridgeGeo = useMemo(
    () => new THREE.BoxGeometry(type === 1 ? 0.55 : dims.w + 0.68, 0.16, 0.32),
    [type, dims.w],
  );
  const canopyGeo = useMemo(() => new THREE.BoxGeometry(dims.w + 0.3, 0.12, canopyD), [dims.w]);
  const pillarGeo = useMemo(() => new THREE.BoxGeometry(0.16, pillarH, 0.16), [pillarH]);
  const doorFrameGeo = useMemo(() => new THREE.BoxGeometry(1.06, 2.04, 0.08), []);
  const doorGeo = useMemo(() => new THREE.BoxGeometry(0.92, 1.92, 0.05), []);
  const knobGeo = useMemo(() => new THREE.BoxGeometry(0.06, 0.12, 0.05), []);
  const balconyGeo = useMemo(() => new THREE.BoxGeometry(dims.w * 0.82, 0.14, 0.72), [dims.w]);
  const railGeo = useMemo(() => new THREE.BoxGeometry(dims.w * 0.82, 0.36, 0.08), [dims.w]);
  const potGeo = useMemo(() => new THREE.BoxGeometry(0.42, 0.28, 0.42), []);
  const bushGeo = useMemo(() => new THREE.DodecahedronGeometry(0.24, 0), []);
  const pot2Geo = useMemo(() => new THREE.BoxGeometry(0.32, 0.22, 0.32), []);
  const bush2Geo = useMemo(() => new THREE.DodecahedronGeometry(0.19, 0), []);
  const acBoxGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.42, 0.56), []);
  const acFanGeo = useMemo(() => new THREE.CylinderGeometry(0.14, 0.14, 0.03, 8), []);
  const lampGeo = useMemo(() => new THREE.SphereGeometry(0.09, 8, 6), []);
  const winFrameGeo = useMemo(() => new THREE.BoxGeometry(0.98, 1.02, 0.08), []);
  const winGlassGeo = useMemo(() => new THREE.BoxGeometry(0.82, 0.86, 0.03), []);
  const winMullHGeo = useMemo(() => new THREE.BoxGeometry(0.84, 0.05, 0.03), []);
  const winMullVGeo = useMemo(() => new THREE.BoxGeometry(0.05, 0.88, 0.03), []);

  // Materials — clean matched UVs (separate canopy mat fixes stretched tiles!)
  const wallMat = useMemo(() => plasterMaterial("#ffffff", [2, 1]), []);
  const roofMat = useMemo(() => roofTileMaterial("#f0f0f0", type === 1 ? [4, 2] : [0.38, 0.38]).clone(), [type]);
  const canopyMat = useMemo(() => roofTileMaterial("#f0f0f0", [3.6, 0.75]).clone(), []);
  const brickMat = useMemo(() => brickMaterial([2, 0.6]), []);
  const walkwayMat = useMemo(() => brickMaterial([1.2, 1.2]), []);
  const dadoMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), []);
  const pillarMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ebe4d6", roughness: 0.85 }), []);
  const frameMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3c2f27", roughness: 0.8 }), []);
  const doorMat = useMemo(() => woodPlankMaterial("#6b4730", [1, 2]), []);
  const knobMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d4af37", metalness: 0.72, roughness: 0.3 }), []);
  const ridgeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5e2f24", roughness: 0.86 }), []);
  const balconyMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dcd5c9", roughness: 0.86 }), []);
  const potMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#9c5a3c", roughness: 0.88 }), []);
  const bushMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4f7d3a", roughness: 0.9 }), []);
  const acBoxMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dcd9d0", roughness: 0.65 }), []);
  const acFanMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#363b40", roughness: 0.8 }), []);
  const winDarkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a9c3d6", roughness: 0.25, metalness: 0.12 }), []);
  // Keep material identities stable so R3F never recreates lampRef/winLitRef at [0,0,0].
  const winLitMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffdfad",
        emissive: "#ffb347",
        emissiveIntensity: 0.12,
        roughness: 0.3,
      }),
    [],
  );
  const lampMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#d8d6ce" }),
    [],
  );
  useEffect(() => {
    const lit = nightMode || duskMode;
    const nextToneMapped = !lit;
    winLitMat.emissiveIntensity = nightMode ? 1.35 : duskMode ? 1.0 : 0.12;
    lampMat.color.set(lit ? "#fff2c6" : "#d8d6ce");
    lampMat.emissive.set(lit ? "#ffcb72" : "#000000");
    lampMat.emissiveIntensity = lit ? 1.7 : 0;
    for (const mat of [winLitMat, lampMat]) {
      if (mat.toneMapped !== nextToneMapped) {
        mat.toneMapped = nextToneMapped;
        mat.needsUpdate = true;
      }
    }
  }, [nightMode, duskMode, winLitMat, lampMat]);

  useEffect(() => {
    const child = new THREE.Object3D();
    const wallCol = new THREE.Color();
    const dadoCol = new THREE.Color();
    const roofCol = new THREE.Color();

    const makeMat4 = (h: DistrictHouseSpec, lx: number, ly: number, lz: number, rx = 0) => {
      const s = h.scale;
      const c = Math.cos(h.rotY);
      const sn = Math.sin(h.rotY);
      child.position.set(
        h.pos[0] + (lx * c + lz * sn) * s,
        h.pos[1] + ly * s,
        h.pos[2] + (-lx * sn + lz * c) * s,
      );
      // YXZ applies canopy forward pitch rx in local house space BEFORE rotating around Y!
      child.rotation.set(rx, h.rotY, 0, "YXZ");
      child.scale.setScalar(s);
      child.updateMatrix();
      return child.matrix;
    };

    houses.forEach((h, i) => {
      wallCol.set(DISTRICT_WALL_PALETTES[h.paletteIdx % DISTRICT_WALL_PALETTES.length]);
      dadoCol.copy(wallCol).multiplyScalar(0.74);
      roofCol.set(DISTRICT_ROOF_PALETTES[h.roofIdx % DISTRICT_ROOF_PALETTES.length]);

      wallRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H + dims.wallH * 0.5, 0));
      wallRef.current?.setColorAt(i, wallCol);

      dadoRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H + 0.34, 0));
      dadoRef.current?.setColorAt(i, dadoCol);

      plinthRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H * 0.5, 0.25));
      walkwayRef.current?.setMatrixAt(i, makeMat4(h, doorX, 0.03, frontZ + 0.82));

      roofRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H + dims.wallH - 0.05, 0));
      roofRef.current?.setColorAt(i, roofCol);

      ridgeRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H + dims.wallH + dims.roofH - 0.04, 0));
      canopyRef.current?.setMatrixAt(i, makeMat4(h, 0, canopyY, frontZ + canopyD * 0.42, 0.16));
      canopyRef.current?.setColorAt(i, roofCol);

      // Left & right porch support pillars grounded onto plinth
      const px = dims.w * 0.5 - 0.12;
      pillarRef.current?.setMatrixAt(i * 2, makeMat4(h, -px, PLINTH_H + pillarH * 0.5, frontZ + 0.6));
      pillarRef.current?.setMatrixAt(i * 2 + 1, makeMat4(h, px, PLINTH_H + pillarH * 0.5, frontZ + 0.6));

      // Framed wooden door + brass knob
      doorFrameRef.current?.setMatrixAt(i, makeMat4(h, doorX, PLINTH_H + 1.02, frontZ + 0.03));
      doorRef.current?.setMatrixAt(i, makeMat4(h, doorX, PLINTH_H + 1.0, frontZ + 0.055));
      knobRef.current?.setMatrixAt(i, makeMat4(h, doorX + 0.31, PLINTH_H + 0.96, frontZ + 0.09));

      // Asymmetrical pair of porch planters & shrubs on right side of terrace
      potRef.current?.setMatrixAt(i, makeMat4(h, dims.w * 0.34, PLINTH_H + 0.14, frontZ + 0.36));
      bushRef.current?.setMatrixAt(i, makeMat4(h, dims.w * 0.34, PLINTH_H + 0.42, frontZ + 0.36));
      pot2Ref.current?.setMatrixAt(i, makeMat4(h, dims.w * 0.34 - 0.44, PLINTH_H + 0.11, frontZ + 0.24));
      bush2Ref.current?.setMatrixAt(i, makeMat4(h, dims.w * 0.34 - 0.44, PLINTH_H + 0.33, frontZ + 0.24));

      // Wall-mounted exterior AC condenser box on +X side wall (stays inside house yard)
      acBoxRef.current?.setMatrixAt(i, makeMat4(h, dims.w * 0.5 + 0.12, PLINTH_H + 2.05, 0.25));
      child.position.set(
        h.pos[0] + ((dims.w * 0.5 + 0.25) * Math.cos(h.rotY) + 0.3 * Math.sin(h.rotY)) * h.scale,
        h.pos[1] + (PLINTH_H + 2.05) * h.scale,
        h.pos[2] + (-(dims.w * 0.5 + 0.25) * Math.sin(h.rotY) + 0.3 * Math.cos(h.rotY)) * h.scale,
      );
      child.rotation.set(0, h.rotY, Math.PI / 2, "YXZ");
      child.scale.setScalar(h.scale);
      child.updateMatrix();
      acFanRef.current?.setMatrixAt(i, child.matrix);

      // Small porch lamp glowing beside door (no real pointLight -> ultra light!)
      lampRef.current?.setMatrixAt(i, makeMat4(h, doorX + 0.72, PLINTH_H + 1.98, frontZ + 0.12));

      if (type === 2) {
        balconyRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H + 2.66, frontZ + 0.32));
        railRef.current?.setMatrixAt(i, makeMat4(h, 0, PLINTH_H + 2.9, frontZ + 0.64));
      }

      // Window frames + cross mullions on every window
      windowSlots.forEach((slot, wi) => {
        const idx = i * windowSlots.length + wi;
        winFrameRef.current?.setMatrixAt(idx, placeOnWall(child, h, slot, 0.025));
        winMullHRef.current?.setMatrixAt(idx, placeOnWall(child, h, slot, 0.07));
        winMullVRef.current?.setMatrixAt(idx, placeOnWall(child, h, slot, 0.07));
      });
    });

    const flush = (ref: React.RefObject<THREE.InstancedMesh>, hasColor = false) => {
      if (!ref.current) return;
      ref.current.instanceMatrix.needsUpdate = true;
      if (hasColor && ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    };
    flush(wallRef, true);
    flush(dadoRef, true);
    flush(plinthRef);
    flush(walkwayRef);
    flush(roofRef, true);
    flush(ridgeRef);
    flush(canopyRef, true);
    flush(pillarRef);
    flush(doorFrameRef);
    flush(doorRef);
    flush(knobRef);
    flush(potRef);
    flush(bushRef);
    flush(pot2Ref);
    flush(bush2Ref);
    flush(acBoxRef);
    flush(acFanRef);
    flush(lampRef);
    flush(winFrameRef);
    flush(winMullHRef);
    flush(winMullVRef);
    if (type === 2) {
      flush(balconyRef);
      flush(railRef);
    }
  }, [houses, dims, type, canopyY, doorX, frontZ, pillarH, windowSlots]);

  // Split glass into lit vs dark so dusk/night glows without any pointLight.
  // At night every front window is lit; side/back windows only in `litAtDusk` houses, for variety.
  useEffect(() => {
    const lit = winLitRef.current;
    const dark = winDarkRef.current;
    if (!lit || !dark) return;
    const obj = new THREE.Object3D();
    let litCount = 0;
    let darkCount = 0;
    for (const h of houses) {
      for (const slot of windowSlots) {
        const on = slot.front
          ? nightMode || (duskMode && h.litAtDusk)
          : (nightMode || duskMode) && h.litAtDusk;
        const matrix = placeOnWall(obj, h, slot, 0.055);
        if (on) lit.setMatrixAt(litCount++, matrix);
        else dark.setMatrixAt(darkCount++, matrix);
      }
    }
    lit.count = litCount;
    dark.count = darkCount;
    lit.instanceMatrix.needsUpdate = true;
    dark.instanceMatrix.needsUpdate = true;
  }, [houses, nightMode, duskMode, windowSlots]);

  if (houses.length === 0) return null;
  const winTotal = houses.length * windowSlots.length;

  return (
    <group>
      <instancedMesh ref={wallRef} args={[wallGeo, wallMat, houses.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={dadoRef} args={[dadoGeo, dadoMat, houses.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={plinthRef} args={[plinthGeo, brickMat, houses.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={walkwayRef} args={[walkwayGeo, walkwayMat, houses.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={roofRef} args={[roofGeo, roofMat, houses.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={ridgeRef} args={[ridgeGeo, ridgeMat, houses.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={canopyRef} args={[canopyGeo, canopyMat, houses.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={pillarRef} args={[pillarGeo, pillarMat, houses.length * 2]} castShadow frustumCulled={false} />
      <instancedMesh ref={doorFrameRef} args={[doorFrameGeo, frameMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={doorRef} args={[doorGeo, doorMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={knobRef} args={[knobGeo, knobMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={potRef} args={[potGeo, potMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={bushRef} args={[bushGeo, bushMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={pot2Ref} args={[pot2Geo, potMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={bush2Ref} args={[bush2Geo, bushMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={acBoxRef} args={[acBoxGeo, acBoxMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={acFanRef} args={[acFanGeo, acFanMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={lampRef} args={[lampGeo, lampMat, houses.length]} frustumCulled={false} />
      <instancedMesh ref={winFrameRef} args={[winFrameGeo, frameMat, winTotal]} frustumCulled={false} />
      <instancedMesh ref={winMullHRef} args={[winMullHGeo, frameMat, winTotal]} frustumCulled={false} />
      <instancedMesh ref={winMullVRef} args={[winMullVGeo, frameMat, winTotal]} frustumCulled={false} />
      {type === 2 && (
        <>
          <instancedMesh ref={balconyRef} args={[balconyGeo, balconyMat, houses.length]} castShadow frustumCulled={false} />
          <instancedMesh ref={railRef} args={[railGeo, pillarMat, houses.length]} frustumCulled={false} />
        </>
      )}
      <instancedMesh
        ref={winLitRef}
        args={[winGlassGeo, winLitMat, winTotal]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={winDarkRef}
        args={[winGlassGeo, winDarkMat, winTotal]}
        frustumCulled={false}
      />
    </group>
  );
};

/** Instanced Main-Street-grade procedural neighborhood districts (zero pointLights). */
export const DistrictHouses: React.FC<{
  houses: DistrictHouseSpec[];
  nightMode: boolean;
  duskMode: boolean;
}> = ({ houses, nightMode, duskMode }) => {
  const byType = useMemo(() => {
    const out: Record<HouseArchType, DistrictHouseSpec[]> = { 0: [], 1: [], 2: [] };
    for (const h of houses) out[h.type].push(h);
    return out;
  }, [houses]);

  return (
    <group>
      <HouseTypeBatch type={0} houses={byType[0]} nightMode={nightMode} duskMode={duskMode} />
      <HouseTypeBatch type={1} houses={byType[1]} nightMode={nightMode} duskMode={duskMode} />
      <HouseTypeBatch type={2} houses={byType[2]} nightMode={nightMode} duskMode={duskMode} />
    </group>
  );
};
