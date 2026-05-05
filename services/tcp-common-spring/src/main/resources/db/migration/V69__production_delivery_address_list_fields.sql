ALTER TABLE production_delivery_addresses
  ADD COLUMN delivery_start_date DATE NULL AFTER phone;

ALTER TABLE production_delivery_addresses
  ADD COLUMN delivery_end_date DATE NULL AFTER delivery_start_date;

ALTER TABLE production_delivery_addresses
  ADD COLUMN delivery_quantity INT NULL AFTER delivery_end_date;

ALTER TABLE production_delivery_addresses
  ADD COLUMN source_stock_movement_id BIGINT NULL AFTER delivery_quantity;

CREATE INDEX idx_production_delivery_address_source_movement
  ON production_delivery_addresses (source_stock_movement_id);
