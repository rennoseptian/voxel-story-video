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
  gait,
  cruiseDistance,
} from "../engine/choreography/motion";
import { CITY, RongawiCity, RongawiCityProps } from "../world/RongawiCity";
import { DustMotes } from "./RongawiProps";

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

export type Ctx = {
  sid: string;
  sec: number;
  t: number;
  tSec: number;
  speechSec: number;
  /** Length of the whole block slot in seconds (speech + pause); c.t runs 0..1 across it. */
  slotSec: number;
  fps: number;
  speaker: string;
  cue: (key: string, fallbackFrac?: number, nth?: number) => number;
  add: (key: string, props: Omit<BlockyCharacterProps, "anim">, anim?: Partial<CharacterAnim>) => void;
  city: (props: Partial<RongawiCityProps>) => void;
  inClassroom: () => void;
  shots: (list: Shot[]) => void;
  extra: (node: React.ReactNode) => void;
  seat: (i: number) => V3;
};

/** Both house models have a 0.22 m raised interior floor behind the door; returns Ambatu's foot height for local z. */
const plinthY = (z: number, edge: number) => 0.22 * Math.max(0, Math.min(1, (edge - z) / 0.25));

type SceneFn = (c: Ctx) => void;

const SCENES: Record<string, SceneFn> = {
  adegan_01_pulang_lari: (c) => {
    c.city({ traffic: true });
    // Schoolmates running cheerfully out of School Gate down Main Street North -> South
    c.add("kid1", { character: "fuad", position: [3.12, 0.12, -41.8 + c.t * 8.2], rotationY: 0, expression: "smiling" }, { ...gait(8.2 / c.slotSec, 1) });
    c.add("kid2", { character: "extra_g1", position: [3.68, 0.12, -40.6 + c.t * 7.6], rotationY: 0, expression: "smiling" }, { ...gait(7.6 / c.slotSec, 1) });
    c.add("kid3", { character: "student_b", position: [-3.2, 0.12, -41.0 + c.t * 7.2], rotationY: 0, expression: "smiling" }, { ...gait(7.2 / c.slotSec, 1) });
    c.add("ambatu", { character: "ambatu", position: [3.18, 0.12, -45.0 + c.t * 4.4], rotationY: 0, expression: "neutral" }, { ...gait(4.4 / c.slotSec, 0.75), lean: 0.06, gesture: 0 });
    c.extra(<DustMotes tSec={c.tSec} center={[2.0, 1.5, -37.0]} spread={[5, 2, 6]} count={18} />);
    c.shots([
      S(0, [1.0, 1.85, -27.0], [1.55, 1.55, -29.2], [2.2, 1.15, -38.0], [2.85, 1.1, -35.0]),
    ]);
  },

  adegan_02_pelukan_eskrim: (c) => {
    c.city({ traffic: false });
    // Mother hugging child physically with clean cheek-to-shoulder stagger (no head/arm Z-fighting)
    c.add("ibu_peluk", { character: "ibu", position: [-3.42, 0.12, -22.26], rotationY: 0.16, pose: "hug", expression: "smiling" }, { lean: 0.04, gesture: 0 });
    c.add("anak_peluk", { character: "extra_b1", position: [-3.26, 0.12, -21.66], rotationY: Math.PI * 0.94, pose: "hug", expression: "smiling" }, { lean: 0.04, gesture: 0 });

    // Father & daughter walking with physically hand-held pink ice cream cone on East sidewalk
    const walkEs = c.t;
    c.add("ayah_es", { character: "paksuki", position: [3.78, 0.12, -24.4 + walkEs * 2.2], rotationY: 0.05, expression: "smiling" }, { ...gait(2.2 / c.slotSec, 0.7), gesture: 0 });
    c.add("anak_es", { character: "extra_g1", position: [3.16, 0.12, -24.7 + walkEs * 2.2], rotationY: -0.15, pose: "holding_icecream", showIceCream: "pink", expression: "smiling" }, { ...gait(2.2 / c.slotSec, 0.7), gesture: 0 });

    const cut2 = c.cue("ayahnya", 0.5);
    c.shots([
      S(0, [-1.75, 1.22, -21.5], [-1.85, 1.2, -21.4], [-3.35, 1.08, -21.98]),
      S(cut2, [1.65, 1.26, -20.0], [1.75, 1.24, -20.2], [3.45, 1.06, -23.6], [3.45, 1.06, -22.0]),
    ]);
  },

  adegan_03_capek_nak: (c) => {
    c.city({ traffic: false });
    // Mother with handkerchief reaching straight forward-up gently to wipe child's brow at Sari's Gate
    c.add("ibu", { character: "ibu", position: [-3.22, 0.12, -17.85], rotationY: -0.35, showHandkerchief: true, expression: "smiling" }, {
      lean: 0.12,
      armR: [-1.45, 0, -0.22],
      talk: pulse(c.sec, c.cue("Capek", 0.58), 0.15, 0.8),
      gesture: 0,
    });
    c.add("anak", { character: "student_b", position: [-3.5, 0.12, -17.2], rotationY: Math.PI * 0.78, expression: "smiling", headPitch: -0.08 }, { gesture: 0 });
    // Ambatu walks south past Sari's Gate on opposite East sidewalk looking across
    c.add("ambatu", { character: "ambatu", position: [3.15, 0.12, -19.0 + c.t * 3.6], rotationY: 0, expression: "neutral", headYaw: -0.45 }, { ...gait(3.6 / c.slotSec, 0.8), gesture: 0 });

    const cut2 = c.cue("Capek", 0.55);
    c.shots([
      S(0, [-1.55, 1.24, -16.85], [-1.65, 1.22, -16.95], [-3.36, 1.12, -17.52]),
      S(cut2, [1.8, 1.3, -13.8], [1.9, 1.3, -14.2], [3.15, 1.15, -17.4], [3.15, 1.15, -15.4]),
    ]);
  },

  adegan_04_kecuali_aku: (c) => {
    c.city({ traffic: true });
    c.add("kid_bg1", { character: "fuad", position: [3.2, 0.12, -27.0 + c.t * 9.0], rotationY: 0, expression: "smiling" }, { ...gait(9.0 / c.slotSec, 1) });
    c.add("kid_bg2", { character: "student_b", position: [3.8, 0.12, -26.0 + c.t * 8.4], rotationY: 0, expression: "smiling" }, { ...gait(8.4 / c.slotSec, 1) });
    const sadAt = c.cue("Ambatu", 0.62);
    const isSad = c.sec >= sadAt - 0.5;
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, -11.5], rotationY: -0.3, expression: isSad ? "sad" : "neutral", headPitch: ramp(c.sec, sadAt - 0.4, sadAt + 0.5) * 0.25 }, { lean: ramp(c.sec, sadAt - 0.4, sadAt + 0.5) * 0.12, gesture: 0 });
    c.shots([
      S(0, [1.75, 1.32, -9.5], [1.9, 1.28, -9.85], [3.2, 1.15, -12.0]),
      S(sadAt - 0.3, [2.1, 1.24, -10.5], [2.2, 1.22, -10.6], [3.2, 1.18, -11.5]),
    ]);
  },

  adegan_05_gatot_ajak: (c) => {
    c.city({ traffic: true });
    const wave = pulse(c.sec, c.cue("pulang", 0.25), 0.2, 1.2);
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, -9.2], rotationY: -Math.PI * 0.6, expression: "neutral", headYaw: 0.1 }, { gesture: 0 });
    c.add("gatot", { character: "fuad", position: [3.65, 0.12, -10.0], rotationY: -Math.PI * 0.35, expression: "smiling" }, { talk: 0.75, armR: [0.1, 0.85 * wave, 0.2], bob: wave * 0.04, gesture: 0 });
    c.shots([
      S(0, [0.85, 1.3, -10.0], [0.95, 1.28, -9.9], [3.45, 1.12, -9.6]),
    ]);
  },

  adegan_06_tolak_gatot: (c) => {
    c.city({ traffic: true });
    const tGatot = c.cue("Kamu", 0.38);
    const tWalk = c.cue("ikut", 0.72);
    // Ambatu starts leaving at "Besok", while Gatot is still calling after him, and keeps walking
    // into the next scene. (Before: he glided 2.2 m in 0.6 s in the last half second, legs in place.)
    const tLeave = c.cue("Besok", 0.8);
    const leaveDur = Math.max(0.8, c.speechSec - tLeave);
    const leave = gait(2.2 / (leaveDur - 0.15), 0.75);
    const turn = ramp(c.sec, tLeave, tLeave + 0.4);
    const ambatuTalk = c.sec < tGatot ? 0.65 : 0;
    const gatotTalk = c.sec >= tGatot && c.sec < tWalk + 0.35 ? 0.7 : 0;

    // Ambatu declines and walks south toward Gang Ambatu mouth (z: -9.2 -> -7.0)
    c.add("ambatu", { character: "ambatu", position: [3.2, 0.12, -9.2 + cruiseDistance(c.sec, tLeave, leaveDur, 2.2)], rotationY: -Math.PI * 0.6 * (1 - turn), expression: "neutral" }, { talk: ambatuTalk, walk: leave.walk * ramp(c.sec, tLeave, tLeave + 0.25), walkSpeed: leave.walkSpeed, gesture: 0 });
    c.add("gatot", { character: "fuad", position: [3.65, 0.12, -10.0], rotationY: -Math.PI * 0.28, expression: gatotTalk > 0 ? "smiling" : "neutral" }, { talk: gatotTalk, armR: [0, 0.7 * ramp(c.sec, tWalk - 0.2, tWalk + 0.3), 0.2], gesture: 0 });

    c.shots([
      S(0, [1.85, 1.22, -10.2], [1.9, 1.2, -10.1], [3.2, 1.16, -9.2]),
      S(tGatot - 0.1, [2.05, 1.22, -10.9], [2.15, 1.2, -10.75], [3.65, 1.16, -10.0]),
      S(tLeave - 0.1, [1.75, 1.35, -11.4], [1.85, 1.38, -9.8], [3.2, 1.1, -9.0], [3.2, 1.1, -7.2]),
    ]);
  },

  adegan_07_gang_rumah: (c) => {
    c.city({ traffic: false });
    // Ambatu enters Gang Ambatu from Main Street East Sidewalk (X: 3.4 -> 10.6, Z: -4.2) toward his 2-story Loteng house
    const walkX = 3.0 + c.t * 8.4;
    const rotTurn = Math.PI * 0.5;
    c.add("ambatu", { character: "ambatu", position: [walkX, 0.08, -4.1], rotationY: rotTurn, expression: "sad", headPitch: 0.2 }, { ...gait(8.4 / c.slotSec, 0.75), lean: 0.12, gesture: 0 });

    const cut2 = c.cue("rumahku", 0.55);
    c.shots([
      S(0, [1.8, 1.48, -2.5], [4.2, 1.45, -2.8], [5.8, 1.15, -4.0], [11.5, 1.4, -3.5]),
      S(cut2, [5.8, 1.75, -2.1], [8.0, 1.85, -2.3], [14.5, 1.9, -3.2]),
    ]);
  },

  adegan_08_pintu_berat: (c) => {
    const flicker = 0.4 + 0.55 * Math.abs(Math.sin(c.tSec * 7.2));
    c.city({ traffic: false, ambatuDoorAngle: 0, ambatuFlicker: flicker, ambatuSilhouettes: true });
    const reach = ramp(c.sec, c.cue("berat", 0.32), c.cue("berat", 0.32) + 0.8);

    // Ambatu stands on front porch (local [-1.75, 0, 4.35]) facing door (localRotY = PI)
    c.add("ambatu", {
      character: "ambatu",
      position: CITY.ambatuHouse.toWorld([-1.75, 0, 4.35]),
      rotationY: Math.PI + CITY.ambatuHouse.rotY,
      expression: "sad",
      headPitch: 0.12,
    }, { lean: 0.08, armR: [-0.15 * reach, 0.55 * reach, 0.42 * reach], gesture: 0 });

    const cut2 = c.cue("berat", 0.34);
    const cut3 = c.cue("ayah", 0.68);
    // Keep local X in [0.4..1.5], local Z in [5.3..7.8] so camera stays cleanly inside Gang Ambatu
    c.shots([
      S(0, CITY.ambatuHouse.toWorld([0.55, 1.65, 7.6]), CITY.ambatuHouse.toWorld([0.48, 1.45, 6.2]), CITY.ambatuHouse.toWorld([-1.1, 1.45, 3.6])),
      S(cut2, CITY.ambatuHouse.toWorld([0.45, 1.3, 5.7]), CITY.ambatuHouse.toWorld([0.4, 1.28, 5.45]), CITY.ambatuHouse.toWorld([-1.65, 1.16, 4.0])),
      S(cut3, CITY.ambatuHouse.toWorld([0.75, 1.56, 5.9]), CITY.ambatuHouse.toWorld([0.95, 1.58, 5.5]), CITY.ambatuHouse.toWorld([1.2, 1.56, 3.4])),
    ]);
  },

  adegan_09_jeda_pintu: (c) => {
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(c.tSec * 8.5));
    const openDoor = ramp(c.sec, 2.2, 4.7) * 0.42;
    c.city({ traffic: false, ambatuDoorAngle: openDoor, ambatuFlicker: flicker, ambatuSilhouettes: true });
    const breath = Math.sin(c.sec * 1.4) * 0.04;

    c.add("ambatu", {
      character: "ambatu",
      position: CITY.ambatuHouse.toWorld([-1.72, 0, 4.32]),
      rotationY: Math.PI * 0.92 + CITY.ambatuHouse.rotY,
      expression: "sad",
      headPitch: 0.14 + breath,
    }, { lean: 0.08, armR: [-0.1, 0.58, 0.42], gesture: 0 });

    c.shots([
      S(0, CITY.ambatuHouse.toWorld([0.48, 1.32, 5.75]), CITY.ambatuHouse.toWorld([0.42, 1.3, 5.55]), CITY.ambatuHouse.toWorld([-1.62, 1.18, 4.05])),
      S(2.3, CITY.ambatuHouse.toWorld([0.45, 1.28, 5.5]), CITY.ambatuHouse.toWorld([0.4, 1.26, 5.3]), CITY.ambatuHouse.toWorld([-1.52, 1.16, 3.75])),
    ]);
  },

  adegan_10_menyelinap: (c) => {
    const doorClose = (1 - ramp(c.sec, 0.8, 2.6)) * 0.5;
    c.city({ traffic: false, ambatuDoorAngle: doorClose, ambatuStairFlicker: 0.35 });

    const sneak = ramp(c.sec, 0, 2.4);
    c.add("ambatu", {
      character: "ambatu",
      // The house model has a 0.22 m raised floor inside (z < ~2.8); stay on top of it while stepping in.
      position: CITY.ambatuHouse.toWorld([-1.8, plinthY(3.25 - sneak * 1.25, 2.9), 3.25 - sneak * 1.25]),
      rotationY: Math.PI + CITY.ambatuHouse.rotY,
      expression: "sad",
      headPitch: 0.18,
    }, { walk: sneak < 0.95 ? 0.45 : 0, walkSpeed: 0.8, lean: 0.16, gesture: 0 });

    const cut2 = c.cue("pelan", 0.45);
    c.shots([
      S(0, CITY.ambatuHouse.toWorld([-0.25, 1.4, 1.05]), CITY.ambatuHouse.toWorld([-0.55, 1.36, 1.35]), CITY.ambatuHouse.toWorld([-1.78, 1.08, 2.75])),
      // Low shot from in front of him (he walks toward local -Z and stops at z=2.0); the old camera ended up behind him, so the frame was empty.
      S(cut2, CITY.ambatuHouse.toWorld([-0.2, 0.7, 0.2]), CITY.ambatuHouse.toWorld([-0.3, 0.65, 0.3]), CITY.ambatuHouse.toWorld([-1.8, 0.7, 2.5]), CITY.ambatuHouse.toWorld([-1.8, 0.7, 2.0])),
    ]);
  },

  adegan_11_makan_sendiri: (c) => {
    c.city({ traffic: false, ambatuDoorAngle: 0, ambatuStairFlicker: 0.15 });
    const replyAt = c.cue("Iya", 0.78);
    const talk = c.sec >= replyAt && c.sec <= replyAt + 0.9 ? 0.6 : 0;

    // Seated directly on chair1 (local [1.40, 0.02, 0.14]) facing +Z toward dining plate (local [1.40, 0.82, 0.90])
    c.add("ambatu", {
      character: "ambatu",
      position: CITY.ambatuHouse.toWorld([1.4, 0.02, 0.14]),
      rotationY: 0 + CITY.ambatuHouse.rotY,
      pose: "sitting",
      expression: "sad",
      headPitch: 0.22,
    }, { lean: 0.1, talk, gesture: 0 });

    const cut2 = c.cue("sendiri", 0.44);
    c.shots([
      S(0, CITY.ambatuHouse.toWorld([2.65, 1.48, 2.35]), CITY.ambatuHouse.toWorld([2.45, 1.42, 2.15]), CITY.ambatuHouse.toWorld([1.4, 0.92, 0.6])),
      S(cut2, CITY.ambatuHouse.toWorld([0.28, 1.3, 1.85]), CITY.ambatuHouse.toWorld([0.45, 1.26, 1.68]), CITY.ambatuHouse.toWorld([1.4, 0.96, 0.32])),
    ]);
  },

  adegan_12_tangga_malam: (c) => {
    const flicker = 0.4 + 0.6 * Math.abs(Math.sin(c.tSec * 7.5));
    c.city({ traffic: false, ambatuDoorAngle: 0, ambatuStairFlicker: flicker, ambatuNightMode: true });

    // Seated physically on staircase step 4 (top Y=1.10, Z=-0.49; hip offset -0.44 => local Y=0.66), palms flat on ears
    c.add("ambatu", {
      character: "ambatu",
      position: CITY.ambatuHouse.toWorld([-2.15, 0.66, -0.46]),
      rotationY: 0 + CITY.ambatuHouse.rotY,
      pose: "cover_ears",
      expression: "sad",
      headPitch: 0.22,
    }, { lean: 0.14, gesture: 0 });

    const cut2 = c.cue("seratus", 0.42);
    const cut3 = c.cue("berhenti", 0.74);
    c.shots([
      S(0, CITY.ambatuHouse.toWorld([-0.2, 1.48, 2.15]), CITY.ambatuHouse.toWorld([-0.55, 1.42, 1.65]), CITY.ambatuHouse.toWorld([-2.15, 1.26, -0.46])),
      S(cut2, CITY.ambatuHouse.toWorld([-0.6, 1.34, 1.25]), CITY.ambatuHouse.toWorld([-0.8, 1.3, 1.0]), CITY.ambatuHouse.toWorld([-2.15, 1.26, -0.46])),
      S(cut3, CITY.ambatuHouse.toWorld([-0.85, 1.18, 0.55]), CITY.ambatuHouse.toWorld([-1.05, 1.2, 0.42]), CITY.ambatuHouse.toWorld([-2.15, 1.28, -0.46])),
    ]);
  },

  adegan_13_rusdi_ditegur: (c) => {
    c.city({ whiteboardMode: "normal", clockMinute: 14 + Math.floor(c.t * 10) });
    c.inClassroom();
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

    c.add("teacher", { character: "teacher", position: CITY.school.toWorld([0.35, 0, -2.55]), rotationY: 0.25, expression: "suspicious" }, {
      talk: c.sec < scoldEnd + 0.3 ? 0.85 : 0,
      lean: 0.15,
      armR: [-0.2, 0.7, 0.4],
      gesture: 0,
    });

    const cut2 = scoldEnd - 0.1;
    const cut3 = c.cue("sesak", 0.68);
    c.shots([
      S(0, CITY.school.toWorld([-1.5, 1.5, -3.2]), CITY.school.toWorld([-1.2, 1.45, -2.95]), CITY.school.toWorld([0.15, 1.15, -1.6])),
      S(cut2, CITY.school.toWorld([0.8, 1.35, -1.1]), CITY.school.toWorld([0.65, 1.32, -0.95]), CITY.school.toWorld([0.0, 1.02, 0.92])),
      S(cut3, CITY.school.toWorld([-0.75, 1.12, -0.45]), CITY.school.toWorld([-0.65, 1.1, -0.35]), CITY.school.toWorld([0.0, 0.88, 0.65])),
    ]);
  },

  adegan_14_pucat_kelas: (c) => {
    c.city({ whiteboardMode: "normal", clockMinute: 14 + Math.floor(c.t * 10) });
    c.inClassroom();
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
    c.add("teacher", { character: "teacher", position: CITY.school.toWorld([-1.05, 0, 0.85]), rotationY: Math.PI * 0.55, expression: "neutral" }, {
      lean: 0.16,
      talk: c.sec < replyAt ? 0.7 : 0,
      gesture: 0,
    });
    c.shots([
      S(0, CITY.school.toWorld([1.15, 1.35, -0.85]), CITY.school.toWorld([0.95, 1.32, -0.7]), CITY.school.toWorld([-0.45, 1.12, 0.8])),
    ]);
  },

  adegan_15_ingin_menangis: (c) => {
    c.city({ whiteboardMode: "normal", clockMinute: 14 + Math.floor(c.t * 10) });
    c.inClassroom();
    const ids = ["fuad", "rusdi", "student_b", "student_a", "ambatu", "extra_g1", "extra_b1", "narrator", "extra_g2"] as const;
    // 2nd "tidak" ("tidak mau orang lain..."): the 1st is "tidak adil"
    const lookFriend = c.cue("tidak", 0.66, 1);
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
      S(0, CITY.school.toWorld([0.55, 1.24, -0.25]), CITY.school.toWorld([0.45, 1.22, -0.15]), CITY.school.toWorld([0.0, 1.06, 0.92])),
      S(cut2, CITY.school.toWorld([-0.65, 1.38, -1.35]), CITY.school.toWorld([-0.75, 1.38, -1.45]), CITY.school.toWorld([-0.75, 1.06, 0.92])),
      S(cut3, CITY.school.toWorld([0.95, 1.42, -1.45]), CITY.school.toWorld([0.85, 1.38, -1.3]), CITY.school.toWorld([-0.65, 1.08, 0.92])),
    ]);
  },

  adegan_16_sari_pagar: (c) => {
    c.city({ traffic: false, sariGlow: 0.35 });
    // Sari physically hugging her backpack outside Sari's Gate ([-4.35, 0.12, -17.5])
    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -17.5], rotationY: Math.PI * 0.45, pose: "hug_bag", showBackpack: "#c95b6b", expression: "sad", headPitch: 0.2 }, {
      gesture: 0,
    });
    c.add("ambatu", { character: "ambatu", position: [2.8, 0.12, -16.5], rotationY: -Math.PI * 0.45, expression: "neutral", headYaw: 0.15 }, { gesture: 0 });

    const cut2 = c.cue("berdiri", 0.42);
    c.shots([
      S(0, [3.35, 1.48, -15.25], [2.6, 1.42, -15.65], [-2.5, 1.08, -17.4]),
      S(cut2, [-1.95, 1.24, -16.2], [-2.1, 1.22, -16.4], [-3.4, 1.05, -17.5]),
    ]);
  },

  adegan_17_sapa_sari: (c) => {
    c.city({ traffic: false, sariGlow: 0.35 });
    const sariReply = c.cue("Nunggu", 0.42);
    // 2nd "Sepi" is Ambatu's "Sepi?"; the 1st sits inside Sari's "Nunggu sepi dulu"
    const sepiReply = c.cue("Sepi", 0.78, 1);

    c.add("sari", { character: "student_a", position: [-3.45, 0.12, -17.65], rotationY: Math.PI * 0.35, pose: "hug_bag", showBackpack: "#c95b6b", expression: "sad", headPitch: 0.18 }, {
      talk: c.sec >= sariReply && c.sec < sepiReply ? 0.65 : 0,
      gesture: 0,
    });
    c.add("ambatu", { character: "ambatu", position: [-3.05, 0.12, -16.55], rotationY: Math.PI * 0.55, expression: "neutral" }, {
      talk: c.sec < sariReply || c.sec >= sepiReply ? 0.6 : 0,
      gesture: 0,
    });
    c.shots([
      S(0, [-1.0, 1.25, -15.4], [-1.1, 1.23, -15.55], [-3.28, 1.1, -17.1]),
    ]);
  },

  adegan_18_jeda_sari_ambatu: (c) => {
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(c.tSec * 8.2));
    c.city({ traffic: false, sariGlow: 0.7 + flicker * 1.1, sariSilhouettes: true });

    const shock = jolt(c.sec, 0.4, 0.045);
    const glance = ramp(c.sec, 2.3, 3.5);
    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -17.9], rotationY: Math.PI * 0.45, pose: "hug_bag", showBackpack: "#c95b6b", expression: "sad", headPitch: 0.18, headYaw: -0.38 * glance }, {
      bob: shock,
      gesture: 0,
    });
    c.add("ambatu", { character: "ambatu", position: [-3.28, 0.12, -16.95], rotationY: Math.PI * 0.55, expression: "sad", headPitch: 0.18, headYaw: 0.38 * glance }, {
      bob: shock * 0.8,
      gesture: 0,
    });

    c.shots([
      S(0, [-0.95, 1.28, -16.1], [-1.1, 1.26, -16.25], [-3.4, 1.15, -17.75]),
      S(2.4, [-1.1, 1.26, -15.9], [-1.25, 1.24, -16.05], [-3.38, 1.15, -17.65]),
    ]);
  },

  adegan_19_aku_juga: (c) => {
    c.city({ traffic: false, sariGlow: 0.28 });
    const sariReply = c.cue("Oh", 0.52);
    const smile = ramp(c.sec, sariReply, sariReply + 0.6);

    c.add("sari", { character: "student_a", position: [-3.4, 0.12, -17.85], rotationY: Math.PI * 0.25, pose: "hug_bag", showBackpack: "#c95b6b", expression: smile > 0.4 ? "smiling" : "sad" }, {
      talk: c.sec >= sariReply ? 0.65 : 0,
      gesture: 0,
    });
    c.add("ambatu", { character: "ambatu", position: [-3.2, 0.12, -16.85], rotationY: Math.PI * 0.58, expression: smile > 0.5 ? "smiling" : "neutral" }, {
      talk: c.sec < sariReply ? 0.6 : 0,
      gesture: 0,
    });

    c.shots([
      S(0, [-0.85, 1.25, -15.5], [-0.95, 1.23, -15.65], [-3.3, 1.12, -17.3]),
    ]);
  },

  adegan_20_jendela_rongawi: (c) => {
    c.city({ traffic: false, windowSilhouettes: true });
    c.add("ambatu", { character: "ambatu", position: [-3.15, 0.12, -17.0 - c.t * 9.0], rotationY: Math.PI, expression: "neutral" }, { ...gait(9.0 / c.slotSec, 0.8), gesture: 0 });
    c.add("sari", { character: "student_a", position: [-3.8, 0.12, -17.2 - c.t * 9.0], rotationY: Math.PI, expression: "neutral" }, { ...gait(9.0 / c.slotSec, 0.8), gesture: 0 });

    const cut2 = c.cue("jendela", 0.42);
    const cut3 = c.cue("luarnya", 0.75);
    c.shots([
      S(0, [-1.65, 1.32, -21.0], [-1.75, 1.35, -25.0], [-3.45, 1.12, -18.0], [-3.45, 1.12, -23.0]),
      S(cut2, [-1.4, 1.65, -23.0], [-1.2, 2.35, -25.0], [-5.8, 1.7, -26.5], [-5.8, 1.7, -28.0]),
      S(cut3, [0.5, 2.6, -20.0], [0.8, 2.75, -22.5], [-3.5, 1.4, -27.0]),
    ]);
  },

  adegan_21_rumah_masa_depan: (c) => {
    const doorOpen = ramp(c.sec, 0.0, 1.1) * 1.55;
    const walkIn = ramp(c.sec, 0.9, 4.2);
    c.city({ traffic: false, futureDoorAngle: doorOpen });

    // Ambatu steps clearly through the wide-open doorway (local X=-1.68 avoids hinged door at X=-2.29)
    c.add("ambatu", {
      character: "ambatu",
      position: CITY.futureHome.toWorld([-1.68, plinthY(4.4 - walkIn * 2.4, 3.3), 4.4 - walkIn * 2.4]),
      rotationY: Math.PI + CITY.futureHome.rotY,
      expression: "smiling",
    }, {
      ...(walkIn > 0.02 && walkIn < 0.96 ? gait(2.4 / 3.3, 0.75) : { walk: 0, walkSpeed: 1 }),
      armR: [-0.15 * (1 - walkIn), 0.45 * (1 - walkIn), 0.35 * (1 - walkIn)],
      gesture: 0,
    });

    const cut2 = c.cue("ringan", 0.48);
    c.shots([
      S(0, CITY.futureHome.toWorld([-0.35, 1.38, 1.4]), CITY.futureHome.toWorld([-0.55, 1.38, 1.7]), CITY.futureHome.toWorld([-1.8, 1.15, 3.6])),
      S(cut2, CITY.futureHome.toWorld([-0.2, 1.45, 0.2]), CITY.futureHome.toWorld([-0.45, 1.4, 0.6]), CITY.futureHome.toWorld([-1.2, 1.1, 2.2]), CITY.futureHome.toWorld([-0.2, 1.1, 1.2])),
    ]);
  },

  adegan_22_penutup: (c) => {
    c.city({ traffic: false });
    c.extra(<DustMotes tSec={c.tSec} center={[-3.2, 1.5, -24.0]} spread={[4, 2, 6]} count={26} color="#ffe8c2" opacity={0.5} />);

    c.add("ambatu", { character: "ambatu", position: [-3.15, 0.12, -21.5 - c.t * 6.5], rotationY: Math.PI, expression: "smiling" }, { ...gait(6.5 / c.slotSec, 0.8), gesture: 0 });
    c.add("sari", { character: "student_a", position: [-3.75, 0.12, -21.7 - c.t * 6.5], rotationY: Math.PI, expression: "smiling" }, { ...gait(6.5 / c.slotSec, 0.8), gesture: 0 });

    const cut2 = c.cue("bukan", 0.42);
    c.shots([
      S(0, [-1.5, 1.32, -24.5], [-1.6, 1.35, -27.5], [-3.45, 1.15, -22.5], [-3.45, 1.15, -25.5]),
      S(cut2, [-3.45, 1.65, -19.8], [-3.45, 2.1, -21.6], [-3.45, 1.15, -25.0], [-3.45, 1.2, -28.5]),
    ]);
  },
};

const AMBATU_ZONE_SCENES = new Set([
  "adegan_08_pintu_berat",
  "adegan_09_jeda_pintu",
  "adegan_10_menyelinap",
  "adegan_11_makan_sendiri",
  "adegan_12_tangga_malam",
]);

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

function clampClassroomCamera(camPos: V3, obstacles: Obstacle[]): V3 {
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
  const sz = CITY.school.pos[2];
  return [Math.max(-3.2, Math.min(3.2, cx)), Math.max(0.3, cy), Math.max(sz - 3.9, Math.min(sz + 3.9, cz))];
}

function zoneForScene(inClassroom: boolean, sceneId: string): RongawiCityProps["activeZone"] {
  if (inClassroom) return "school";
  if (AMBATU_ZONE_SCENES.has(sceneId)) return "ambatu";
  if (sceneId === "adegan_21_rumah_masa_depan") return "future";
  return "street";
}

export const Director: React.FC<{
  block: TimelineBlock;
  fps: number;
  words: Word[];
  debugCamera?: { pos: V3; target: V3 };
  focusDistRef?: React.MutableRefObject<number>;
}> = ({ block, fps, words, debugCamera, focusDistRef }) => {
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
    inClassroom: false,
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
      // Scene code passes `gesture: 0` almost everywhere, which switched off the idle look-around/lean
      // scheduler (characters felt frozen). Keep it off only for characters holding a prop/pose.
      const posed = props.pose !== undefined && props.pose !== "standing";
      const gesture = posed ? 0 : anim.gesture === 0 ? 1 : (anim.gesture ?? 1);
      cast.push(<BlockyCharacter key={key} {...props} anim={{ t: tSec, seed: seedOf(key), ...anim, gesture }} />);
    },
    city: (p) => {
      st.cityProps = { ...st.cityProps, ...p };
    },
    inClassroom: () => {
      st.inClassroom = true;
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
  if (!debugCamera && st.inClassroom) {
    camPos = clampClassroomCamera(camPos, obstacles);
  }
  camPos = [camPos[0] + 0.012 * Math.sin(tSec * 0.9), camPos[1] + 0.008 * Math.sin(tSec * 1.3 + 1), camPos[2]];
  if (focusDistRef) {
    focusDistRef.current = Math.hypot(
      camPos[0] - camTarget[0],
      camPos[1] - camTarget[1],
      camPos[2] - camTarget[2],
    );
  }

  return (
    <>
      <CameraRig position={camPos} target={camTarget} focalLengthMm={22} />
      <group>
        <RongawiCity tSec={tSec} activeZone={zoneForScene(st.inClassroom, block.sceneId)} {...st.cityProps} />
        {cast}
        {extras}
      </group>
    </>
  );
};

export const _helpers = { pulse, yawTo };
