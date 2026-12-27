import { openOpsDb, type OpsDb } from "@/lib/db/client";

const BATCH_SIZE = 500;
const latestOrder = "observed_at DESC, length(run_id) DESC, run_id DESC, run_attempt DESC";
const evidenceTables = [
  { table: "candidate_qualification_evidence", partition: ", device", tie: ", qualifier_version DESC" },
  { table: "runtime_health_observations", partition: "", tie: ", qualifier_version DESC" },
  { table: "runtime_http_evidence", partition: "", tie: "" },
];

export type RetentionResult = { eligible: number; deleted: number; remaining: number; cutoff: string };

/** Delete at most 500 superseded raw observations inside the caller's transaction. */
export function pruneEvidenceInTransaction(db: OpsDb, now: Date): RetentionResult {
  if (!Number.isFinite(now.getTime())) throw new RangeError("Invalid retention date");
  const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  let eligible = 0;
  let deleted = 0;
  for (const { table, partition, tie } of evidenceTables) {
    // Rank all observations before filtering by age. A newer observation
    // inside the retention window still supersedes the previous one.
    // COUNT OVER gives the exact backlog without rerunning the ranking.
    const rows = db.prepare(`WITH ranked AS (
      SELECT rowid AS id, observed_at, ROW_NUMBER() OVER (
        PARTITION BY candidate_id${partition} ORDER BY ${latestOrder}${tie}, rowid DESC
      ) AS position FROM ${table}
    )
    SELECT id, COUNT(*) OVER () AS total FROM ranked
    WHERE position > 1 AND observed_at < ? ORDER BY observed_at, id LIMIT ?`)
      .all(cutoff, Math.max(1, BATCH_SIZE - deleted));
    eligible += Number(rows[0]?.total ?? 0);
    if (!rows.length || deleted === BATCH_SIZE) continue;
    const placeholders = rows.map(() => "?").join(",");
    deleted += Number(db.prepare(`DELETE FROM ${table} WHERE rowid IN (${placeholders})`)
      .run(...rows.map(row => row.id)).changes);
  }
  return { eligible, deleted, remaining: eligible - deleted, cutoff };
}

export function pruneQualificationEvidence(now: Date): RetentionResult {
  const db = openOpsDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = pruneEvidenceInTransaction(db, now);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
