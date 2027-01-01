import { RongawiExplorer } from "./explorer/RongawiExplorer";
import React from "react";
import { Composition } from "remotion";

/**
 * Clean story-agnostic base:
 * - `src/engine/` : reusable voxel engine (characters, camera, choreography, materials, light)
 * - `src/world/`  : the persistent procedural city "Kota Rongawi" and its zones
 * - `src/explorer/`: standalone interactive city explorer (also served by `npm run explore`)
 *
 * There is no active story composition yet. To start a new narrated video:
 *   1. python3 scripts/scaffold-story.py <slug> "<Judul>"
 *      -> creates scripts/story-<slug>.json, src/<Pascal>/{<Pascal>.tsx,Director.tsx,
 *         timelineData.generated.json}, public/audio/<slug>/ and story.config.json,
 *         and automatically inserts its <Composition> into this file.
 *   2. Follow references/pipeline.md (VO + timeline) and references/engine-api.md (directing).
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RongawiExplorer"
        component={RongawiExplorer}
        durationInFrames={300}
        fps={30}
        width={1280}
        height={720}
      />
    </>
  );
};
