import React from "react";
import { SKYLINE_BUILDINGS } from "../skylineData";
import { SkylineBuildings } from "../models/SkylineBuildings";

/** Low-to-mid-rise urban skyline district in Kav. NW & Kav. NE (zero pointLights). */
export const SkylineZone: React.FC<{
  tSec: number;
  timeRef?: React.MutableRefObject<number>;
  nightMode: boolean;
  duskMode: boolean;
}> = React.memo(({ tSec, timeRef, nightMode, duskMode }) => (
  <SkylineBuildings
    buildings={SKYLINE_BUILDINGS}
    nightMode={nightMode}
    duskMode={duskMode}
    tSec={tSec}
    timeRef={timeRef}
  />
));
