import React from "react";
import { CharacterId, SHIRTLESS_ALLOWED } from "../../engine/models/BlockyCharacter";
import {
  CameraMode,
  CoordsInfo,
  LIGHTING,
  LightingMode,
  PLAYABLE_CHARS,
  Preset,
  PRESETS,
  QualityMode,
} from "./config";

export type ExplorerHudProps = {
  showHud: boolean;
  setShowHud: React.Dispatch<React.SetStateAction<boolean>>;
  cameraMode: CameraMode;
  setCameraMode: (m: CameraMode) => void;
  playableChar: CharacterId;
  onSelectChar: (id: CharacterId) => void;
  shirtless: boolean;
  setShirtless: (v: boolean) => void;
  eyeHeight: number;
  setEyeHeight: (h: number) => void;
  activePreset: string;
  onTeleport: (p: Preset) => void;
  lightingMode: LightingMode;
  onSelectLighting: (mode: LightingMode) => void;
  quality: QualityMode;
  setQuality: (q: QualityMode) => void;
  bloomStrength: number;
  setBloomStrength: (v: number) => void;
  dofStrength: number;
  setDofStrength: (v: number) => void;
  autoFocus: boolean;
  setAutoFocus: (v: boolean) => void;
  manualFocus: number;
  setManualFocus: (v: number) => void;
  traffic: boolean;
  setTraffic: (v: boolean) => void;
  ambatuDoorOpen: boolean;
  setAmbatuDoorOpen: (v: boolean) => void;
  futureDoorOpen: boolean;
  setFutureDoorOpen: (v: boolean) => void;
  kopdesDoorsOpen: boolean;
  setKopdesDoorsOpen: (v: boolean) => void;
  noclip: boolean;
  setNoclip: (v: boolean) => void;
  coords: CoordsInfo;
  copied: boolean;
  onCopyCoords: () => void;
};

export const ExplorerHud: React.FC<ExplorerHudProps> = ({
  showHud,
  setShowHud,
  cameraMode,
  setCameraMode,
  playableChar,
  onSelectChar,
  shirtless,
  setShirtless,
  eyeHeight,
  setEyeHeight,
  activePreset,
  onTeleport,
  lightingMode,
  onSelectLighting,
  quality,
  setQuality,
  bloomStrength,
  setBloomStrength,
  dofStrength,
  setDofStrength,
  autoFocus,
  setAutoFocus,
  manualFocus,
  setManualFocus,
  traffic,
  setTraffic,
  ambatuDoorOpen,
  setAmbatuDoorOpen,
  futureDoorOpen,
  setFutureDoorOpen,
  kopdesDoorsOpen,
  setKopdesDoorsOpen,
  noclip,
  setNoclip,
  coords,
  copied,
  onCopyCoords,
}) => (
  <>
    {/* Center crosshair in First-Person */}
    {cameraMode === "first_person" && (
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 8,
          height: 8,
          marginLeft: -4,
          marginTop: -4,
          borderRadius: "50%",
          border: "2px solid rgba(255,255,255,0.75)",
          boxShadow: "0 0 4px rgba(0,0,0,0.6)",
          pointerEvents: "none",
        }}
      />
    )}

    {/* Top-right live coordinate inspector */}
    <div
      style={{
        position: "absolute",
        top: 14,
        right: 14,
        zIndex: 10,
        padding: "8px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.18)",
        background: "rgba(15,23,42,0.78)",
        color: "#f1f5f9",
        fontSize: 12,
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      <span style={{ fontFamily: "ui-monospace, monospace" }}>
        X:{coords.x} Y:{coords.y} Z:{coords.z} ({coords.yawDeg}°)
      </span>
      <button
        type="button"
        onClick={onCopyCoords}
        style={{
          padding: "3px 8px",
          borderRadius: 6,
          border: "1px solid rgba(255,255,255,0.22)",
          background: copied ? "rgba(34,197,94,0.35)" : "rgba(255,255,255,0.1)",
          color: "#f8fafc",
          fontSize: 11,
          cursor: "pointer",
        }}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>

    {/* Top-left HUD */}
    <div
      style={{
        position: "absolute",
        top: 14,
        left: 14,
        zIndex: 10,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 270,
        maxHeight: "calc(100% - 76px)",
        overflowY: "auto",
      }}
    >
      <button
        type="button"
        onClick={() => setShowHud((v) => !v)}
        style={{
          alignSelf: "flex-start",
          padding: "6px 12px",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.22)",
          background: "rgba(15,23,42,0.8)",
          color: "#f8fafc",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          backdropFilter: "blur(6px)",
        }}
      >
        {showHud ? "Sembunyikan HUD (H)" : "Tampilkan HUD (H)"}
      </button>

      {showHud && (
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.18)",
            background: "rgba(15,23,42,0.82)",
            color: "#f1f5f9",
            backdropFilter: "blur(8px)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            fontSize: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>
              Kota Rongawi Explorer
            </div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>
              Tekan 1 / 2 / 3 untuk ganti mode kamera
            </div>
          </div>

          {/* Camera Mode */}
          <div>
            <div style={{ fontWeight: 600, marginBottom: 5, color: "#cbd5e1" }}>
              Mode Kamera
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {(
                [
                  ["orbit", "1. Orbit"],
                  ["third_person", "2. 3rd-Person"],
                  ["first_person", "3. 1st-Person"],
                ] as [CameraMode, string][]
              ).map(([m, label]) => {
                const active = cameraMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCameraMode(m)}
                    style={{
                      flex: 1,
                      padding: "5px 4px",
                      borderRadius: 6,
                      border: active
                        ? "1px solid #34d399"
                        : "1px solid rgba(255,255,255,0.16)",
                      background: active
                        ? "rgba(52,211,153,0.28)"
                        : "rgba(255,255,255,0.07)",
                      color: "#f8fafc",
                      fontSize: 10.5,
                      fontWeight: active ? 700 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Character options */}
          {cameraMode === "third_person" && (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 5, color: "#cbd5e1" }}>
                Karakter
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {PLAYABLE_CHARS.map((c) => {
                  const active = playableChar === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectChar(c.id)}
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        border: active
                          ? "1px solid #a78bfa"
                          : "1px solid rgba(255,255,255,0.16)",
                        background: active
                          ? "rgba(167,139,250,0.28)"
                          : "rgba(255,255,255,0.07)",
                        color: "#f8fafc",
                        fontSize: 11,
                        cursor: "pointer",
                      }}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
              {SHIRTLESS_ALLOWED.has(playableChar) && (
                <label style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, cursor: "pointer", fontSize: 11 }}>
                  <input
                    type="checkbox"
                    checked={shirtless}
                    onChange={(e) => setShirtless(e.target.checked)}
                  />
                  <span>Telanjang dada</span>
                </label>
              )}
            </div>
          )}

          {/* First-person eye height */}
          {cameraMode === "first_person" && (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 5, color: "#cbd5e1" }}>
                Tinggi Mata
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {[
                  [1.22, "Anak (1.22m)"],
                  [1.55, "Dewasa (1.55m)"],
                ].map(([h, label]) => {
                  const active = eyeHeight === h;
                  return (
                    <button
                      key={String(h)}
                      type="button"
                      onClick={() => setEyeHeight(h as number)}
                      style={{
                        flex: 1,
                        padding: "4px 6px",
                        borderRadius: 6,
                        border: active
                          ? "1px solid #a78bfa"
                          : "1px solid rgba(255,255,255,0.16)",
                        background: active
                          ? "rgba(167,139,250,0.28)"
                          : "rgba(255,255,255,0.07)",
                        color: "#f8fafc",
                        fontSize: 11,
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Teleport presets */}
          <div>
            <div style={{ fontWeight: 600, marginBottom: 5, color: "#cbd5e1" }}>
              Teleport Lokasi
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {PRESETS.map((p) => {
                const active = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onTeleport(p)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: active
                        ? "1px solid #38bdf8"
                        : "1px solid rgba(255,255,255,0.16)",
                      background: active
                        ? "rgba(56,189,248,0.28)"
                        : "rgba(255,255,255,0.07)",
                      color: "#f8fafc",
                      fontSize: 11,
                      cursor: "pointer",
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting Mood */}
          <div>
            <div style={{ fontWeight: 600, marginBottom: 5, color: "#cbd5e1" }}>
              Suasana
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {(Object.keys(LIGHTING) as LightingMode[]).map((mode) => {
                const active = lightingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectLighting(mode)}
                    style={{
                      flex: 1,
                      padding: "5px 8px",
                      borderRadius: 6,
                      border: active
                        ? "1px solid #fbbf24"
                        : "1px solid rgba(255,255,255,0.16)",
                      background: active
                        ? "rgba(251,191,36,0.25)"
                        : "rgba(255,255,255,0.07)",
                      color: "#f8fafc",
                      fontSize: 11,
                      cursor: "pointer",
                    }}
                  >
                    {LIGHTING[mode].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Graphics Quality */}
          <div>
            <div style={{ fontWeight: 600, marginBottom: 5, color: "#cbd5e1" }}>
              Grafis
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {(
                [
                  ["low", "Ringan (Kentang)"],
                  ["standard", "Standar (+Bayangan)"],
                  ["cinematic", "Sinematik (+Blur/Glow)"],
                ] as [QualityMode, string][]
              ).map(([q, label]) => {
                const active = quality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuality(q)}
                    style={{
                      flex: q === "cinematic" ? "1 1 100%" : "1 1 45%",
                      padding: "4px 6px",
                      borderRadius: 6,
                      border: active
                        ? q === "cinematic"
                          ? "1px solid #fbbf24"
                          : "1px solid #f472b6"
                        : "1px solid rgba(255,255,255,0.16)",
                      background: active
                        ? q === "cinematic"
                          ? "rgba(251,191,36,0.28)"
                          : "rgba(244,114,182,0.25)"
                        : "rgba(255,255,255,0.07)",
                      color: "#f8fafc",
                      fontSize: 10.5,
                      fontWeight: active && q === "cinematic" ? 700 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {quality === "cinematic" && (
              <div
                style={{
                  marginTop: 8,
                  padding: "8px 9px",
                  borderRadius: 8,
                  border: "1px solid rgba(251,191,36,0.28)",
                  background: "rgba(251,191,36,0.08)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 10.5,
                }}
              >
                <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ display: "flex", justifyContent: "space-between", color: "#fde68a" }}>
                    <span>Blur Latar/Depan (DoF)</span>
                    <span>{Math.round(dofStrength * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={dofStrength}
                    onChange={(e) => setDofStrength(Number(e.target.value))}
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ display: "flex", justifyContent: "space-between", color: "#fde68a" }}>
                    <span>Glow Cahaya (Bloom)</span>
                    <span>{Math.round(bloomStrength * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1.2}
                    step={0.05}
                    value={bloomStrength}
                    onChange={(e) => setBloomStrength(Number(e.target.value))}
                  />
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={autoFocus}
                    onChange={(e) => setAutoFocus(e.target.checked)}
                  />
                  <span>Fokus otomatis ke karakter/target</span>
                </label>
                {!autoFocus && (
                  <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ display: "flex", justifyContent: "space-between", color: "#cbd5e1" }}>
                      <span>Jarak Fokus Manual</span>
                      <span>{manualFocus.toFixed(1)} m</span>
                    </span>
                    <input
                      type="range"
                      min={1.5}
                      max={40}
                      step={0.5}
                      value={manualFocus}
                      onChange={(e) => setManualFocus(Number(e.target.value))}
                    />
                  </label>
                )}
                <div style={{ color: "#cbd5e1", fontSize: 10, lineHeight: 1.35 }}>
                  Tips: pilih suasana <strong>Sore</strong> lalu arahkan kamera ke matahari di balik pohon untuk efek golden-hour lembut.
                </div>
              </div>
            )}
          </div>

          {/* Toggles */}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={traffic} onChange={(e) => setTraffic(e.target.checked)} />
              <span>Lalu lintas</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={ambatuDoorOpen}
                onChange={(e) => setAmbatuDoorOpen(e.target.checked)}
              />
              <span>Pintu Rumah Ambatu terbuka</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={futureDoorOpen}
                onChange={(e) => setFutureDoorOpen(e.target.checked)}
              />
              <span>Pintu Rumah Timur terbuka</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={kopdesDoorsOpen}
                onChange={(e) => setKopdesDoorsOpen(e.target.checked)}
              />
              <span>Pintu Kopdes Merah Putih terbuka</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={noclip} onChange={(e) => setNoclip(e.target.checked)} />
              <span>Tembus dinding (Noclip)</span>
            </label>
          </div>
        </div>
      )}
    </div>

    {/* Bottom-left controls hint */}
    {showHud && (
      <div
        style={{
          position: "absolute",
          bottom: 14,
          left: 14,
          zIndex: 10,
          padding: "7px 12px",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.16)",
          background: "rgba(15,23,42,0.78)",
          color: "#e2e8f0",
          fontSize: 11,
          backdropFilter: "blur(6px)",
          pointerEvents: "none",
        }}
      >
        {cameraMode === "orbit" && (
          <>
            <strong>Orbit:</strong> Drag putar • Scroll zoom • Klik kanan geser &nbsp;|&nbsp;{" "}
            <strong>Gerak:</strong> WASD/Panah • Q/E turun/naik • Shift cepat
          </>
        )}
        {cameraMode === "third_person" && (
          <>
            <strong>3rd-Person:</strong> Drag putar kamera • Scroll zoom &nbsp;|&nbsp;{" "}
            <strong>Jalan:</strong> WASD/Panah • Q/E turun/naik • Shift lari
          </>
        )}
        {cameraMode === "first_person" && (
          <>
            <strong>1st-Person:</strong> Drag (atau klik 2× untuk lock mouse) lihat sekitar • Esc lepas mouse &nbsp;|&nbsp;{" "}
            <strong>Jalan:</strong> WASD/Panah • Q/E turun/naik • Shift lari
          </>
        )}
      </div>
    )}
  </>
);
