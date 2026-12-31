import React, { useCallback, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { V3 } from "../world/RongawiCity";
import { CharacterId, SHIRTLESS_ALLOWED } from "../engine/models/BlockyCharacter";
import {
  CameraMode,
  CoordsInfo,
  LIGHTING,
  LightingMode,
  Preset,
  QualityMode,
} from "./explorer/config";
import { ExplorerScene } from "./explorer/ExplorerScene";
import { ExplorerHud } from "./explorer/ExplorerHud";

export const RongawiExplorer: React.FC = () => {
  const [cameraMode, setCameraMode] = useState<CameraMode>("third_person");
  const [quality, setQuality] = useState<QualityMode>("low");
  const [bloomStrength, setBloomStrength] = useState(0.42);
  const [dofStrength, setDofStrength] = useState(0.72);
  const [autoFocus, setAutoFocus] = useState(true);
  const [manualFocus, setManualFocus] = useState(6.0);
  const [lightingMode, setLightingMode] = useState<LightingMode>("morning");
  const [duskSeed, setDuskSeed] = useState(2);
  const [traffic, setTraffic] = useState(false);
  const [ambatuDoorOpen, setAmbatuDoorOpen] = useState(true);
  const [futureDoorOpen, setFutureDoorOpen] = useState(true);
  const [kopdesDoorsOpen, setKopdesDoorsOpen] = useState(true);
  const [playableChar, setPlayableChar] = useState<CharacterId>("ambatu");
  const [shirtless, setShirtless] = useState(false);
  const [noclip, setNoclip] = useState(false);
  const [eyeHeight, setEyeHeight] = useState(1.22);
  const [showHud, setShowHud] = useState(true);
  const [activePreset, setActivePreset] = useState<string>("main_street");
  const [coords, setCoords] = useState<CoordsInfo>({ x: 3.2, y: 0.12, z: -10, yawDeg: 180 });
  const [copied, setCopied] = useState(false);
  const [teleportTarget, setTeleportTarget] = useState<{
    pos: V3;
    target: V3;
    groundY: number;
    nonce: number;
  } | null>({
    pos: [3.2, 0.12, -10],
    target: [0, 1.2, -32],
    groundY: 0.12,
    nonce: 1,
  });

  const teleport = useCallback((p: Preset) => {
    setActivePreset(p.id);
    setTeleportTarget({
      pos: p.pos,
      target: p.target,
      groundY: p.groundY ?? 0.12,
      nonce: Date.now(),
    });
  }, []);

  const handleSelectChar = useCallback((id: CharacterId) => {
    setPlayableChar(id);
    if (!SHIRTLESS_ALLOWED.has(id)) setShirtless(false);
  }, []);

  const handleSelectLighting = useCallback((mode: LightingMode) => {
    setLightingMode(mode);
    if (mode === "afternoon") setDuskSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "1") setCameraMode("orbit");
      if (e.key === "2") setCameraMode("third_person");
      if (e.key === "3") setCameraMode("first_person");
      if (e.key.toLowerCase() === "h") setShowHud((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const copyCoords = useCallback(() => {
    const text = `[${coords.x}, ${coords.y}, ${coords.z}]`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }, [coords]);

  const lighting = LIGHTING[lightingMode];

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: lighting.bg,
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <Canvas
        shadows={quality !== "low"}
        dpr={quality === "low" ? 0.85 : quality === "cinematic" ? 1 : [1, 1.5]}
        camera={{ fov: cameraMode === "first_person" ? 65 : 52, near: 0.1, far: 420, position: [3.2, 2.5, -5] }}
        gl={{
          antialias: quality === "standard",
          powerPreference: quality === "low" ? "low-power" : "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <ExplorerScene
          cameraMode={cameraMode}
          quality={quality}
          bloomStrength={bloomStrength}
          dofStrength={dofStrength}
          autoFocus={autoFocus}
          manualFocus={manualFocus}
          lightingMode={lightingMode}
          duskSeed={duskSeed}
          lighting={lighting}
          traffic={traffic}
          ambatuDoorOpen={ambatuDoorOpen}
          futureDoorOpen={futureDoorOpen}
          kopdesDoorsOpen={kopdesDoorsOpen}
          playableChar={playableChar}
          shirtless={SHIRTLESS_ALLOWED.has(playableChar) && shirtless}
          noclip={noclip}
          eyeHeight={eyeHeight}
          teleportTarget={teleportTarget}
          onCoordsUpdate={setCoords}
        />
      </Canvas>

      {quality === "cinematic" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 5,
            background:
              lightingMode === "afternoon"
                ? "radial-gradient(ellipse at center, rgba(255,215,170,0.03) 50%, rgba(28,18,16,0.34) 100%)"
                : lightingMode === "night"
                  ? "radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(4,8,18,0.44) 100%)"
                  : "radial-gradient(ellipse at center, rgba(255,248,230,0.02) 55%, rgba(16,24,36,0.28) 100%)",
          }}
        />
      )}

      <ExplorerHud
        showHud={showHud}
        setShowHud={setShowHud}
        cameraMode={cameraMode}
        setCameraMode={setCameraMode}
        playableChar={playableChar}
        onSelectChar={handleSelectChar}
        shirtless={shirtless}
        setShirtless={setShirtless}
        eyeHeight={eyeHeight}
        setEyeHeight={setEyeHeight}
        activePreset={activePreset}
        onTeleport={teleport}
        lightingMode={lightingMode}
        onSelectLighting={handleSelectLighting}
        quality={quality}
        setQuality={setQuality}
        bloomStrength={bloomStrength}
        setBloomStrength={setBloomStrength}
        dofStrength={dofStrength}
        setDofStrength={setDofStrength}
        autoFocus={autoFocus}
        setAutoFocus={setAutoFocus}
        manualFocus={manualFocus}
        setManualFocus={setManualFocus}
        traffic={traffic}
        setTraffic={setTraffic}
        ambatuDoorOpen={ambatuDoorOpen}
        setAmbatuDoorOpen={setAmbatuDoorOpen}
        futureDoorOpen={futureDoorOpen}
        setFutureDoorOpen={setFutureDoorOpen}
        kopdesDoorsOpen={kopdesDoorsOpen}
        setKopdesDoorsOpen={setKopdesDoorsOpen}
        noclip={noclip}
        setNoclip={setNoclip}
        coords={coords}
        copied={copied}
        onCopyCoords={copyCoords}
      />
    </div>
  );
};
