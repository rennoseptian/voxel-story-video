# 🎬 Voxel Story Video

Toolkit untuk membuat **video cerita narasi 3D voxel vertikal** (1080×1920, 30 fps)
dengan **Remotion + Three.js** — lengkap dengan voice-over, subtitle per-kata,
akting karakter tersinkron ke ucapan, SFX, kamera multi-shot, dan **Kota Rongawi**,
kota prosedural 100% Three.js (tanpa aset `.glb`).

Selain pipeline video, repo ini juga memuat **Explorer 3D interaktif** untuk
menjelajahi kota (orbit / orang ketiga / orang pertama, collision, pencahayaan
pagi–sore–malam, post-processing sinematik).

> **Status:** repo ini sekarang bersifat *story-agnostic*. Engine (`src/engine/`),
> kota (`src/world/`) dan Explorer (`src/explorer/`) adalah fondasi yang dipakai ulang.
> Dua cerita yang sudah dirender (“Di Rongawi” dan “Incursion”) dihapus dari *working
> tree*, tetapi **tetap utuh di riwayat git** (commit terakhir yang memuat keduanya:
> `3f9aa3d`) dan di GitHub. Lihat [Pemulihan cerita lama](#-pemulihan-cerita-lama).

---

## 🧱 Prasyarat

| Kebutuhan | Versi / catatan |
|---|---|
| Node.js | 22 (disarankan; lihat `.nvmrc`. Minimal 18) |
| ffmpeg + ffprobe | Untuk stitching VO, SFX, dan merge shard |
| Python | 3.10+ (dipakai skrip naskah, VO, timeline, preview) |
| Paket Python | `pip install pillow numpy` — dan `edge-tts` jika memakai TTS Edge gratis |
| Chromium | Hanya untuk preview still lokal. Sandbox tanpa akses CDN Chrome: `bash scripts/get-chromium.sh && export CHROME=/tmp/chromium`. Di desktop yang sudah punya Chrome: `export CHROME="$(which google-chrome)"` |

Instalasi awal:

```bash
npm ci
```

---

## 🚀 Mulai cepat

```bash
npm run dev        # Remotion Studio (saat ini berisi komposisi RongawiExplorer)
npm run explore    # Explorer kota interaktif  -> http://localhost:4173
npm run build      # Bundle Remotion (cek bahwa seluruh komposisi ter-bundle)
npm run lint       # tsc --noEmit + eslint src (wajib hijau sebelum render)
```

`npm run explore` melakukan bundle `explorer/main.tsx` dengan esbuild (~1 detik)
lalu menjalankan server statis di `127.0.0.1:4173`.

---

## ✍️ Membuat cerita baru

Satu cerita = **satu naskah JSON + satu Director**. Engine dan kota sudah jadi.

```bash
# 1. Buat kerangka cerita (naskah, src/<Pascal>/, timeline stub, story.config.json,
#    folder audio, dan registrasi komposisi di src/Root.tsx)
python3 scripts/scaffold-story.py <slug> "<Judul>"          # set jalan/kelas klasik
python3 scripts/scaffold-story.py <slug> "<Judul>" --city   # langsung di Kota Rongawi
```

> `--city` memakai `Director.city.template.tsx` (RongawiCity + `c.city`/`c.inClassroom`/`CITY`).
> Tanpa flag itu, Director memakai kit `RongawiStreet`/`RongawiClassroom` yang lebih ringan.
> Keduanya dikompilasi dari naskah yang sama; lihat bagian [Dua toolkit set](#dua-toolkit-set).

Lalu ikuti alur di [`references/pipeline.md`](references/pipeline.md):

1. **Naskah** — edit `scripts/story-<slug>.json`. Satu `block` = satu napas = satu adegan
   (`id`, `blockLabel`, `speaker`, `sceneId`, `ttsText`, `subtitleText`, `pauseAfterSec`, `sfx?`).
2. **Voice-over** — rekaman per paragraf di `public/audio/<slug>/`, atau
   `node scripts/generate-vo.mjs --provider=elevenlabs|edge`.
3. **Timeline** — `python3 scripts/split-paragraph-vo.py` lalu
   `node scripts/generate-vo.mjs --provider=prerecorded`
   (menghasilkan `src/<Pascal>/timelineData.generated.json`: block, subtitle per-kata, SFX).
4. **Sutradarai** — isi `SCENES` di `src/<Pascal>/Director.tsx` memakai context
   (`c.add`, `c.city`/`c.set`, `c.cue`, `c.shots`, `c.extra`, `c.seat`).
   Lihat [`references/engine-api.md`](references/engine-api.md),
   [`direction-rules.md`](references/direction-rules.md), dan
   [`environment-rules.md`](references/environment-rules.md).
5. **Verifikasi visual** —
   ```bash
   python3 scripts/preview.py all@mid      # contact sheet 8 adegan
   python3 scripts/preview.py all@mid --start 8
   npx tsc --noEmit && npx eslint src
   ```
6. **Render** — push, lalu jalankan workflow **Render Story Video** di GitHub Actions
   (20 shard, lalu merge). Jangan render video panjang di laptop/sandbox.

> Sampai cerita di-scaffold, `story.config.json` belum ada, sehingga `preview.py`,
> `frames.py`, dan `generate-vo.mjs` akan berhenti dengan pesan perintah scaffold.

---

## 🗺️ Peta direktori

```
src/
  engine/      Engine reusable: karakter voxel, kamera, koreografi (cue/gait),
               material/tekstur prosedural, pencahayaan/path tracer, subtitle, kit jalan/kelas
  world/       Kota Rongawi persisten: cityData, 10 zona (sekolah, gang Ambatu,
               bundaran, masjid, taman, ruko, kopdes, residensial, skyline, ...),
               model prosedural, collider AABB, atmosfer/langit
  explorer/    Aplikasi Explorer (state, scene R3F, HUD, efek sinematik)
  Root.tsx     Registrasi komposisi Remotion (scaffold menambah komposisi cerita di sini)
explorer/      Entry HTML + server statis + shim Remotion untuk build standalone
scripts/       Scaffold, VO/TTS, pemotong VO, timeline, SFX, preview/contact sheet, render still
assets/
  templates/   Template Director/Composition/naskah/workflow untuk cerita baru
  examples/    Contoh cerita lama "Ujian" (referensi pola; tidak buildable di lokasinya)
  engine/      SNAPSHOT engine yang disalin install.sh ke proyek lain (jaga tetap sinkron!)
references/    API engine, aturan penyutradaraan, aturan lingkungan, pipeline render
.github/       Workflow render sharded + merge recovery
```

Koordinat kota, anchor bangunan, dan struktur zona didokumentasikan di
[`WORLD_INDEX.md`](WORLD_INDEX.md).

### Dua toolkit set

- **Kota persisten** (`src/world/RongawiCity` + `c.city(...)`) — dunia utama yang
  dipakai film Rongawi dan Explorer. Dipilih lewat `scaffold-story.py ... --city`
  (`assets/templates/Director.city.template.tsx`). API lengkapnya di
  [`references/engine-api.md`](references/engine-api.md) bagian **City mode**.
- **Set klasik** (`RongawiStreet`, `RongawiClassroom`, `StreetLife`) — kit ringan yang
  dipakai template Director bawaan (`Director.template.tsx`, tanpa `--city`).
  Keduanya tetap ada di `src/engine/scenes/`.

Butuh contoh Director kota yang lengkap (22 adegan)? Lihat commit sebelum pembersihan:
`git show 3f9aa3d:src/Rongawi/Director.tsx`.

---

## 🔁 Menjaga snapshot engine tetap sinkron

`scripts/install.sh` menyalin `assets/engine/` ke proyek lain. Snapshot itu harus sama
dengan `src/engine/`:

```bash
npm run engine:check   # cek drift (exit 1 jika berbeda)
npm run engine:sync    # mirror src/engine -> assets/engine
```

---

## ☁️ Render di GitHub Actions

- Workflow **Render Story Video** (`render-video.yml`) sekarang membaca
  `slug`/`srcDir`/`compositionId` dari `story.config.json` (atau input `composition`).
- Default `pathtrace_samples = 0` (raster bersih + bloom/DoF, jauh lebih cepat).
- Video dipecah menjadi 20 shard; artifact shard hidup 3 hari, video hasil merge 30 hari.
- Jika merge gagal setelah semua shard selesai, jalankan **Merge Shards (recover)**
  dengan Run ID.
- Validasi hasil merge: durasi video vs audio harus selisih ≤ 0,1 dtk.

---

## 🗄️ Pemulihan cerita lama

Cerita **Rongawi** dan **Incursion** yang sudah dirender masih ada di git history:

```bash
# Lihat file tanpa pindah branch
git show 3f9aa3d:src/Rongawi/Director.tsx

# Pulihkan seluruh folder cerita ke working tree saat ini
git checkout 3f9aa3d -- src/Rongawi src/Incursion \
  scripts/story-rongawi.json scripts/story-incursion.json \
  public/audio/rongawi public/audio/incursion
```

Video MP4 final juga masih dapat diunduh dari artifact GitHub Actions
(**Rongawi-mp4** / **Incursion-mp4**) selama masa retensi (30 hari).

---

## 📚 Dokumentasi lanjutan

- [`SKILL.md`](SKILL.md) — workflow end-to-end bergaya agen untuk membuat cerita
- [`references/engine-api.md`](references/engine-api.md) — komponen, prop, helper, koordinat
- [`references/direction-rules.md`](references/direction-rules.md) — kamera, akting, sinkronisasi, hygiene geometri
- [`references/environment-rules.md`](references/environment-rules.md) — logika jalan/taman, tekstur, angin, daun, bayangan
- [`references/pipeline.md`](references/pipeline.md) — skema naskah, VO, SFX, timeline, render, recovery
- [`WORLD_INDEX.md`](WORLD_INDEX.md) — peta arsitektur & koordinat Kota Rongawi
