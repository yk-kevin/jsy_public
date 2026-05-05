ALTER TABLE production_proof_supplied_materials
  ADD COLUMN planned_from_date DATE NULL;

ALTER TABLE production_proof_supplied_materials
  ADD COLUMN planned_to_date DATE NULL;
