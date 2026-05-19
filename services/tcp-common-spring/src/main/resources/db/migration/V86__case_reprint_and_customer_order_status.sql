ALTER TABLE core_cases
  ADD COLUMN case_type VARCHAR(40) NOT NULL DEFAULT 'NEW';

ALTER TABLE core_cases
  ADD COLUMN source_case_id BIGINT NULL;

ALTER TABLE core_cases
  ADD COLUMN reprint_root_case_id BIGINT NULL;

ALTER TABLE core_cases
  ADD COLUMN reprint_no INT NULL;

CREATE INDEX idx_core_cases_reprint_root
  ON core_cases (reprint_root_case_id, reprint_no);

CREATE INDEX idx_core_cases_source_case
  ON core_cases (source_case_id);

UPDATE delivery_customer_orders
SET received_status = '受領済'
WHERE received_status = '受領済み';
