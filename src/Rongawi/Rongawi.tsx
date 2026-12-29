import React, { useMemo, useRef } from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Caption } from "@remotion/captions";
import { SkyAndPathTracer } from "../engine/lighting/SkyAndPathTracer";
import { SubtitleOverlay } from "../engine/components/SubtitleOverlay";
import { wordsForBlock } from "../engine/choreography/motion";
import { CinematicPostProcessing, CinematicSunDisc } from "./explorer/CinematicEffects";
import type { LightingMode } from "./explorer/config";
import { Director, TimelineBlock } from "./Director";
import timelineRaw from "./timelineData.generated.json";

type Props = {
  /** 0 = clean rasterised render (recommended), >0 = noisy Monte-Carlo path tracing */
  pathtraceSamples: number;
  pathtraceScale: number;
  bounces: number;
  /** Enables CinematicSunDisc + Bokeh DoF + UnrealBloomPass when rasterizing (pathtraceSamples === 0). */
  cinematic?: boolean;
  bloomStrength?: number;
  dofStrength?: number;
  /** dev only: force the camera (used by scripts/test-stills.mjs --cam) */
  debugCamera?: { pos: [number, number, number]; target: [number, number, number] };
};

const timeline = timelineRaw as unknown as {
  fps: number;
  totalDurationFrames: number;
  audioSrc: string;
  ambientBedSrc: string;
  blocks: TimelineBlock[];
  sfxEvents: { id: string; file: string; volume: number; startMs: number; startFrame: number }[];
  captions: Caption[];
};

export const STORY_FPS = timeline.fps;
export const STORY_DURATION_FRAMES = Math.max(30, timeline.totalDurationFrames);

const WARM_SCENES = new Set<string>([
  "adegan_01_pulang_lari",
  "adegan_02_pelukan_eskrim",
  "adegan_03_capek_nak",
  "adegan_05_gatot_ajak",
  "adegan_21_rumah_masa_depan",
]);
const COOL_SCENES = new Set<string>([
  "adegan_07_gang_rumah",
  "adegan_08_pintu_berat",
  "adegan_09_jeda_pintu",
  "adegan_10_menyelinap",
  "adegan_11_makan_sendiri",
  "adegan_12_tangga_malam",
  "adegan_16_sari_pagar",
  "adegan_17_sapa_sari",
  "adegan_18_jeda_sari_ambatu",
]);

function shadowCenterForScene(sceneId: string): [number, number, number] {
  if (sceneId === "adegan_13_rusdi_ditegur" || sceneId === "adegan_14_pucat_kelas" || sceneId === "adegan_15_ingin_menangis") {
    return [0, 0, -58];
  }
  if (sceneId === "adegan_01_pulang_lari") return [0, 0, -37];
  if (
    sceneId === "adegan_07_gang_rumah" ||
    sceneId === "adegan_08_pintu_berat" ||
    sceneId === "adegan_09_jeda_pintu" ||
    sceneId === "adegan_10_menyelinap" ||
    sceneId === "adegan_11_makan_sendiri" ||
    sceneId === "adegan_12_tangga_malam"
  ) {
    return [13, 0, -3];
  }
  if (sceneId === "adegan_21_rumah_masa_depan") return [11, 0, 13];
  return [0, 0, -18];
}

function lightingForScene(sceneId: string): { elev: number; azim: number; filter?: string } {
  if (sceneId === "adegan_12_tangga_malam") {
    return { elev: 8, azim: 265, filter: "brightness(1.02) contrast(1.05) saturate(0.9)" };
  }
  if (sceneId === "adegan_10_menyelinap" || sceneId === "adegan_11_makan_sendiri") {
    return { elev: 6, azim: 258, filter: "brightness(0.92) contrast(1.06) saturate(0.9)" };
  }
  if (sceneId === "adegan_13_rusdi_ditegur" || sceneId === "adegan_14_pucat_kelas" || sceneId === "adegan_15_ingin_menangis") {
    return { elev: 34, azim: 222, filter: "saturate(0.94)" };
  }
  if (WARM_SCENES.has(sceneId)) {
    return { elev: 18, azim: 235, filter: "saturate(1.08) contrast(1.03)" };
  }
  if (COOL_SCENES.has(sceneId)) {
    return { elev: 9, azim: 256, filter: "saturate(0.84) brightness(0.92) contrast(1.04)" };
  }
  return { elev: 16, azim: 238, filter: "saturate(1.02)" };
}

function moodForScene(sceneId: string, elev: number): LightingMode {
  if (
    sceneId === "adegan_10_menyelinap" ||
    sceneId === "adegan_11_makan_sendiri" ||
    sceneId === "adegan_12_tangga_malam"
  ) {
    return "night";
  }
  return elev <= 22 ? "afternoon" : "morning";
}

export const Rongawi: React.FC<Props> = ({
  pathtraceSamples,
  pathtraceScale,
  bounces,
  cinematic = true,
  bloomStrength = 0.34,
  dofStrength = 0.45,
  debugCamera,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const focusDistRef = useRef(5.0);
  const blocks = timeline.blocks;
  const activeBlock =
    blocks.find((b) => frame >= b.startFrame && frame < b.slotEndFrame) ??
    (frame < (blocks[0]?.startFrame ?? 0) ? blocks[0] : blocks[blocks.length - 1]);
  const words = useMemo(
    () => (activeBlock ? wordsForBlock(timeline.captions, activeBlock.startMs, activeBlock.endMs) : []),
    [activeBlock],
  );
  if (!activeBlock) return <AbsoluteFill style={{ backgroundColor: "#0a0b0d" }} />;

  const { elev, azim, filter } = lightingForScene(activeBlock.sceneId);
  const shadowCenter = shadowCenterForScene(activeBlock.sceneId);
  const lightingMode = moodForScene(activeBlock.sceneId, elev);
  const useCinematic = cinematic && pathtraceSamples <= 0;
  const outroFade = interpolate(frame, [STORY_DURATION_FRAMES - 66, STORY_DURATION_FRAMES - 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cardTextOpacity = interpolate(
    frame,
    [STORY_DURATION_FRAMES - 34, STORY_DURATION_FRAMES - 20, STORY_DURATION_FRAMES - 8, STORY_DURATION_FRAMES],
    [0, 1, 1, 0.9],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0b0d" }}>
      <Audio src={staticFile(timeline.audioSrc)} />
      {timeline.sfxEvents.map((ev) => (
        <Sequence key={ev.id} from={ev.startFrame} layout="none">
          <Audio src={staticFile(ev.file)} volume={ev.volume} />
        </Sequence>
      ))}

      <AbsoluteFill style={{ filter }}>
        <ThreeCanvas
          width={width}
          height={height}
          shadows
          gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        >
          <SkyAndPathTracer sunElevationDeg={elev} sunAzimuthDeg={azim} shadowCenter={shadowCenter} pathtraceSamples={pathtraceSamples} pathtraceScale={pathtraceScale} bounces={bounces} />
          {useCinematic && (
            <CinematicSunDisc lighting={{ sunElev: elev, sunAzim: azim }} lightingMode={lightingMode} />
          )}
          <Director block={activeBlock} fps={fps} words={words} debugCamera={debugCamera} focusDistRef={focusDistRef} />
          {useCinematic && (
            <CinematicPostProcessing
              bloomStrength={bloomStrength}
              dofStrength={dofStrength}
              autoFocus
              manualFocus={5.0}
              focusDistRef={focusDistRef}
            />
          )}
        </ThreeCanvas>
      </AbsoluteFill>

      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%)" }} />
      <SubtitleOverlay captions={timeline.captions} breakAtMs={timeline.blocks.map((b) => b.startMs)} />
      {outroFade > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundColor: "#07080b",
            opacity: outroFade,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              opacity: cardTextOpacity,
              color: "#f5efe6",
              fontFamily: "Montserrat, Arial, sans-serif",
              fontSize: 44,
              fontWeight: 600,
              letterSpacing: "0.02em",
              textAlign: "center",
              padding: "0 80px",
            }}
          >
            Kamu tidak sendirian.
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
