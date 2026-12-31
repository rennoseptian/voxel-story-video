import { Rongawi, STORY_DURATION_FRAMES as Rongawi_FRAMES, STORY_FPS as Rongawi_FPS } from "./Rongawi/Rongawi";
import { RongawiExplorer } from "./Rongawi/RongawiExplorer";
import {
  Incursion,
  STORY_DURATION_FRAMES as Incursion_FRAMES,
  STORY_FPS as Incursion_FPS,
} from "./Incursion/Incursion";
import { IncursionThumbnail } from "./Incursion/Thumbnail";
import React from "react";
import { Composition, Still } from "remotion";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Rongawi"
        component={Rongawi}
        durationInFrames={Rongawi_FRAMES}
        fps={Rongawi_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          pathtraceSamples: 0,
          pathtraceScale: 0.55,
          bounces: 3,
          cinematic: true,
          bloomStrength: 0.34,
          dofStrength: 0.45,
        }}
      />
      <Composition
        id="Incursion"
        component={Incursion}
        durationInFrames={Incursion_FRAMES}
        fps={Incursion_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          pathtraceSamples: 0,
          cinematic: true,
          bloomStrength: 0.3,
          dofStrength: 0.12,
        }}
      />
      <Still
        id="IncursionThumbnail"
        component={IncursionThumbnail}
        width={1080}
        height={1920}
        defaultProps={{
          cinematic: true,
          bloomStrength: 0.3,
          dofStrength: 0.1,
        }}
      />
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
