import React from "react";
import { CITY } from "../cityData";
import { ProceduralKopdes } from "../models/Kopdes";

export const KopdesZone: React.FC<{
  doorsOpen: boolean;
  nightMode: boolean;
  duskMode: boolean;
  disableLights?: boolean;
}> = ({ doorsOpen, nightMode, duskMode, disableLights = false }) => (
  <ProceduralKopdes
    position={CITY.kopdes.pos}
    rotY={CITY.kopdes.rotY}
    doorsOpen={doorsOpen}
    nightMode={nightMode}
    duskMode={duskMode}
    disableLights={disableLights}
  />
);
