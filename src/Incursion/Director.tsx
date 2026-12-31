import React from "react";
import { CameraRig } from "../engine/camera/CameraRig";
import {
  BlockyCharacter,
  CharacterExpression,
  CharacterPose,
} from "../engine/models/BlockyCharacter";
import {
  clamp01,
  gait,
  jolt,
  lerp,
  lerp3,
  pulse,
  ramp,
  smooth,
  V3,
} from "../engine/choreography/motion";
import { RongawiCity } from "../world/RongawiCity";
import {
  IncursionDebris,
  IncursionLightning,
  IncursionPlanet,
  IncursionRift,
  InvertedMirrorCity,
  MultiversePortal,
} from "./IncursionEffects";
import {
  INTRO_OFFSET_SEC,
  VIDEO_BLACK_START_SEC,
} from "./incursionData";

type DirectorProps = {
  tSec: number;
  incursionLevel: number;
  lightningBurst: number;
  debugCamera?: { pos: V3; target: V3 };
  focusDistRef?: React.MutableRefObject<number>;
};

type CamShot = {
  start: number;
  end: number;
  p0: V3;
  p1: V3;
  t0: V3;
  t1: V3;
  focalMm?: number;
};

const clip = (s: number) => INTRO_OFFSET_SEC + s;

// Bundaran Rongawi asphalt top is y = 0.02 (facing north -Z toward Tugu, Skyline, Mirror City, Rift)
const GROUND_Y = 0.02;

/**
 * Multi-shot camera timeline strictly synced to the opening VO + user's transcript timestamps.
 * Camera always stays south of the actors (+Z) looking north (-Z) so faces, glasses, beard,
 * Tugu Rongawi, the upside-down Mirror City, and the red-purple Rift frame together cleanly.
 */
const SHOTS: CamShot[] = [
  // 00:00.00 - 00:03.75: Opening wide establishing shot (Reja, Anton & Shirtless Anton Variant in Portal)
  {
    start: 0.0,
    end: 3.75,
    p0: [0.35, 1.85, 59.4],
    p1: [0.15, 1.65, 57.9],
    t0: [0.22, 1.48, 52.8],
    t1: [0.35, 2.05, 52.2],
    focalMm: 22,
  },
  // 00:03.75 - 00:05.80: Dramatic low-angle tilt up on "maka terjadi incursion" (Rift & Mirror City reveal!)
  {
    start: 3.75,
    end: INTRO_OFFSET_SEC,
    p0: [0.25, 1.05, 58.6],
    p1: [0.0, 0.92, 58.9],
    t0: [0.1, 2.6, 51.0],
    t1: [0.0, 6.2, 42.0],
    focalMm: 20,
  },
  // Clip 00:00.00 - 00:02.03: "Apa sih kamu?" — Reja confronts Anton (medium two-shot)
  {
    start: INTRO_OFFSET_SEC,
    end: clip(2.03),
    p0: [-0.1, 1.42, 57.5],
    p1: [-0.25, 1.38, 57.05],
    t0: [-0.08, 1.28, 53.75],
    t1: [0.05, 1.26, 53.75],
    focalMm: 22,
  },
  // Clip 00:02.03 - 00:03.03: "Apa, sih?" — Reverse close-medium on Anton raising palms defensively
  {
    start: clip(2.03),
    end: clip(3.03),
    p0: [-0.45, 1.34, 55.95],
    p1: [-0.3, 1.32, 55.7],
    t0: [0.68, 1.28, 53.65],
    t1: [0.68, 1.28, 53.65],
    focalMm: 24,
  },
  // Clip 00:03.03 - 00:04.30: "Kamu main sama..." — Reja points behind Anton toward the portal
  {
    start: clip(3.03),
    end: clip(4.3),
    p0: [1.35, 1.5, 57.2],
    p1: [1.12, 1.45, 56.85],
    t0: [-0.45, 1.32, 53.7],
    t1: [-0.25, 1.36, 53.65],
    focalMm: 22,
  },
  // Clip 00:04.30 - 00:06.50: "Aku dari universe sebelah?" — Medium revealing Anton + Shirtless Variant behind him!
  {
    start: clip(4.3),
    end: clip(6.5),
    p0: [-0.35, 1.46, 56.8],
    p1: [-0.15, 1.42, 57.35],
    t0: [1.05, 1.36, 52.7],
    t1: [1.22, 1.42, 52.2],
    focalMm: 22,
  },
  // Clip 00:06.50 - 00:07.83: "Antek-antek asing!" — Low dramatic close-up on Reja with crimson sky lightning
  {
    start: clip(6.5),
    end: clip(7.83),
    p0: [0.18, 1.12, 55.6],
    p1: [0.05, 1.08, 55.32],
    t0: [-0.72, 1.42, 53.65],
    t1: [-0.72, 1.44, 53.65],
    focalMm: 24,
  },
  // Clip 00:07.83 - 00:08.90: "Kamu gak usah main sama..." — Tight confrontational two-shot
  {
    start: clip(7.83),
    end: clip(8.9),
    p0: [-0.08, 1.38, 56.45],
    p1: [0.06, 1.36, 56.1],
    t0: [0.0, 1.3, 53.7],
    t1: [0.08, 1.28, 53.7],
    focalMm: 23,
  },
  // Clip 00:08.90 - 00:10.20: "Anton di universe lain, lah!" — Wide revealing Reja pointing right at shirtless Variant!
  {
    start: clip(8.9),
    end: clip(10.2),
    p0: [-0.65, 1.65, 58.1],
    p1: [-0.45, 1.68, 58.45],
    t0: [0.55, 1.48, 52.5],
    t1: [0.75, 1.56, 52.2],
    focalMm: 21,
  },
  // Clip 00:10.20 - 00:11.73: Tense pause before "Udah!!!" — Low ominous wide showing Mirror City dropping closer
  {
    start: clip(10.2),
    end: clip(11.73),
    p0: [0.0, 1.18, 59.1],
    p1: [0.05, 1.12, 58.6],
    t0: [0.02, 2.25, 51.0],
    t1: [0.02, 2.55, 50.2],
    focalMm: 20,
  },
  // Clip 00:11.73 - 00:12.30: "Udah!!!" — Snap push-in on Anton shouting and shoving back
  {
    start: clip(11.73),
    end: clip(12.3),
    p0: [-0.25, 1.35, 56.2],
    p1: [-0.08, 1.32, 55.55],
    t0: [0.45, 1.3, 53.7],
    t1: [0.42, 1.3, 53.7],
    focalMm: 24,
  },
  // Clip 00:12.30 - 00:13.10: "Apa, sih?" — Tight bewildered shot on Reja
  {
    start: clip(12.3),
    end: clip(13.1),
    p0: [0.55, 1.42, 55.85],
    p1: [0.42, 1.4, 55.65],
    t0: [-0.72, 1.38, 53.7],
    t1: [-0.72, 1.38, 53.7],
    focalMm: 24,
  },
  // Clip 00:13.10 - 00:16.00: Incursion climax — sweeping low crane pullback looking up at collapsing twin city & Earth!
  {
    start: clip(13.1),
    end: VIDEO_BLACK_START_SEC + 0.2,
    p0: [0.0, 1.25, 57.6],
    p1: [0.0, 1.05, 61.2],
    t0: [0.0, 1.95, 51.5],
    t1: [0.0, 7.6, 36.0],
    focalMm: 19,
  },
];

/** Calculates talk intensity (0..1) when a speaker is actively delivering a line. */
function talkWindow(tSec: number, a: number, b: number): number {
  if (tSec < a || tSec > b) return 0;
  return 0.85;
}

export const IncursionDirector: React.FC<DirectorProps> = ({
  tSec,
  incursionLevel,
  lightningBurst,
  debugCamera,
  focusDistRef,
}) => {
  // Active shot interpolation
  const shot = SHOTS.find((s) => tSec >= s.start && tSec < s.end) ?? SHOTS[SHOTS.length - 1];
  const u = smooth((tSec - shot.start) / Math.max(0.001, shot.end - shot.start));
  const rawPos = lerp3(shot.p0, shot.p1, u);
  const rawTarget = lerp3(shot.t0, shot.t1, u);

  // Subtle hand-held drift + dramatic impact shakes on key thunder/shove beats
  const shakeAmp =
    pulse(tSec, 4.48, 0.05, 0.72) * 0.24 +
    pulse(tSec, clip(0.27), 0.04, 0.32) * 0.1 +
    pulse(tSec, clip(6.5), 0.04, 0.45) * 0.2 +
    pulse(tSec, clip(9.0), 0.04, 0.4) * 0.14 +
    pulse(tSec, clip(11.73), 0.04, 0.48) * 0.24 +
    ramp(tSec, clip(13.4), clip(16.0)) * 0.14;

  const camPos: V3 = debugCamera
    ? debugCamera.pos
    : [
        rawPos[0] + Math.sin(tSec * 1.15) * 0.03 + Math.sin(tSec * 47.0) * shakeAmp,
        rawPos[1] + Math.cos(tSec * 0.9) * 0.02 + Math.cos(tSec * 53.0) * shakeAmp * 0.7,
        rawPos[2],
      ];
  const camTarget: V3 = debugCamera ? debugCamera.target : rawTarget;

  if (focusDistRef) {
    const dx = camTarget[0] - camPos[0];
    const dy = camTarget[1] - camPos[1];
    const dz = camTarget[2] - camPos[2];
    focusDistRef.current = Math.max(1.2, Math.min(18, Math.hypot(dx, dy, dz)));
  }

  // --- Character choreography & acting ---
  // Reja (left, beard & mustache, glasses, curly hair, dark charcoal tee)
  const rejaEnter = ramp(tSec, INTRO_OFFSET_SEC, clip(0.55));
  const rejaXBase = tSec < INTRO_OFFSET_SEC ? -0.92 : lerp(-1.55, -0.78, rejaEnter);
  const rejaPush =
    pulse(tSec, clip(0.35), 0.1, 0.45) * 0.18 +
    pulse(tSec, clip(6.5), 0.1, 0.5) * 0.24 +
    pulse(tSec, clip(8.1), 0.1, 0.45) * 0.16;
  const rejaRecoil = pulse(tSec, clip(11.8), 0.08, 0.55) * 0.24;
  const rejaX = rejaXBase + rejaPush - rejaRecoil;
  const rejaZ = 53.75;

  const lookUpAmt = ramp(tSec, clip(13.15), clip(14.8));
  const introLookUp = ramp(tSec, 4.2, 5.1) * (1 - ramp(tSec, INTRO_OFFSET_SEC, clip(0.2)));
  const totalLookUp = Math.max(lookUpAmt, introLookUp);

  const rejaTalk =
    talkWindow(tSec, clip(3.03), clip(4.3)) +
    talkWindow(tSec, clip(6.5), clip(7.65)) +
    talkWindow(tSec, clip(7.83), clip(8.9)) +
    talkWindow(tSec, clip(8.9), clip(10.2)) +
    talkWindow(tSec, clip(12.3), clip(13.1));

  let rejaExpr: CharacterExpression = "suspicious";
  if (tSec < INTRO_OFFSET_SEC) rejaExpr = introLookUp > 0.35 ? "shocked" : "suspicious";
  else if (tSec >= clip(6.5) && tSec < clip(10.3)) rejaExpr = "panicked";
  else if (tSec >= clip(11.73) && tSec < clip(13.1)) rejaExpr = "shocked";
  else if (tSec >= clip(13.1)) rejaExpr = "panicked";

  // Reja's pointing / angry confrontational arm gestures
  const rejaPointAtAnton =
    (tSec >= clip(0.1) && tSec < clip(1.4)) ||
    (tSec >= clip(6.4) && tSec < clip(10.3))
      ? 1
      : 0;
  const rejaPointAtPortal = tSec >= clip(3.0) && tSec < clip(4.3) ? 1 : tSec >= clip(8.85) && tSec < clip(10.25) ? 1 : 0;

  const rejaArmR: [number, number, number] =
    rejaPointAtPortal > 0.5
      ? [-1.42, -0.35, -0.18]
      : rejaPointAtAnton > 0.5
        ? [-1.35 + Math.sin(tSec * 12) * 0.14, -0.2, -0.1]
        : tSec >= clip(11.73) && tSec < clip(13.1)
          ? [-0.85, -0.2, -0.45]
          : [0, 0, 0];

  const rejaWalk = tSec >= INTRO_OFFSET_SEC && tSec < clip(0.55) ? gait(1.8, 0.75) : { walk: 0, walkSpeed: 1 };

  // Anton (right, light shaved stubble, glasses, curly hair, dark plum-black tee)
  const antonFlinch =
    jolt(tSec, clip(0.32), 0.16) +
    jolt(tSec, clip(6.55), 0.14) +
    jolt(tSec, clip(8.95), 0.14);
  const antonX = 0.72 + antonFlinch * 0.55;
  const antonZ = 53.72;
  const antonTalk =
    talkWindow(tSec, clip(0.27), clip(1.13)) +
    talkWindow(tSec, clip(2.03), clip(3.03)) +
    talkWindow(tSec, clip(4.3), clip(6.5)) +
    talkWindow(tSec, clip(11.73), clip(12.3));

  const antonStandingUp = ramp(tSec, clip(11.65), clip(11.88));
  const antonPose: CharacterPose = "standing";

  let antonExpr: CharacterExpression = "neutral";
  if (tSec < 3.8) antonExpr = "smiling";
  else if (tSec < INTRO_OFFSET_SEC) antonExpr = "shocked";
  else if (tSec >= clip(0.27) && tSec < clip(6.5)) antonExpr = "shocked";
  else if (tSec >= clip(6.5) && tSec < clip(11.7)) antonExpr = "panicked";
  else if (tSec >= clip(11.7) && tSec < clip(12.4)) antonExpr = "panicked";
  else antonExpr = "shocked";

  const antonDefensive =
    (tSec >= clip(1.9) && tSec < clip(3.1)) || (tSec >= clip(6.5) && tSec < clip(10.3));
  const antonShove = pulse(tSec, clip(11.73), 0.08, 0.5);
  const antonPointSelf = tSec >= clip(4.3) && tSec < clip(6.5) ? 1 : 0;

  const antonArmL: [number, number, number] =
    antonShove > 0.1
      ? [-1.58 * antonShove, 0.25, 0.18]
      : antonDefensive
        ? [-1.25, 0.28, 0.35]
        : antonPointSelf > 0.5
          ? [-1.18, 0.72, 0.2]
          : [0, 0, 0];
  const antonArmR: [number, number, number] =
    antonShove > 0.1
      ? [-1.58 * antonShove, -0.25, -0.18]
      : antonDefensive
        ? [-1.25, -0.28, -0.35]
        : antonPointSelf > 0.5
          ? [-1.12, -0.68, -0.22]
          : [0, 0, 0];

  // Turn head toward portal when asking "Aku dari universe sebelah?"
  const antonGlancePortal =
    ramp(tSec, clip(4.8), clip(5.4)) * (1 - ramp(tSec, clip(6.4), clip(6.7)));

  // Alternate-universe SHIRTLESS Anton Variant stepping out of the glowing multiverse portal!
  const portalOpen =
    tSec < clip(10.5)
      ? clamp01(ramp(tSec, 0.3, 1.3))
      : clamp01(1 - ramp(tSec, clip(10.5), clip(12.2))) + ramp(tSec, clip(13.2), clip(14.5)) * 0.7;
  const variantPos: V3 = [2.05, GROUND_Y, 51.85];
  const variantWave = Math.sin(tSec * 7.5) * 0.38;

  // Rotation angles keep BOTH characters 3/4 facing the south camera (+Z) so faces are never hidden!
  const rejaRotY = tSec >= clip(13.2) ? 0.35 : 0.72;
  const antonRotY = tSec >= clip(13.2) ? -0.35 : -0.78 + antonStandingUp * 0.08;

  return (
    <>
      <CameraRig position={camPos} target={camTarget} focalLengthMm={shot.focalMm ?? 22} far={420} />

      {/* Full persistent Kota Rongawi backdrop in apocalyptic dusk/night mode */}
      <RongawiCity tSec={tSec} traffic={false} ambatuNightMode duskMode={false} sariGlow={0.85} />

      {/* Red-Purple Avengers-style Incursion Sky Threats */}
      <IncursionPlanet tSec={tSec} incursionLevel={incursionLevel} />
      <IncursionRift tSec={tSec} incursionLevel={incursionLevel} position={[0, 56, -86]} />
      <InvertedMirrorCity tSec={tSec} incursionLevel={incursionLevel} />
      <IncursionLightning tSec={tSec} burst={lightningBurst} />
      <IncursionDebris tSec={tSec} incursionLevel={incursionLevel} center={[0, 0, 50]} count={96} />

      {/* Multiverse Portal + Shirtless Anton Variant behind Anton */}
      <MultiversePortal position={[2.08, 1.35, 51.35]} rotationY={-0.32} tSec={tSec} open={portalOpen} />
      {portalOpen > 0.15 && (
        <BlockyCharacter
          character="anton"
          shirtless
          position={variantPos}
          rotationY={-0.42}
          expression="smiling"
          headYaw={0.18}
          headPitch={-totalLookUp * 0.38}
          scale={clamp01(portalOpen * 1.15)}
          anim={{
            t: tSec,
            seed: 99,
            armR: [-2.45 + variantWave * 0.4, 0, -0.32 - variantWave * 0.35],
            armL: [-0.25, 0, 0.25],
          }}
        />
      )}

      {/* REJA — curly hair, glasses, thick mustache & beard */}
      <BlockyCharacter
        character="reja"
        position={[rejaX, GROUND_Y, rejaZ]}
        rotationY={rejaRotY}
        pose="standing"
        expression={rejaExpr}
        headPitch={-totalLookUp * 0.62}
        headYaw={rejaPointAtPortal > 0.5 ? 0.15 : 0.08}
        anim={{
          t: tSec,
          seed: 12,
          talk: rejaTalk,
          lean: rejaPush * 0.45 - rejaRecoil * 0.35 + (rejaTalk > 0 ? 0.08 : 0) - totalLookUp * 0.18,
          shake: tSec >= clip(6.5) && tSec < clip(10.2) ? 0.18 : 0,
          armR: rejaArmR,
          armL: rejaPointAtAnton > 0.5 ? [-0.65, 0.2, 0.22] : [0, 0, 0],
          walk: rejaWalk.walk,
          walkSpeed: rejaWalk.walkSpeed,
        }}
      />

      {/* ANTON — curly hair, glasses, freshly shaved light stubble */}
      <BlockyCharacter
        character="anton"
        position={[antonX, GROUND_Y, antonZ]}
        rotationY={antonRotY}
        pose={antonPose}
        expression={antonExpr}
        headPitch={-totalLookUp * 0.66}
        headYaw={antonGlancePortal * -0.95}
        anim={{
          t: tSec,
          seed: 37,
          talk: antonTalk,
          lean: -antonFlinch * 0.5 + antonShove * 0.26 - totalLookUp * 0.2,
          shake: tSec >= clip(13.2) ? 0.24 : antonFlinch > 0.02 ? 0.28 : 0,
          armL: antonArmL,
          armR: antonArmR,
        }}
      />
    </>
  );
};
