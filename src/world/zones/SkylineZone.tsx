import React from "react";
import { SKYLINE_BUILDINGS } from "../skylineData";
import { SkylineBuildings } from "../models/SkylineBuildings";

/** Low-to-mid-rise urban skyline district in Kav. NW & Kav. NE (zero pointLights). */
export const SkylineZone: React.FC<{
  tSec: number;
  nightMode: boolean;
  duskMode: boolean;
}> = ({ tSec, nightMode, duskMode }) => (
  <SkylineBuildings
    buildings={SKYLINE_BUILDINGS}
    nightMode={nightMode}
    duskMode={duskMode}
    tSec={tSec}
  />
);
