-- Public catalogue reads check proposal visibility for every snapshot. The
-- visibility columns sit after multi-megabyte JSON columns, so a table lookup
-- walks every overflow page. Serve the check from a covering index instead.
CREATE INDEX IF NOT EXISTS idx_auto_publication_visibility
  ON auto_publication_proposals(actor_revision, status, proof_status, public_check, public_check_deadline);

-- Lets the newest-first snapshot read stop at its LIMIT instead of sorting
-- every snapshot payload in a temporary B-tree.
CREATE INDEX IF NOT EXISTS idx_runtime_catalogue_snapshot_order
  ON runtime_catalogue_snapshots(issued_at, (instr(revision, ':') = 0));
