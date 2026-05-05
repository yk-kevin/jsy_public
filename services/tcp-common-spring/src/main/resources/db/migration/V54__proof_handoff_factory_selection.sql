ALTER TABLE production_proof_handoffs
  ADD COLUMN sample_factory_type VARCHAR(80) NULL;

ALTER TABLE production_proof_handoffs
  ADD COLUMN sample_factory_id BIGINT NULL;

ALTER TABLE production_proof_handoffs
  ADD COLUMN production_factory_type VARCHAR(80) NULL;

ALTER TABLE production_proof_handoffs
  ADD COLUMN production_factory_id BIGINT NULL;

ALTER TABLE production_proof_handoffs
  ADD COLUMN factories_same_flag BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE production_proof_handoffs
  ADD COLUMN factory_selection_note VARCHAR(1000) NULL;

CREATE INDEX idx_proof_handoffs_sample_factory
  ON production_proof_handoffs (sample_factory_id);

CREATE INDEX idx_proof_handoffs_production_factory
  ON production_proof_handoffs (production_factory_id);
