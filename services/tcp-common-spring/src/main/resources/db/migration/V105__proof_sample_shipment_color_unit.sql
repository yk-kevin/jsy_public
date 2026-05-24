ALTER TABLE production_proof_sample_shipments
  ADD COLUMN color_candidate_id BIGINT NULL;

ALTER TABLE production_proof_sample_shipments
  ADD COLUMN color_name VARCHAR(160) NULL;

UPDATE production_proof_sample_shipments s
JOIN production_proof_sample_item_colors c
  ON c.color_candidate_id = (
   SELECT c2.color_candidate_id
   FROM production_proof_sample_item_colors c2
   WHERE c2.sample_item_id = s.sample_item_id
   ORDER BY c2.sort_order, c2.color_candidate_id
   LIMIT 1
  )
SET s.color_candidate_id = c.color_candidate_id,
    s.color_name = c.color_name
WHERE s.color_candidate_id IS NULL;

CREATE INDEX idx_proof_sample_shipments_color
  ON production_proof_sample_shipments (color_candidate_id, shipment_id);
