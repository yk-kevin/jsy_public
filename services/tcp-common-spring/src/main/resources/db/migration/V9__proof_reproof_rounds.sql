ALTER TABLE production_proof_requests ADD COLUMN round_no INT NOT NULL DEFAULT 1;
ALTER TABLE production_proof_requests ADD COLUMN previous_proof_id BIGINT NULL;
ALTER TABLE production_proof_requests ADD COLUMN parent_proof_no VARCHAR(120) NULL;
ALTER TABLE production_proof_requests ADD COLUMN reproof_reason_types VARCHAR(500) NULL;
ALTER TABLE production_proof_requests ADD COLUMN reproof_comment VARCHAR(1000) NULL;

UPDATE production_proof_requests
SET round_no = 2
WHERE proof_request_id = 128 AND management_no = 'PR-2025-00128';
