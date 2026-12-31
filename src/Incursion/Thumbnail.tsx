import React, { useRef } from "react";
import { ThreeCanvas } from "@remotion/three";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "../engine/camera/CameraRig";
import { BlockyCharacter } from "../engine/models/BlockyCharacter";
import { RongawiCity } from "../world/RongawiCity";
import { CinematicPostProcessing } from "../Rongawi/explorer/CinematicEffects";
import {
  IncursionDebris,
  IncursionLightning,
  IncursionPlanet,
  IncursionRift,
  IncursionSky,
  InvertedRongawiWorld,
  MultiversePortal,
  VastHorizonWorld,
} from "./IncursionEffects";

const { fontFamily } = loadFont("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin"],
});

export type IncursionThumbnailProps = {
  cinematic?: boolean;
  bloomStrength?: number;
  dofStrength?: number;
};

/** Fixed heroic composition pose for the 1080x1920 9:16 movie-poster thumbnail. */
const THUMB_T_SEC = 10.4;
const THUMB_CEILING_Y = 80; // nw_tower_main peaks at 37.7m (sum 75.4m -> crisp 4.6m electric gap!)
const THUMB_GROUND_Y = 0.02;

/**
 * 9:16 vertical movie-poster thumbnail (`1080x1920`) built directly from the real
 * Kota Rongawi world + inverted mirror world + Reja, Anton/Ladesh & shirtless Variant.
 */
export const IncursionThumbnail: React.FC<IncursionThumbnailProps> = ({
  cinematic = true,
  bloomStrength = 0.3,
  dofStrength = 0.1,
}) => {
  const { width, height } = useVideoConfig();
  const focusDistRef = useRef(5.8);

  const camPos: [number, number, number] = [-0.08, 1.18, 59.2];
  const camTarget: [number, number, number] = [0.0, 5.2, 48.0];

  return (
    <AbsoluteFill style={{ backgroundColor: "#09020f" }}>
      <AbsoluteFill style={{ filter: "contrast(1.08) saturate(1.08)" }}>
        <ThreeCanvas
          width={width}
          height={height}
          shadows
          gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        >
          <CameraRig position={camPos} target={camTarget} focalLengthMm={18} far={520} />
          <IncursionSky shadowCenter={[0, 0, 52]} incursionLevel={0.95} flash={0.22} />

          {/* Real upright Kota Rongawi + vast horizon metropolis (cinematic golden-hour dusk) */}
          <RongawiCity tSec={THUMB_T_SEC} traffic={false} ambatuNightMode={false} duskMode duskSeed={3} sariGlow={0.85} />
          <VastHorizonWorld />

          {/* Real mirrored upside-down Kota Rongawi colliding overhead (tip-to-tip electric gap!) */}
          <InvertedRongawiWorld
            tSec={THUMB_T_SEC}
            ceilingY={THUMB_CEILING_Y}
            incursionLevel={0.95}
          />

          {/* Distant fractured planet, crimson-magenta horizon rift & lightning bridging both worlds */}
          <IncursionPlanet tSec={THUMB_T_SEC} ceilingY={THUMB_CEILING_Y} incursionLevel={0.95} />
          <IncursionRift tSec={THUMB_T_SEC} incursionLevel={1.0} position={[0, THUMB_CEILING_Y * 0.48, -135]} />
          <IncursionLightning tSec={THUMB_T_SEC} ceilingY={THUMB_CEILING_Y} burst={0.92} />
          <IncursionDebris tSec={THUMB_T_SEC} incursionLevel={0.9} ceilingY={THUMB_CEILING_Y} count={140} />

          {/* Sleek crimson-magenta multiverse portal + shirtless Anton/Ladesh Variant (far right) */}
          <MultiversePortal position={[2.22, 1.32, 51.55]} rotationY={-0.38} tSec={THUMB_T_SEC} open={1} />
          <BlockyCharacter
            character="anton"
            shirtless
            position={[2.12, THUMB_GROUND_Y, 52.08]}
            rotationY={-0.46}
            expression="smiling"
            headYaw={0.14}
            anim={{
              t: THUMB_T_SEC,
              seed: 99,
              armR: [-2.38, 0, -0.4],
              armL: [-0.22, 0, 0.22],
            }}
          />

          {/* REJA (left) — curly hair, clear glasses, full beard, dramatic aggressive point & hip lean */}
          <BlockyCharacter
            character="reja"
            position={[-0.92, THUMB_GROUND_Y, 53.65]}
            rotationY={0.62}
            pose="standing"
            expression="panicked"
            headPitch={-0.06}
            headYaw={0.12}
            anim={{
              t: THUMB_T_SEC,
              seed: 12,
              hipThrust: 0.72,
              lean: 0.12,
              armR: [-1.42, -0.22, -0.14],
              armL: [-0.58, 0.2, 0.22],
            }}
          />

          {/* ANTON / LADESH (center-right) — curly hair, clear glasses, light shaved stubble, shocked panic */}
          <BlockyCharacter
            character="anton"
            position={[0.58, THUMB_GROUND_Y, 53.72]}
            rotationY={-0.52}
            pose="standing"
            expression="shocked"
            headPitch={-0.04}
            headYaw={-0.08}
            anim={{
              t: THUMB_T_SEC,
              seed: 37,
              lean: -0.14,
              armL: [-1.26, 0.26, 0.34],
              armR: [-1.26, -0.26, -0.34],
            }}
          />

          {cinematic && (
            <CinematicPostProcessing
              bloomStrength={bloomStrength}
              dofStrength={dofStrength}
              autoFocus
              manualFocus={5.8}
              focusDistRef={focusDistRef}
            />
          )}
        </ThreeCanvas>
      </AbsoluteFill>

      {/* Top/bottom subtle warm twilight gradients so poster title pops over the inverted sunset city */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgba(22,16,32,0.68) 0%, rgba(28,18,28,0.24) 26%, rgba(0,0,0,0) 48%, rgba(0,0,0,0) 78%, rgba(24,12,10,0.48) 100%)",
        }}
      />

      {/* Movie-poster edge vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(38,20,16,0.44) 100%)",
        }}
      />

      {/* Bold 9:16 Movie-Poster Title (upper safe zone, never blocks characters or skyline gap) */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 112,
          paddingLeft: 48,
          paddingRight: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
          }}
        >
          <div
            style={{
              fontFamily,
              fontWeight: 800,
              fontSize: 38,
              letterSpacing: "0.34em",
              textTransform: "uppercase",
              color: "#ffe6c2",
              textShadow:
                "0 4px 18px rgba(0,0,0,0.88), 0 0 24px rgba(255,152,64,0.72)",
              paddingLeft: "0.34em",
            }}
          >
            DI RONGAWI
          </div>
          <div
            style={{
              fontFamily,
              fontWeight: 900,
              fontSize: 132,
              lineHeight: 0.94,
              letterSpacing: "0.02em",
              textTransform: "uppercase",
              background: "linear-gradient(180deg, #ffffff 0%, #fff0cc 54%, #ff9c42 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter:
                "drop-shadow(0 8px 0 rgba(42,20,10,0.94)) drop-shadow(0 14px 32px rgba(0,0,0,0.82)) drop-shadow(0 0 36px rgba(255,148,54,0.65))",
            }}
          >
            INCURSION
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
