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
  jolt,
  lerp3,
  makeCue,
  pulse,
  ramp,
  seedOf,
  smooth,
  V3,
  Word,
  yawTo,
} from "../engine/choreography/motion";
import { DESK_POSITIONS, RongawiClassroom } from "../engine/scenes/RongawiClassroom";
import { RongawiStreet } from "../engine/scenes/RongawiStreet";
import { Corridor, SchoolYard, StreetLife } from "../engine/scenes/SceneryLife";

/**
 * DIRECTOR = the only story-specific file besides the script JSON.
 * Write ONE small function per `sceneId` in SCENES. Each function receives `c` (context) and
 * declares: which set, who is on screen, what they do (anchored to spoken words), and the shots.
 * Everything else (camera cuts, collision avoidance, sway, rendering) is handled below.
 * See references/engine-api.md for every helper and references/direction-rules.md for the rules.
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
/** Shot starting at `at` seconds: camera drifts from p0 to p1 while looking from t0 to t1. */
export const S = (at: number, p0: V3, p1: V3, t0: V3, t1: V3 = t0): Shot => ({
  at,
  pos: [p0, p1],
  target: [t0, t1],
});

type Obstacle = { x: number; z: number; r: number };
type ClassroomProps = React.ComponentProps<typeof RongawiClassroom>;

export type Ctx = {
  sid: string;
  /** seconds since the first word of this block */
  sec: number;
  /** 0..1 progress through the block's whole slot (speech + pause) */
  t: number;
  /** global seconds (drives idle motion) */
  tSec: number;
  speechSec: number;
  fps: number;
  speaker: string;
  /** second at which a word is spoken: cue("alarm", 0.4) falls back to 40% of the block */
  cue: (key: string, fallbackFrac?: number, nth?: number) => number;
  /** register a character; the camera will never pass through it */
  add: (key: string, props: Omit<BlockyCharacterProps, "anim">, anim?: Partial<CharacterAnim>) => void;
  /** choose the set for this scene */
  set: (name: "street" | "classroom", classroom?: Partial<ClassroomProps>) => void;
  /** word-anchored camera shots (cuts happen at each shot's `at`) */
  shots: (list: Shot[]) => void;
  /** extra props (React nodes) rendered inside the set */
  extra: (node: React.ReactNode) => void;
  /** seat position (x, 0, z) at a classroom desk index 0..8 */
  seat: (i: number) => V3;
};

type SceneFn = (c: Ctx) => void;

/* ------------------------------------------------------------------ SCENES ----------- */
const SCENES: Record<string, SceneFn> = {
  // People walk on the PAVEMENT (x = +-3.2 / +-3.85), never in the road. Traffic is automatic.
  street_walk: (c) => {
    c.set("street");
    const walkIn = ramp(c.sec, 0, 0.8);
    c.add("hero", { character: "rusdi", position: [3.2, 0.12, -3.5 - c.t * 3.0], rotationY: Math.PI, expression: "smiling" }, { walk: walkIn, walkSpeed: 1.5 });
    c.add("friend", { character: "fuad", position: [3.85, 0.12, -5.0 - c.t * 2.8], rotationY: Math.PI }, { walk: walkIn, walkSpeed: 1.45 });
    c.shots([S(0, [1.0, 1.6, 7.5], [1.6, 1.5, 2.5], [2.2, 1.4, -26], [3.0, 1.4, -24])]);
  },

  // Seated class: faces are seen from the FRONT of the room (small z, looking toward +z).
  class_intro: (c) => {
    c.set("classroom");
    const ids = ["rusdi", "narrator", "fuad", "student_a", "extra_g1", "student_b", "extra_b1", "ambatu", "extra_g2"] as const;
    ids.forEach((id, i) =>
      c.add(`s${i}`, { character: id, position: c.seat(i), rotationY: Math.PI, pose: "sitting" }, { type: 0.6 }),
    );
    // example of word-anchored acting: the hero flinches when "alarm" is spoken
    const hit = c.cue("alarm", 0.5);
    c.add("flinch", { character: "ambatu", position: [0, 0, 8], pose: "standing" }, { bob: jolt(c.sec, hit, 0.06) }); // off-screen demo
    c.shots([
      S(0, [0.2, 2.0, -3.7], [0.0, 1.9, -3.3], [0, 1.0, 0.5]), // wide establishing
      S(c.cue("alarm", 0.5) - 0.1, [-0.9, 1.45, -2.3], [-1.2, 1.3, -1.95], [-1.6, 1.0, -0.7]), // medium on a face
    ]);
  },
};

/* ------------------------------------------------------------------ ENGINE ----------- */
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
  // mutable state lives in one object so scene functions can write to it (closures)
  const st = {
    setName: "classroom" as "street" | "classroom",
    classroomProps: {} as Partial<ClassroomProps>,
    shotList: [] as Shot[],
  };

  const ctx: Ctx = {
    sid: block.sceneId,
    sec,
    t,
    tSec,
    speechSec,
    fps,
    speaker: block.speaker,
    cue: makeCue(words, speechSec),
    add: (key, props, anim = {}) => {
      const pos = props.position ?? [0, 0, 0];
      const upright = props.pose === "standing" || props.pose === "dribbling" || props.pose === undefined;
      obstacles.push({ x: pos[0], z: pos[2], r: upright ? 0.42 : 0.5 });
      cast.push(<BlockyCharacter key={key} {...props} anim={{ t: tSec, seed: seedOf(key), ...anim }} />);
    },
    set: (name, p = {}) => {
      st.setName = name;
      st.classroomProps = p;
    },
    shots: (list) => {
      st.shotList = list;
    },
    extra: (n) => extras.push(n),
    seat: (i) => [DESK_POSITIONS[i][0], 0, DESK_POSITIONS[i][2] + 0.52],
  };

  (SCENES[block.sceneId] ?? ((c: Ctx) => c.set("classroom")))(ctx);

  // ---- camera: play the shot list, then keep the lens OUT of every body ----
  let camPos: V3 = [0, 1.6, 2.2];
  let camTarget: V3 = [0, 1.35, -3.5];
  if (st.shotList.length) {
    let k = 0;
    for (let j = 0; j < st.shotList.length; j++) if (sec >= st.shotList[j].at) k = j;
    const cur = st.shotList[k];
    const end = st.shotList[k + 1]?.at ?? speechSec + 0.7;
    const u = smooth((sec - cur.at) / Math.max(0.5, end - cur.at));
    camPos = lerp3(cur.pos[0], cur.pos[1], u);
    camTarget = lerp3(cur.target[0], cur.target[1], u);
  }
  if (debugCamera) {
    camPos = debugCamera.pos;
    camTarget = debugCamera.target;
  } else if (st.setName !== "street") {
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
          cz = d < 0.001 ? o.z + minD : o.z + (dz / d) * minD;
        }
      }
    }
    camPos = [Math.max(-3.2, Math.min(3.2, cx)), Math.max(0.3, cy), Math.max(-3.9, Math.min(3.9, cz))];
  }
  camPos = [camPos[0] + 0.012 * Math.sin(tSec * 0.9), camPos[1] + 0.008 * Math.sin(tSec * 1.3 + 1), camPos[2]];

  return (
    <>
      <CameraRig position={camPos} target={camTarget} focalLengthMm={22} />
      {st.setName === "street" ? (
        <group>
          <RongawiStreet />
          <StreetLife t={tSec} />
          {cast}
          {extras}
        </group>
      ) : (
        <group>
          <RongawiClassroom whiteboardMode="normal" alarmFlash={0} showCheatNoteOnDesk={false} clockMinute={14 + Math.floor(t * 10)} {...st.classroomProps} />
          <SchoolYard t={tSec} />
          <Corridor t={tSec} />
          {cast}
          {extras}
        </group>
      )}
    </>
  );
};

// keep tree-shaking quiet for helpers you will use while writing scenes
export const _helpers = { pulse, yawTo };
