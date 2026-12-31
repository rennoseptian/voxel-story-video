import type { Caption } from "@remotion/captions";

export const INCURSION_FPS = 30;
/** Duration of the real opening narrator VO (`public/audio/incursion/01_intro_vo.mp3`, 5.799s including trailing pause). */
export const INTRO_OFFSET_SEC = 5.8;
/** Exact duration of Apa_sih_kamu_-_potongan.mp4 (seconds). */
export const CLIP_DURATION_SEC = 19.136;
export const TOTAL_DURATION_SEC = INTRO_OFFSET_SEC + CLIP_DURATION_SEC; // 24.936s
export const INCURSION_DURATION_FRAMES = Math.ceil(TOTAL_DURATION_SEC * INCURSION_FPS); // 749 frames

/** Clip-relative time where the screen cuts to black (00:16.000). */
export const CLIP_BLACK_START_SEC = 16.0;
/** Clip-relative time where the closing text card appears (00:16.500). */
export const CLIP_END_CARD_START_SEC = 16.5;

export const VIDEO_BLACK_START_SEC = INTRO_OFFSET_SEC + CLIP_BLACK_START_SEC; // 21.800s
export const VIDEO_END_CARD_START_SEC = INTRO_OFFSET_SEC + CLIP_END_CARD_START_SEC; // 22.300s

export type BeatSpec = {
  id: string;
  /** Video start time (s). */
  startSec: number;
  /** Video end time (s). */
  endSec: number;
  speaker: "NARATOR" | "REJA" | "ANTON" | "NONE";
  text: string;
  /** Optional subtitle override if empty (silent beat). */
  showSubtitle?: boolean;
};

const c = (clipSec: number) => INTRO_OFFSET_SEC + clipSec;

/** Exact transcript beats aligned to the real opening VO + uploaded clip. */
export const INCURSION_BEATS: BeatSpec[] = [
  {
    id: "00_intro_a",
    startSec: 0.1,
    endSec: 0.82,
    speaker: "NARATOR",
    text: "Di Rongawi,",
    showSubtitle: true,
  },
  {
    id: "00_intro_b",
    startSec: 1.28,
    endSec: 3.3,
    speaker: "NARATOR",
    text: "kalau kalian main ke universe lain,",
    showSubtitle: true,
  },
  {
    id: "00_intro_c",
    startSec: 3.78,
    endSec: 5.32,
    speaker: "NARATOR",
    text: "maka terjadi incursion.",
    showSubtitle: true,
  },
  {
    id: "01_apa_sih_kamu",
    startSec: c(0.27),
    endSec: c(1.13),
    speaker: "ANTON",
    text: "Apa sih kamu?",
    showSubtitle: true,
  },
  {
    id: "02_apa_sih",
    startSec: c(2.03),
    endSec: c(3.03),
    speaker: "ANTON",
    text: "Apa, sih?",
    showSubtitle: true,
  },
  {
    id: "03_kamu_main_sama",
    startSec: c(3.03),
    endSec: c(4.3),
    speaker: "REJA",
    text: "Kamu main sama...",
    showSubtitle: true,
  },
  {
    id: "04_universe_sebelah",
    startSec: c(4.3),
    endSec: c(6.5),
    speaker: "ANTON",
    text: "Aku dari universe sebelah?",
    showSubtitle: true,
  },
  {
    id: "05_antek_asing",
    startSec: c(6.5),
    endSec: c(7.65),
    speaker: "REJA",
    text: "Antek-antek asing!",
    showSubtitle: true,
  },
  {
    id: "06_gak_usah_main",
    startSec: c(7.83),
    endSec: c(8.9),
    speaker: "REJA",
    text: "Kamu gak usah main sama...",
    showSubtitle: true,
  },
  {
    id: "07_anton_universe_lain",
    startSec: c(8.9),
    endSec: c(10.2),
    speaker: "REJA",
    text: "Anton di universe lain, lah!",
    showSubtitle: true,
  },
  {
    id: "08_udah",
    startSec: c(11.73),
    endSec: c(12.3),
    speaker: "ANTON",
    text: "Udah!!!",
    showSubtitle: true,
  },
  {
    id: "09_apa_sih_2",
    startSec: c(12.3),
    endSec: c(13.1),
    speaker: "REJA",
    text: "Apa, sih?",
    showSubtitle: true,
  },
  {
    id: "10_kacau_ja",
    startSec: c(16.1),
    endSec: c(18.6),
    speaker: "REJA",
    text: "Lihat, universe, universe kita kacau ja",
    showSubtitle: true,
  },
];

/** Converts beat spans into evenly distributed word-level Remotion captions for SubtitleOverlay. */
export function buildIncursionCaptions(): { captions: Caption[]; breakAtMs: number[] } {
  const captions: Caption[] = [];
  const breakAtMs: number[] = [];

  for (const beat of INCURSION_BEATS) {
    if (!beat.showSubtitle || !beat.text.trim()) continue;
    const words = beat.text.trim().split(/\s+/);
    const startMs = Math.round(beat.startSec * 1000);
    const endMs = Math.round(beat.endSec * 1000);
    const totalChars = words.reduce((acc, w) => acc + Math.max(1, w.length), 0);
    breakAtMs.push(startMs);

    let cursor = startMs;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const frac = Math.max(1, w.length) / totalChars;
      const wEnd = i === words.length - 1 ? endMs : Math.min(endMs, cursor + Math.round((endMs - startMs) * frac));
      captions.push({
        text: i === 0 ? w : ` ${w}`,
        startMs: cursor,
        endMs: Math.max(cursor + 60, wEnd),
        timestampMs: cursor,
        confidence: 1,
      });
      cursor = wEnd;
    }
  }
  return { captions, breakAtMs };
}

export const INCURSION_SFX_EVENTS: { id: string; file: string; volume: number; startFrame: number }[] = [
  { id: "intro_rift", file: "audio/incursion/sfx/rift_crack.wav", volume: 0.48, startFrame: Math.round(4.48 * INCURSION_FPS) },
  { id: "boom_antek", file: "audio/incursion/sfx/thunder_boom.wav", volume: 0.42, startFrame: Math.round(c(6.5) * INCURSION_FPS) },
  { id: "boom_anton_alt", file: "audio/incursion/sfx/thunder_boom.wav", volume: 0.36, startFrame: Math.round(c(9.05) * INCURSION_FPS) },
  { id: "boom_udah", file: "audio/incursion/sfx/thunder_boom.wav", volume: 0.46, startFrame: Math.round(c(11.73) * INCURSION_FPS) },
  { id: "climax_rift", file: "audio/incursion/sfx/rift_crack.wav", volume: 0.62, startFrame: Math.round(c(13.8) * INCURSION_FPS) },
  { id: "cut_black_boom", file: "audio/incursion/sfx/thunder_boom.wav", volume: 0.68, startFrame: Math.round(c(15.95) * INCURSION_FPS) },
];
