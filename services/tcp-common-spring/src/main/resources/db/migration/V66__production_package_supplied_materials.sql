CREATE TABLE IF NOT EXISTS production_package_supplied_materials (
  production_package_supplied_material_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  source_supplied_material_id BIGINT NOT NULL,
  formal_required_quantity INT NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_package_supplied_source (package_id, source_supplied_material_id),
  INDEX idx_production_package_supplied_package (package_id)
);
