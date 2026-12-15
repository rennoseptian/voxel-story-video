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
import { Corridor, FallingLeaves, SchoolYard, StreetLife } from "../engine/scenes/SceneryLife";
import {
  DustMotes,
  IceCreamCone,
  RongawiGate,
  RongawiHouseFacade,
  RongawiHouseInterior,
  VolumetricLightShaft,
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
  set: (name: "street" | "classroom" | "house_interior", classroom?: Partial<ClassroomProps>) => void;
  shots: (list: Shot[]) => void;
  extra: (node: React.ReactNode) => void;
  seat: (i: number) => V3;
};

type SceneFn = (c: Ctx) => void;

const SCENES: Record<string, SceneFn> = {
  adegan_01_pulang_lari: (c) => {
    c.set("street");
    // Kids running home happily along pavements (|x| = 3.2 / 3.85, y = 0.12)
    c.add("kid1", { character: "fuad", position: [3.2, 0.12, -2.5 - c.t * 4.5], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.3 });
    c.add("kid2", { character: "extra_g1", position: [3.85, 0.12, -3.2 - c.t * 4.2], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.2 });
    c.add("kid3", { character: "student_b", position: [-3.2, 0.12, -2.0 - c.t * 4.0], rotationY: Math.PI, expression: "smiling" }, { walk: 1, walkSpeed: 2.1 });
    // Ambatu walks slower behind them
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 1.5 - c.t * 2.1], rotationY: Math.PI, expression: "neutral" }, { walk: 0.75, walkSpeed: 1.15, lean: 0.08 });
    c.extra(<DustMotes tSec={c.tSec} center={[2.0, 1.5, -1.0]} spread={[5, 2, 6]} count={20} />);
    c.shots([
      S(0, [0.4, 2.0, 5.8], [1.5, 1.55, 3.6], [2.4, 1.2, -3.5], [3.1, 1.1, -0.4]),
    ]);
  },

  adegan_02_pelukan_eskrim: (c) => {
    c.set("street");
    // Mother hugging child on left pavement
    c.add("ibu_peluk", { character: "teacher", position: [-3.4, 0.12, -1.6], rotationY: 0.35, expression: "smiling" }, { lean: 0.22, armL: [0.3, 0.55, 0.35], armR: [-0.3, 0.55, 0.35] });
    c.add("anak_peluk", { character: "extra_b1", position: [-3.4, 0.12, -1.18], rotationY: Math.PI * 0.85, expression: "smiling" }, { lean: 0.18, armL: [0.25, 0.45, 0.3], armR: [-0.25, 0.45, 0.3] });
    // Father & child with ice cream on right pavement (facing camera)
    c.add("ayah_es", { character: "paksuki", position: [3.75, 0.12, -2.4 + c.t * 1.2], rotationY: 0.15, expression: "smiling" }, { walk: 0.7, walkSpeed: 1.1 });
    c.add("anak_es", { character: "extra_g1", position: [3.2, 0.12, -2.2 + c.t * 1.2], rotationY: -0.15, expression: "smiling" }, { walk: 0.7, walkSpeed: 1.1, armR: [0, 0.5, 0.35] });
    c.extra(<IceCreamCone position={[3.05, 0.92, -1.85 + c.t * 1.2]} flavor="pink" />);
    // Ambatu looking from behind
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 1.4 - c.t * 1.0], rotationY: Math.PI, expression: "neutral", headYaw: -0.25 }, { walk: 0.55, walkSpeed: 0.9 });

    const cut2 = c.cue("es", 0.52);
    c.shots([
      S(0, [-1.8, 1.45, 0.2], [-2.0, 1.35, -0.3], [-3.4, 1.1, -1.4]),
      S(cut2, [2.1, 1.35, -0.3], [2.2, 1.3, -0.7], [3.4, 1.08, -1.9]),
    ]);
  },

  adegan_03_capek_nak: (c) => {
    c.set("street");
    c.extra(<RongawiGate position={[-4.25, 0.12, -1.8]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    c.add("ibu", { character: "student_a", position: [-3.7, 0.12, -1.9], rotationY: Math.PI * 0.25, expression: "smiling" }, { lean: 0.2, armR: [-0.1, 0.65, 0.45], talk: pulse(c.sec, c.cue("Capek", 0.55), 0.15, 0.9) });
    c.add("anak", { character: "extra_g2", position: [-3.2, 0.12, -1.55], rotationY: -Math.PI * 0.35, expression: "smiling", headPitch: -0.1 });
    // Ambatu passing in foreground
    c.add("ambatu", { character: "ambatu", position: [3.15, 0.12, 1.2 - c.t * 2.0], rotationY: Math.PI, expression: "neutral", headYaw: 0.45 }, { walk: 0.75, walkSpeed: 1.2 });
    c.shots([
      S(0, [-2.1, 1.35, -0.2], [1.4, 1.35, 0.6], [-3.4, 1.15, -1.7], [2.4, 1.1, -0.2]),
    ]);
  },

  adegan_04_kecuali_aku: (c) => {
    c.set("street");
    // Other kids running away in background
    c.add("kid_bg1", { character: "fuad", position: [3.2, 0.12, -4.5 - c.t * 4.5], rotationY: Math.PI }, { walk: 1, walkSpeed: 2.2 });
    c.add("kid_bg2", { character: "student_b", position: [3.85, 0.12, -5.2 - c.t * 4.0], rotationY: Math.PI }, { walk: 1, walkSpeed: 2.0 });
    // Ambatu stops and looks down (camera in FRONT so face is visible)
    const sadAt = c.cue("Ambatu", 0.62);
    const isSad = c.sec >= sadAt - 0.5;
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 0.2], rotationY: Math.PI * 0.85, expression: isSad ? "sad" : "neutral", headPitch: ramp(c.sec, sadAt - 0.4, sadAt + 0.5) * 0.25 }, { lean: ramp(c.sec, sadAt - 0.4, sadAt + 0.5) * 0.12 });
    c.shots([
      S(0, [2.1, 1.35, -1.6], [2.2, 1.32, -1.2], [3.2, 1.15, 0.2]),
      S(sadAt - 0.3, [2.45, 1.26, -0.65], [2.55, 1.24, -0.55], [3.2, 1.2, 0.2]),
    ]);
  },

  adegan_05_gatot_ajak: (c) => {
    c.set("street");
    const wave = pulse(c.sec, c.cue("pulang", 0.25), 0.2, 1.2);
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 0.2], rotationY: Math.PI * 0.35, expression: "neutral", headYaw: -0.2 });
    c.add("gatot", { character: "fuad", position: [3.75, 0.12, -0.5], rotationY: -Math.PI * 0.25, expression: "smiling" }, { talk: 0.75, armR: [0.1, 0.85 * wave, 0.2], bob: wave * 0.04 });
    c.shots([
      S(0, [2.05, 1.22, -1.25], [2.15, 1.2, -1.05], [3.45, 1.12, -0.15]),
    ]);
  },

  adegan_06_tolak_gatot: (c) => {
    c.set("street");
    const tGatot = c.cue("Kamu", 0.45);
    const tWalk = c.cue("ikut", 0.78);
    const ambatuTalk = c.sec < tGatot ? 0.65 : 0;
    const gatotTalk = c.sec >= tGatot && c.sec < tWalk + 0.4 ? 0.7 : 0;
    const walkAway = ramp(c.sec, tWalk, tWalk + 0.6);

    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, 0.2 - walkAway * 1.6], rotationY: Math.PI * (0.45 + walkAway * 0.55), expression: "neutral" }, { talk: ambatuTalk, walk: walkAway * 0.75, walkSpeed: 1.2 });
    c.add("gatot", { character: "fuad", position: [3.75, 0.12, -0.5], rotationY: -Math.PI * 0.2, expression: gatotTalk > 0 ? "smiling" : "neutral" }, { talk: gatotTalk, armR: [0, 0.7 * ramp(c.sec, tWalk - 0.2, tWalk + 0.3), 0.2] });

    c.shots([
      S(0, [2.15, 1.22, -0.9], [2.2, 1.2, -0.8], [3.2, 1.16, 0.2]),
      S(tGatot - 0.1, [2.25, 1.22, -1.65], [2.35, 1.2, -1.45], [3.75, 1.16, -0.5]),
      S(tWalk - 0.1, [2.0, 1.4, -2.5], [2.1, 1.45, -3.1], [3.2, 1.1, -0.6], [3.2, 1.1, -1.6]),
    ]);
  },

  adegan_07_gang_rumah: (c) => {
    c.set("street");
    // House looms ahead on the left side of the road
    c.extra(<RongawiHouseFacade position={[-5.2, 0.12, -9.5]} rotationY={Math.PI / 2} tSec={c.tSec} flicker={0.25} />);
    c.extra(<FallingLeaves t={c.tSec} box={{ x: [-5, 4], y: [0.5, 4], z: [-10, 2] }} count={16} />);
    c.add("ambatu", { character: "ambatu", position: [-3.2, 0.12, 1.5 - c.t * 4.8], rotationY: Math.PI, expression: "sad", headPitch: 0.2 }, { walk: 0.7, walkSpeed: 1.1, lean: 0.12 });

    const cut2 = c.cue("rumahku", 0.55);
    c.shots([
      S(0, [-2.1, 1.45, 3.3], [-2.2, 1.4, 0.4], [-3.2, 1.1, -1.5], [-3.4, 1.1, -4.5]),
      S(cut2, [-1.0, 1.6, -1.0], [-1.3, 1.5, -2.5], [-4.5, 1.4, -8.5]),
    ]);
  },

  adegan_08_pintu_berat: (c) => {
    c.set("street");
    const flicker = 0.35 + 0.55 * Math.abs(Math.sin(c.tSec * 7.2));
    c.extra(<RongawiHouseFacade position={[0, 0, -2.6]} rotationY={0} doorAngle={0} flicker={flicker} showSilhouettes={true} tSec={c.tSec} />);
    // Ambatu stands on porch facing the heavy door
    const reach = ramp(c.sec, c.cue("berat", 0.32), c.cue("berat", 0.32) + 0.8);
    c.add("ambatu", { character: "ambatu", position: [-0.25, 0.24, -1.55], rotationY: Math.PI, expression: "sad", headPitch: 0.12 }, { lean: 0.08, armR: [-0.15 * reach, 0.55 * reach, 0.4 * reach] });

    const cut2 = c.cue("berat", 0.35);
    const cut3 = c.cue("ayah", 0.68);
    c.shots([
      S(0, [1.1, 1.45, 0.4], [0.9, 1.4, -0.1], [-0.1, 1.25, -2.2]),
      S(cut2, [0.75, 1.25, -1.0], [0.65, 1.22, -1.15], [0.22, 1.18, -2.55]),
      S(cut3, [-0.9, 1.45, -0.6], [-0.7, 1.45, -0.9], [1.2, 1.5, -2.5]),
    ]);
  },

  adegan_09_jeda_pintu: (c) => {
    c.set("street");
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(c.tSec * 8.5));
    const openDoor = ramp(c.sec, 2.3, 4.7) * 0.28;
    c.extra(<RongawiHouseFacade position={[0, 0, -2.6]} rotationY={0} doorAngle={openDoor} flicker={flicker} showSilhouettes={true} tSec={c.tSec} />);
    const breath = Math.sin(c.sec * 1.4) * 0.04;
    c.add("ambatu", { character: "ambatu", position: [-0.2, 0.24, -1.6], rotationY: Math.PI * 0.9, expression: "sad", headPitch: 0.16 + breath }, { lean: 0.08, armR: [-0.1, 0.58, 0.42] });

    c.shots([
      S(0, [0.85, 1.32, -0.75], [0.78, 1.3, -0.92], [-0.15, 1.22, -1.8]),
      S(2.4, [0.8, 1.28, -1.05], [0.65, 1.26, -1.2], [-0.08, 1.2, -1.95]),
    ]);
  },

  adegan_10_menyelinap: (c) => {
    c.set("house_interior");
    const doorClose = (1 - ramp(c.sec, 0.4, 2.2)) * 0.55;
    c.extra(<RongawiHouseInterior tSec={c.tSec} doorAngle={doorClose} stairFlicker={0.3} />);
    c.extra(<VolumetricLightShaft position={[-2.0, 1.2, 1.8]} rotation={[0.2, 0.3, 0]} size={[1.1, 2.6]} color="#ffd599" opacity={0.18 * (0.4 + doorClose)} tSec={c.tSec} />);
    c.extra(<DustMotes tSec={c.tSec} center={[-1.6, 1.2, 1.4]} spread={[2.5, 1.8, 2.5]} count={22} />);

    const sneak = ramp(c.sec, 0, 2.5);
    c.add("ambatu", { character: "ambatu", position: [-1.8, 0, 1.9 - sneak * 0.9], rotationY: Math.PI, expression: "sad", headPitch: 0.2 }, { walk: sneak < 0.95 ? 0.45 : 0, walkSpeed: 0.8, lean: 0.18 });

    const cut2 = c.cue("keributan", 0.56);
    c.shots([
      S(0, [-0.5, 1.45, -0.5], [-0.8, 1.4, -0.1], [-1.9, 1.1, 1.8]),
      S(cut2, [-0.9, 0.55, 0.7], [-1.0, 0.5, 0.9], [-1.7, 0.25, 1.35]),
    ]);
  },

  adegan_11_makan_sendiri: (c) => {
    c.set("house_interior");
    c.extra(<RongawiHouseInterior tSec={c.tSec} doorAngle={0} stairFlicker={0.15} />);
    const replyAt = c.cue("Iya", 0.74);
    const talk = c.sec >= replyAt && c.sec <= replyAt + 0.9 ? 0.6 : 0;
    c.add("ambatu", { character: "ambatu", position: [1.2, 0, 0.08], rotationY: Math.PI, pose: "sitting", expression: "sad", headPitch: 0.24 }, { lean: 0.12, talk });

    const cut2 = c.cue("sendiri", 0.45);
    c.shots([
      S(0, [2.3, 1.45, -1.8], [2.1, 1.4, -1.5], [1.2, 0.95, -0.2]),
      S(cut2, [0.4, 1.25, -1.2], [0.55, 1.22, -1.0], [1.2, 0.95, 0.08]),
    ]);
  },

  adegan_12_tangga_malam: (c) => {
    c.set("house_interior");
    const flicker = 0.4 + 0.6 * Math.abs(Math.sin(c.tSec * 7.5));
    c.extra(<RongawiHouseInterior tSec={c.tSec} doorAngle={0} stairFlicker={flicker} />);
    // Ambatu sits huddled on the stairs covering his ears
    c.add("ambatu", { character: "ambatu", position: [-2.2, 0.42, -2.55], rotationY: 0, pose: "sitting", expression: "sad", headPitch: 0.35 }, {
      lean: 0.28,
      armL: [0.35, 1.05, 0.25],
      armR: [-0.35, 1.05, 0.25],
    });

    const cut2 = c.cue("seratus", 0.42);
    const cut3 = c.cue("berhenti", 0.72);
    c.shots([
      S(0, [-0.6, 1.35, -0.5], [-0.85, 1.28, -0.8], [-2.2, 0.95, -2.55]),
      S(cut2, [-0.9, 1.2, -0.95], [-1.15, 1.16, -1.2], [-2.2, 1.0, -2.55]),
      S(cut3, [-2.85, 1.0, -1.5], [-2.75, 1.02, -1.65], [-2.2, 1.02, -2.55]),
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
        headPitch: isRusdi ? 0.25 : 0,
      }, {
        type: isAmbatu ? 0.2 : 0.65,
        bob: isAmbatu ? flinch : 0,
        lean: isAmbatu && c.sec >= scoldEnd ? 0.22 : 0,
      });
    });

    c.add("teacher", { character: "teacher", position: [0.1, 0, -2.7], rotationY: 0, expression: "suspicious" }, {
      talk: c.sec < scoldEnd + 0.3 ? 0.85 : 0,
      lean: 0.15,
      armR: [-0.2, 0.7, 0.4],
    });

    const cut2 = scoldEnd - 0.1;
    const cut3 = c.cue("sesak", 0.68);
    c.shots([
      S(0, [-0.8, 1.65, -2.8], [-0.5, 1.55, -2.5], [0.0, 1.15, -1.2]),
      S(cut2, [0.7, 1.35, -1.1], [0.55, 1.3, -0.95], [0.0, 1.0, 0.92]),
      S(cut3, [-0.65, 1.05, -0.25], [-0.55, 1.02, -0.15], [0.0, 0.82, 0.7]),
    ]);
  },

  adegan_14_pucat_kelas: (c) => {
    c.set("classroom", { whiteboardMode: "normal" });
    const ids = ["fuad", "rusdi", "student_b", "student_a", "ambatu", "extra_g1", "extra_b1", "narrator", "extra_g2"] as const;
    const replyAt = c.cue("Nggak", 0.58);
    ids.forEach((id, i) => {
      const isAmbatu = id === "ambatu";
      c.add(`s${i}`, {
        character: id,
        position: c.seat(i),
        rotationY: Math.PI,
        pose: "sitting",
        expression: isAmbatu ? (c.sec >= replyAt ? "smiling" : "sad") : "neutral",
        headYaw: isAmbatu ? -0.35 : 0,
      }, {
        type: isAmbatu ? 0 : 0.6,
        talk: isAmbatu && c.sec >= replyAt ? 0.65 : 0,
      });
    });
    c.add("teacher", { character: "teacher", position: [-0.85, 0, 0.35], rotationY: Math.PI * 0.45, expression: "neutral" }, {
      lean: 0.18,
      talk: c.sec < replyAt ? 0.7 : 0,
    });
    c.shots([
      S(0, [-1.1, 1.38, -1.35], [-0.9, 1.32, -1.05], [-0.35, 1.05, 0.65]),
    ]);
  },

  adegan_15_ingin_menangis: (c) => {
    c.set("classroom", { whiteboardMode: "normal" });
    const ids = ["fuad", "rusdi", "student_b", "student_a", "ambatu", "extra_g1", "extra_b1", "narrator", "extra_g2"] as const;
    const lookFriend = c.cue("tidak", 0.68);
    ids.forEach((id, i) => {
      const isAmbatu = id === "ambatu";
      const isSari = id === "student_a";
      c.add(`s${i}`, {
        character: id,
        position: c.seat(i),
        rotationY: Math.PI,
        pose: "sitting",
        expression: isAmbatu || isSari ? "sad" : "neutral",
        headPitch: isAmbatu ? 0.2 * (1 - ramp(c.sec, lookFriend, lookFriend + 0.6)) : isSari ? 0.25 : 0,
        headYaw: isAmbatu ? -0.55 * ramp(c.sec, lookFriend, lookFriend + 0.6) : 0,
      }, {
        type: isAmbatu || isSari ? 0 : 0.55,
      });
    });

    const cut2 = c.cue("bersalah", 0.35);
    const cut3 = lookFriend - 0.15;
    c.shots([
      S(0, [0.45, 1.18, -0.15], [0.38, 1.16, -0.05], [0.0, 1.05, 0.92]),
      S(cut2, [-0.5, 1.35, -1.4], [-0.7, 1.35, -1.6], [-0.75, 1.05, 0.92]),
      S(cut3, [1.1, 1.45, -1.65], [0.95, 1.4, -1.45], [-0.75, 1.05, 0.92]),
    ]);
  },

  adegan_16_sari_pagar: (c) => {
    c.set("street");
    c.extra(<RongawiGate position={[-4.2, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    c.extra(<RongawiHouseFacade position={[-6.8, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} flicker={0.25} />);
    c.extra(<FallingLeaves t={c.tSec} box={{ x: [-5, 4], y: [0.5, 4], z: [-7, 1] }} count={18} />);

    // Sari hugs her backpack in front of closed gate
    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -3.5], rotationY: Math.PI * 0.45, expression: "sad", headPitch: 0.2 }, {
      armL: [0.3, 0.52, 0.35],
      armR: [-0.3, 0.52, 0.35],
    });
    c.extra(<VoxelBackpack position={[-3.18, 0.86, -3.45]} rotation={[0, Math.PI * 0.45, 0]} color="#c95b6b" />);
    // Ambatu notices from across the street
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, -2.5], rotationY: -Math.PI * 0.55, expression: "neutral", headYaw: 0.15 });

    const cut2 = c.cue("tasnya", 0.56);
    c.shots([
      S(0, [-2.0, 1.4, -0.6], [-2.15, 1.35, -1.1], [-3.4, 1.08, -3.5]),
      S(cut2, [-2.15, 1.24, -2.1], [-2.25, 1.22, -2.35], [-3.4, 1.05, -3.5]),
    ]);
  },

  adegan_17_sapa_sari: (c) => {
    c.set("street");
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    c.extra(<RongawiHouseFacade position={[-6.8, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} flicker={0.3} />);
    const sariReply = c.cue("Nunggu", 0.42);
    const sepiReply = c.cue("Sepi", 0.78);

    c.add("sari", { character: "student_a", position: [-3.45, 0.12, -3.6], rotationY: Math.PI * 0.35, expression: "sad", headPitch: 0.18 }, {
      armL: [0.3, 0.52, 0.35],
      armR: [-0.3, 0.52, 0.35],
      talk: c.sec >= sariReply && c.sec < sepiReply ? 0.65 : 0,
    });
    c.extra(<VoxelBackpack position={[-3.26, 0.86, -3.45]} rotation={[0, Math.PI * 0.35, 0]} color="#c95b6b" />);
    c.add("ambatu", { character: "ambatu", position: [-3.1, 0.12, -2.55], rotationY: Math.PI * 0.75, expression: "neutral" }, {
      talk: c.sec < sariReply || c.sec >= sepiReply ? 0.6 : 0,
    });
    c.shots([
      S(0, [-2.15, 1.22, -1.9], [-2.2, 1.2, -2.1], [-3.28, 1.12, -3.1]),
    ]);
  },

  adegan_18_jeda_sari_ambatu: (c) => {
    c.set("street");
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(c.tSec * 8.2));
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    c.extra(<RongawiHouseFacade position={[-6.8, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} flicker={flicker} showSilhouettes={true} />);
    c.extra(<FallingLeaves t={c.tSec} box={{ x: [-5, 2], y: [0.4, 3.8], z: [-6, -1] }} count={20} />);

    // Both stand quietly side by side at Sari's gate during the 5s "Gila kamu!" argument audio
    const glance = ramp(c.sec, 2.2, 3.4);
    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -3.8], rotationY: Math.PI * 0.45, expression: "sad", headPitch: 0.15, headYaw: -0.35 * glance }, {
      armL: [0.3, 0.52, 0.35],
      armR: [-0.3, 0.52, 0.35],
    });
    c.extra(<VoxelBackpack position={[-3.18, 0.86, -3.76]} rotation={[0, Math.PI * 0.45, 0]} color="#c95b6b" />);
    c.add("ambatu", { character: "ambatu", position: [-3.35, 0.12, -2.95], rotationY: Math.PI * 0.55, expression: "sad", headPitch: 0.18, headYaw: 0.35 * glance });

    c.shots([
      S(0, [-2.35, 1.26, -2.9], [-2.4, 1.24, -3.05], [-3.38, 1.12, -3.38]),
      S(2.5, [-2.35, 1.24, -2.4], [-2.4, 1.22, -2.55], [-3.38, 1.15, -3.38]),
    ]);
  },

  adegan_19_aku_juga: (c) => {
    c.set("street");
    c.extra(<RongawiGate position={[-4.25, 0.12, -3.5]} rotationY={Math.PI / 2} tSec={c.tSec} />);
    const sariReply = c.cue("Oh", 0.52);
    const smile = ramp(c.sec, sariReply, sariReply + 0.6);

    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -3.75], rotationY: Math.PI * 0.25, expression: smile > 0.4 ? "smiling" : "sad" }, {
      talk: c.sec >= sariReply ? 0.65 : 0,
      armL: [0.3, 0.52, 0.35],
      armR: [-0.3, 0.52, 0.35],
    });
    c.extra(<VoxelBackpack position={[-3.26, 0.86, -3.56]} rotation={[0, Math.PI * 0.25, 0]} color="#c95b6b" />);
    c.add("ambatu", { character: "ambatu", position: [-3.2, 0.12, -2.85], rotationY: Math.PI * 0.78, expression: smile > 0.5 ? "smiling" : "neutral" }, {
      talk: c.sec < sariReply ? 0.6 : 0,
    });

    c.shots([
      S(0, [-2.15, 1.22, -2.25], [-2.2, 1.2, -2.4], [-3.3, 1.15, -3.3]),
    ]);
  },

  adegan_20_jendela_rongawi: (c) => {
    c.set("street");
    c.extra(<RongawiHouseFacade position={[-6.4, 0.12, -5.0]} rotationY={Math.PI / 2} tSec={c.tSec} flicker={0.2} showSilhouettes={true} />);
    c.extra(<RongawiHouseFacade position={[-6.4, 0.12, -12.0]} rotationY={Math.PI / 2} tSec={c.tSec} flicker={0.1} />);
    c.extra(<FallingLeaves t={c.tSec} box={{ x: [-5, 4], y: [0.5, 4], z: [-14, 0] }} count={22} />);

    c.add("ambatu", { character: "ambatu", position: [-3.15, 0.12, -1.0 - c.t * 5.2], rotationY: Math.PI, expression: "neutral" }, { walk: 0.8, walkSpeed: 1.2 });
    c.add("sari", { character: "student_a", position: [-3.8, 0.12, -1.2 - c.t * 5.2], rotationY: Math.PI, expression: "neutral" }, { walk: 0.8, walkSpeed: 1.2 });

    const cut2 = c.cue("jendela", 0.42);
    const cut3 = c.cue("luarnya", 0.75);
    c.shots([
      S(0, [-1.4, 1.35, 0.6], [-1.6, 1.4, -2.2], [-3.45, 1.12, -2.0], [-3.45, 1.12, -4.5]),
      S(cut2, [-1.2, 1.5, -2.5], [-0.5, 2.75, -4.5], [-5.5, 1.6, -6.5], [-5.8, 1.7, -10.5]),
      S(cut3, [0.5, 2.8, -3.5], [0.8, 2.9, -5.5], [-3.5, 1.4, -9.5]),
    ]);
  },

  adegan_21_rumah_masa_depan: (c) => {
    c.set("house_interior");
    const doorOpen = ramp(c.sec, 0.5, 2.3) * 1.15;
    const walkIn = ramp(c.sec, 1.1, 4.4);
    c.extra(<RongawiHouseInterior tSec={c.tSec} doorAngle={doorOpen} futureMode={true} />);
    c.add("ambatu", {
      character: "ambatu",
      position: [-2.2, 0, 2.8 - walkIn * 2.1],
      rotationY: Math.PI,
      expression: "smiling",
    }, {
      walk: walkIn > 0.02 && walkIn < 0.96 ? 0.75 : 0,
      walkSpeed: 1.15,
      armR: [-0.15 * (1 - walkIn), 0.45 * (1 - walkIn), 0.35 * (1 - walkIn)],
    });

    const cut2 = c.cue("ringan", 0.48);
    c.shots([
      S(0, [-0.85, 1.35, 0.2], [-1.05, 1.35, 0.5], [-2.15, 1.15, 2.2]),
      S(cut2, [-0.5, 1.45, -0.5], [-0.8, 1.4, -0.1], [-2.2, 1.15, 1.3]),
    ]);
  },

  adegan_22_penutup: (c) => {
    c.set("street");
    c.extra(<FallingLeaves t={c.tSec} box={{ x: [-5, 4], y: [0.5, 4], z: [-10, 2] }} count={22} />);
    c.extra(<DustMotes tSec={c.tSec} center={[-3.0, 1.5, -3.0]} spread={[4, 2, 6]} count={26} color="#ffe8c2" opacity={0.5} />);

    c.add("ambatu", { character: "ambatu", position: [-3.15, 0.12, -1.5 - c.t * 3.8], rotationY: Math.PI, expression: "smiling" }, { walk: 0.78, walkSpeed: 1.15 });
    c.add("sari", { character: "student_a", position: [-3.8, 0.12, -1.7 - c.t * 3.8], rotationY: Math.PI, expression: "smiling" }, { walk: 0.78, walkSpeed: 1.15 });

    const cut2 = c.cue("bukan", 0.45);
    c.shots([
      S(0, [-1.5, 1.32, -0.2], [-1.6, 1.35, -1.8], [-3.45, 1.15, -2.5], [-3.45, 1.15, -3.8]),
      S(cut2, [-3.45, 1.55, 0.2], [-3.45, 1.85, -1.2], [-3.45, 1.15, -5.0], [-3.45, 1.2, -7.5]),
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
    setName: "classroom" as "street" | "classroom" | "house_interior",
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
      ) : st.setName === "house_interior" ? (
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
