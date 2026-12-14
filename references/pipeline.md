# Pipeline: script -> voice -> timeline -> render

## story script (`scripts/story-<slug>.json`)
Top level: `title`, `fps`, `leadInSec`, `tailSec`, `voiceSettings{SPEAKER{...}}`, `blocks[]`.
Block: `id`, `blockLabel`, `speaker`, `sceneId`, `ttsText`, `subtitleText`, `pauseAfterSec`, optional `sfx` (key of the sfx map).
- **One block = one breath = one scene.** Blocks with the same `blockLabel` + `speaker` come from ONE voice file (the splitter cuts it at pauses).
- `ttsText` is for the voice: strict punctuation (`.` `,`), numbers spelled out, foreign names phonetic ("Eksambro"). `subtitleText` keeps the real spelling.
- `pauseAfterSec`: 0.8-1.0 normal, 1.2-1.5 after a punchline, 0.25 between a block and a silent insert.
- `speaker: "SFX_BREATH"` = silent prop beat whose length is the sound file itself (`sfx/custom/huss.wav`). Use it to give a visual gag exact time.
- Keep a whole video under 3 minutes (about 330 spoken words at a calm pace); otherwise split into parts at a cliffhanger.

## Voice-over
- **Prerecorded** (best quality): `public/audio/<slug>/<blockLabel> (<speaker>).mp3`, one file per paragraph. ElevenLabs settings for a deadpan male narrator: Multilingual v2, speed 0.95-1.0, stability 70-80, similarity 70, style 0-5, speaker boost off. Give each speaker a clearly different voice.
- `node scripts/generate-vo.mjs --provider=elevenlabs` (needs `ELEVENLABS_API_KEY`) or `--provider=edge` (free, `pip install edge-tts`).
- Timeline: `python3 scripts/split-paragraph-vo.py [--only=01_]` then `node scripts/generate-vo.mjs --provider=prerecorded`.
  The splitter snaps block boundaries to silences by text length and estimates word timing proportionally inside each clause.
  Check its output ("0 warning(s)" and per-block durations); re-run with `--only` after editing one paragraph.

## SFX
`story.config.json > sfxMap`: `{ key: { file, volume, offsetMs, anchor } }`; `anchor` = a spoken word (the effect starts when it is spoken).
`scripts/generate-sfx.py` makes procedural placeholders (alarm, tap, shutter, bounce, ambient bed). Replace them with real files in
`public/audio/<slug>/sfx/custom/`. To make a clean alarm from a meme sound: view its spectrogram, drop the unclear intro, keep two buzzes, `ffmpeg` trim + fade + `volume=9dB`.

## Render (GitHub Actions)
- `render-video.yml` (manual only): inputs composition, `pathtrace_samples` (0), `start_frame`/`end_frame` (parts), shards (default 20 jobs; each job must finish under 6 h), `vo_provider` = `committed` (use the VO in the repo; `auto`/`elevenlabs` regenerate and overwrite).
- Parts: render part 1 = frames 0..(split-1), part 2 = split..end. Choose the split at a cliffhanger so both parts are under 3 minutes.
- Install ffmpeg in the merge job (`apt-get install -y ffmpeg`); shard artifacts live 3 days. If merge fails, run `merge-shards.yml` with the run id and a label like `_f0-4947`.
- After merge: `ffprobe -v error -show_entries stream=codec_type,duration -of csv=p=0 <file>.mp4` — video and audio durations must match within 0.1 s (drift means shard audio joins misbehaved).
- Put big reference media OUTSIDE `public/` (everything under `public/` is bundled into every shard).
- Sandbox without Chrome CDN: `bash scripts/get-chromium.sh`; fonts are stubbed automatically in `test-stills.mjs`.

## Limits to remember
Path tracing at 1080x1920 is hours per minute of video; raster is minutes. A single job over 6 h fails and wastes all shards: raise the shard count instead.
