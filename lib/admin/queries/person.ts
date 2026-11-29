// Admin → a person: everything about one account, read on the server for the person's pages
// (app/admin/people/[id]) and for GET /api/admin/users/[id] (the quick view). Every part is read on
// its own; one that fails comes back empty and is named in `failed`, so it never hides the rest.
import { cache } from "react";
import { db } from "@/lib/db";
import { listJobs } from "@/lib/account/userJobs";
import { countOwn } from "@/lib/products/traverseJobs";
import { programVersionsFor } from "@/lib/products/appUsage";
import { emailStatus } from "@/lib/auth/emailVerify";
import { downloadsOf, personExtras } from "@/lib/admin/personProfile";
import type { Person } from "@/components/admin/person/parts";

async function read(idOrEmail: string) {
  const user = (await db.findUserById(idOrEmail)) || (await db.findUserByEmail(idOrEmail));
  if (!user) return null;
  const failed: string[] = [];
  const safe = <T,>(name: string, run: () => Promise<T>, empty: T) =>
    run().catch((e) => {
      console.error(`[person] ${name}:`, e instanceof Error ? e.message : e);
      failed.push(name);
      return empty;
    });
  const downloads = await safe("downloads", () => downloadsOf(user.id, user.email), []);
  const [stats, activities, userFiles, points, jobs, traverseJobs, programs, email, extras] = await Promise.all([
    safe("stats", () => db.getUserStats(user.id), null),
    safe("activity", () => db.getUserActivities(user.id, 300), []),
    safe("files", () => db.getUserFiles(user.id, 300), []),
    safe("points", () => db.getUserConversions(user.id, { limit: 2000 }), { total: 0, conversions: [] }),
    safe("jobs", () => listJobs(user.id), []),
    safe("traverse", () => countOwn(user.id), 0),
    // which version of each program they have, and where they last opened it
    safe("programs", () => programVersionsFor(user.id, downloads as never), []),
    safe("email", () => emailStatus(user.id), null),
    personExtras(user),
  ]);
  // stored files without their contents; they download on their own
  const files = userFiles.map((f) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { contentBase64, storedFilePath, ...rest } = f;
    return { ...rest, downloadUrl: `/api/user/files/${f.id}` };
  });
  return {
    success: true,
    user: db.sanitizeUser(user),
    stats,
    activities,
    downloads,
    files,
    points,
    jobs,
    traverseJobs,
    programs,
    emailStatus: email,
    ...extras,
    failed: [...failed, ...extras.failed],
    loadedAt: new Date().toISOString(),
  };
}

/** The person as JSON (dates as text), the same shape the API answers; null: no such account */
export const loadPerson = cache(async (idOrEmail: string): Promise<Person | null> => {
  const p = await read(idOrEmail);
  return p ? (JSON.parse(JSON.stringify(p)) as Person) : null;
});
