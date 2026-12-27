# Kota Rongawi — World Index

Peta singkat arsitektur 3D Kota Rongawi (100% pure Three.js, tanpa GLB) untuk mempercepat navigasi & menghemat token saat menambah bangunan, properti, atau episode baru.

## 1. Anchor Koordinat Tetap (`src/world/cityData.ts`)
- **`CITY.school`**: `[0, 0, -58]`, `rotY: 0` (kompleks `SDN RONGAWI 01`, kelas, kantin timur, lapangan basket barat)
- **`CITY.sariHouse`**: `[-9.2, 0.08, -17.5]`, `rotY: +PI/2` (rumah Sari, gerbang luar di `CITY.sariGatePos`)
- **`CITY.sariGatePos`**: `[-4.35, 0.12, -17.5]` (`RongawiGate`)
- **`CITY.ambatuHouse`**: `[16.5, 0.12, -3.2]`, `rotY: -PI/2` (rumah loteng 2 lantai, lantai dalam naik `0.22m`, pintu di `local X: -2.28..-1.30, Z: 3.40`)
- **`CITY.futureHome`**: `[11.5, 0.08, 13.0]`, `rotY: -PI/2` (lantai dalam naik `0.22m`, pintu di `local X: -2.33..-1.27, Z: 3.50`)
- **Main Street**: aspal `X: -2.75..2.75`, trotoar `|X|: 2.75..4.25`, pagar luar `|X| = 4.35`, panjang `Z: -46.2..+26.0`
- **Gang Ambatu**: `X: 4.35..11.57`, `Z: -5.62..-1.05` (paving sampai pagar depan Rumah Ambatu)

## 2. Struktur Modul Dunia (`src/world/`)
- `cityData.ts` — `CITY`, `makeAnchor`, `SARI_HOUSE_SPOTS` (9 rumah warga), `TREE_SPOTS`, `GRASS_SPOTS`, `GRASS_SCATTER`, `isDuskLampOn`
- `RongawiCity.tsx` — orchestrator tipis (re-export `CITY`, `V3`, `RongawiCityProps`, `RongawiCity`)
- `zones/StreetZone.tsx` — aspal, trotoar, tiang listrik/kabel, lampu jalan, pagar pembatas `YardBoundarySpan`, 9 rumah warga, pohon, rumput, lalu lintas
- `zones/SchoolZone.tsx` — gedung sekolah, papan tulis, jam, meja/kursi, lapangan basket, tiang bendera, kantin timur, pagar keliling
- `zones/AmbatuZone.tsx` — Gang Ambatu, rumah loteng Ambatu, pintu, jendela + siluet, sandal, piring/makan, lampu zona
- `zones/FutureHomeZone.tsx` — walkway, Rumah Masa Depan, pintu, light shaft, dust motes
- `models/shared.ts` — `V3`, `SpotSpec`, `makeGableGeo`, `seededRand`
- `models/NeighborhoodHouse.tsx` — `ProceduralSariHouse` (6 palet warna Indonesia)
- `models/SchoolBuilding.tsx` — `ProceduralSchool`
- `models/AmbatuHouse.tsx` — `ProceduralAmbatuHouse`
- `models/FutureHome.tsx` — `ProceduralFutureHome`
- `models/TrafficAndFoliage.tsx` — `ProceduralCar`, `ProceduralTrees` (alpha-cut), `ProceduralGrass` (alpha-cut)
- `ProceduralCityModels.tsx` — barrel re-export untuk `models/*`
- `IndonesianProps.tsx` — `PlnMeter`, `DrainPipe`, `PorchLamp`, `TrashBin`, `HousePlanters`, `TinAwning`, `Clothesline`, `SchoolSignboard`, `StreetNameSign`, `SpeedBump`
- `ProceduralAtmosphere.tsx` — `ProceduralSkyDome` (`morning`/`afternoon`/`night`), `HorizonHills`
- `CityColliders.ts` — AABB collider (`buildCityColliders`, `resolveHorizontalCollision`, `getGroundY`)

## 3. Standalone Explorer (`npm run explore` → `http://localhost:4173`)
- `src/Rongawi/RongawiExplorer.tsx` — state container tipis
- `src/Rongawi/explorer/config.ts` — `PRESETS`, `LIGHTING` (`Pagi`/`Sore`/`Malam`), `PLAYABLE_CHARS`, `NAV_KEYS`
- `src/Rongawi/explorer/ExplorerScene.tsx` — Canvas 3D, kontrol Orbit / 3rd-Person / 1st-Person, collision, pencahayaan
- `src/Rongawi/explorer/ExplorerHud.tsx` — panel HUD, crosshair, inspector koordinat, hint kontrol
- `explorer/server.mjs` — server statis lokal + auto-build `esbuild` (~1s)

## 4. Material & Karakter Utama
- `src/engine/materials/textures.ts` — `asphaltMaterial`, `barkMaterial`, `plasterMaterial`, `brickMaterial`, `paverMaterial`, `roofTileMaterial`, `woodPlankMaterial`, `ceramicTileMaterial`, `leafCardMaterial`, `grassTuftMaterial`
- `src/engine/scenes/StreetKit.tsx` — `LampPost` (shader Fresnel lembut + pool radial), `FoodCart`, `Car`, `TrashBin`
- `src/engine/models/BlockyCharacter.tsx` — karakter voxel (termasuk `curly_long` & `shirtless` khusus `ambatu`)

## 5. Checklist Saat Menambah Bangunan / Properti Baru
1. Taruh model prosedural baru di `src/world/models/` atau properti kecil di `src/world/IndonesianProps.tsx`.
2. Pasang di zona terkait (`src/world/zones/<Zone>.tsx`).
3. Tambahkan AABB collider di `src/world/CityColliders.ts` jika objek padat.
4. Rebuild cepat & verifikasi tipe: `npm run explore` (auto-build) + `npx tsc --noEmit`.
