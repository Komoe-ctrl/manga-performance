-- The activity log is read newest first.
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- An entry is never rewritten. Deletion stays possible only for the claim taken before sending a
-- collection reminder, which is released when the email could not be queued.
CREATE OR REPLACE FUNCTION audit_log_guard() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD."action" = 'collection.reminder' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'the activity log is append-only'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_guard BEFORE UPDATE OR DELETE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION audit_log_guard();
