import React from "react";
import { DISTRICT_HOUSES } from "../districtData";
import { DistrictHouses } from "../models/DistrictHouses";

/** Dense residential blocks filling Kota Rongawi's expanded road grid (zero pointLights). */
export const ResidentialZone: React.FC<{
  nightMode: boolean;
  duskMode: boolean;
}> = ({ nightMode, duskMode }) => (
  <DistrictHouses houses={DISTRICT_HOUSES} nightMode={nightMode} duskMode={duskMode} />
);
