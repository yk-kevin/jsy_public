CREATE TABLE IF NOT EXISTS production_proof_supplied_materials (
  supplied_material_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  material_name VARCHAR(200) NOT NULL,
  quantity INT NULL,
  detail_text VARCHAR(1000) NULL,
  checked_flag BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_proof_supplied_materials_proof (proof_request_id, sort_order, supplied_material_id),
  INDEX idx_proof_supplied_materials_case (case_id, supplied_material_id)
);
