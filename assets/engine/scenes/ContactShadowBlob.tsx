import React, { useMemo } from "react";
import { contactShadowTexture } from "../materials/textures";

/** Flat soft shadow under a vehicle or prop (width x length in metres). */
export const ContactShadowBlob: React.FC<{ w: number; l: number; opacity?: number }> = ({ w, l, opacity = 0.55 }) => {
  const map = useMemo(() => contactShadowTexture(), []);
  return (
    <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[w, l]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};
