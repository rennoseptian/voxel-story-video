import * as THREE from "three";

export type V3 = [number, number, number];
export type SpotSpec = { pos: V3; rotY: number; scale: number };

/** Builds a clean extruded triangular gable wall centered along Z thickness. */
export function makeGableGeo(
  halfSpan: number,
  height: number,
  depth: number,
  peakOffsetX = 0,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, 0);
  shape.lineTo(halfSpan, 0);
  shape.lineTo(peakOffsetX, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Deterministic seeded PRNG (mulberry32) for consistent per-instance colors and jitter. */
export function seededRand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
