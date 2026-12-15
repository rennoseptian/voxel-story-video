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
import { Corridor, SchoolYard } from "../engine/scenes/SceneryLife";
import {
  AmbatuInteriorScene,
  AmbatuYardScene,
  DustMotes,
  FutureHomeScene,
  IceCreamCone,
  RongawiGate,
  RongawiNeighborhood,
  VoxelBackpack,
} from "./RongawiProps";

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
export const S = (at: number, p0: V3, p1: V3, t0: V3, t1: V3 = t0): Shot => ({
  at,
  pos: [p0, p1],
  target: [t0, t1],
});

type Obstacle = { x: number; z: number; r: number };
type ClassroomProps = React.ComponentProps<typeof RongawiClassroom>;

export type Ctx = {
  sid: string;
  sec: number;
  t: number;
  tSec: number;
  speechSec: number;
  fps: number;
  speaker: string;
  cue: (key: string, fallbackFrac?: number, nth?: number) => number;
  add: (key: string, props: Omit<BlockyCharacterProps, "anim">, anim?: Partial<CharacterAnim>) => void;
  set: (name: "street" | "classroom" | "custom", classroom?: Partial<ClassroomProps>) => void;
  shots: (list: Shot[]) => void;
  extra: (node: React.ReactNode) => void;
  seat: (i: number) => V3;
};

type SceneFn = (c: Ctx) => void;

const SCENES: Record<string, SceneFn> = {
  adegan_01_pulang_lari: (c) => {
    c.set("street");
    c.add("kid1", { character: "fuad", position: [3.2, 0.12, -2.5 - c.t * 4.5], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.3 });
    c.add("kid2", { character: "extra_g1", position: [3.85, 0.12, -3.2 - c.t * 4.2], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.2 });
    c.add("kid3", { character: "student_b", position: [-3.2, 0.12, -2.0 - c.t * 4.0], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.1 });
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 1.8 - c.t * 1.6], rotationY: Math.PI, expression: "neutral" }, { walk: 0.7, walkSpeed: 1.1, lean: 0.06, gesture: 0 });
    c.extra(<DustMotes tSec={c.tSec} center={[2.0, 1.5, -1.0]} spread={[5, 2, 6]} count={20} />);
    c.shots([
      S(0, [1.2, 1.85, 5.2], [1.8, 1.5, 3.2], [2.4, 1.15, -2.5], [3.1, 1.1, 0.2]),
    ]);
  },

  adegan_02_pelukan_eskrim: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} />);
    // Mother hugging child on left pavement (clean 0.53m gap, zero head-into-torso clipping)
    c.add("ibu_peluk", { character: "teacher", position: [-3.48, 0.12, -1.95], rotationY: 0.45, expression: "smiling" }, { lean: 0.14, armL: [0.22, 0.42, 0.4], armR: [-0.22, 0.42, 0.4], gesture: 0 });
    c.add("anak_peluk", { character: "extra_b1", position: [-3.22, 0.12, -1.42], rotationY: -Math.PI * 0.82, expression: "smiling" }, { lean: 0.1, armL: [0.2, 0.36, 0.34], armR: [-0.2, 0.36, 0.34], gesture: 0 });

    // Father & child with bright pink ice cream cone on right pavement facing camera
    const walkEs = c.t;
    c.add("ayah_es", { character: "paksuki", position: [3.75, 0.12, -2.4 + walkEs * 1.1], rotationY: 0.12, expression: "smiling" }, { walk: 0.65, walkSpeed: 1.0, gesture: 0 });
    c.add("anak_es", { character: "extra_g1", position: [3.18, 0.12, -2.1 + walkEs * 1.1], rotationY: -0.15, expression: "smiling" }, { walk: 0.65, walkSpeed: 1.0, armR: [0, 0.52, 0.38], gesture: 0 });
    c.extra(<IceCreamCone position={[3.0, 0.94, -1.72 + walkEs * 1.1]} flavor="pink" />);

    const cut2 = c.cue("ayahnya", 0.5);
    c.shots([
      S(0, [-1.85, 1.18, -1.6], [-1.95, 1.16, -1.5], [-3.35, 1.08, -1.68]),
      S(cut2, [2.25, 1.32, 0.35], [2.35, 1.28, 0.05], [3.45, 1.08, -1.7]),
    ]);
  },

  adegan_03_capek_nak: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} />);
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    // Mother (adult) wiping sweat off child's forehead gently at the gate
    c.add("ibu", { character: "teacher", position: [-3.3, 0.12, -3.8], rotationY: Math.PI * 0.15, expression: "smiling" }, {
      lean: 0.14,
      armR: [-0.08, 0.65, 0.42],
      talk: pulse(c.sec, c.cue("Capek", 0.58), 0.15, 0.8),
      gesture: 0,
    });
    c.add("anak", { character: "student_b", position: [-3.6, 0.12, -3.05], rotationY: Math.PI * 0.7, expression: "smiling", headPitch: -0.08 }, { gesture: 0 });
    // Ambatu walks past on the opposite pavement looking across
    c.add("ambatu", { character: "ambatu", position: [3.15, 0.12, -1.0 - c.t * 1.8], rotationY: Math.PI, expression: "neutral", headYaw: 0.45 }, { walk: 0.72, walkSpeed: 1.15, gesture: 0 });

    const cut2 = c.cue("Capek", 0.55);
    c.shots([
      S(0, [-1.75, 1.24, -2.55], [-1.85, 1.22, -2.65], [-3.38, 1.12, -3.45]),
      S(cut2, [1.8, 1.32, -3.4], [1.9, 1.3, -3.8], [3.15, 1.15, -1.8]),
    ]);
  },

  adegan_04_kecuali_aku: (c) => {
    c.set("street");
    // Kids running away in background along the pavement
    c.add("kid_bg1", { character: "fuad", position: [3.2, 0.12, -3.5 - c.t * 4.5], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.2 });
    c.add("kid_bg2", { character: "student_b", position: [3.85, 0.12, -4.2 - c.t * 4.0], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.0 });
    const sadAt = c.cue("Ambatu", 0.62);
    const isSad = c.sec >= sadAt - 0.5;
    // Ambatu angled 3/4 toward camera so face is visible while kids recede behind him
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, -1.0], rotationY: Math.PI * 0.38, expression: isSad ? "sad" : "neutral", headPitch: ramp(c.sec, sadAt - 0.4, sadAt + 0.5) * 0.25 }, { lean: ramp(c.sec, sadAt - 0.4, sadAt + 0.5) * 0.12, gesture: 0 });
    c.shots([
      S(0, [1.8, 1.32, 0.9], [1.95, 1.28, 0.55], [3.2, 1.15, -1.5]),
      S(sadAt - 0.3, [2.15, 1.24, -0.05], [2.25, 1.22, -0.15], [3.2, 1.18, -1.0]),
    ]);
  },

  adegan_05_gatot_ajak: (c) => {
    c.set("street");
    const wave = pulse(c.sec, c.cue("pulang", 0.25), 0.2, 1.2);
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 0.25], rotationY: Math.PI * 0.28, expression: "neutral", headYaw: -0.15 }, { gesture: 0 });
    c.add("gatot", { character: "fuad", position: [3.65, 0.12, -0.55], rotationY: -Math.PI * 0.35, expression: "smiling" }, { talk: 0.75, armR: [0.1, 0.85 * wave, 0.2], bob: wave * 0.04, gesture: 0 });
    c.shots([
      S(0, [1.75, 1.22, -0.35], [1.85, 1.2, -0.25], [3.42, 1.12, -0.15]),
    ]);
  },

  adegan_06_tolak_gatot: (c) => {
    c.set("street");
    const tGatot = c.cue("Kamu", 0.38);
    const tWalk = c.cue("ikut", 0.72);
    const ambatuTalk = c.sec < tGatot ? 0.65 : 0;
    const gatotTalk = c.sec >= tGatot && c.sec < tWalk + 0.35 ? 0.7 : 0;
    const walkAway = ramp(c.sec, tWalk, tWalk + 0.6);

    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 0.25 - walkAway * 1.8], rotationY: Math.PI * (0.3 + walkAway * 0.7), expression: "neutral" }, { talk: ambatuTalk, walk: walkAway * 0.75, walkSpeed: 1.2, gesture: 0 });
    c.add("gatot", { character: "fuad", position: [3.65, 0.12, -0.55], rotationY: -Math.PI * 0.28, expression: gatotTalk > 0 ? "smiling" : "neutral" }, { talk: gatotTalk, armR: [0, 0.7 * ramp(c.sec, tWalk - 0.2, tWalk + 0.3), 0.2], gesture: 0 });

    c.shots([
      S(0, [1.9, 1.22, -0.85], [1.95, 1.2, -0.75], [3.2, 1.16, 0.25]),
      S(tGatot - 0.1, [2.15, 1.22, -1.55], [2.25, 1.2, -1.4], [3.65, 1.16, -0.55]),
      S(tWalk - 0.1, [1.85, 1.35, -3.0], [1.95, 1.38, -4.2], [3.2, 1.1, -0.7], [3.2, 1.1, -1.8]),
    ]);
  },

  adegan_07_gang_rumah: (c) => {
    c.set("street");
    c.add("ambatu", { character: "ambatu", position: [-3.2, 0.12, 1.5 - c.t * 6.5], rotationY: Math.PI, expression: "sad", headPitch: 0.2 }, { walk: 0.7, walkSpeed: 1.1, lean: 0.12, gesture: 0 });

    const cut2 = c.cue("rumahku", 0.55);
    c.shots([
      S(0, [-1.65, 1.45, 3.0], [-1.75, 1.42, 0.2], [-3.2, 1.1, -1.5], [-3.4, 1.1, -5.0]),
      S(cut2, [-1.4, 1.8, -2.5], [-1.4, 1.85, -4.5], [-6.8, 1.9, -11.5]),
    ]);
  },

  adegan_08_pintu_berat: (c) => {
    c.set("custom");
    const flicker = 0.4 + 0.55 * Math.abs(Math.sin(c.tSec * 7.2));
    c.extra(<AmbatuYardScene tSec={c.tSec} doorAngle={0} flicker={flicker} showSilhouettes />);
    const reach = ramp(c.sec, c.cue("berat", 0.32), c.cue("berat", 0.32) + 0.8);
    c.add("ambatu", { character: "ambatu", position: [-0.25, 0.24, 1.32], rotationY: Math.PI, expression: "sad", headPitch: 0.12 }, { lean: 0.08, armR: [-0.15 * reach, 0.55 * reach, 0.42 * reach], gesture: 0 });

    const cut2 = c.cue("berat", 0.34);
    const cut3 = c.cue("ayah", 0.68);
    c.shots([
      S(0, [1.35, 1.7, 4.4], [1.0, 1.45, 3.1], [-0.1, 1.5, 0.4]),
      S(cut2, [1.15, 1.28, 2.35], [0.95, 1.26, 2.05], [0.05, 1.16, 0.5]),
      S(cut3, [1.15, 1.55, 2.3], [1.4, 1.6, 1.9], [1.75, 1.58, 0.35]),
    ]);
  },

  adegan_09_jeda_pintu: (c) => {
    c.set("custom");
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(c.tSec * 8.5));
    const openDoor = ramp(c.sec, 2.2, 4.7) * 0.38;
    c.extra(<AmbatuYardScene tSec={c.tSec} doorAngle={openDoor} flicker={flicker} showSilhouettes />);
    const breath = Math.sin(c.sec * 1.4) * 0.04;
    c.add("ambatu", { character: "ambatu", position: [-0.2, 0.24, 1.28], rotationY: Math.PI * 0.9, expression: "sad", headPitch: 0.14 + breath }, { lean: 0.08, armR: [-0.1, 0.58, 0.42], gesture: 0 });

    c.shots([
      S(0, [1.05, 1.32, 2.3], [0.92, 1.3, 2.1], [-0.1, 1.2, 0.95]),
      S(2.3, [0.9, 1.28, 2.0], [0.78, 1.26, 1.85], [-0.02, 1.18, 0.7]),
    ]);
  },

  adegan_10_menyelinap: (c) => {
    c.set("custom");
    const doorClose = (1 - ramp(c.sec, 0.8, 2.6)) * 0.5;
    c.extra(<AmbatuInteriorScene tSec={c.tSec} doorAngle={doorClose} stairFlicker={0.35} />);
    c.extra(<DustMotes tSec={c.tSec} center={[-1.8, 1.2, 2.5]} spread={[2.5, 1.8, 2.5]} count={22} />);

    // Ambatu slips in through the front door (z: 3.9 -> 2.7)
    const sneak = ramp(c.sec, 0, 2.4);
    c.add("ambatu", { character: "ambatu", position: [-2.1, 0, 3.9 - sneak * 1.2], rotationY: Math.PI, expression: "sad", headPitch: 0.18 }, { walk: sneak < 0.95 ? 0.45 : 0, walkSpeed: 0.8, lean: 0.16, gesture: 0 });

    const cut2 = c.cue("pelan", 0.45);
    c.shots([
      S(0, [-0.5, 1.42, 0.9], [-0.8, 1.38, 1.3], [-2.1, 1.1, 3.3]),
      S(cut2, [-0.95, 0.52, 2.05], [-1.05, 0.48, 2.25], [-1.75, 0.22, 2.95]),
    ]);
  },

  adegan_11_makan_sendiri: (c) => {
    c.set("custom");
    c.extra(<AmbatuInteriorScene tSec={c.tSec} doorAngle={0} stairFlicker={0.15} />);
    const replyAt = c.cue("Iya", 0.78);
    const talk = c.sec >= replyAt && c.sec <= replyAt + 0.9 ? 0.6 : 0;
    c.add("ambatu", { character: "ambatu", position: [1.5, 0, 1.25], rotationY: Math.PI, pose: "sitting", expression: "sad", headPitch: 0.22 }, { lean: 0.1, talk, gesture: 0 });

    const cut2 = c.cue("sendiri", 0.44);
    c.shots([
      S(0, [2.75, 1.48, -0.85], [2.5, 1.42, -0.55], [1.5, 0.92, 0.65]),
      S(cut2, [0.5, 1.28, -0.15], [0.65, 1.24, 0.05], [1.5, 0.92, 1.1]),
    ]);
  },

  adegan_12_tangga_malam: (c) => {
    c.set("custom");
    const flicker = 0.4 + 0.6 * Math.abs(Math.sin(c.tSec * 7.5));
    c.extra(<AmbatuInteriorScene tSec={c.tSec} doorAngle={0} stairFlicker={flicker} nightMode />);
    // Seated on step 3 of the solid 2-story loteng staircase covering ears cleanly
    c.add("ambatu", { character: "ambatu", position: [-2.35, 0.72, -0.52], rotationY: 0, pose: "sitting", expression: "sad", headPitch: 0.3 }, {
      lean: 0.22,
      armL: [0.3, 0.95, 0.12],
      armR: [-0.3, 0.95, 0.12],
      gesture: 0,
    });

    const cut2 = c.cue("seratus", 0.42);
    const cut3 = c.cue("berhenti", 0.74);
    c.shots([
      S(0, [0.3, 1.45, 2.2], [-0.3, 1.4, 1.7], [-2.35, 1.3, -0.52]),
      S(cut2, [-0.85, 1.35, 1.2], [-1.05, 1.32, 0.95], [-2.35, 1.28, -0.52]),
      S(cut3, [-0.9, 1.15, 0.35], [-1.1, 1.18, 0.25], [-2.35, 1.28, -0.52]),
    ]);
  },

  adegan_13_rusdi_ditegur: (c) => {
    c.set("classroom", { whiteboardMode: "normal" });
    const ids = ["fuad", "rusdi", "student_b", "student_a", "ambatu", "extra_g1", "extra_b1", "narrator", "extra_g2"] as const;
    const scoldEnd = c.cue("dikerjakan", 0.38);
    const flinch = jolt(c.sec, scoldEnd, 0.06);

    ids.forEach((id, i) => {
      const isAmbatu = id === "ambatu";
      const isRusdi = id === "rusdi";
      c.add(`s${i}`, {
        character: id,
        position: c.seat(i),
        rotationY: Math.PI,
        pose: "sitting",
        expression: isAmbatu && c.sec >= scoldEnd - 0.1 ? "panicked" : isRusdi ? "sad" : "neutral",
        headPitch: isRusdi ? 0.22 : 0,
      }, {
        type: isAmbatu ? 0.1 : 0.65,
        bob: isAmbatu ? flinch : 0,
        lean: isAmbatu && c.sec >= scoldEnd ? 0.2 : 0,
        gesture: isAmbatu ? 0 : 0.5,
      });
    });

    c.add("teacher", { character: "teacher", position: [0.35, 0, -2.55], rotationY: 0.25, expression: "suspicious" }, {
      talk: c.sec < scoldEnd + 0.3 ? 0.85 : 0,
      lean: 0.15,
      armR: [-0.2, 0.7, 0.4],
      gesture: 0,
    });

    const cut2 = scoldEnd - 0.1;
    const cut3 = c.cue("sesak", 0.68);
    c.shots([
      S(0, [-1.5, 1.5, -3.2], [-1.2, 1.45, -2.95], [0.15, 1.15, -1.6]),
      S(cut2, [0.8, 1.35, -1.1], [0.65, 1.32, -0.95], [0.0, 1.02, 0.92]),
      S(cut3, [-0.75, 1.12, -0.45], [-0.65, 1.1, -0.35], [0.0, 0.88, 0.65]),
    ]);
  },

  adegan_14_pucat_kelas: (c) => {
    c.set("classroom", { whiteboardMode: "normal" });
    const ids = ["fuad", "rusdi", "student_b", "student_a", "ambatu", "extra_g1", "extra_b1", "narrator", "extra_g2"] as const;
    const replyAt = c.cue("Nggak", 0.56);
    ids.forEach((id, i) => {
      const isAmbatu = id === "ambatu";
      c.add(`s${i}`, {
        character: id,
        position: c.seat(i),
        rotationY: Math.PI,
        pose: "sitting",
        expression: isAmbatu ? (c.sec >= replyAt ? "smiling" : "sad") : "neutral",
        headYaw: isAmbatu ? -0.38 : 0,
      }, {
        type: isAmbatu ? 0 : 0.6,
        talk: isAmbatu && c.sec >= replyAt ? 0.65 : 0,
        gesture: isAmbatu ? 0 : 0.5,
      });
    });
    // Teacher stands to the side so BOTH Teacher's face AND Ambatu's face are cleanly framed
    c.add("teacher", { character: "teacher", position: [-1.05, 0, 0.85], rotationY: Math.PI * 0.55, expression: "neutral" }, {
      lean: 0.16,
      talk: c.sec < replyAt ? 0.7 : 0,
      gesture: 0,
    });
    c.shots([
      S(0, [1.15, 1.35, -0.85], [0.95, 1.32, -0.7], [-0.45, 1.12, 0.8]),
    ]);
  },

  adegan_15_ingin_menangis: (c) => {
    c.set("classroom", { whiteboardMode: "normal" });
    const ids = ["fuad", "rusdi", "student_b", "student_a", "ambatu", "extra_g1", "extra_b1", "narrator", "extra_g2"] as const;
    const lookFriend = c.cue("tidak", 0.66);
    const turn = ramp(c.sec, lookFriend, lookFriend + 0.6);
    ids.forEach((id, i) => {
      const isAmbatu = id === "ambatu";
      const isSari = id === "student_a";
      c.add(`s${i}`, {
        character: id,
        position: c.seat(i),
        rotationY: Math.PI,
        pose: "sitting",
        expression: isAmbatu ? (turn > 0.5 ? "neutral" : "sad") : isSari ? "sad" : "neutral",
        headPitch: isAmbatu ? 0.18 * (1 - turn) : isSari ? 0.22 * (1 - 0.5 * turn) : 0,
        headYaw: isAmbatu ? -0.55 * turn : isSari ? 0.35 * turn : 0,
      }, {
        type: isAmbatu || isSari ? 0 : 0.55,
        gesture: isAmbatu || isSari ? 0 : 0.5,
      });
    });

    const cut2 = c.cue("bersalah", 0.35);
    const cut3 = lookFriend - 0.15;
    c.shots([
      S(0, [0.55, 1.24, -0.25], [0.45, 1.22, -0.15], [0.0, 1.06, 0.92]),
      S(cut2, [-0.65, 1.38, -1.35], [-0.75, 1.38, -1.45], [-0.75, 1.06, 0.92]),
      S(cut3, [0.95, 1.42, -1.45], [0.85, 1.38, -1.3], [-0.65, 1.08, 0.92]),
    ]);
  },

  adegan_16_sari_pagar: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} sariGlow={0.3} />);
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);

    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -3.5], rotationY: Math.PI * 0.45, expression: "sad", headPitch: 0.2 }, {
      armL: [0.18, 0.48, 0.34],
      armR: [-0.18, 0.48, 0.34],
      gesture: 0,
    });
    c.extra(<VoxelBackpack position={[-3.22, 0.84, -3.46]} rotation={[0, Math.PI * 0.45, 0]} color="#c95b6b" />);
    // Ambatu watches from across the street (visible in Shot 1!)
    c.add("ambatu", { character: "ambatu", position: [2.8, 0.12, -2.5], rotationY: -Math.PI * 0.45, expression: "neutral", headYaw: 0.15 }, { gesture: 0 });

    const cut2 = c.cue("berdiri", 0.42);
    c.shots([
      S(0, [3.35, 1.48, -1.25], [2.6, 1.42, -1.65], [-2.5, 1.08, -3.4]),
      S(cut2, [-1.95, 1.24, -2.2], [-2.1, 1.22, -2.4], [-3.4, 1.05, -3.5]),
    ]);
  },

  adegan_17_sapa_sari: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} sariGlow={0.35} />);
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    const sariReply = c.cue("Nunggu", 0.42);
    const sepiReply = c.cue("Sepi", 0.78);

    c.add("sari", { character: "student_a", position: [-3.45, 0.12, -3.65], rotationY: Math.PI * 0.35, expression: "sad", headPitch: 0.18 }, {
      armL: [0.18, 0.48, 0.34],
      armR: [-0.18, 0.48, 0.34],
      talk: c.sec >= sariReply && c.sec < sepiReply ? 0.65 : 0,
      gesture: 0,
    });
    c.extra(<VoxelBackpack position={[-3.28, 0.84, -3.5]} rotation={[0, Math.PI * 0.35, 0]} color="#c95b6b" />);
    c.add("ambatu", { character: "ambatu", position: [-3.05, 0.12, -2.55], rotationY: Math.PI * 0.75, expression: "neutral" }, {
      talk: c.sec < sariReply || c.sec >= sepiReply ? 0.6 : 0,
      gesture: 0,
    });
    c.shots([
      S(0, [-1.65, 1.22, -2.0], [-1.75, 1.2, -2.15], [-3.28, 1.12, -3.15]),
    ]);
  },

  adegan_18_jeda_sari_ambatu: (c) => {
    c.set("custom");
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(c.tSec * 8.2));
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} sariGlow={0.7 + flicker * 1.1} sariSilhouettes />);
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);

    const shock = jolt(c.sec, 0.4, 0.045);
    const glance = ramp(c.sec, 2.3, 3.5);
    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -3.85], rotationY: Math.PI * 0.45, expression: "sad", headPitch: 0.18, headYaw: -0.38 * glance }, {
      armL: [0.18, 0.48, 0.34],
      armR: [-0.18, 0.48, 0.34],
      bob: shock,
      gesture: 0,
    });
    c.extra(<VoxelBackpack position={[-3.22, 0.84, -3.8]} rotation={[0, Math.PI * 0.45, 0]} color="#c95b6b" />);
    c.add("ambatu", { character: "ambatu", position: [-3.3, 0.12, -2.95], rotationY: Math.PI * 0.55, expression: "sad", headPitch: 0.18, headYaw: 0.38 * glance }, {
      bob: shock * 0.8,
      gesture: 0,
    });

    // Pulled back so BOTH Ambatu & Sari fit cleanly from head to shoes (never cut off!)
    c.shots([
      S(0, [-1.5, 1.25, -2.5], [-1.6, 1.24, -2.65], [-3.35, 1.1, -3.4]),
      S(2.4, [-1.6, 1.24, -2.2], [-1.7, 1.22, -2.35], [-3.35, 1.12, -3.4]),
    ]);
  },

  adegan_19_aku_juga: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} sariGlow={0.25} />);
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    const sariReply = c.cue("Oh", 0.52);
    const smile = ramp(c.sec, sariReply, sariReply + 0.6);

    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -3.8], rotationY: Math.PI * 0.25, expression: smile > 0.4 ? "smiling" : "sad" }, {
      talk: c.sec >= sariReply ? 0.65 : 0,
      armL: [0.18, 0.48, 0.34],
      armR: [-0.18, 0.48, 0.34],
      gesture: 0,
    });
    c.extra(<VoxelBackpack position={[-3.28, 0.84, -3.62]} rotation={[0, Math.PI * 0.25, 0]} color="#c95b6b" />);
    c.add("ambatu", { character: "ambatu", position: [-3.2, 0.12, -2.85], rotationY: Math.PI * 0.78, expression: smile > 0.5 ? "smiling" : "neutral" }, {
      talk: c.sec < sariReply ? 0.6 : 0,
      gesture: 0,
    });

    c.shots([
      S(0, [-1.65, 1.22, -2.25], [-1.75, 1.2, -2.4], [-3.3, 1.14, -3.3]),
    ]);
  },

  adegan_20_jendela_rongawi: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} windowSilhouettes />);
    c.add("ambatu", { character: "ambatu", position: [-3.15, 0.12, -1.0 - c.t * 5.2], rotationY: Math.PI, expression: "neutral" }, { walk: 0.8, walkSpeed: 1.2, gesture: 0 });
    c.add("sari", { character: "student_a", position: [-3.8, 0.12, -1.2 - c.t * 5.2], rotationY: Math.PI, expression: "neutral" }, { walk: 0.8, walkSpeed: 1.2, gesture: 0 });

    const cut2 = c.cue("jendela", 0.42);
    const cut3 = c.cue("luarnya", 0.75);
    c.shots([
      S(0, [-1.65, 1.32, -4.5], [-1.75, 1.35, -7.2], [-3.45, 1.12, -1.5], [-3.45, 1.12, -4.0]),
      S(cut2, [-1.4, 1.65, -7.5], [-1.2, 2.35, -9.5], [-5.8, 1.7, -12.5], [-5.8, 1.7, -15.0]),
      S(cut3, [0.5, 2.6, -4.5], [0.8, 2.75, -6.5], [-3.5, 1.4, -12.5]),
    ]);
  },

  adegan_21_rumah_masa_depan: (c) => {
    c.set("custom");
    const doorOpen = ramp(c.sec, 0.4, 2.0) * 1.15;
    const walkIn = ramp(c.sec, 0.9, 4.2);
    c.extra(<FutureHomeScene tSec={c.tSec} doorAngle={doorOpen} />);
    // Ambatu walks cleanly forward (-Z) through the open doorway into his warm new home
    c.add("ambatu", {
      character: "ambatu",
      position: [-2.2, 0, 4.5 - walkIn * 2.4],
      rotationY: Math.PI,
      expression: "smiling",
    }, {
      walk: walkIn > 0.02 && walkIn < 0.96 ? 0.75 : 0,
      walkSpeed: 1.15,
      armR: [-0.15 * (1 - walkIn), 0.45 * (1 - walkIn), 0.35 * (1 - walkIn)],
      gesture: 0,
    });

    const cut2 = c.cue("ringan", 0.48);
    c.shots([
      S(0, [-0.85, 1.35, 1.6], [-1.05, 1.35, 1.9], [-2.15, 1.15, 3.6]),
      S(cut2, [-0.3, 1.45, 0.6], [-0.6, 1.4, 1.0], [-1.2, 1.1, 2.0], [0.0, 1.1, 1.4]),
    ]);
  },

  adegan_22_penutup: (c) => {
    c.set("custom");
    c.extra(<RongawiNeighborhood tSec={c.tSec} traffic={false} />);
    c.extra(<DustMotes tSec={c.tSec} center={[-3.0, 1.5, -3.0]} spread={[4, 2, 6]} count={26} color="#ffe8c2" opacity={0.5} />);

    c.add("ambatu", { character: "ambatu", position: [-3.15, 0.12, -1.5 - c.t * 3.8], rotationY: Math.PI, expression: "smiling" }, { walk: 0.78, walkSpeed: 1.15, gesture: 0 });
    c.add("sari", { character: "student_a", position: [-3.8, 0.12, -1.7 - c.t * 3.8], rotationY: Math.PI, expression: "smiling" }, { walk: 0.78, walkSpeed: 1.15, gesture: 0 });

    const cut2 = c.cue("bukan", 0.42);
    c.shots([
      S(0, [-1.5, 1.32, -4.5], [-1.6, 1.35, -6.2], [-3.45, 1.15, -2.0], [-3.45, 1.15, -3.4]),
      S(cut2, [-3.45, 1.65, 0.2], [-3.45, 2.1, -1.6], [-3.45, 1.15, -5.0], [-3.45, 1.2, -8.0]),
    ]);
  },
};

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
    setName: "classroom" as "street" | "classroom" | "custom",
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
  } else if (st.setName === "classroom") {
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
          <RongawiNeighborhood tSec={tSec} />
          {cast}
          {extras}
        </group>
      ) : st.setName === "custom" ? (
        <group>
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

export const _helpers = { pulse, yawTo };
