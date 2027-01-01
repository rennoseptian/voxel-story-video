import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { LightingCfg, LightingMode } from "./config";

let cachedHaloTex: THREE.CanvasTexture | null = null;

function getSunHaloTexture(): THREE.CanvasTexture {
  if (cachedHaloTex) return cachedHaloTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 2, half, half, half);
  g.addColorStop(0.0, "rgba(255, 250, 232, 1.0)");
  g.addColorStop(0.14, "rgba(255, 224, 168, 0.72)");
  g.addColorStop(0.4, "rgba(255, 178, 108, 0.24)");
  g.addColorStop(1.0, "rgba(255, 148, 82, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHaloTex = tex;
  return tex;
}

let cachedMoonTex: THREE.CanvasTexture | null = null;

/** Lunar maria as [x, y, rx, ry, strength] on a unit disc (x right, y down). */
const MARIA: [number, number, number, number, number][] = [
  [-0.08, -0.86, 0.13, 0.08, 0.9], // Plato / Frigoris
  [-0.2, -0.38, 0.27, 0.2, 1.0], // Imbrium
  [0.05, -0.46, 0.2, 0.2, 0.95],
  [0.3, -0.71, 0.17, 0.12, 0.6],
  [0.45, -0.46, 0.1, 0.09, 0.65],
  [-0.48, 0.1, 0.27, 0.3, 0.85], // Procellarum
  [-0.62, -0.18, 0.18, 0.2, 0.55],
  [-0.1, -0.06, 0.14, 0.15, 0.8],
  [0.02, 0.12, 0.14, 0.13, 0.75],
  [0.4, 0.32, 0.22, 0.13, 0.75], // Nubium / Nectaris side
  [-0.1, 0.68, 0.36, 0.13, 0.6],
  [0.36, 0.6, 0.09, 0.08, 0.7],
];

/** Procedural full moon (deterministic value noise, so Remotion frames stay identical). */
function getMoonTexture(): THREE.CanvasTexture {
  if (cachedMoonTex) return cachedMoonTex;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);

  const hash = (x: number, y: number) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
    const bottom = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
    return top * (1 - v) + bottom * v;
  };
  const fbm = (x: number, y: number) =>
    noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 8.7, y * 8.7) * 0.08;
  const smooth = (a: number, b: number, t: number) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };

  // Small craters: bright rim with a slightly darker floor
  const craters = Array.from({ length: 150 }, (_, i) => ({
    x: hash(i, 11) * 2 - 1,
    y: hash(i, 23) * 2 - 1,
    r: 0.012 + hash(i, 37) ** 4 * 0.06,
    k: 0.4 + hash(i, 41) * 0.6,
  }));

  for (let py = 0; py < size; py++) {
    const y = ((py + 0.5) / size) * 2 - 1;
    for (let px = 0; px < size; px++) {
      const x = ((px + 0.5) / size) * 2 - 1;
      const d = Math.hypot(x, y);
      if (d > 1) continue;

      // Warp the lookup so maria get ragged coastlines instead of clean ellipses
      const wx = x + (fbm(x * 5 + 3, y * 5 + 7) - 0.5) * 0.26;
      const wy = y + (fbm(x * 5 + 19, y * 5 + 2) - 0.5) * 0.26;
      let mare = 0;
      for (const [mx, my, rx, ry, k] of MARIA) {
        const q = Math.hypot((wx - mx) / rx, (wy - my) / ry);
        mare = Math.max(mare, (1 - smooth(0.7, 1.2, q)) * k);
      }

      let tone = 205 + (fbm(x * 9, y * 9) - 0.5) * 70 + (fbm(x * 30, y * 30) - 0.5) * 40;
      tone -= mare * (78 + (fbm(x * 12 + 40, y * 12) - 0.5) * 50);
      for (const c of craters) {
        // cheap reject first: Math.hypot over 150 craters x 512² pixels froze the tab for seconds
        const dx = x - c.x;
        const dy = y - c.y;
        const reach = c.r * 1.4;
        if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
        const q = Math.sqrt(dx * dx + dy * dy) / c.r;
        if (q < 1.4) tone += c.k * (38 * Math.exp(-((q - 1) ** 2) * 14) - 16 * (1 - smooth(0.4, 0.9, q)));
      }
      // Ray system of the bright southern crater (Tycho)
      const tx = x + 0.12;
      const ty = y - 0.82;
      const td = Math.hypot(tx, ty);
      tone += 55 * Math.exp(-td * td * 400) + smooth(0.62, 0.8, noise(Math.atan2(ty, tx) * 9, 3)) * 26 * Math.exp(-td * 2.4);
      tone *= 0.84 + 0.16 * Math.sqrt(Math.max(0, 1 - d * d)); // gentle limb darkening

      const idx = (py * size + px) * 4;
      img.data[idx] = tone;
      img.data[idx + 1] = tone;
      img.data[idx + 2] = tone * 1.02;
      img.data[idx + 3] = 255 * (1 - smooth(0.985, 1, d));
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedMoonTex = tex;
  return tex;
}

/**
 * HDR glowing sun / moon disc aligned with the directional light so UnrealBloomPass
 * produces soft golden atmospheric glow peeking through foliage.
 */
export const CinematicSunDisc: React.FC<{
  lighting: Pick<LightingCfg, "sunElev" | "sunAzim">;
  lightingMode: LightingMode;
}> = ({ lighting, lightingMode }) => {
  const groupRef = useRef<THREE.Group>(null);
  const isMoon = lightingMode === "night";
  const distScale = isMoon ? 220 / 150 : 1;
  const sunOffset = useMemo(
    () =>
      new THREE.Vector3().setFromSphericalCoords(
        150 * distScale,
        THREE.MathUtils.degToRad(90 - lighting.sunElev),
        THREE.MathUtils.degToRad(lighting.sunAzim),
      ),
    [lighting.sunElev, lighting.sunAzim, distScale],
  );
  // The sun is effectively infinitely far away, so it travels with the camera.
  const moonRef = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    groupRef.current?.position.copy(camera.position).add(sunOffset);
    moonRef.current?.lookAt(camera.position); // flat disc always faces the viewer
  });

  const haloTex = useMemo(() => getSunHaloTexture(), []);

  // Values > 1.0 in linear space intentionally trigger soft bloom (toneMapped = false)
  const coreColor = useMemo(() => {
    if (lightingMode === "afternoon") return new THREE.Color(2.4, 1.75, 1.05);
    if (lightingMode === "morning") return new THREE.Color(2.1, 1.98, 1.65);
    return new THREE.Color(1, 1, 1);
  }, [lightingMode]);

  const haloColor = useMemo(() => {
    if (lightingMode === "afternoon") return "#ffb875";
    if (lightingMode === "morning") return "#fff0cc";
    return "#94b8f0";
  }, [lightingMode]);

  const discMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: coreColor,
        map: lightingMode === "night" ? getMoonTexture() : null,
        transparent: lightingMode === "night",
        toneMapped: false,
        depthWrite: false,
        fog: false,
      }),
    [coreColor, lightingMode],
  );

  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: haloTex,
        color: haloColor,
        transparent: true,
        opacity: lightingMode === "afternoon" ? 0.65 : lightingMode === "morning" ? 0.48 : 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    [haloTex, haloColor, lightingMode],
  );

  useEffect(() => {
    return () => {
      discMat.dispose();
      haloMat.dispose();
    };
  }, [discMat, haloMat]);

  return (
    <group ref={groupRef}>
      <group scale={distScale}>
        <sprite material={haloMat} scale={lightingMode === "afternoon" ? [72, 72, 1] : [54, 54, 1]} />
        {isMoon ? (
          // renderOrder keeps the moon on top of its own additive halo and the stars
          <mesh key="moon" ref={moonRef} material={discMat} renderOrder={2}>
            <circleGeometry args={[5, 48]} />
          </mesh>
        ) : (
          <mesh key="sun" material={discMat}>
            <sphereGeometry args={[lightingMode === "afternoon" ? 7.2 : 5.4, 20, 14]} />
          </mesh>
        )}
      </group>
    </group>
  );
};

/** Sanitizes NaN/Inf/negative HDR values so SwiftShader/WebGL cannot poison BokehPass or UnrealBloomPass into solid black boxes. */
const SANITIZE_HDR_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    float safeChan(float v) {
      return (v >= 0.0 && v <= 10000.0) ? min(v, 16.0) : 0.0;
    }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      gl_FragColor = vec4(safeChan(c.r), safeChan(c.g), safeChan(c.b), 1.0);
    }
  `,
};

const SAFE_CHAN_GLSL = `
float safeChan(float v) {
  return (v >= 0.0 && v <= 10000.0) ? min(v, 16.0) : 0.0;
}
`;

export type CinematicPostProps = {
  bloomStrength: number;
  dofStrength: number;
  autoFocus: boolean;
  manualFocus: number;
  focusDistRef: React.MutableRefObject<number>;
};

/**
 * Post-processing pipeline built on Three.js built-in passes:
 *   RenderPass (linear HDR) -> BokehPass (DoF) -> UnrealBloomPass (soft glow) -> OutputPass (ACES + sRGB)
 * Mounted ONLY in "cinematic" mode so "low" and "standard" keep zero overhead.
 */
export const CinematicPostProcessing: React.FC<CinematicPostProps> = ({
  bloomStrength,
  dofStrength,
  autoFocus,
  manualFocus,
  focusDistRef,
}) => {
  const { gl, scene, camera, size } = useThree();

  const pipeline = useMemo(() => {
    const composer = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    const sanitizePass = new ShaderPass(SANITIZE_HDR_SHADER);

    const bokehPass = new BokehPass(scene, camera, {
      focus: 5.0,
      aperture: 0.00055,
      maxblur: 0.012,
    });

    // Keep the sky (moon, sun, stars) sharp: blur fades out smoothly between 110 m and 140 m.
    // Also sanitize Bokeh output against NaN/Inf before UnrealBloomPass consumes it.
    const bokehMat = bokehPass.materialBokeh;
    bokehMat.fragmentShader = `${SAFE_CHAN_GLSL}\n${bokehMat.fragmentShader}`
      .replace(
        "vec2 dofblur = vec2 ( clamp( factor * aperture, -maxblur, maxblur ) );",
        "vec2 dofblur = vec2 ( clamp( factor * aperture, -maxblur, maxblur ) * ( 1.0 - smoothstep( 110.0, 140.0, -viewZ ) ) );",
      )
      .replace(
        "gl_FragColor = col / 41.0;",
        "vec3 outC = col.rgb / 41.0; gl_FragColor = vec4(safeChan(outC.r), safeChan(outC.g), safeChan(outC.b), 1.0);",
      );
    bokehMat.needsUpdate = true;

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      0.45,
      0.62,
      0.86,
    );
    // Double-guard UnrealBloomPass high-pass input so a single NaN texel can NEVER blur into a 560x1040 black box.
    const hpMat = bloomPass.materialHighPassFilter;
    hpMat.fragmentShader = `${SAFE_CHAN_GLSL}\n${hpMat.fragmentShader}`.replace(
      "vec4 texel = texture2D( tDiffuse, vUv );",
      "vec4 rawTexel = texture2D( tDiffuse, vUv ); vec4 texel = vec4(safeChan(rawTexel.r), safeChan(rawTexel.g), safeChan(rawTexel.b), 1.0);",
    );
    hpMat.needsUpdate = true;

    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(sanitizePass);
    composer.addPass(bokehPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    return { composer, renderPass, sanitizePass, bokehPass, bloomPass, outputPass };
    // Rebuild only if renderer/scene/camera identity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  // Keep render targets & aspect ratio in sync with viewport resizes
  useEffect(() => {
    const w = Math.max(1, size.width);
    const h = Math.max(1, size.height);
    pipeline.composer.setSize(w, h);
    pipeline.bloomPass.resolution.set(w, h);
    const uniforms = pipeline.bokehPass.uniforms as Record<string, { value: number }>;
    if (uniforms.aspect) uniforms.aspect.value = w / h;
  }, [pipeline, size.width, size.height]);

  // Slightly richer filmic exposure while cinematic mode is active
  useEffect(() => {
    const prevExposure = gl.toneMappingExposure;
    gl.toneMappingExposure = 1.12;
    return () => {
      gl.toneMappingExposure = prevExposure;
    };
  }, [gl]);

  // Dispose GPU buffers cleanly on unmount (restores R3F default auto-render)
  useEffect(() => {
    return () => {
      pipeline.sanitizePass.dispose();
      pipeline.bokehPass.dispose();
      pipeline.bloomPass.dispose();
      pipeline.outputPass.dispose();
      pipeline.composer.dispose();
    };
  }, [pipeline]);

  // Sync slider parameters live
  useEffect(() => {
    pipeline.bloomPass.enabled = bloomStrength > 0.01;
    pipeline.bloomPass.strength = bloomStrength;
    pipeline.bloomPass.radius = 0.62;
    pipeline.bloomPass.threshold = 0.86;
  }, [pipeline, bloomStrength]);

  useEffect(() => {
    pipeline.bokehPass.enabled = dofStrength > 0.01;
    const uniforms = pipeline.bokehPass.uniforms as Record<string, { value: number }>;
    uniforms.aperture.value = 0.00072 * dofStrength;
    uniforms.maxblur.value = 0.015 * dofStrength;
  }, [pipeline, dofStrength]);

  // Priority 1 runs right after ExplorerScene updates camera/focusDistRef (priority 0)
  useFrame(() => {
    const uniforms = pipeline.bokehPass.uniforms as Record<string, { value: number }>;
    const targetFocus = autoFocus ? focusDistRef.current : manualFocus;
    uniforms.focus.value = THREE.MathUtils.clamp(targetFocus, 0.8, 120);
    pipeline.composer.render();
  }, 1);

  return null;
};
