# Contoh: "Ujian" (referensi pola adegan)

Folder ini berisi potongan **Director + naskah** dari cerita lama *Di Rongawi: Ujian*
(±5 menit). Nilainya sebagai **katalog pola**: cara menata kelas, menyinkronkan aksi
ke kata (`c.cue`), properti (kertas contekan, HP, kaus kaki), dan reaksi karakter.

## Tidak bisa dikompilasi langsung di lokasi ini

File contoh memakai import relatif tata letak proyek asalnya, misalnya
`./RongawiClassroom`, `./RongawiStreet`, `./SceneryLife`, `./FoldingPaper`, dan
`../camera/CameraRig`. File-file tersebut **tidak disertakan di folder contoh ini**
(engine lengkapnya ada di `src/engine/`). Jadi:

- **Jangan** menyalin folder ini mentah-mentah lalu mengharapkannya jalan.
- Buka adegan yang relevan, tiru polanya, dan tulis Director baru di `src/<Pascal>/`.
- Untuk titik awal yang **dijamin kompilasi**, pakai template resmi:

  ```bash
  python3 scripts/scaffold-story.py <slug> "<Judul>"
  ```

  lalu lihat `assets/templates/Director.template.tsx` dan `references/engine-api.md`.

Catatan: Director ini memakai API set klasik (`c.set("street" | "classroom")`).
Cerita-cerita Rongawi yang lebih baru memakai kota persisten `RongawiCity`
(`c.city(...)`); pola lengkapnya ada di riwayat git (commit `3f9aa3d`,
`src/Rongawi/Director.tsx`) dan `WORLD_INDEX.md`.
