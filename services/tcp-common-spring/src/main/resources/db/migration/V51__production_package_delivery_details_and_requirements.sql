ALTER TABLE production_delivery_packages
  ADD COLUMN delivery_address_text VARCHAR(2000) NULL AFTER delivery_note;

CREATE TABLE IF NOT EXISTS production_delivery_overview_keys (
  delivery_overview_key_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  key_label VARCHAR(120) NOT NULL,
  key_value VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_production_delivery_overview_package (package_id, sort_order, delivery_overview_key_id)
);

CREATE TABLE IF NOT EXISTS production_delivery_detail_items (
  delivery_detail_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  goods_type VARCHAR(120) NOT NULL,
  self_department VARCHAR(200) NULL,
  destination_address VARCHAR(1000) NULL,
  quantity INT NULL,
  purpose VARCHAR(500) NULL,
  remark VARCHAR(1000) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_production_delivery_detail_package (package_id, sort_order, delivery_detail_item_id)
);

CREATE TABLE IF NOT EXISTS production_customer_delivery_requirements (
  customer_delivery_requirement_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  requirement_type VARCHAR(120) NULL,
  title VARCHAR(200) NOT NULL,
  description VARCHAR(2000) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_production_customer_requirement_package (package_id, sort_order, customer_delivery_requirement_id)
);
