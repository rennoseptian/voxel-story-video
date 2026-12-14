# Environment rules (make the world believable and alive)

## Street logic
- Traffic keeps LEFT (Indonesia): vehicles heading +z (toward camera) use x = +1.45, heading -z use x = -1.45.
  One speed per lane, vehicles evenly spaced (>= 14 m) so nothing overlaps. Mix sedan, angkot, pickup and motorbikes (rider + passenger).
- Pedestrians walk ONLY on pavements (x = +-3.2 and +-3.85, y 0.12), one direction per sub-lane, looped (never ping-pong in the road).
  Crossing the road is allowed only on the zebra (z=-4) when no vehicle is within 15 m of that lane; otherwise keep them on the pavement.
- Visible-from-camera density targets: >= 6 vehicles, >= 8 pedestrians, >= 2 stationary activities (food cart with vendor and customers, bus stop with people, parked motorbikes), lamp posts, bins.
- Protagonists walking away from the camera use the pavement and a camera offset toward it (`c.shots` target x about 2.2-3.0).

## Surfaces (never flat colours for large areas)
Road `asphaltMaterial`, pavement `paverMaterial`, walls `plasterMaterial` (stains, streaks, cracks, damp base), brick dado `brickMaterial`,
trunks `barkMaterial`, canopies `leafMaterial`. Tile roughly one texture per 2-3 m (`repeat`).

## Wind and leaves
- All trees use `sway/flutter` from the shared wind field: trunk barely, branches slowly, outer clusters faster; gusts travel across space.
- `FallingLeaves` over every tree area visible from the camera (street box and yard box); leaves drift downwind (+x) and tumble.
- Flags, bushes and plants use the same `sway`.

## Light and shadow
- Sun: 4096 map, `shadow-radius` 6, `normalBias` 0.03 for soft edges. Add `ContactShadow` / `ContactShadowBlob` under trees, cars, carts: instant grounding.
- Render with `pathtrace_samples = 0`; path tracing at low samples shows blotches on flat walls and costs 2x.

## Windows
Every opening has a "+" frame (mullion + transom) and a transparent glass pane (opacity ~0.1, `depthWrite=false`) so outdoor activity stays visible.
Outdoors must never be empty: trees, court with kids, flag, far building, clouds, birds, falling leaves.

## Adding a new set (e.g. market, park, house interior)
1. Compose from kit primitives (boxes, `Tree`, `Car`, `FoodCart`, `BusStop`, `LampPost`) in a new `engine/scenes/<Name>.tsx` taking `t` (seconds).
2. Ground with textured planes, add 6+ living elements (people with `Walker`, birds, wind sway), contact shadows.
3. Register it in the Director template (`c.set("<name>")`) and add its safe camera bounds to the push-out clamp.
4. Preview from 3 camera heights before using it in a story.
