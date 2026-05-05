ALTER TABLE production_proof_supplied_materials
  ADD COLUMN order_target VARCHAR(200) NULL AFTER material_name;
