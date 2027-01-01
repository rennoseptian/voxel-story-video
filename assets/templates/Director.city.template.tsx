import React from "react";
import { useCurrentFrame } from "remotion";
import { CameraRig } from "../engine/camera/CameraRig";
import {
  BlockyCharacter,
  BlockyCharacterProps,
  CharacterAnim,
} from "../engine/models/BlockyCharacter";
import {
  clamp01,
  gait,
  lerp3,
  makeCue,
  pulse,
  seedOf,
  smooth,
  V3,
  Word,
} from "../engine/choreography/motion";
import { CITY, RongawiCity, RongawiCityProps } from "../world/RongawiCity";

/**
 * CITY DIRECTOR TEMPLATE — direct stories inside the persistent "Kota Rongawi".
 *
 * This is the city counterpart of Director.template.tsx (which uses the standalone
 * street/classroom kits). Scaffold it with:
 *   python3 scripts/scaffold-story.py <slug> "<Title>" --city
 *
 * One function per `sceneId` in the story JSON. Each function only declares:
 * which city props, who is on screen + what they do (word-anchored), and the shots.
 * Camera cuts, body avoidance, the classroom clamp and idle motion are handled below.
 *
 * Coordinates: metres, y up. The whole city is always mounted; `activeZone` mainly
 * toggles zone lights/interactivity. See WORLD_INDEX.md for the map and
 * references/engine-api.md ("City mode") for the full API.
 */

export type TimelineBlock = {
  id: string;
  blockLabel: string;
  speaker: string;
  sceneId: string;
  subtitleText: string;
  startMs: number;
  endMs: number;
  slotEndMs: number;
  startFrame: number;
  endFrame: number;
  slotEndFrame: number;
};

export type Shot = { at: number; pos: [V3, V3]; target: [V3, V3] };
/** Shot starting at `at` seconds: camera drifts p0 -> p1 while looking t0 -> t1. */
export const S = (at: number, p0: V3, p1: V3, t0: V3, t1: V3 = t0): Shot => ({
  at,
  pos: [p0, p1],
  target: [t0, t1],
});

type Obstacle = { x: number; z: number; r: number };
type Zone = NonNullable<RongawiCityProps["activeZone"]>;

export type Ctx = {
  sid: string;
  /** seconds since the first word of this block */
  sec: number;
  /** 0..1 progress through the whole block slot (speech + pause) */
  t: number;
  /** global seconds (drives idle motion) */
  tSec: number;
  speechSec: number;
  /** length of the whole block slot in seconds */
  slotSec: number;
  fps: number;
  speaker: string;
  /** second at which a word is spoken; falls back to fallbackFrac of the block */
  cue: (key: string, fallbackFrac?: number, nth?: number) => number;
  /** register a character; the camera is pushed out of its body */
  add: (key: string, props: Omit<BlockyCharacterProps, "anim">, anim?: Partial<CharacterAnim>) => void;
  /** merge RongawiCity props (traffic, doors, lights, whiteboard, ...) */
  city: (props: Partial<RongawiCityProps>) => void;
  /** set the active city zone (lighting/interactivity) */
  zone: (z: Zone) => void;
  /** shortcut for zone("school") + enables the in-classroom camera clamp */
  inClassroom: () => void;
  /** word-anchored camera shots */
  shots: (list: Shot[]) => void;
  /** extra React nodes (props, effects) rendered inside the city */
  extra: (node: React.ReactNode) => void;
  /** WORLD position of classroom desk i (0..8); pass straight to position */
  seat: (i: number) => V3;
};

type SceneFn = (c: Ctx) => void;

/* ------------------------------------------------------------------ SCENES ----------- */
/* The default story.template.json uses these three sceneIds. Rename/add freely, then
   use the same sceneId values in scripts/story-<slug>.json. */
const SCENES: Record<string, SceneFn> = {
  // Main Street: road x -2.75..2.75, pavements |x| 2.75..4.2 at y 0.12.
  // rotationY 0 faces +z; place the camera at larger z looking toward -z.
  street_walk: (c) => {
    c.city({ traffic: true });

    // cue() finds the spoken word; if the script changes and the word is missing it
    // safely falls back to 40% of the block, so a scene never breaks.
    const waveAt = c.cue("koma", 0.4);
    const wave = pulse(c.sec, waveAt, 0.18, 0.9);

    // gait(speed m/s) keeps the leg cadence matched to real travel speed (no foot slide).
    c.add(
      "hero",
      { character: "ambatu", position: [3.2, 0.12, -20 + c.t * 7], rotationY: 0, expression: "smiling" },
      { ...gait(7 / c.slotSec, 0.8), gesture: 0, armR: [0.1, 0.45 + 0.55 * wave, 0.2] },
    );
    c.add(
      "friend",
      { character: "fuad", position: [3.85, 0.12, -21 + c.t * 7], rotationY: 0, expression: "smiling" },
      { ...gait(7 / c.slotSec, 0.8), gesture: 0 },
    );

    c.shots([
      S(
        0,
        [1.6, 1.55, -8.6],
        [1.75, 1.5, -9.3],
        [3.35, 1.2, -18.5],
        [3.3, 1.15, -13.5],
      ),
    ]);
  },

  // Classroom inside the school anchor (CITY.school = [0,0,-58]).
  // Students face the whiteboard (-z, rotationY PI); film faces from the FRONT of the
  // room (small local z near -4.2) looking toward +z.
  class_intro: (c) => {
    c.city({ whiteboardMode: "normal", clockMinute: 10 });
    c.inClassroom();

    const ids = [
      "fuad",
      "rusdi",
      "student_b",
      "student_a",
      "ambatu",
      "extra_g1",
      "extra_b1",
      "narrator",
      "extra_g2",
    ] as const;
    ids.forEach((id, i) => {
      c.add(
        `s${i}`,
        { character: id, position: c.seat(i), rotationY: Math.PI, pose: "sitting" },
        { type: 0.6, gesture: 0.5 },
      );
    });

    // Teacher coordinates are classroom-LOCAL; toWorld adds the school anchor.
    c.add(
      "teacher",
      {
        character: "teacher",
        position: CITY.school.toWorld([0.35, 0, -2.55]),
        rotationY: 0.2,
        expression: "neutral",
      },
      { talk: 0.6, gesture: 0 },
    );

    c.shots([
      S(
        0,
        CITY.school.toWorld([-1.5, 1.5, -3.2]),
        CITY.school.toWorld([-1.2, 1.45, -2.95]),
        CITY.school.toWorld([0.15, 1.15, -1.6]),
      ),
    ]);
  },

  // Silent SFX_BREATH beat: a short scenery/prop insert with no dialogue.
  insert_prop: (c) => {
    c.city({ traffic: false });
    c.shots([S(0, [2.2, 1.3, -12.5], [2.0, 1.25, -13.2], [3.2, 1.05, -16.5])]);
  },
};

/* ------------------------------------------------------------------ ENGINE ----------- */
function resolveShotCamera(shotList: Shot[], sec: number, speechSec: number): { pos: V3; target: V3 } {
  let camPos: V3 = [1.2, 1.85, -31.8];
  let camTarget: V3 = [2.4, 1.15, -39.5];
  if (!shotList.length) return { pos: camPos, target: camTarget };
  let k = 0;
  for (let j = 0; j < shotList.length; j++) if (sec >= shotList[j].at) k = j;
  const cur = shotList[k];
  const end = shotList[k + 1]?.at ?? speechSec + 0.7;
  const u = smooth((sec - cur.at) / Math.max(0.5, end - cur.at));
  camPos = lerp3(cur.pos[0], cur.pos[1], u);
  camTarget = lerp3(cur.target[0], cur.target[1], u);
  return { pos: camPos, target: camTarget };
}

/** Keep the camera inside the classroom volume and out of desks/bodies. */
function clampSchoolCamera(camPos: V3, obstacles: Obstacle[]): V3 {
  const cy = camPos[1];
  let cx = camPos[0];
  let cz = camPos[2];
  for (let pass = 0; pass < 2; pass++) {
    for (const o of obstacles) {
      const dx = cx - o.x;
      const dz = cz - o.z;
      const d = Math.hypot(dx, dz);
      const minD = o.r + 0.1;
      if (d < minD && cy < 2.0) {
        cx = d < 0.001 ? cx : o.x + (dx / d) * minD;
        cz = d < 0.001 ? cz : o.z + (dz / d) * minD;
      }
    }
  }
  const sz = CITY.school.pos[2];
  return [Math.max(-3.2, Math.min(3.2, cx)), Math.max(0.3, cy), Math.max(sz - 3.9, Math.min(sz + 3.9, cz))];
}

export const Director: React.FC<{
  block: TimelineBlock;
  fps: number;
  words: Word[];
  debugCamera?: { pos: V3; target: V3 };
}> = ({ block, fps, words, debugCamera }) => {
  const frame = useCurrentFrame();
  const dur = Math.max(1, block.slotEndFrame - block.startFrame);
  const t = clamp01((frame - block.startFrame) / dur);
  const tSec = frame / fps;
  const sec = Math.max(0, tSec - block.startMs / 1000);
  const speechSec = Math.max(0.2, (block.endMs - block.startMs) / 1000);

  const obstacles: Obstacle[] = [];
  const cast: React.ReactNode[] = [];
  const extras: React.ReactNode[] = [];
  const st = {
    cityProps: {} as Partial<RongawiCityProps>,
    zone: "street" as Zone,
    shotList: [] as Shot[],
  };

  const ctx: Ctx = {
    sid: block.sceneId,
    sec,
    t,
    tSec,
    speechSec,
    slotSec: dur / fps,
    fps,
    speaker: block.speaker,
    cue: makeCue(words, speechSec),
    add: (key, props, anim = {}) => {
      const pos = props.position ?? [0, 0, 0];
      const upright = props.pose === "standing" || props.pose === "dribbling" || props.pose === undefined;
      obstacles.push({ x: pos[0], z: pos[2], r: upright ? 0.42 : 0.5 });
      // Standing characters always keep automatic idle life (look/lean/gesture);
      // posed/seated characters leave gesturing to the scene.
      const posed = props.pose !== undefined && props.pose !== "standing";
      const gesture = posed ? 0 : anim.gesture === 0 ? 1 : (anim.gesture ?? 1);
      cast.push(
        <BlockyCharacter key={key} {...props} anim={{ t: tSec, seed: seedOf(key), ...anim, gesture }} />,
      );
    },
    city: (p) => {
      st.cityProps = { ...st.cityProps, ...p };
    },
    zone: (z) => {
      st.zone = z;
    },
    inClassroom: () => {
      st.zone = "school";
    },
    shots: (list) => {
      st.shotList = list;
    },
    extra: (n) => extras.push(n),
    seat: (i) => CITY.seatWorld(i),
  };

  (SCENES[block.sceneId] ?? ((c: Ctx) => c.city({})))(ctx);

  const shot = resolveShotCamera(st.shotList, sec, speechSec);
  let camPos: V3 = debugCamera ? debugCamera.pos : shot.pos;
  const camTarget: V3 = debugCamera ? debugCamera.target : shot.target;
  if (!debugCamera && st.zone === "school") {
    camPos = clampSchoolCamera(camPos, obstacles);
  }
  // Subtle hand-held drift (the camera never looks perfectly locked off).
  camPos = [camPos[0] + 0.012 * Math.sin(tSec * 0.9), camPos[1] + 0.008 * Math.sin(tSec * 1.3 + 1), camPos[2]];

  return (
    <>
      <CameraRig position={camPos} target={camTarget} focalLengthMm={22} />
      <group>
        <RongawiCity tSec={tSec} activeZone={st.zone} {...st.cityProps} />
        {cast}
        {extras}
      </group>
    </>
  );
};
