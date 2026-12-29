# Kota Rongawi — World Index

Peta singkat arsitektur 3D Kota Rongawi (100% pure Three.js, tanpa GLB) untuk mempercepat navigasi & menghemat token saat menambah bangunan, properti, atau episode baru.

## 1. Anchor Koordinat Tetap (`src/world/cityData.ts`)
- **`CITY.school`**: `[0, 0, -58]`, `rotY: 0` (kompleks `SDN RONGAWI 01`, kelas, kantin timur, lapangan basket barat)
- **`CITY.sariHouse`**: `[-9.2, 0.08, -17.5]`, `rotY: +PI/2` (rumah Sari, gerbang luar di `CITY.sariGatePos`)
- **`CITY.sariGatePos`**: `[-4.35, 0.12, -17.5]` (`RongawiGate`)
- **`CITY.ambatuHouse`**: `[16.5, 0.12, -3.2]`, `rotY: -PI/2` (rumah loteng 2 lantai, lantai dalam naik `0.22m`, pintu di `local X: -2.28..-1.30, Z: 3.40`)
- **`CITY.futureHome`**: `[11.5, 0.08, 13.0]`, `rotY: -PI/2` (Rumah Timur / warga biasa dengan interior netral, lantai naik `0.22m`, pintu di `local X: -2.33..-1.27, Z: 3.50`)
- **`CITY.bundaran`**: `[0, 0, 45]`, `rotY: 0` (bundaran radius dalam `5.5m`, aspal luar `11.5m`, trotoar `13.0m`, Tugu Rongawi + 3 cabang jalan)
- **`CITY.masjid`**: `[-21.5, 0.08, 33.5]`, `rotY: 0` (Masjid Al-Ikhlas Rongawi menghadap `+Z` ke Jl. Rongawi Barat)
- **`CITY.taman`**: `[-21.5, 0.0, 57.0]`, `rotY: 0` (Taman Rongawi berbunga + gazebo kayu + 4 bangku)
- **`CITY.rukoTimur`**: `[25.5, 0.08, 35.8]`, `rotY: 0` (4 petak ruko menghadap `+Z`)
- **`CITY.rukoSelatan`**: `[-9.15, 0.08, 67.0]`, `rotY: +PI/2` (3 petak ruko menghadap `+X`)
- **`CITY.kopdes`**: `[-53.0, 0.0, 61.6]`, `rotY: PI` (Kav. SW menghadap `-Z` ke Jl. Rongawi Barat; skala denah `0.65×` = `19.5×13.0m` + parkir `5.85m`)
- **Skyline (`Kav. NW` & `Kav. NE`)**: 8 gedung bertingkat (`13.5–29.0m`, `src/world/skylineData.ts`) — 4 di `Kav. NW` (`X: -63.75..-42.25, Z: -70.75..-42.25`) dan 4 di `Kav. NE` (`X: 46.25..63.75, Z: -70.75..-42.25`)
- **Main Street**: aspal `X: -2.75..2.75`, trotoar `|X|: 2.75..4.25`, pagar luar `|X| = 4.35`, panjang `Z: -46.2..+26.0` (terpotong bersih di `Z = -38` untuk Perempatan Sekolah, tersambung ke Bundaran di `Z = +26..+33.5`)
- **Jaringan Jalan Penuh (`136×155m`)**: `X: -68..+68`, `Z: -75..+80` (lingkar utara/selatan, pinggir barat/timur, Blok `EE`, Blok `U`, Blok `Z`, `Jl. Rongawi Raya`, `Perempatan Sekolah`)
- **Gang Ambatu**: `X: 4.35..11.57`, `Z: -5.62..-1.05` (paving sampai pagar depan Rumah Ambatu)

## 2. Struktur Modul Dunia (`src/world/`)
- `cityData.ts` — `CITY`, `makeAnchor`, `SARI_HOUSE_SPOTS` (9 rumah warga), `TREE_SPOTS` (+ sudut kosong, `W2`, belakang Kopdes, Taman, Ruko), `SHRUB_SPOTS` (39 semak instanced), `GRASS_SPOTS`, `GRASS_SCATTER` (960 rumpun), `FLOWER_SPOTS` (350 bunga), `isDuskLampOn`
- `RongawiCity.tsx` — orchestrator tipis (re-export `CITY`, `V3`, `RongawiCityProps`, `RongawiCity`)
- `zones/StreetZone.tsx` — aspal, trotoar, tiang listrik/kabel, lampu jalan, pagar pembatas `YardBoundarySpan`, 9 rumah warga, pohon, rumput, lalu lintas
- `zones/SchoolZone.tsx` — gedung sekolah, papan tulis, jam, meja/kursi, lapangan basket, tiang bendera, kantin timur, pagar keliling
- `zones/AmbatuZone.tsx` — Gang Ambatu, rumah loteng Ambatu, pintu, jendela + siluet, sandal, piring/makan, lampu zona
- `zones/FutureHomeZone.tsx` — walkway, Rumah Timur (netral, bekas Rumah Masa Depan), pintu buka-tutup, interior siap pakai berbagai topik cerita
- `zones/BundaranZone.tsx` — sambungan selatan Main Street, bundaran + 3 cabang jalan (aspal & trotoar kuadran `ExtrudeGeometry`), kanstin hitam-krem, Tugu Rongawi, lampu & plang jalan
- `roadNetworkData.ts` — `ROAD_SEGMENTS` (`136×155m`), `subtractIntervals`, `getSidewalkCuts`, `isOnRoadNetworkAsphalt`, `isNearRoadNetwork`
- `zones/RoadNetworkZone.tsx` — seluruh ruas jalan lingkar & blok kota (`mergeGeometries` 1 draw call aspal + 1 trotoar UV world-scaled, marka putus-putus `InstancedMesh` 1 draw call, lampu jalan simpang & arteri `NetworkStreetLamps` instanced tanpa `pointLight`, 5 plang nama jalan, 2 `BusStop`, anti z-fighting)
- `zones/LandmarkZone.tsx` — Masjid Al-Ikhlas, Taman Rongawi (plaza melingkar, gazebo, bangku), Ruko Timur (4 petak), Ruko Selatan (3 petak), 2 `FoodCart`, 4 `TrashBin`
- `zones/KopdesZone.tsx` — Koperasi Desa Merah Putih (`Kav. SW`) dengan pintu lipat `Fd1`/`Fd2` buka-tutup
- `models/Kopdes.tsx`, `models/KopdesInterior.tsx`, `models/kopdesTextures.ts` — denah lengkap `KMP.A.01.01–01.16` (R. Tunggu, R. Praktek, Gas & Galon wiremesh, 2 Toilet, Gerai/Rak instanced/Chiller/Kasir/Apotek/Simpan Pinjam, Warehouse instanced + ramp, truss instanced, banner & logo KDMP)
- `districtData.ts`, `zones/ResidentialZone.tsx`, `models/DistrictHouses.tsx` — 58 rumah warga acak (`InstancedMesh`: 3 tipe `pelana`/`limas`/`tingkat` × 10 palet dinding × 5 warna atap, pot ganda teras, AC outdoor samping, jendela nyala acak sore/malam tanpa `pointLight`) + 9 pohon jalur hijau `Blok EE`
- `skylineData.ts`, `zones/SkylineZone.tsx`, `models/SkylineBuildings.tsx` — 8 gedung tinggi *skyline* (`Kav. NW` & `Kav. NE`, `InstancedMesh`, podium, jendela 4 sisi nyala hangat/sejuk sore/malam, penthouse, HVAC, toren air, antena, beacon merah puncak, tanpa `pointLight`)
- `models/Masjid.tsx` — `ProceduralMasjid` (kubah hijau + mustaka emas, serambi, menara, tempat wudhu, plang)
- `models/Ruko.tsx` — `RukoRow` reusable (instanced per material + kanopi belang & papan nama canvas unik, balkon, AC, toren air oranye)
- `models/shared.ts` — `V3`, `SpotSpec`, `makeGableGeo`, `seededRand`
- `models/NeighborhoodHouse.tsx` — `InstancedSariHouses` (9 rumah Main Street → 18 `InstancedMesh`) & `ProceduralSariHouse` (6 palet warna Indonesia)
- `models/SchoolBuilding.tsx` — `ProceduralSchool`
- `models/AmbatuHouse.tsx` — `ProceduralAmbatuHouse`
- `models/FutureHome.tsx` — `ProceduralFutureHome`
- `models/TrafficAndFoliage.tsx` — `ProceduralCar`, `ProceduralTrees` (alpha-cut), `ProceduralShrubs` (1 draw call semak tropis), `ProceduralGrass` (1 draw call crossed cards, upward normals), `ProceduralFlowers` (3 draw call putih/pink/kuning)
- `ProceduralCityModels.tsx` — barrel re-export untuk `models/*`
- `IndonesianProps.tsx` — `PlnMeter`, `DrainPipe`, `PorchLamp`, `TrashBin`, `HousePlanters`, `TinAwning`, `Clothesline`, `SchoolSignboard`, `StreetNameSign`, `SpeedBump`
- `ProceduralAtmosphere.tsx` — `ProceduralSkyDome` (`morning`/`afternoon` `512×256` + `night` `1024×512` gradasi teal-navy dengan pita Milky Way 3D fBM + `NightStarfield` `THREE.Points` 2.600 bintang bulat tajam, 1 draw call), `HorizonHills`
- `CityColliders.ts` — AABB collider (`buildCityColliders`, `resolveHorizontalCollision`, `getGroundY`)

## 3. Standalone Explorer (`npm run explore` → `http://localhost:4173`)
- `src/Rongawi/RongawiExplorer.tsx` — state container tipis
- `src/Rongawi/explorer/config.ts` — `PRESETS`, `LIGHTING` (`Pagi`/`Sore`/`Malam`), `PLAYABLE_CHARS`, `NAV_KEYS`, `QualityMode` (`low`/`standard`/`cinematic`)
- `src/Rongawi/explorer/CinematicEffects.tsx` — `CinematicSunDisc` (HDR sun/moon + halo) & `CinematicPostProcessing` (`BokehPass` DoF + `UnrealBloomPass` + `OutputPass`), dipakai di Explorer (`cinematic`) dan pipeline Remotion (`Rongawi.tsx`, `cinematic=true` saat `pathtraceSamples===0`)
- `src/Rongawi/explorer/ExplorerScene.tsx` — Canvas 3D, kontrol Orbit / 3rd-Person / 1st-Person, collision, pencahayaan
- `src/Rongawi/explorer/ExplorerHud.tsx` — panel HUD, crosshair, inspector koordinat, hint kontrol
- `explorer/server.mjs` — server statis lokal + auto-build `esbuild` (~1s)

## 4. Material & Karakter Utama
- `src/engine/materials/textures.ts` — `asphaltMaterial`, `barkMaterial`, `plasterMaterial`, `brickMaterial`, `paverMaterial`, `roofTileMaterial`, `woodPlankMaterial`, `ceramicTileMaterial`, `leafCardMaterial`, `grassTuftMaterial` (22 helai rimbun), `flowerTuftMaterial` (`white`/`pink`/`yellow`), `corrugatedMaterial`, `wiremeshMaterial`
- `src/engine/scenes/StreetKit.tsx` — `LampPost` (shader Fresnel lembut + pool radial), `FoodCart`, `Car`, `TrashBin`
- `src/engine/models/BlockyCharacter.tsx` — karakter voxel (termasuk `curly_long` & `shirtless` khusus `ambatu`)

## 5. Checklist Saat Menambah Bangunan / Properti Baru
1. Taruh model prosedural baru di `src/world/models/` atau properti kecil di `src/world/IndonesianProps.tsx`.
2. Pasang di zona terkait (`src/world/zones/<Zone>.tsx`).
3. Tambahkan AABB collider di `src/world/CityColliders.ts` jika objek padat.
4. Rebuild cepat & verifikasi tipe: `npm run explore` (auto-build) + `npx tsc --noEmit`.
