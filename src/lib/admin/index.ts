import { mockAdmin } from "./mock-admin";
import type { AdminService } from "./types";

/** The admin page only uses this service, so swapping the mock for the real API happens here. */
export const admin: AdminService = mockAdmin;
