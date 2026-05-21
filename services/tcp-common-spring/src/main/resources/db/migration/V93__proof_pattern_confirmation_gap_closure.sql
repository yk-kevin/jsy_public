ALTER TABLE production_proof_sample_feedback_items
  MODIFY COLUMN reason VARCHAR(2000) NULL;

ALTER TABLE production_proof_sample_feedback_items
  MODIFY COLUMN comment VARCHAR(2000) NULL;

ALTER TABLE production_delivery_packages
  MODIFY COLUMN color_print_instruction TEXT NULL;
