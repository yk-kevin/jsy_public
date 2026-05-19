ALTER TABLE production_delivery_packages
  ADD COLUMN label_title VARCHAR(300) NULL;

ALTER TABLE production_sku_items
  ADD COLUMN price_label_code VARCHAR(120) NULL;

CREATE TABLE IF NOT EXISTS production_plate_release_print_items (
  production_plate_release_print_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  item_type VARCHAR(80) NOT NULL,
  item_name VARCHAR(200) NOT NULL,
  customer_confirmation_status VARCHAR(80) NOT NULL DEFAULT '未確認',
  order_method VARCHAR(80) NULL,
  order_status VARCHAR(80) NOT NULL DEFAULT '未発注',
  ordered_date DATE NULL,
  remark VARCHAR(1000) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_plate_release_print_item (package_id, item_type, item_name),
  INDEX idx_plate_release_print_item_package (package_id, sort_order)
);
