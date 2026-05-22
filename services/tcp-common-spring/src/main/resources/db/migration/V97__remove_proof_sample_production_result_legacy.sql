DROP TABLE IF EXISTS production_proof_sample_production_results;

ALTER TABLE production_sku_items
  DROP COLUMN proof_produced_quantity;
