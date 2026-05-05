ALTER TABLE production_delivery_packages
  ADD COLUMN release_type VARCHAR(40) NOT NULL DEFAULT 'NEW';

ALTER TABLE production_delivery_packages
  ADD COLUMN contact_filled_date DATE NULL;

ALTER TABLE production_delivery_packages
  ADD COLUMN manufacturing_owner VARCHAR(200) NULL;

ALTER TABLE production_delivery_packages
  ADD COLUMN color_print_instruction VARCHAR(2000) NULL;

ALTER TABLE production_delivery_packages
  ADD COLUMN contact_remark VARCHAR(2000) NULL;

ALTER TABLE production_delivery_packages
  ADD COLUMN bundle_count INT NULL;

ALTER TABLE production_delivery_packages
  ADD COLUMN carton_inner_count INT NULL;

ALTER TABLE production_delivery_packages
  ADD COLUMN delivery_note_type VARCHAR(40) NOT NULL DEFAULT 'TEMPORARY';

ALTER TABLE production_delivery_packages
  ADD COLUMN custom_carton_label_required BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE production_delivery_packages
  ADD COLUMN packing_instruction VARCHAR(2000) NULL;
