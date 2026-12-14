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

/** Scenes drawn in grey (flashbacks) or with a pulsing red vignette (alarms). Fill in per story. */
const FLASHBACK_SCENES = new Set<string>([]);
const ALARM_SCENES = new Set<string>([]);

export const __PASCAL__: React.FC<Props> = ({ pathtraceSamples, pathtraceScale, bounces, debugCamera }) => {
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

  const alarmPulse = ALARM_SCENES.has(activeBlock.sceneId) ? 0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 6) : 0;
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

      <AbsoluteFill style={{ filter: FLASHBACK_SCENES.has(activeBlock.sceneId) ? "grayscale(0.88) contrast(1.08)" : undefined }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}>
          <SkyAndPathTracer sunElevationDeg={28} sunAzimuthDeg={242} pathtraceSamples={pathtraceSamples} pathtraceScale={pathtraceScale} bounces={bounces} />
          <Director block={activeBlock} fps={fps} words={words} debugCamera={debugCamera} />
        </ThreeCanvas>
      </AbsoluteFill>

      {alarmPulse > 0 && (
        <AbsoluteFill style={{ pointerEvents: "none", opacity: alarmPulse * 0.28, background: "radial-gradient(ellipse at center, rgba(220,20,20,0) 45%, rgba(220,20,20,0.85) 100%)" }} />
      )}
      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%)" }} />
      <SubtitleOverlay captions={timeline.captions} />
      {outroFade > 0 && <AbsoluteFill style={{ pointerEvents: "none", backgroundColor: "#050506", opacity: outroFade }} />}
    </AbsoluteFill>
  );
};
