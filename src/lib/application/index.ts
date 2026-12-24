import { mockDrafts } from "./mock-drafts";
import type { DraftService } from "./types";

/** The form only imports from this file, so swapping the mock for the real API happens here. */
export const drafts: DraftService = mockDrafts;
