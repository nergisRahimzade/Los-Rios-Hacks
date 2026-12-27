/**
 * DA-7: writes supabase/seed/fake-applications.sql from the 100 sample applications in
 * src/lib/admin/sample-applications.ts, plus the sample drafts. Run it again after changing them:
 *
 *   npm run seed:build
 *
 * Every fake account has `"fake": "DA-7"` in its metadata, which is how
 * supabase/seed/remove-fake-applications.sql finds them (DA-12).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildFakeData, toSeedSql } from "@/lib/admin/fake-data";

const data = buildFakeData();
const path = join(import.meta.dirname, "..", "supabase", "seed", "fake-applications.sql");
writeFileSync(path, toSeedSql(data));
console.log(`Wrote ${data.applications.length} applications to ${path}`);
