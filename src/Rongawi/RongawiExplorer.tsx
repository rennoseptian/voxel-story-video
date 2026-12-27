import React, { useCallback, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { V3 } from "../world/RongawiCity";
import { CharacterId } from "../engine/models/BlockyCharacter";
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
  const [lightingMode, setLightingMode] = useState<LightingMode>("morning");
  const [duskSeed, setDuskSeed] = useState(2);
  const [traffic, setTraffic] = useState(false);
  const [ambatuDoorOpen, setAmbatuDoorOpen] = useState(true);
  const [futureDoorOpen, setFutureDoorOpen] = useState(true);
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
    if (id !== "ambatu") setShirtless(false);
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
        shadows={quality === "standard"}
        dpr={quality === "low" ? 0.85 : [1, 1.5]}
        camera={{ fov: cameraMode === "first_person" ? 65 : 52, near: 0.1, far: 260, position: [3.2, 2.5, -5] }}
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
          lightingMode={lightingMode}
          duskSeed={duskSeed}
          lighting={lighting}
          traffic={traffic}
          ambatuDoorOpen={ambatuDoorOpen}
          futureDoorOpen={futureDoorOpen}
          playableChar={playableChar}
          shirtless={playableChar === "ambatu" && shirtless}
          noclip={noclip}
          eyeHeight={eyeHeight}
          teleportTarget={teleportTarget}
          onCoordsUpdate={setCoords}
        />
      </Canvas>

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
        traffic={traffic}
        setTraffic={setTraffic}
        ambatuDoorOpen={ambatuDoorOpen}
        setAmbatuDoorOpen={setAmbatuDoorOpen}
        futureDoorOpen={futureDoorOpen}
        setFutureDoorOpen={setFutureDoorOpen}
        noclip={noclip}
        setNoclip={setNoclip}
        coords={coords}
        copied={copied}
        onCopyCoords={copyCoords}
      />
    </div>
  );
};
