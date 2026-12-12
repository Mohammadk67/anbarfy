-- Stage 6 Security: Enforce append-only immutability on audit_events
CREATE TRIGGER IF NOT EXISTS prevent_audit_events_update
BEFORE UPDATE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'SECURITY VIOLATION: audit_events is append-only and cannot be updated');
END;

CREATE TRIGGER IF NOT EXISTS prevent_audit_events_delete
BEFORE DELETE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'SECURITY VIOLATION: audit_events is append-only and cannot be deleted');
END;