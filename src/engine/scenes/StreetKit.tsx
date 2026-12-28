import React, { useMemo } from "react";
import * as THREE from "three";
import { MATS } from "../materials/proceduralMaterials";
import { ContactShadowBlob } from "./ContactShadowBlob";

type V3 = [number, number, number];

export type CarKind = "sedan" | "angkot" | "pickup";

const PAINTS = ["#b3282d", "#2f5fa8", "#d9d6cf", "#2d2f33", "#d0a52c", "#3f7d4a", "#7c4a9a", "#e2e2e2"];
export const paintFor = (i: number) => PAINTS[Math.abs(i) % PAINTS.length];

/**
 * A boxy car. Local +z is the direction of travel. `spin` (radians) rolls the wheels, so pass
 * distance / wheelRadius when the car is moving.
 */
export const Car: React.FC<{
  pos: V3;
  rotY: number;
  color: string;
  kind?: CarKind;
  spin?: number;
  braking?: boolean;
}> = ({ pos, rotY, color, kind = "sedan", spin = 0, braking = false }) => {
  const m = useMemo(
    () => ({
      paint: MATS.paintedMetal(color, `car_${color}`),
      glass: MATS.paintedMetal("#1c2733", "car_glass"),
      tyre: MATS.paintedMetal("#17171a", "car_tyre"),
      rim: MATS.paintedMetal("#9aa0a8", "car_rim"),
      stripe: MATS.paintedMetal("#f2f2f2", "car_stripe"),
    }),
    [color],
  );
  const len = kind === "angkot" ? 4.1 : kind === "pickup" ? 4.6 : 4.0;
  const h = kind === "angkot" ? 1.25 : 0.55;
  const wheelZ = len / 2 - 0.75;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <ContactShadowBlob w={2.2} l={len + 0.8} />
      {/* body */}
      <mesh position={[0, 0.3 + h / 2, 0]} material={m.paint} castShadow receiveShadow>
        <boxGeometry args={[1.78, h, len]} />
      </mesh>
      {kind === "sedan" && (
        <mesh position={[0, 1.18, -0.25]} material={m.paint} castShadow>
          <boxGeometry args={[1.56, 0.55, 2.1]} />
        </mesh>
      )}
      {kind === "pickup" && (
        <>
          <mesh position={[0, 1.15, 0.8]} material={m.paint} castShadow>
            <boxGeometry args={[1.6, 0.55, 1.5]} />
          </mesh>
          <mesh position={[0, 0.92, -1.3]} material={m.tyre}>
            <boxGeometry args={[1.5, 0.12, 1.7]} />
          </mesh>
        </>
      )}
      {kind === "angkot" && (
        <mesh position={[0, 1.6 + 0.05, 0]} material={m.stripe}>
          <boxGeometry args={[1.8, 0.08, len]} />
        </mesh>
      )}
      {/* glass (side strips + windscreen) */}
      {kind !== "pickup" && (
        <>
          <mesh position={[0, kind === "angkot" ? 1.15 : 1.2, kind === "angkot" ? 0 : -0.25]} material={m.glass}>
            <boxGeometry args={[kind === "angkot" ? 1.8 : 1.58, 0.36, kind === "angkot" ? len * 0.86 : 1.9]} />
          </mesh>
          <mesh position={[0, kind === "angkot" ? 1.1 : 1.18, len / 2 - 0.02]} material={m.glass}>
            <boxGeometry args={[1.5, 0.4, 0.05]} />
          </mesh>
        </>
      )}
      {/* lights */}
      {[-0.62, 0.62].map((x) => (
        <React.Fragment key={x}>
          <mesh position={[x, 0.62, len / 2 + 0.01]}>
            <boxGeometry args={[0.3, 0.14, 0.04]} />
            <meshBasicMaterial color="#fff4c4" />
          </mesh>
          <mesh position={[x, 0.66, -len / 2 - 0.01]}>
            <boxGeometry args={[0.3, 0.14, 0.04]} />
            <meshBasicMaterial color={braking ? "#ff2a2a" : "#7a1717"} />
          </mesh>
        </React.Fragment>
      ))}
      {/* wheels */}
      {[-1, 1].flatMap((sx) =>
        [-wheelZ, wheelZ].map((z) => (
          <group key={`${sx}${z}`} position={[sx * 0.92, 0.33, z]} rotation={[spin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={m.tyre} castShadow>
              <cylinderGeometry args={[0.33, 0.33, 0.24, 14]} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[sx * 0.07, 0, 0]} material={m.rim}>
              <cylinderGeometry args={[0.17, 0.17, 0.12, 8]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

let softPoolTex: THREE.CanvasTexture | null = null;
function getSoftPoolTexture(): THREE.CanvasTexture {
  if (softPoolTex) return softPoolTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255, 224, 160, 0.52)");
  g.addColorStop(0.32, "rgba(255, 206, 128, 0.24)");
  g.addColorStop(0.68, "rgba(255, 190, 105, 0.06)");
  g.addColorStop(1.0, "rgba(255, 180, 90, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  softPoolTex = new THREE.CanvasTexture(c);
  return softPoolTex;
}

let softConeMat: THREE.ShaderMaterial | null = null;
function getSoftConeMaterial(): THREE.ShaderMaterial {
  if (softConeMat) return softConeMat;
  softConeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color("#ffd38a") },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        // Fade completely to 0 at left/right silhouette edges -> zero hard triangle edges
        float rim = pow(abs(dot(n, v)), 2.2);
        // Smooth vertical falloff: strong near lamp head, vanishes gently toward ground
        float topFade = smoothstep(1.0, 0.86, vUv.y);
        float bottomFade = pow(clamp(vUv.y, 0.0, 1.0), 2.1);
        float alpha = rim * topFade * bottomFade * 0.24;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  return softConeMat;
}

export const LampPost: React.FC<{
  pos: V3;
  arm?: 1 | -1;
  rotY?: number;
  lit?: boolean;
  castLight?: boolean;
}> = ({ pos, arm = 1, rotY = 0, lit = false, castLight = false }) => {
  const m = useMemo(() => MATS.paintedMetal("#52565c", "lamp_pole"), []);
  const poolTex = useMemo(() => (lit ? getSoftPoolTexture() : null), [lit]);
  const coneMat = useMemo(() => (lit ? getSoftConeMaterial() : null), [lit]);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 2.6, 0]} material={m} castShadow>
        <boxGeometry args={[0.12, 5.2, 0.12]} />
      </mesh>
      <mesh position={[arm * 0.55, 5.15, 0]} material={m}>
        <boxGeometry args={[1.2, 0.09, 0.09]} />
      </mesh>
      <mesh position={[arm * 1.05, 5.08, 0]}>
        <boxGeometry args={[0.45, 0.1, 0.22]} />
        <meshBasicMaterial color={lit ? "#ffefc2" : "#fff6d6"} />
      </mesh>
      {lit && poolTex && coneMat && (
        <>
          {/* Soft Fresnel-faded volumetric light cone (no sharp triangle edges) */}
          <mesh position={[arm * 1.05, 2.55, 0]} material={coneMat}>
            <coneGeometry args={[3.4, 5.05, 24, 1, true]} />
          </mesh>
          {/* Soft radial pool glow on road/sidewalk */}
          <mesh position={[arm * 1.15, 0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[7.8, 7.8]} />
            <meshBasicMaterial
              map={poolTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          {/* Softer warm point light with wider spread & gentler falloff */}
          {castLight && (
            <pointLight
              position={[arm * 1.05, 4.65, 0]}
              color="#ffd28c"
              intensity={15}
              distance={30}
              decay={1.35}
            />
          )}
        </>
      )}
    </group>
  );
};

export const TrashBin: React.FC<{ pos: V3; color?: string }> = ({ pos, color = "#3f7d4a" }) => {
  const m = useMemo(() => MATS.paintedMetal(color, `bin_${color}`), [color]);
  return (
    <mesh position={[pos[0], pos[1] + 0.4, pos[2]]} material={m} castShadow>
      <boxGeometry args={[0.5, 0.8, 0.5]} />
    </mesh>
  );
};

/** Street-food cart with a striped umbrella; put a vendor character beside it. */
export const FoodCart: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(
    () => ({
      wood: MATS.deskOak(),
      steel: MATS.paintedMetal("#b9bec4", "cart_steel"),
      red: MATS.paintedMetal("#c4332f", "umbrella_red"),
      white: MATS.paintedMetal("#f1f1ec", "umbrella_white"),
    }),
    [],
  );
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <ContactShadowBlob w={1.6} l={2.2} />
      <mesh position={[0, 0.75, 0]} material={m.wood} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.8, 1.6]} />
      </mesh>
      <mesh position={[0, 1.2, 0]} material={m.steel} castShadow>
        <boxGeometry args={[1.0, 0.1, 1.6]} />
      </mesh>
      {[-0.6, 0.6].map((z) => (
        <mesh key={z} position={[0, 0.3, z]} rotation={[0, 0, Math.PI / 2]} material={m.steel}>
          <cylinderGeometry args={[0.3, 0.3, 1.1, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 1.9, 0]} material={m.steel}>
        <boxGeometry args={[0.06, 1.4, 0.06]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 2.65, 0]} rotation={[0, (i * Math.PI) / 4, 0]} material={i % 2 ? m.white : m.red} castShadow>
          <boxGeometry args={[1.9, 0.08, 0.5]} />
        </mesh>
      ))}
    </group>
  );
};

/** Bus-stop shelter with roof, back panel, and bench. */
export const BusStop: React.FC<{ pos: V3; rotY?: number }> = ({ pos, rotY = 0 }) => {
  const m = useMemo(
    () => ({
      steel: MATS.paintedMetal("#43484f", "stop_steel"),
      roof: MATS.paintedMetal("#2f5fa8", "stop_roof"),
      glass: MATS.paintedMetal("#8fb7cf", "stop_glass"),
      bench: MATS.deskOak(),
    }),
    [],
  );
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 2.5, 0]} material={m.roof} castShadow>
        <boxGeometry args={[3.2, 0.12, 1.4]} />
      </mesh>
      {[-1.5, 1.5].map((x) => (
        <mesh key={x} position={[x, 1.25, -0.6]} material={m.steel} castShadow>
          <boxGeometry args={[0.08, 2.5, 0.08]} />
        </mesh>
      ))}
      <mesh position={[0, 1.4, -0.65]} material={m.glass}>
        <boxGeometry args={[3.0, 1.9, 0.04]} />
      </mesh>
      <mesh position={[0, 0.5, -0.25]} material={m.bench} castShadow>
        <boxGeometry args={[2.4, 0.08, 0.45]} />
      </mesh>
    </group>
  );
};

/** Painted zebra crossing across the road (centre z, road width `w`). */
export const Zebra: React.FC<{ z: number; w?: number }> = ({ z, w = 5.4 }) => {
  const m = useMemo(() => MATS.paintedMetal("#ecece6", "zebra"), []);
  return (
    <group position={[0, 0.03, z]}>
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-w / 2 + 0.35 + i * (w / 9), 0, 0]} material={m} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.42, 3.0]} />
        </mesh>
      ))}
    </group>
  );
};
