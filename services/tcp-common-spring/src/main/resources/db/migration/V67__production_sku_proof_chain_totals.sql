ALTER TABLE production_sku_items
  ADD COLUMN proof_sample_attempt_count INT NULL;

ALTER TABLE production_sku_items
  ADD COLUMN proof_produced_quantity INT NULL;
