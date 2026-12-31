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
import { SubtitleOverlay } from "../engine/components/SubtitleOverlay";
import { pulse, ramp } from "../engine/choreography/motion";
import { CinematicPostProcessing } from "../Rongawi/explorer/CinematicEffects";
import { IncursionSky } from "./IncursionEffects";
import { IncursionDirector } from "./Director";
import {
  buildIncursionCaptions,
  INCURSION_DURATION_FRAMES,
  INCURSION_FPS,
  INCURSION_SFX_EVENTS,
  INTRO_OFFSET_SEC,
  VIDEO_BLACK_START_SEC,
  VIDEO_END_CARD_START_SEC,
} from "./incursionData";

type Props = {
  pathtraceSamples?: number;
  cinematic?: boolean;
  bloomStrength?: number;
  dofStrength?: number;
  debugCamera?: { pos: [number, number, number]; target: [number, number, number] };
};

export const STORY_FPS = INCURSION_FPS;
export const STORY_DURATION_FRAMES = INCURSION_DURATION_FRAMES;

export const Incursion: React.FC<Props> = ({
  pathtraceSamples = 0,
  cinematic = true,
  bloomStrength = 0.3,
  dofStrength = 0.12,
  debugCamera,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const tSec = frame / fps;
  const focusDistRef = useRef(4.8);

  const { captions, breakAtMs } = useMemo(() => buildIncursionCaptions(), []);

  const clip = (s: number) => INTRO_OFFSET_SEC + s;

  // Escalates smoothly from tense opening purple -> peak crimson-magenta collision at clip 13.1-16.0s
  const incursionLevel = Math.min(
    1,
    0.26 +
      ramp(tSec, 4.1, 5.5) * 0.28 +
      ramp(tSec, clip(6.4), clip(10.2)) * 0.22 +
      ramp(tSec, clip(12.5), clip(15.95)) * 0.24,
  );

  // Sharp lightning/thunder flashes synced to dramatic beats (4.48s = word "incursion")
  const lightningBurst = Math.min(
    1,
    pulse(tSec, 4.48, 0.04, 0.62) * 0.95 +
      pulse(tSec, clip(6.5), 0.03, 0.42) * 0.9 +
      pulse(tSec, clip(9.0), 0.04, 0.36) * 0.72 +
      pulse(tSec, clip(11.73), 0.03, 0.45) * 0.95 +
      ramp(tSec, clip(13.6), clip(15.95)) * (0.38 + 0.35 * Math.max(0, Math.sin(tSec * 22))),
  );

  const isBlack = tSec >= VIDEO_BLACK_START_SEC;
  const endCardOpacity = interpolate(
    tSec,
    [VIDEO_END_CARD_START_SEC, VIDEO_END_CARD_START_SEC + 0.35],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // Keep subtitles below the centered end card during the black-screen final line
  const subtitlePaddingBottom = isBlack ? 210 : 410;
  const useCinematic = cinematic && pathtraceSamples <= 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#050208" }}>
      {/* Opening narrator VO ("Di Rongawi, kalau kalian main ke universe lain, maka terjadi incursion.") */}
      <Sequence layout="none">
        <Audio src={staticFile("audio/incursion/01_intro_vo.mp3")} volume={1.0} />
      </Sequence>

      {/* User's clip audio ("Apa sih kamu - potongan.mp4") starting right after the opening VO */}
      <Sequence from={Math.round(INTRO_OFFSET_SEC * fps)} layout="none">
        <Audio src={staticFile("audio/incursion/apa_sih_kamu.mp3")} volume={1.0} />
      </Sequence>

      {/* Ominous crimson-purple multiverse ambient bed */}
      <Sequence layout="none">
        <Audio src={staticFile("audio/incursion/sfx/incursion_drone.wav")} volume={0.34} />
      </Sequence>

      {/* Impact thunder & reality-crack SFX */}
      {INCURSION_SFX_EVENTS.map((ev) => (
        <Sequence key={ev.id} from={ev.startFrame} layout="none">
          <Audio src={staticFile(ev.file)} volume={ev.volume} />
        </Sequence>
      ))}

      {!isBlack && (
        <AbsoluteFill
          style={{
            filter: `contrast(${(1.04 + incursionLevel * 0.04).toFixed(2)}) saturate(${(1.04 + incursionLevel * 0.06).toFixed(2)})`,
          }}
        >
          <ThreeCanvas
            width={width}
            height={height}
            shadows
            gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
          >
            <IncursionSky
              shadowCenter={[0, 0, 52]}
              incursionLevel={incursionLevel}
              flash={lightningBurst * 0.65}
            />
            <IncursionDirector
              tSec={tSec}
              incursionLevel={incursionLevel}
              lightningBurst={lightningBurst}
              debugCamera={debugCamera}
              focusDistRef={focusDistRef}
            />
            {useCinematic && (
              <CinematicPostProcessing
                bloomStrength={bloomStrength + lightningBurst * 0.16}
                dofStrength={dofStrength}
                autoFocus
                manualFocus={4.8}
                focusDistRef={focusDistRef}
              />
            )}
          </ThreeCanvas>
        </AbsoluteFill>
      )}

      {/* Warm golden-hour cinematic edge vignette */}
      {!isBlack && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background:
              "radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(36,18,12,0.34) 100%)",
          }}
        />
      )}

      {/* Crisp black screen overlay starting at clip 00:16.000 */}
      {isBlack && (
        <AbsoluteFill style={{ backgroundColor: "#000000" }} />
      )}

      {/* Closing title card starting at clip 00:16.500 */}
      {endCardOpacity > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 72px",
          }}
        >
          <div
            style={{
              opacity: endCardOpacity,
              color: "#f8f4f9",
              fontFamily: "Montserrat, Arial, sans-serif",
              fontWeight: 800,
              fontSize: 66,
              lineHeight: 1.22,
              letterSpacing: "0.02em",
              textAlign: "center",
              textShadow: "0 0 36px rgba(255,168,76,0.42)",
            }}
          >
            <div>Reza &amp; Ladesh</div>
            <div>will return</div>
            <div>in Battleworld</div>
          </div>
        </AbsoluteFill>
      )}

      {/* Spoken Indonesian captions */}
      <SubtitleOverlay
        captions={captions}
        breakAtMs={breakAtMs}
        paddingBottom={subtitlePaddingBottom}
      />
    </AbsoluteFill>
  );
};
