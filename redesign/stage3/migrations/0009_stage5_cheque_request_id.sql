-- Stage 5 fix: the cheques table was created without client_request_id,
-- but the cheque-create handler checks it for duplicate-submit protection.
-- Add the column (it was missing from 0008) so idempotency works.
ALTER TABLE cheques ADD COLUMN client_request_id TEXT;
CREATE UNIQUE INDEX cheques_client_request_unique ON cheques(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
