import type { Model } from "mongoose";
import { GameScore, Phrase, WritingCoachSession } from "./games";
import { Mission, MissionRun } from "./mission";

/**
 * Extra user-owned models from feature modules, picked up by the data export/delete route.
 * Add a model here when it stores anything keyed by userId.
 */
export const featureModels: Model<never>[] = [GameScore, WritingCoachSession, Phrase, Mission, MissionRun] as unknown as Model<never>[];
