# Engine API cheat sheet (src/engine)

Units are metres, y is up. A character's local +z is "forward"; `rotationY: Math.PI` faces -z.

## Sets and coordinates
**Classroom** `<RongawiClassroom whiteboardMode alarmFlash showCheatNoteOnDesk clockMinute />` (`DESK_POSITIONS` exported)
- Room x -3.5..3.5, z -4.2..4.2. Whiteboard + clock on the front wall (z = -4.2). Students face -z.
- 9 desks: x in {-1.6, 0, 1.6}, desk z in {-1.2, 0.4, 2.0}; index = row*3 + col; seat z = desk z + 0.52, `rotationY: Math.PI`.
- Desk top y = 0.76. Left wall x = -3.5 has 3 windows (z = -2.4, 0, 2.4; y 1.0-2.45) with a "+" frame and clear glass.
  Door in the right wall x = 3.5, z 1.0-3.4. Outside left = `<SchoolYard t/>` (x < -3.6), outside right = `<Corridor t/>` (x > 3.6).
- `whiteboardMode`: "normal" | "avg90" | "avg41" | "exambro" (preset whiteboard texts; edit `getWhiteboardMaterial` for new text).
**Street** `<RongawiStreet />` + `<StreetLife t />` (traffic, pedestrians, trees, lamps, food cart, bus stop, zebra at z=-4)
- Road along z, camera usually at +z looking -z. Road x -2.7..2.7, lanes x = +1.45 (toward camera) and -1.45 (away).
  Pavements |x| 2.7..4.2 at y = 0.12 (put walking characters at x = +-3.2 / +-3.85, y 0.12). Fences |x| = 4.25.

## Character `<BlockyCharacter {...props} anim />`
- `character`: rusdi, fuad, ambatu, narrator, teacher, paksuki, student_a (hijab girl), student_b (ponytail girl), extra_g1 (bob girl), extra_b1 (buzz-cut boy), extra_g2 (hijab girl).
  Add a new look = new entry in `CHARACTER_CONFIGS` (skin, hair, shirt, pants, tie, hairStyle spiky|parted|quiff|bun|peci|long|ponytail|bob|hijab|buzz|curly, eyeStyle dot|wide|narrow|round, brow, lashes, blush, nose, glasses, skirt, heightScale).
- `position [x,y,z]`, `rotationY`, `scale`, `pose` standing|sitting|holding_phone|writing_arm|peeking|pillow_cover|dribbling,
  `expression` neutral|smug|panicked|shocked|smiling|suspicious|sad, `headYaw`, `headPitch`.
- Props on the body: `showPhone`+`phoneMaterial`, `showArmFormula`, `showThighFormula`, `showBackFormula`, `sockPaper` (0..1 travel), `showPillow`, `showCrossword`, `dribblePhase`.
- `anim` (all optional): `t` seconds (always pass `tSec`), `seed`, `idle`, `walk` 0..1, `walkSpeed`, `talk` 0..1 (mouth), `bob` (m), `lean` (rad, + forward), `headRoll`, `shake`, `type` 0..1 (writing when seated / thumb taps when holding phone), `armL/armR [x,y,z]` additive, `gesture` 0..1 (idle gestures: look around, scratch head, lean back, glance down), `blink`.
  Seated `pose: "sitting"` already rests forearms on the desk; breathing, blinking and gestures are automatic.

## Choreography helpers (`engine/choreography/motion.ts`)
`makeCue(words, speechSec)` -> `cue("word", fallbackFrac, nth)` seconds the word is spoken · `ramp(sec,a,b)` 0->1 · `pulse(sec,at,up,down)` · `window01(sec,a,b,edge)` · `jolt(sec,at,amp)` flinch in metres · `smooth(x)` · `clamp01` · `lerp`, `lerp3` · `seedOf(id)` · `yawTo(from, rotY, to)` head yaw to look at a point · `wordsForBlock(captions, startMs, endMs)`.

## Wind (`choreography/wind.ts`): `gust(t,x,z)` 0..1 · `sway(t,x,z,phase,amount)` · `flutter(...)` · `push(t,x,z)` m/s.
## Textures (`materials/textures.ts`, cached, 512 px, albedo + bump)
`asphaltMaterial([rx,ry])` · `paverMaterial` · `plasterMaterial(color,[rx,ry])` · `brickMaterial` · `barkMaterial()` · `leafMaterial(0|1|2)` · `fallingLeafMaterial("green"|"yellow"|"brown")` · `contactShadowTexture()`.
`MATS.*` in `proceduralMaterials.ts` gives cheap standard materials: `MATS.fabric(color,key,rough)`, `MATS.paintedMetal(color,key)`, `MATS.grass()`, `MATS.deskOak()` ...
Phone screens: `getPhoneScreenMaterial(mode)`; handwriting decal `getFormulaMaterial()`.
## Scenery / kit
`SchoolYard`, `Corridor`, `StreetLife`, `FallingLeaves({t, box:{x:[a,b],y:[a,b],z:[a,b]}, count})`, `ContactShadow`, `ContactShadowBlob({w,l})`,
`Car({pos,rotY,color,kind:'sedan'|'angkot'|'pickup',spin})`, `LampPost`, `TrashBin`, `FoodCart`, `BusStop`, `Zebra({z})`, `paintFor(i)`, `FoldingPaper({sec,folds:[t1,t2,t3],position})` (props/).
## Camera and light
`<CameraRig position target focalLengthMm={22} />` (portrait 22 mm: vertical FOV 79 deg, horizontal 49 deg; width visible at distance d = 0.92 d).
`<SkyAndPathTracer sunElevationDeg sunAzimuthDeg pathtraceSamples pathtraceScale bounces />` (samples 0 = raster; soft shadows: 4096 map, radius 6).

## Director context — classic kit (`Director.template.tsx`)
`c.sid, c.sec, c.t, c.tSec, c.speechSec, c.slotSec, c.speaker, c.cue(), c.seat(i), c.add(key, props, anim), c.set("street"|"classroom", classroomProps), c.shots([S(at,p0,p1,t0,t1)]), c.extra(node)`.
`S(at, camFrom, camTo, lookFrom, lookTo)` cuts at `at` seconds after the block's first word; the camera drifts from->to until the next shot.

> Making a story inside the big persistent city instead? Use the **city** context below
> (`--city` scaffold). The classic `c.set(...)` kit and the city `c.city(...)` kit are two
> self-contained starting points; do not mix `RongawiStreet`/`RongawiClassroom` with `RongawiCity`.

## City mode — Kota Rongawi (`Director.city.template.tsx`)
The flagship world is one persistent city, `<RongawiCity tSec activeZone ... />`
(`src/world/RongawiCity.tsx`; full coordinate map in `WORLD_INDEX.md`). The whole city is
always mounted; a scene only moves characters and the camera inside it. Start a city story with:

```bash
python3 scripts/scaffold-story.py <slug> "<Judul>" --city
```

The city context provides everything in the classic context **except** `c.set`, plus:
- `c.city(props: Partial<RongawiCityProps>)` — merge city props. Useful ones:
  `traffic`, `whiteboardMode` (`"normal"|"avg90"|"avg41"|"exambro"`), `clockMinute`, `alarmFlash`,
  `schoolDoorAngle`, `ambatuDoorAngle`/`ambatuFlicker`/`ambatuSilhouettes`/`ambatuNightMode`/`ambatuStairFlicker`,
  `futureDoorAngle`, `sariGlow`/`sariSilhouettes`, `duskMode`/`duskSeed`, `kopdesDoorsOpen`,
  `windowSilhouettes`, `mirrorMode`. The authoritative list is `RongawiCityProps` in `src/world/RongawiCity.tsx`.
- `c.zone("street"|"school"|"ambatu"|"future")` — sets `activeZone` (zone lights/interactivity).
- `c.inClassroom()` — shortcut for `c.zone("school")`; the Director then clamps the camera inside the room.
- `c.seat(i)` — **world** position of classroom desk `i` (`CITY.seatWorld(i)`); pass straight to `position`.
- `CITY.<anchor>.toWorld([x,y,z])` — convert a building's **local** coordinates to world.
  Anchors: `school`, `sariHouse`, `ambatuHouse`, `futureHome`, `bundaran`, `masjid`, `taman`,
  `rukoTimur`, `rukoSelatan`, `kopdes`. `CITY.<anchor>.pos` is its world origin; `CITY.sariGatePos` is a raw world point.

### Coordinates that matter most (metres, y up)
- **Main Street** runs along z; road x `-2.75..2.75`, pavements `|x| 2.75..4.2` at y `0.12`.
  Walking characters go at x ≈ `±3.2` / `±3.85`, y `0.12`; traffic keeps left. Camera is usually at larger z looking toward -z.
- **School** anchor `CITY.school = [0,0,-58]` (rotY 0). Classroom local x `-3.5..3.5`, z `-4.2..4.2`;
  whiteboard/front wall at local z `-4.2`. Students sit on `c.seat(i)` facing -z (`rotationY: Math.PI`).
  Place teacher/cameras with `CITY.school.toWorld([...])`; to see faces put the camera near the front
  (small local z, e.g. `-3.2..-0.5`) looking toward +z (target local z `-1.6..+0.9`).
- **Ambatu house** anchor `[16.5, 0.12, -3.2]`, rotY `-π/2` (raised interior floor `0.22 m`);
  **Sari gate** `CITY.sariGatePos = [-4.35, 0.12, -17.5]`; **Future home** `[11.5, 0.08, 13.0]`.
- Full road network, districts, landmarks and colliders: `WORLD_INDEX.md`.

The city template already implements shot interpolation, body-avoidance obstacles, the classroom
camera clamp and the subtle hand-held drift — scene functions only declare content. Camera, acting,
sync and geometry rules in `direction-rules.md` apply unchanged; street/yard/wind rules are in
`environment-rules.md`. For a full real-world example, inspect the pre-cleanup city Director:
`git show 3f9aa3d:src/Rongawi/Director.tsx`.
