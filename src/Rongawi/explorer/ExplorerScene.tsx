import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RongawiCity, V3 } from "../../world/RongawiCity";
import { HorizonHills, ProceduralSkyDome } from "../../world/ProceduralAtmosphere";
import { buildCityColliders, getGroundY, resolveHorizontalCollision } from "../../world/CityColliders";
import { BlockyCharacter, CharacterId, SHIRTLESS_ALLOWED } from "../../engine/models/BlockyCharacter";
import { gait } from "../../engine/choreography/motion";
import {
  CameraMode,
  CoordsInfo,
  LightingCfg,
  LightingMode,
  NAV_KEYS,
  normalizeAngleDiff,
  QualityMode,
} from "./config";
import { CinematicPostProcessing, CinematicSunDisc } from "./CinematicEffects";

export type ExplorerSceneProps = {
  cameraMode: CameraMode;
  quality: QualityMode;
  bloomStrength: number;
  dofStrength: number;
  autoFocus: boolean;
  manualFocus: number;
  lightingMode: LightingMode;
  duskSeed: number;
  lighting: LightingCfg;
  traffic: boolean;
  ambatuDoorOpen: boolean;
  futureDoorOpen: boolean;
  kopdesDoorsOpen: boolean;
  playableChar: CharacterId;
  shirtless: boolean;
  noclip: boolean;
  eyeHeight: number;
  teleportTarget: { pos: V3; target: V3; groundY: number; nonce: number } | null;
  onCoordsUpdate: (c: CoordsInfo) => void;
};

/** Distance from the shadow focus to the sun light, and half-width of the square shadow area (metres). */
const SUN_DISTANCE = 55;
const SHADOW_HALF = 40;
const UP = new THREE.Vector3(0, 1, 0);

/** Unit vector pointing from the ground toward the given elevation / azimuth (degrees). */
const directionFrom = (elevDeg: number, azimDeg: number) =>
  new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - elevDeg),
    THREE.MathUtils.degToRad(azimDeg),
  );

/** Isolated player avatar: body transform updates at full 60 fps via ref; limb swing ticks only while moving. */
const PlayerAvatar: React.FC<{
  playableChar: CharacterId;
  shirtless: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  moveSpeedRef: React.MutableRefObject<number>;
  timeRef: React.MutableRefObject<number>;
}> = React.memo(({ playableChar, shirtless, playerPosRef, playerYawRef, moveSpeedRef, timeRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const lastLimbTickRef = useRef(0);
  const wasMovingRef = useRef(false);
  const [animState, setAnimState] = useState<{ t: number; walk: number; walkSpeed: number }>({
    t: 0,
    walk: 0,
    walkSpeed: 1,
  });

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(playerPosRef.current);
      groupRef.current.rotation.y = playerYawRef.current;
    }
    const speed = moveSpeedRef.current;
    const moving = speed > 0.1;
    if (moving) {
      wasMovingRef.current = true;
      if (timeRef.current - lastLimbTickRef.current >= 0.033) {
        lastLimbTickRef.current = timeRef.current;
        const g = gait(speed, 0.85, 1.0);
        setAnimState({ t: timeRef.current, walk: g.walk, walkSpeed: g.walkSpeed });
      }
    } else if (wasMovingRef.current) {
      wasMovingRef.current = false;
      setAnimState({ t: timeRef.current, walk: 0, walkSpeed: 1 });
    }
  });

  return (
    <group
      ref={groupRef}
      position={[playerPosRef.current.x, playerPosRef.current.y, playerPosRef.current.z]}
      rotation={[0, playerYawRef.current, 0]}
    >
      <BlockyCharacter
        character={playableChar}
        position={[0, 0, 0]}
        rotationY={0}
        expression="neutral"
        shirtless={SHIRTLESS_ALLOWED.has(playableChar) && shirtless}
        anim={{
          t: animState.t,
          seed: 42,
          walk: animState.walk,
          walkSpeed: animState.walkSpeed,
        }}
      />
    </group>
  );
});

export const ExplorerScene: React.FC<ExplorerSceneProps> = ({
  cameraMode,
  quality,
  bloomStrength,
  dofStrength,
  autoFocus,
  manualFocus,
  lightingMode,
  duskSeed,
  lighting,
  traffic,
  ambatuDoorOpen,
  futureDoorOpen,
  kopdesDoorsOpen,
  playableChar,
  shirtless,
  noclip,
  eyeHeight,
  teleportTarget,
  onCoordsUpdate,
}) => {
  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  const playerPosRef = useRef(new THREE.Vector3(3.2, 0.12, -10));
  const playerYawRef = useRef(Math.PI);
  const camYawRef = useRef(Math.PI);
  const camPitchRef = useRef(0.18);
  const tpDistRef = useRef(4.8);
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const moveSpeedRef = useRef(0);

  const sunRef = useRef<THREE.DirectionalLight>(null);
  const timeRef = useRef(0);
  const lastCoordsTickRef = useRef(0);
  const lastCoordsKeyRef = useRef("");
  const focusDistRef = useRef(4.8);

  const sunDir = useMemo(
    () => directionFrom(lighting.sunElev, lighting.sunAzim),
    [lighting.sunElev, lighting.sunAzim],
  );
  // Axes of the shadow map in world space, used to move the shadow area in whole texels.
  const sunRight = useMemo(() => new THREE.Vector3().crossVectors(UP, sunDir).normalize(), [sunDir]);
  const sunUp = useMemo(() => new THREE.Vector3().crossVectors(sunDir, sunRight), [sunDir, sunRight]);
  const shadowFocus = useMemo(() => new THREE.Vector3(), []);

  const castShadow = quality !== "low";
  const shadowSize = quality === "cinematic" ? 2048 : quality === "standard" ? 1024 : 512;

  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const moveVec = useMemo(() => new THREE.Vector3(), []);
  const lookTargetVec = useMemo(() => new THREE.Vector3(), []);
  const colliders = useMemo(
    () => buildCityColliders({ ambatuDoorOpen, futureDoorOpen, kopdesDoorsOpen }),
    [ambatuDoorOpen, futureDoorOpen, kopdesDoorsOpen],
  );

  // OrbitControls lifecycle
  useEffect(() => {
    if (cameraMode !== "orbit") {
      if (controlsRef.current) {
        controlsRef.current.dispose();
        controlsRef.current = null;
      }
      return;
    }

    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 220;
    controls.minDistance = 0.5;
    controls.target.set(
      playerPosRef.current.x,
      Math.max(1.2, playerPosRef.current.y + 1.0),
      playerPosRef.current.z - 4,
    );
    controls.update();
    controlsRef.current = controls;

    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [cameraMode, camera, gl]);

  // Unlock pointer when leaving first-person
  useEffect(() => {
    if (cameraMode !== "first_person" && document.pointerLockElement === gl.domElement) {
      document.exitPointerLock?.();
    }
  }, [cameraMode, gl]);

  // Initial overview camera position
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    camera.position.set(20, 22, 18);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 1.5, -18);
      controlsRef.current.update();
    }
  }, [camera]);

  // Teleport handler
  useEffect(() => {
    if (!teleportTarget) return;
    const [tx, ty, tz] = teleportTarget.pos;
    const [lx, ly, lz] = teleportTarget.target;

    playerPosRef.current.set(tx, teleportTarget.groundY, tz);
    const dx = lx - tx;
    const dz = lz - tz;
    if (dx * dx + dz * dz > 0.01) {
      const yaw = Math.atan2(dx, dz);
      playerYawRef.current = yaw;
      camYawRef.current = yaw;
    }

    if (cameraMode === "orbit" && controlsRef.current) {
      const y = teleportTarget.pos[1] < 1 ? teleportTarget.pos[1] + 2.0 : ty;
      camera.position.set(tx, y, tz);
      controlsRef.current.target.set(lx, ly, lz);
      controlsRef.current.update();
    } else if (cameraMode === "first_person") {
      camPitchRef.current = 0;
      camera.position.set(tx, teleportTarget.groundY + eyeHeight, tz);
    }
  }, [teleportTarget, camera, cameraMode, eyeHeight]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      if (NAV_KEYS.has(k)) {
        keysRef.current.add(k);
        e.stopPropagation();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (NAV_KEYS.has(k)) keysRef.current.delete(k);
    };
    const onBlur = () => {
      keysRef.current.clear();
      isDraggingRef.current = false;
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // Mouse look & wheel zoom for 1st/3rd person
  useEffect(() => {
    if (cameraMode === "orbit") return;
    const dom = gl.domElement;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      isDraggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      isDraggingRef.current = false;
    };
    const onDoubleClick = () => {
      if (cameraMode === "first_person" && document.pointerLockElement !== dom) {
        dom.requestPointerLock?.();
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      const locked = document.pointerLockElement === dom;
      if (!locked && !isDraggingRef.current) return;

      const dx = locked ? e.movementX : e.clientX - lastMouseRef.current.x;
      const dy = locked ? e.movementY : e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      const sens = cameraMode === "first_person" ? 0.0028 : 0.0055;
      camYawRef.current -= dx * sens;
      if (cameraMode === "first_person") {
        camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current - dy * sens, -1.25, 1.25);
      } else {
        camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * sens, -0.25, 1.15);
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (cameraMode !== "third_person") return;
      tpDistRef.current = THREE.MathUtils.clamp(tpDistRef.current + e.deltaY * 0.004, 2.0, 12.0);
    };

    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    dom.addEventListener("dblclick", onDoubleClick);
    dom.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      dom.removeEventListener("dblclick", onDoubleClick);
      dom.removeEventListener("wheel", onWheel);
    };
  }, [cameraMode, gl]);

  useEffect(() => {
    scene.background = new THREE.Color(lighting.bg);
    scene.fog = new THREE.Fog(lighting.fog, lighting.fogNear, lighting.fogFar);
  }, [scene, lighting.bg, lighting.fog, lighting.fogNear, lighting.fogFar]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.1);
    const keys = keysRef.current;

    if (cameraMode === "orbit") {
      const controls = controlsRef.current;
      if (controls) {
        const speed = (keys.has("shift") ? 22 : 9) * dt;
        moveVec.set(0, 0, 0);

        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 0.0001) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, camera.up).normalize();

        if (keys.has("w") || keys.has("arrowup")) moveVec.add(forwardVec);
        if (keys.has("s") || keys.has("arrowdown")) moveVec.sub(forwardVec);
        if (keys.has("d") || keys.has("arrowright")) moveVec.add(rightVec);
        if (keys.has("a") || keys.has("arrowleft")) moveVec.sub(rightVec);
        if (keys.has("e")) moveVec.y += 1;
        if (keys.has("q")) moveVec.y -= 1;

        if (moveVec.lengthSq() > 0) {
          moveVec.normalize().multiplyScalar(speed);
          camera.position.add(moveVec);
          controls.target.add(moveVec);
        }
        controls.update();
        focusDistRef.current = camera.position.distanceTo(controls.target);
      }
      moveSpeedRef.current = 0;
    } else {
      const walkBase = keys.has("shift") ? 6.8 : 3.2;
      forwardVec.set(Math.sin(camYawRef.current), 0, Math.cos(camYawRef.current));
      rightVec.set(-Math.cos(camYawRef.current), 0, Math.sin(camYawRef.current));

      moveVec.set(0, 0, 0);
      if (keys.has("w") || keys.has("arrowup")) moveVec.add(forwardVec);
      if (keys.has("s") || keys.has("arrowdown")) moveVec.sub(forwardVec);
      if (keys.has("d") || keys.has("arrowright")) moveVec.add(rightVec);
      if (keys.has("a") || keys.has("arrowleft")) moveVec.sub(rightVec);

      let vert = 0;
      if (keys.has("e")) vert += 1;
      if (keys.has("q")) vert -= 1;

      if (moveVec.lengthSq() > 0) {
        moveVec.normalize();
        const nextX = playerPosRef.current.x + moveVec.x * walkBase * dt;
        const nextZ = playerPosRef.current.z + moveVec.z * walkBase * dt;
        if (noclip) {
          playerPosRef.current.x = nextX;
          playerPosRef.current.z = nextZ;
        } else {
          const [rx, rz] = resolveHorizontalCollision(nextX, nextZ, 0.28, colliders);
          playerPosRef.current.x = rx;
          playerPosRef.current.z = rz;
        }
        moveSpeedRef.current = walkBase;

        if (cameraMode === "third_person") {
          const desiredYaw = Math.atan2(moveVec.x, moveVec.z);
          playerYawRef.current +=
            normalizeAngleDiff(desiredYaw, playerYawRef.current) * Math.min(1, dt * 10);
        } else {
          playerYawRef.current = camYawRef.current;
        }
      } else {
        moveSpeedRef.current = 0;
      }

      if (vert !== 0) {
        playerPosRef.current.y = Math.max(0.0, playerPosRef.current.y + vert * 3.0 * dt);
      } else if (!noclip) {
        const targetGround = getGroundY(playerPosRef.current.x, playerPosRef.current.z);
        playerPosRef.current.y += (targetGround - playerPosRef.current.y) * Math.min(1, dt * 14);
      }

      if (cameraMode === "third_person") {
        const dist = tpDistRef.current;
        const pitch = camPitchRef.current;
        const p = playerPosRef.current;
        const targetY = p.y + 1.05;
        camera.position.set(
          p.x - Math.sin(camYawRef.current) * Math.cos(pitch) * dist,
          Math.max(0.35, targetY + Math.sin(pitch) * dist),
          p.z - Math.cos(camYawRef.current) * Math.cos(pitch) * dist,
        );
        lookTargetVec.set(p.x, targetY, p.z);
        camera.lookAt(lookTargetVec);
        focusDistRef.current = camera.position.distanceTo(lookTargetVec);
      } else {
        const p = playerPosRef.current;
        const eyeY = p.y + eyeHeight;
        camera.position.set(p.x, eyeY, p.z);
        const cosP = Math.cos(camPitchRef.current);
        lookTargetVec.set(
          p.x + Math.sin(camYawRef.current) * cosP * 5,
          eyeY + Math.sin(camPitchRef.current) * 5,
          p.z + Math.cos(camYawRef.current) * cosP * 5,
        );
        camera.lookAt(lookTargetVec);
        focusDistRef.current = manualFocus;
      }
    }

    // Keep the shadow area centred on the player (or the orbit target) so every district gets shadows.
    // Snapping to the texel grid stops shadow edges from shimmering while walking.
    const sun = sunRef.current;
    if (sun) {
      const focus =
        cameraMode === "orbit" && controlsRef.current ? controlsRef.current.target : playerPosRef.current;
      const texel = (SHADOW_HALF * 2) / shadowSize;
      const snap = (axis: THREE.Vector3) => Math.round(focus.dot(axis) / texel) * texel;
      shadowFocus
        .copy(sunDir)
        .multiplyScalar(focus.dot(sunDir))
        .addScaledVector(sunRight, snap(sunRight))
        .addScaledVector(sunUp, snap(sunUp));
      sun.target.position.copy(shadowFocus);
      sun.target.updateMatrixWorld();
      sun.position.copy(shadowFocus).addScaledVector(sunDir, SUN_DISTANCE);
    }

    timeRef.current += dt;

    if (timeRef.current - lastCoordsTickRef.current >= 0.2) {
      lastCoordsTickRef.current = timeRef.current;
      const src = cameraMode === "orbit" ? camera.position : playerPosRef.current;
      const yawDeg = Math.round(((camYawRef.current * 180) / Math.PI) % 360);
      const next = {
        x: Number(src.x.toFixed(2)),
        y: Number(src.y.toFixed(2)),
        z: Number(src.z.toFixed(2)),
        yawDeg,
      };
      const key = `${next.x}|${next.y}|${next.z}|${next.yawDeg}`;
      if (key !== lastCoordsKeyRef.current) {
        lastCoordsKeyRef.current = key;
        onCoordsUpdate(next);
      }
    }
  });

  const fillPos = useMemo(
    () => directionFrom(lighting.fillElev, lighting.fillAzim).multiplyScalar(42),
    [lighting.fillElev, lighting.fillAzim],
  );

  const isCinematic = quality === "cinematic";

  return (
    <>
      <directionalLight
        ref={sunRef}
        key={`sun-${shadowSize}`}
        intensity={lighting.sunIntensity * (isCinematic && lightingMode === "afternoon" ? 1.15 : 1)}
        color={lighting.sunColor}
        castShadow={castShadow}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={isCinematic ? 3 : 1}
      />
      <hemisphereLight args={[lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity]} />
      <directionalLight
        position={fillPos}
        intensity={lighting.fillIntensity * (isCinematic ? 1.18 : 1)}
        color={lighting.fillColor}
      />

      <ProceduralSkyDome mood={lightingMode} sunElev={lighting.sunElev} sunAzim={lighting.sunAzim} />
      {isCinematic && <CinematicSunDisc lighting={lighting} lightingMode={lightingMode} />}
      <HorizonHills mood={lightingMode} />

      <RongawiCity
        tSec={0}
        timeRef={timeRef}
        traffic={traffic}
        ambatuDoorAngle={ambatuDoorOpen ? 1.25 : 0}
        futureDoorAngle={futureDoorOpen ? 1.3 : 0}
        kopdesDoorsOpen={kopdesDoorsOpen}
        ambatuNightMode={lighting.nightMode}
        duskMode={lightingMode === "afternoon"}
        duskSeed={duskSeed}
        sariGlow={lighting.nightMode ? 0.5 : 0}
      />

      {cameraMode === "third_person" && (
        <PlayerAvatar
          playableChar={playableChar}
          shirtless={SHIRTLESS_ALLOWED.has(playableChar) && shirtless}
          playerPosRef={playerPosRef}
          playerYawRef={playerYawRef}
          moveSpeedRef={moveSpeedRef}
          timeRef={timeRef}
        />
      )}

      {isCinematic && (
        <CinematicPostProcessing
          bloomStrength={bloomStrength}
          dofStrength={dofStrength}
          autoFocus={autoFocus}
          manualFocus={manualFocus}
          focusDistRef={focusDistRef}
        />
      )}
    </>
  );
};
