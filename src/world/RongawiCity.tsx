import React from "react";
import { CITY, isDuskLampOn, V3 } from "./cityData";
import { StreetZone } from "./zones/StreetZone";
import { SchoolZone } from "./zones/SchoolZone";
import { AmbatuZone } from "./zones/AmbatuZone";
import { FutureHomeZone } from "./zones/FutureHomeZone";
import { BundaranZone } from "./zones/BundaranZone";
import { LandmarkZone } from "./zones/LandmarkZone";
import { RoadNetworkZone } from "./zones/RoadNetworkZone";
import { KopdesZone } from "./zones/KopdesZone";
import { ResidentialZone } from "./zones/ResidentialZone";
import { SkylineZone } from "./zones/SkylineZone";

export type { V3 };
export { CITY };

export type RongawiCityProps = {
  tSec: number;
  /** Optional real-time clock ref for zero-re-render 60 fps updates in Explorer. Remotion uses tSec. */
  timeRef?: React.MutableRefObject<number>;
  activeZone?: "street" | "school" | "ambatu" | "future";
  traffic?: boolean;
  whiteboardMode?: "normal" | "avg90" | "avg41" | "exambro";
  clockMinute?: number;
  showCheatNoteOnDesk?: boolean;
  alarmFlash?: number;
  schoolDoorAngle?: number;
  ambatuDoorAngle?: number;
  ambatuFlicker?: number;
  ambatuSilhouettes?: boolean;
  ambatuStairFlicker?: number;
  ambatuNightMode?: boolean;
  /** Afternoon/dusk mode: randomly turns on some exterior house porch lamps while leaving others off. */
  duskMode?: boolean;
  /** Seed controlling which exterior porch lamps are randomly lit in duskMode. */
  duskSeed?: number;
  sariGlow?: number;
  sariSilhouettes?: boolean;
  windowSilhouettes?: boolean;
  futureDoorAngle?: number;
  kopdesDoorsOpen?: boolean;
  /** Lightweight mirror mode for inverted multiverse twin: disables all pointLights & falling leaves. */
  mirrorMode?: boolean;
};

/**
 * Persistent unified 3D city "Kota Rongawi".
 * Orchestrates modular zones: StreetZone, SchoolZone, AmbatuZone, and FutureHomeZone.
 */
export const RongawiCity: React.FC<RongawiCityProps> = React.memo(({
  tSec,
  timeRef,
  activeZone = "street",
  traffic = true,
  whiteboardMode = "normal",
  clockMinute = 14,
  showCheatNoteOnDesk = false,
  alarmFlash = 0,
  schoolDoorAngle = 0,
  ambatuDoorAngle = 0,
  ambatuFlicker = 0.2,
  ambatuSilhouettes = false,
  ambatuStairFlicker = 0.2,
  ambatuNightMode = false,
  duskMode = false,
  duskSeed = 2,
  sariGlow = 0.25,
  sariSilhouettes = false,
  windowSilhouettes = false,
  futureDoorAngle = 0,
  kopdesDoorsOpen = true,
  mirrorMode = false,
}) => {
  const ambatuPorchLit = ambatuNightMode || (duskMode && isDuskLampOn(11, duskSeed));
  const futurePorchLit = ambatuNightMode || (duskMode && isDuskLampOn(17, duskSeed));

  return (
    <group>
      <StreetZone
        tSec={tSec}
        timeRef={timeRef}
        traffic={traffic}
        nightMode={ambatuNightMode}
        duskMode={duskMode}
        duskSeed={duskSeed}
        sariGlow={sariGlow}
        sariSilhouettes={sariSilhouettes}
        windowSilhouettes={windowSilhouettes}
        disableLights={mirrorMode}
      />
      <SchoolZone
        tSec={tSec}
        timeRef={timeRef}
        lightsOn={activeZone === "school" && !mirrorMode}
        whiteboardMode={whiteboardMode}
        clockMinute={clockMinute}
        showCheatNoteOnDesk={showCheatNoteOnDesk}
        alarmFlash={alarmFlash}
        doorAngle={schoolDoorAngle}
      />
      <AmbatuZone
        tSec={tSec}
        timeRef={timeRef}
        active={activeZone === "ambatu" && !mirrorMode}
        doorAngle={ambatuDoorAngle}
        flicker={ambatuFlicker}
        silhouettes={ambatuSilhouettes}
        stairFlicker={ambatuStairFlicker}
        nightMode={ambatuNightMode}
        porchLit={ambatuPorchLit}
      />
      <FutureHomeZone
        active={activeZone === "future" && !mirrorMode}
        doorAngle={futureDoorAngle}
        nightMode={ambatuNightMode}
        porchLit={futurePorchLit}
        disableLights={mirrorMode}
      />
      <BundaranZone nightMode={ambatuNightMode} duskMode={duskMode} disableLights={mirrorMode} />
      <RoadNetworkZone nightMode={ambatuNightMode} duskMode={duskMode} />
      <LandmarkZone nightMode={ambatuNightMode} duskMode={duskMode} disableLights={mirrorMode} />
      <KopdesZone doorsOpen={kopdesDoorsOpen} nightMode={ambatuNightMode} duskMode={duskMode} disableLights={mirrorMode} />
      <ResidentialZone nightMode={ambatuNightMode} duskMode={duskMode} />
      <SkylineZone tSec={tSec} timeRef={timeRef} nightMode={ambatuNightMode} duskMode={duskMode} />
    </group>
  );
});
