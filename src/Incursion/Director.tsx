import React from "react";
import { CameraRig } from "../engine/camera/CameraRig";
import {
  BlockyCharacter,
  CharacterExpression,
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
  InvertedRongawiWorld,
  MultiversePortal,
  VastHorizonWorld,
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

// Bundaran Rongawi asphalt top is y = 0.02 (facing north -Z toward Tugu, Masjid, Main Street & Skyline)
const GROUND_Y = 0.02;

/**
 * Dialogue shots synced strictly to user's transcript timestamps (after the 5.8s Main Street speed-run intro).
 * Every shot keeps both faces visible in crisp 3/4 angles, avoids Anton blocking the portal halo,
 * avoids back-of-head blocking, and hides the blank Ruko Timur side wall behind Masjid Al-Ikhlas & Main Street.
 */
const DIALOGUE_SHOTS: CamShot[] = [
  // Clip 00:00.00 - 00:02.03: "Apa sih kamu?" — Clean two-shot with Reja hip-thrusting + Variant in portal right
  {
    start: INTRO_OFFSET_SEC,
    end: clip(2.03),
    p0: [-0.2, 1.38, 57.95],
    p1: [-0.35, 1.34, 57.45],
    t0: [0.05, 1.24, 53.55],
    t1: [0.1, 1.22, 53.55],
    focalMm: 21,
  },
  // Clip 00:02.03 - 00:03.03: "Apa, sih?" — Front-3/4 close-medium on Anton/Ladesh (clear of portal ring!)
  {
    start: clip(2.03),
    end: clip(3.03),
    p0: [-0.4, 1.32, 56.25],
    p1: [-0.28, 1.3, 55.95],
    t0: [0.68, 1.26, 53.78],
    t1: [0.68, 1.26, 53.78],
    focalMm: 24,
  },
  // Clip 00:03.03 - 00:04.30: "Kamu main sama..." — Reja pointing & hip-thrusting toward Anton & Variant
  {
    start: clip(3.03),
    end: clip(4.3),
    p0: [0.95, 1.38, 57.2],
    p1: [0.75, 1.34, 56.85],
    t0: [-0.65, 1.28, 53.75],
    t1: [-0.55, 1.26, 53.75],
    focalMm: 22,
  },
  // Clip 00:04.30 - 00:06.50: "Aku dari universe sebelah?" — Medium revealing Anton + shirtless Variant beside him
  {
    start: clip(4.3),
    end: clip(6.5),
    p0: [-0.55, 1.44, 57.15],
    p1: [-0.35, 1.42, 57.65],
    t0: [1.18, 1.32, 52.85],
    t1: [1.28, 1.34, 52.6],
    focalMm: 21,
  },
  // Clip 00:06.50 - 00:07.83: "Antek-antek asing!" — Low dramatic close-up on Reja (clear lenses, hip-thrusting!)
  {
    start: clip(6.5),
    end: clip(7.83),
    p0: [0.32, 1.15, 56.05],
    p1: [0.18, 1.12, 55.75],
    t0: [-0.78, 1.34, 53.75],
    t1: [-0.78, 1.36, 53.75],
    focalMm: 23,
  },
  // Clip 00:07.83 - 00:08.90: "Kamu gak usah main sama..." — Tight confrontational two-shot showing Reja's hip thrust!
  {
    start: clip(7.83),
    end: clip(8.9),
    p0: [-0.12, 1.32, 57.25],
    p1: [0.02, 1.3, 56.85],
    t0: [-0.08, 1.15, 53.75],
    t1: [-0.02, 1.16, 53.75],
    focalMm: 22,
  },
  // Clip 00:08.90 - 00:10.20: "Anton di universe lain, lah!" — Wide 3-shot framing Reja, Anton, Variant & inverted city
  {
    start: clip(8.9),
    end: clip(10.2),
    p0: [-0.45, 1.52, 58.6],
    p1: [-0.25, 1.48, 58.95],
    t0: [0.38, 1.6, 52.6],
    t1: [0.48, 2.0, 52.1],
    focalMm: 20,
  },
  // Clip 00:10.20 - 00:11.73: Tense pause before "Udah!!!" — Low ominous wide showing real inverted Rongawi dropping!
  {
    start: clip(10.2),
    end: clip(11.73),
    p0: [-0.1, 1.15, 59.5],
    p1: [0.0, 1.1, 59.1],
    t0: [0.0, 3.6, 49.5],
    t1: [0.0, 4.9, 48.0],
    focalMm: 19,
  },
  // Clip 00:11.73 - 00:12.30: "Udah!!!" — Snap push-in on Anton/Ladesh shouting & shoving
  {
    start: clip(11.73),
    end: clip(12.3),
    p0: [-0.32, 1.34, 56.4],
    p1: [-0.15, 1.3, 55.8],
    t0: [0.58, 1.28, 53.78],
    t1: [0.56, 1.28, 53.78],
    focalMm: 23,
  },
  // Clip 00:12.30 - 00:13.10: "Apa, sih?" — Tight bewildered reaction shot on Reja
  {
    start: clip(12.3),
    end: clip(13.1),
    p0: [0.52, 1.38, 56.1],
    p1: [0.38, 1.36, 55.85],
    t0: [-0.76, 1.3, 53.75],
    t1: [-0.76, 1.3, 53.75],
    focalMm: 23,
  },
  // Clip 00:13.10 - 00:16.00: Incursion climax — sweeping low pullback & tilt UP to both colliding Rongawi worlds!
  {
    start: clip(13.1),
    end: VIDEO_BLACK_START_SEC + 0.2,
    p0: [0.0, 1.22, 57.9],
    p1: [0.0, 1.08, 61.4],
    t0: [0.0, 2.4, 50.5],
    t1: [0.0, 15.2, 43.0],
    focalMm: 18,
  },
];

function talkWindow(tSec: number, a: number, b: number): number {
  return tSec >= a && tSec <= b ? 0.85 : 0;
}

/** Computes the fast-to-slow Main Street tracking camera & upward sky reveal during 0.00 - 5.80s. */
function computeIntroCamera(tSec: number): { pos: V3; target: V3; focalMm: number } {
  const p = clamp01(tSec / INTRO_OFFSET_SEC);
  // Fast acceleration right off frame 0 (~28 m/s), easing smoothly down as we emerge into Bundaran
  const travel = 1 - (1 - p) ** 2.65;
  const z = lerp(-34.0, 31.8, travel);
  const tilt = ramp(tSec, 1.55, 5.25);
  const y = lerp(1.52, 1.16, ramp(tSec, 2.0, 5.2));
  const x = -0.25 + Math.sin(tSec * 2.1) * 0.08 * (1 - tilt);
  const lookZ = z + lerp(28.0, 15.5, tilt);
  const lookY = lerp(11.5, 22.0, tilt);
  return {
    pos: [x, y, z],
    target: [0.0, lookY, lookZ],
    focalMm: 18,
  };
}

export const IncursionDirector: React.FC<DirectorProps> = ({
  tSec,
  incursionLevel,
  lightningBurst,
  debugCamera,
  focusDistRef,
}) => {
  const isIntro = tSec < INTRO_OFFSET_SEC;

  // Tallest skyline spires (nw_tower_main) reach Y = 37.7m (sum = 75.4m for both worlds),
  // so keeping ceilingY at 88m -> 82m -> 78m gives a crisp dramatic gap with ZERO tower interpenetration!
  const ceilingY = lerp(88, 82, ramp(tSec, 0, INTRO_OFFSET_SEC)) - ramp(tSec, clip(8.5), clip(16.0)) * 4;

  let rawPos: V3;
  let rawTarget: V3;
  let focalMm = 21;

  if (isIntro) {
    const introCam = computeIntroCamera(tSec);
    rawPos = introCam.pos;
    rawTarget = introCam.target;
    focalMm = introCam.focalMm;
  } else {
    const shot = DIALOGUE_SHOTS.find((s) => tSec >= s.start && tSec < s.end) ?? DIALOGUE_SHOTS[DIALOGUE_SHOTS.length - 1];
    const u = smooth((tSec - shot.start) / Math.max(0.001, shot.end - shot.start));
    rawPos = lerp3(shot.p0, shot.p1, u);
    rawTarget = lerp3(shot.t0, shot.t1, u);
    focalMm = shot.focalMm ?? 21;
  }

  // Impact shakes synced to thunder cracks & shove beats
  const shakeAmp =
    pulse(tSec, 4.48, 0.05, 0.72) * 0.22 +
    pulse(tSec, clip(0.27), 0.04, 0.3) * 0.08 +
    pulse(tSec, clip(6.5), 0.04, 0.45) * 0.18 +
    pulse(tSec, clip(9.0), 0.04, 0.4) * 0.12 +
    pulse(tSec, clip(11.73), 0.04, 0.46) * 0.22 +
    ramp(tSec, clip(13.4), clip(16.0)) * 0.12;

  const camPos: V3 = debugCamera
    ? debugCamera.pos
    : [
        rawPos[0] + Math.sin(tSec * 1.15) * 0.025 + Math.sin(tSec * 47.0) * shakeAmp,
        rawPos[1] + Math.cos(tSec * 0.9) * 0.018 + Math.cos(tSec * 53.0) * shakeAmp * 0.7,
        rawPos[2],
      ];
  const camTarget: V3 = debugCamera ? debugCamera.target : rawTarget;

  if (focusDistRef) {
    const dx = camTarget[0] - camPos[0];
    const dy = camTarget[1] - camPos[1];
    const dz = camTarget[2] - camPos[2];
    focusDistRef.current = Math.max(1.2, Math.min(24, Math.hypot(dx, dy, dz)));
  }

  // --- Character choreography & comedic acting ---
  const lookUpAmt = ramp(tSec, clip(13.2), clip(14.8));
  const introLookUp = ramp(tSec, 4.2, 5.1) * (1 - ramp(tSec, INTRO_OFFSET_SEC, clip(0.2)));
  const totalLookUp = Math.max(lookUpAmt, introLookUp);

  // REJA (left) — curly hair, clear frame glasses, beard, rhythmic forward-backward hip-thrust!
  const rejaEnter = ramp(tSec, INTRO_OFFSET_SEC, clip(0.55));
  const rejaXBase = isIntro ? -0.82 : lerp(-1.42, -0.78, rejaEnter);
  const rejaPush =
    pulse(tSec, clip(0.35), 0.1, 0.45) * 0.14 +
    pulse(tSec, clip(6.5), 0.1, 0.5) * 0.2 +
    pulse(tSec, clip(8.1), 0.1, 0.45) * 0.14;
  const rejaRecoil = pulse(tSec, clip(11.8), 0.08, 0.55) * 0.22;
  const rejaX = rejaXBase + rejaPush - rejaRecoil;
  const rejaZ = 53.75;

  const rejaTalk =
    talkWindow(tSec, clip(3.03), clip(4.3)) +
    talkWindow(tSec, clip(6.5), clip(7.65)) +
    talkWindow(tSec, clip(7.83), clip(8.9)) +
    talkWindow(tSec, clip(8.9), clip(10.2)) +
    talkWindow(tSec, clip(12.3), clip(13.1));

  // Rhythmic forward-backward pelvic hip thrust while interacting with Ladesh/Anton!
  const thrustActive =
    (tSec >= clip(0.05) && tSec < clip(1.8)) ||
    (tSec >= clip(3.0) && tSec < clip(4.3)) ||
    (tSec >= clip(6.4) && tSec < clip(10.3));
  const thrustBounce = tSec >= clip(12.25) && tSec < clip(13.1);
  const rejaHipThrust = thrustActive
    ? Math.sin((tSec - INTRO_OFFSET_SEC) * 14.5) * 0.94
    : thrustBounce
      ? Math.sin((tSec - INTRO_OFFSET_SEC) * 11.5) * 0.55
      : 0;

  let rejaExpr: CharacterExpression = "suspicious";
  if (isIntro) rejaExpr = introLookUp > 0.35 ? "shocked" : "suspicious";
  else if (tSec >= clip(6.5) && tSec < clip(10.3)) rejaExpr = "panicked";
  else if (tSec >= clip(11.73) && tSec < clip(13.1)) rejaExpr = "shocked";
  else if (tSec >= clip(13.1)) rejaExpr = "panicked";

  const rejaPointAtAnton =
    (tSec >= clip(0.1) && tSec < clip(1.5)) || (tSec >= clip(6.4) && tSec < clip(10.3)) ? 1 : 0;
  const rejaPointAtPortal =
    (tSec >= clip(3.0) && tSec < clip(4.3)) || (tSec >= clip(8.85) && tSec < clip(10.25)) ? 1 : 0;

  const rejaArmR: [number, number, number] =
    rejaPointAtPortal > 0.5
      ? [-1.42, -0.35, -0.18]
      : rejaPointAtAnton > 0.5
        ? [-1.3 + Math.sin(tSec * 12) * 0.14, -0.18, -0.08]
        : tSec >= clip(11.73) && tSec < clip(13.1)
          ? [-0.72, -0.15, -0.38]
          : [0, 0, 0];

  const rejaWalk = tSec >= INTRO_OFFSET_SEC && tSec < clip(0.55) ? gait(1.4, 0.68) : { walk: 0, walkSpeed: 1 };

  // ANTON / LADESH (right) — curly hair, clear frame glasses, light shaved stubble
  const antonFlinch =
    jolt(tSec, clip(0.32), 0.12) +
    jolt(tSec, clip(6.55), 0.12) +
    jolt(tSec, clip(8.95), 0.12);
  const antonX = 0.68 + antonFlinch * 0.45;
  const antonZ = 53.78;
  const antonTalk =
    talkWindow(tSec, clip(0.27), clip(1.13)) +
    talkWindow(tSec, clip(2.03), clip(3.03)) +
    talkWindow(tSec, clip(4.3), clip(6.5)) +
    talkWindow(tSec, clip(11.73), clip(12.3));

  let antonExpr: CharacterExpression = "neutral";
  if (tSec < 3.8) antonExpr = "smiling";
  else if (isIntro || (tSec >= clip(0.27) && tSec < clip(6.5))) antonExpr = "shocked";
  else if (tSec >= clip(6.5) && tSec < clip(12.4)) antonExpr = "panicked";
  else antonExpr = "shocked";

  const antonDefensive =
    (tSec >= clip(1.9) && tSec < clip(3.1)) || (tSec >= clip(6.5) && tSec < clip(10.3));
  const antonShove = pulse(tSec, clip(11.73), 0.08, 0.5);
  const antonPointSelf = tSec >= clip(4.3) && tSec < clip(6.5) ? 1 : 0;

  const antonArmL: [number, number, number] =
    antonShove > 0.1
      ? [-1.52 * antonShove, 0.25, 0.18]
      : antonDefensive
        ? [-1.22, 0.25, 0.32]
        : antonPointSelf > 0.5
          ? [-1.14, 0.65, 0.18]
          : [0, 0, 0];
  const antonArmR: [number, number, number] =
    antonShove > 0.1
      ? [-1.52 * antonShove, -0.25, -0.18]
      : antonDefensive
        ? [-1.22, -0.25, -0.32]
        : antonPointSelf > 0.5
          ? [-1.08, -0.62, -0.18]
          : [0, 0, 0];

  // Subtle glance toward portal (max 0.38 rad so face & glasses remain fully readable!)
  const antonGlancePortal =
    ramp(tSec, clip(4.8), clip(5.4)) * (1 - ramp(tSec, clip(6.3), clip(6.6)));

  // Multiverse Portal + Shirtless Anton Variant clearly separated to the right of Anton
  const portalOpen =
    tSec < clip(10.5)
      ? clamp01(ramp(tSec, 0.3, 1.3))
      : clamp01(1 - ramp(tSec, clip(10.5), clip(12.2))) + ramp(tSec, clip(13.2), clip(14.5)) * 0.78;
  const variantPos: V3 = [2.28, GROUND_Y, 52.0];
  const variantWave = Math.sin(tSec * 7.5) * 0.38;

  // Keep both characters angled ~3/4 toward the camera (+Z) so faces never turn away
  const rejaRotY = tSec >= clip(13.2) ? 0.28 : 0.62;
  const antonRotY = tSec >= clip(13.2) ? -0.28 : -0.58;

  return (
    <>
      <CameraRig position={camPos} target={camTarget} focalLengthMm={focalMm} far={520} />

      {/* REAL Kota Rongawi + vast metropolitan horizon extension (upright lower world, golden hour dusk) */}
      <RongawiCity tSec={tSec} traffic={false} ambatuNightMode={false} duskMode duskSeed={3} sariGlow={0.8} />
      <VastHorizonWorld />

      {/* REAL mirrored upside-down Kota Rongawi + vast horizon descending overhead (zero fake boxes!) */}
      <InvertedRongawiWorld tSec={tSec} ceilingY={ceilingY} incursionLevel={incursionLevel} />

      {/* Collision horizon rift & distant fractured planet positioned cleanly in the OPEN gap */}
      {isIntro ? (
        <>
          <IncursionPlanet tSec={tSec} ceilingY={ceilingY} incursionLevel={incursionLevel} />
          <IncursionRift tSec={tSec} incursionLevel={incursionLevel} position={[0, ceilingY * 0.5, 140]} />
        </>
      ) : (
        <>
          <IncursionPlanet tSec={tSec} ceilingY={ceilingY} incursionLevel={incursionLevel} />
          <IncursionRift tSec={tSec} incursionLevel={incursionLevel} position={[0, ceilingY * 0.48, -135]} />
        </>
      )}

      {/* Lightning bolts arcing between real Tugu/rooftops and inverted Tugu/rooftops */}
      <IncursionLightning tSec={tSec} ceilingY={ceilingY} burst={lightningBurst} />

      {/* Anti-gravity rubble & embers floating along the entire Main Street + Bundaran corridor */}
      <IncursionDebris tSec={tSec} incursionLevel={incursionLevel} ceilingY={ceilingY} count={130} />

      {/* Swirling refined Multiverse Portal + Shirtless Anton/Ladesh Variant */}
      <MultiversePortal position={[2.4, 1.32, 51.55]} rotationY={-0.35} tSec={tSec} open={portalOpen} />
      {portalOpen > 0.15 && (
        <BlockyCharacter
          character="anton"
          shirtless
          position={variantPos}
          rotationY={-0.45}
          expression="smiling"
          headYaw={0.14}
          headPitch={-totalLookUp * 0.34}
          scale={1.0}
          anim={{
            t: tSec,
            seed: 99,
            armR: [-2.4 + variantWave * 0.38, 0, -0.32 - variantWave * 0.34],
            armL: [-0.22, 0, 0.22],
          }}
        />
      )}

      {/* REJA — curly hair, clear frame glasses, beard, rhythmic forward-backward hip-thrust */}
      <BlockyCharacter
        character="reja"
        position={[rejaX, GROUND_Y, rejaZ]}
        rotationY={rejaRotY}
        pose="standing"
        expression={rejaExpr}
        headPitch={-totalLookUp * 0.42}
        headYaw={rejaPointAtPortal > 0.5 ? 0.14 : 0.08}
        anim={{
          t: tSec,
          seed: 12,
          talk: rejaTalk,
          hipThrust: rejaHipThrust,
          lean: rejaPush * 0.32 - rejaRecoil * 0.25 + (rejaTalk > 0 ? 0.06 : 0) - totalLookUp * 0.12,
          shake: tSec >= clip(6.5) && tSec < clip(10.2) ? 0.14 : 0,
          armR: rejaArmR,
          armL: rejaPointAtAnton > 0.5 ? [-0.62, 0.18, 0.2] : thrustActive ? [-0.38, 0, 0.22] : [0, 0, 0],
          walk: rejaWalk.walk,
          walkSpeed: rejaWalk.walkSpeed,
        }}
      />

      {/* ANTON / LADESH — curly hair, clear frame glasses, light shaved stubble */}
      <BlockyCharacter
        character="anton"
        position={[antonX, GROUND_Y, antonZ]}
        rotationY={antonRotY}
        pose="standing"
        expression={antonExpr}
        headPitch={-totalLookUp * 0.44}
        headYaw={antonGlancePortal * -0.38}
        anim={{
          t: tSec,
          seed: 37,
          talk: antonTalk,
          lean: -antonFlinch * 0.38 + antonShove * 0.24 - totalLookUp * 0.12,
          shake: tSec >= clip(13.2) ? 0.18 : antonFlinch > 0.02 ? 0.22 : 0,
          armL: antonArmL,
          armR: antonArmR,
        }}
      />
    </>
  );
};
