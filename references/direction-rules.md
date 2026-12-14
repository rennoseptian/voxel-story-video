# Direction rules (camera, acting, sync, geometry)

## Camera
- Students face the whiteboard (-z), so **faces are seen from the front of the room** (small z, looking toward +z).
  An elevated shot from the back is only for when the board itself is the subject.
- Portrait lens (22 mm): a medium shot needs 1.3-2.0 m; a 3-person row needs 3.3 m or more. Close-ups 0.7-1.0 m.
- Blocks longer than 4 s get 2-4 shots cut **on spoken words** (`c.cue`). Alternate wide, medium, close, low, insert (clock, hands, feet, prop).
  Never use the same angle twice in a row; never hold one shot for more than ~5 s.
- Always `c.add` characters (the Director pushes the camera out of their bodies). Stay >= 0.6 m from any character centre.
- A shot into a desk gap (low shots) must pass between desk legs and under y = 0.66.
- Slight hand-held drift is automatic; do not add shake except for impacts.

## Acting
- One physical action per sentence, tied to a word: flinch (`jolt`) on "alarm", heads turn (`yawTo` + `ramp`) on "kelas", leaning in on "membuka".
- Reaction chain: the cause (word), then neighbours 0.12 s apart turn heads toward the cause, then the authority figure.
- Mouth (`talk`) only for the on-screen speaker; narrator voice-over has no lip movement.
- Emotion via `lean` and `headPitch` (sad = lean 0.2 + pitch 0.3), not by scaling. Expression changes at a cue.
- Seated writing: `type: 0.6-0.8` (slow strokes with pauses, automatic). Do not add sinusoidal arm tremor.
- Gags that need to be seen must be **staged to a visible surface**: a formula on a thigh needs the student turned sideways and a camera at the aisle; a note in a sock needs a low camera and a visible sock. If it cannot be seen, restage it.
- Entrances: characters enter through a door or from off-frame with a walk cycle; nobody pops in.

## Sync
- SFX use `anchor` words in the sfx map (`story.config.json > sfxMap`), plus a small offset. Never fixed offsets from the block start.
- Silent prop beats (folding paper, taps) = an extra `SFX_BREATH` block whose audio is the sound itself, so the picture gets exact time.
- Subtitles end 380 ms after the last word of a page (already handled); do not add text during silent inserts.
- The alarm sound: two short buzzes per alarm event (cut the unclear intro from meme sounds before use).

## Geometry hygiene (these caused visible glitches)
- No coplanar faces: a hat/cap must be at least 1 cm larger than the head, or its top 3 cm above it (z-fighting looks like flicker).
- Decals sit 1-3 mm off the surface with `polygonOffset`.
- Phones held above the desk (arms raised); desk top is y 0.76. Seated: hips ~0.39, knees bend, shins hang, socks (white) and shoes visible.
- Textured boxes stretch UVs: keep texture detail low-frequency on large walls, or split into tiles.
- Do not mirror text: a flat phone/desk screen must be rotated so it reads upright from the camera.

## Casting and faces
- Every main character differs in at least 3 of: hair, eyes, brows, glasses, skin, height.
- Include girls (hijab, ponytail, bob, skirt) and fill every desk (extras) so the room looks full.

## Defects already fixed once (do not reintroduce)
camera behind heads · arms through desks · phone through desk · legs straight out when seated · missing sock/paper ·
glitching heads (coplanar hair/peci) · window holes without glass · people walking in the road · empty windows (no outside life) ·
subtitle stuck over silent scene · mirrored phone UI · fixed-offset SFX · repeated close-up of the same face.
