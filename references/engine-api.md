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

## Director context (`Director.template.tsx`)
`c.sid, c.sec, c.t, c.tSec, c.speechSec, c.speaker, c.cue(), c.seat(i), c.add(key, props, anim), c.set("street"|"classroom", classroomProps), c.shots([S(at,p0,p1,t0,t1)]), c.extra(node)`.
`S(at, camFrom, camTo, lookFrom, lookTo)` cuts at `at` seconds after the block's first word; the camera drifts from->to until the next shot.
