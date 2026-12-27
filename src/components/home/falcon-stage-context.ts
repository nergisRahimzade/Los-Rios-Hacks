import { createContext } from "react";
import type { FalconStage } from "@/lib/falcon/stage";

/** Tracks hands its stage to the flight around it, and takes it back with null. */
export const FalconStageContext = createContext<(stage: FalconStage | null) => void>(() => {});
