import { mockApplications } from "./mock-drafts";
import type { ApplicationService } from "./types";

/** The form only uses this service, so swapping the mock for the real API happens here. */
export const applications: ApplicationService = mockApplications;
