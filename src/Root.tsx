import { Rongawi, STORY_DURATION_FRAMES as Rongawi_FRAMES, STORY_FPS as Rongawi_FPS } from "./Rongawi/Rongawi";
import React from "react";
import { Composition } from "remotion";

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
        defaultProps={{ pathtraceSamples: 0, pathtraceScale: 0.55, bounces: 3 }}
      />
</>
  );
};
