import React, { useMemo } from "react";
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
import { Director, TimelineBlock } from "./Director";
import timelineRaw from "./timelineData.generated.json";

type Props = {
  /** 0 = clean rasterised render (recommended), >0 = noisy Monte-Carlo path tracing */
  pathtraceSamples: number;
  pathtraceScale: number;
  bounces: number;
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

function lightingForScene(sceneId: string): { elev: number; azim: number; filter?: string } {
  if (sceneId === "adegan_12_tangga_malam") {
    return { elev: 4, azim: 265, filter: "saturate(0.76) brightness(0.88) contrast(1.06)" };
  }
  if (sceneId === "adegan_13_rusdi_ditegur" || sceneId === "adegan_14_pucat_kelas" || sceneId === "adegan_15_ingin_menangis") {
    return { elev: 34, azim: 222, filter: "saturate(0.92)" };
  }
  if (WARM_SCENES.has(sceneId)) {
    return { elev: 17, azim: 235, filter: "saturate(1.08) contrast(1.03)" };
  }
  if (COOL_SCENES.has(sceneId)) {
    return { elev: 9, azim: 256, filter: "saturate(0.8) brightness(0.93) contrast(1.04)" };
  }
  return { elev: 16, azim: 238, filter: "saturate(1.02)" };
}

export const Rongawi: React.FC<Props> = ({ pathtraceSamples, pathtraceScale, bounces, debugCamera }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const blocks = timeline.blocks;
  const activeBlock =
    blocks.find((b) => frame >= b.startFrame && frame < b.slotEndFrame) ?? blocks[blocks.length - 1];
  const words = useMemo(
    () => (activeBlock ? wordsForBlock(timeline.captions, activeBlock.startMs, activeBlock.endMs) : []),
    [activeBlock],
  );
  if (!activeBlock) return <AbsoluteFill style={{ backgroundColor: "#0a0b0d" }} />;

  const { elev, azim, filter } = lightingForScene(activeBlock.sceneId);
  const outroFade = interpolate(frame, [STORY_DURATION_FRAMES - 24, STORY_DURATION_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0b0d" }}>
      <Audio src={staticFile(timeline.audioSrc)} />
      {timeline.sfxEvents.map((ev) => (
        <Sequence key={ev.id} from={ev.startFrame} layout="none">
          <Audio src={staticFile(ev.file)} volume={ev.volume} />
        </Sequence>
      ))}

      <AbsoluteFill style={{ filter }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}>
          <SkyAndPathTracer sunElevationDeg={elev} sunAzimuthDeg={azim} pathtraceSamples={pathtraceSamples} pathtraceScale={pathtraceScale} bounces={bounces} />
          <Director block={activeBlock} fps={fps} words={words} debugCamera={debugCamera} />
        </ThreeCanvas>
      </AbsoluteFill>

      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%)" }} />
      <SubtitleOverlay captions={timeline.captions} />
      {outroFade > 0 && <AbsoluteFill style={{ pointerEvents: "none", backgroundColor: "#050506", opacity: outroFade }} />}
    </AbsoluteFill>
  );
};
