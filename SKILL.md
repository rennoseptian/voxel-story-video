---
name: voxel-story-video
description: Builds a vertical 1080x1920 30fps narrated 3D voxel (Roblox-style) story video with Remotion + Three.js from a script. Handles voice-over (ElevenLabs, Edge TTS or prerecorded files), per-word subtitles, word-anchored acting, sound effects, multi-shot cameras, and living environments (textured streets and walls, trees swaying in wind, falling leaves, left-hand traffic, pedestrians on pavements, classrooms with windows). Use when asked to create, extend, fix or render a story/video/animation in this style, or when a scene looks static, repetitive, clipped through bodies, noisy, or out of sync with the narration.
---

# Voxel story video (Remotion + Three.js)

Turns a narrated script into a finished 9:16 video. The engine is pre-built and proven; you only write
**one script JSON + one Director file per story**. Reply to the user in the language they write in.

## Token rules (follow strictly)
1. **Never read engine source.** Everything you need is in `references/engine-api.md`. Open other references only when the step needs them.
2. Hand-write only `scripts/story-<slug>.json` and `src/<Pascal>/Director.tsx` (plus a prop component if a scene needs one).
3. Verify with `python3 scripts/preview.py` (one contact sheet = 8 scenes). Do not view stills one by one except for a targeted `--cam` debug.
4. Edit by targeted replacement, never rewrite a whole file. When feedback names one defect, grep for the same pattern in **all** scenes and fix them in one pass.
5. Do not render video locally (laptops/sandboxes are too slow). Render in the GitHub Action (sharded).
6. Max 2 attempts per defect, then report what you tried and what you need.
7. Batch: build all scenes first, preview once, fix in one pass, preview once more.

## Workflow
**0. Setup (once per project)**
`bash <skill>/scripts/install.sh .` (copies `src/engine`, scripts, installs deps) then, in sandboxes, `bash scripts/get-chromium.sh && export CHROME=/tmp/chromium`.

**1. Story** — `python3 scripts/scaffold-story.py <slug> "<Title>"` (add `--city` to direct inside the persistent Kota Rongawi via `RongawiCity`/`c.city`; omit it for the classic street/classroom kit). Fill `scripts/story-<slug>.json`:
one block = one breath = one scene (see `references/pipeline.md` for the schema, TTS spelling rules, pauses, SFX).
Plan 3 shot types per 20 s and one physical action per sentence **before** writing code.

**2. Voice-over** — prerecorded paragraph files `public/audio/<slug>/<blockLabel> (<speaker>).mp3`, or `node scripts/generate-vo.mjs --provider=elevenlabs|edge`.

**3. Timeline** — `python3 scripts/split-paragraph-vo.py && node scripts/generate-vo.mjs --provider=prerecorded`
(writes `src/<Pascal>/timelineData.generated.json`: blocks, per-word captions, SFX anchored to words, total frames).

**4. Direct** — in `src/<Pascal>/Director.tsx` add one function per `sceneId` to `SCENES` using the context API
(`c.add`, `c.cue`, `c.shots`, `c.extra`; classic kit: `c.set`; city kit: `c.city`, `c.zone`, `c.inClassroom`, `c.seat`, `CITY`).
The city context and coordinates are documented in `references/engine-api.md` ("City mode"). Follow `references/direction-rules.md` and `references/environment-rules.md`.

**5. Verify** — `python3 scripts/preview.py all@mid` (then `--start 8`, `--start 16` ...). Spot-check key beats:
`python3 scripts/preview.py 04_2@cue:alarm+0.3,05_1@cue:bantal+0.4`. Run the checklist below on every sheet.
`npx tsc --noEmit && npx eslint src` must be clean.

**6. Render** — push, then GitHub Actions > "Render Story Video" > Run workflow. Keep each video under 3 minutes
(split at a cliffhanger using `start_frame`/`end_frame`). If merge fails, run "Merge Shards (recover)" with the run id.
Details and limits in `references/pipeline.md`.

**7. Deliver** — give the user the video(s), the preview sheet, and a short list of anything unverified.

## Quality checklist (check on every preview sheet)
- [ ] Faces are visible; the camera never sits behind a head, inside a body, or inside a desk.
- [ ] No two consecutive scenes share the same angle; blocks over 4 s have 2+ shots cut on spoken words.
- [ ] Every sentence has a physical action anchored to a word; nobody is frozen (idle + gestures are automatic).
- [ ] Arms rest ON desks, phones are held above desks, seated legs bend, socks and shoes are visible.
- [ ] People walk on pavements; traffic keeps left in lanes; no one walks in the road.
- [ ] Outside windows there is life: trees swaying, falling leaves, people, birds, clouds.
- [ ] Main characters have different faces and hair; the cast includes girls (hijab, ponytail, bob).
- [ ] No text on the whiteboard that looks generated (remove filler lines); no mirrored/upside-down text.
- [ ] SFX land on the word they illustrate (`anchor` in the sfx map); subtitles vanish after the last word.
- [ ] Render at `pathtrace_samples = 0` (clean, 2x faster than path tracing).

## Files
- `references/engine-api.md` — every component, prop, helper and coordinate (read this first).
- `references/direction-rules.md` — camera, acting, sync, geometry hygiene, defects already fixed once.
- `references/environment-rules.md` — street/yard logic, textures, wind, leaves, shadows, adding new sets.
- `references/pipeline.md` — script schema, VO, timeline, SFX, render workflow, recovery, limits.
- `assets/templates/` — Director, Composition, workflow and script templates. `assets/examples/ujian/` — a complete 5-minute story (Director + script) to imitate; open only the scenes you need.
