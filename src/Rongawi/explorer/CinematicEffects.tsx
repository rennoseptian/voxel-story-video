import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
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

/**
 * HDR glowing sun / moon disc aligned with the directional light so UnrealBloomPass
 * produces soft golden atmospheric glow peeking through foliage.
 */
export const CinematicSunDisc: React.FC<{
  lighting: Pick<LightingCfg, "sunElev" | "sunAzim">;
  lightingMode: LightingMode;
}> = ({ lighting, lightingMode }) => {
  const groupRef = useRef<THREE.Group>(null);
  const sunOffset = useMemo(
    () =>
      new THREE.Vector3().setFromSphericalCoords(
        150,
        THREE.MathUtils.degToRad(90 - lighting.sunElev),
        THREE.MathUtils.degToRad(lighting.sunAzim),
      ),
    [lighting.sunElev, lighting.sunAzim],
  );
  // The sun is effectively infinitely far away, so it travels with the camera.
  useFrame(({ camera }) => {
    groupRef.current?.position.copy(camera.position).add(sunOffset);
  });

  const haloTex = useMemo(() => getSunHaloTexture(), []);

  // Values > 1.0 in linear space intentionally trigger soft bloom (toneMapped = false)
  const coreColor = useMemo(() => {
    if (lightingMode === "afternoon") return new THREE.Color(2.4, 1.75, 1.05);
    if (lightingMode === "morning") return new THREE.Color(2.1, 1.98, 1.65);
    return new THREE.Color(1.45, 1.72, 2.35);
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
        toneMapped: false,
        depthWrite: false,
        fog: false,
      }),
    [coreColor],
  );

  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: haloTex,
        color: haloColor,
        transparent: true,
        opacity: lightingMode === "afternoon" ? 0.65 : lightingMode === "morning" ? 0.48 : 0.35,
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
      <sprite material={haloMat} scale={lightingMode === "afternoon" ? [72, 72, 1] : [54, 54, 1]} />
      <mesh material={discMat}>
        <sphereGeometry args={[lightingMode === "afternoon" ? 7.2 : 5.4, 20, 14]} />
      </mesh>
    </group>
  );
};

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

    const bokehPass = new BokehPass(scene, camera, {
      focus: 5.0,
      aperture: 0.00055,
      maxblur: 0.012,
    });

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      0.45,
      0.62,
      0.86,
    );

    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bokehPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    return { composer, renderPass, bokehPass, bloomPass, outputPass };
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
