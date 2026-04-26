CREATE TABLE IF NOT EXISTS production_artwork_data (
  artwork_data_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  design_count INT NULL,
  expected_quantity INT NULL,
  artwork_data_url VARCHAR(1000) NOT NULL,
  proof_color_notes VARCHAR(1000) NULL,
  proof_quantity_notes VARCHAR(1000) NULL,
  delivery_schedule_notes VARCHAR(1000) NULL,
  customer_comment VARCHAR(1000) NULL,
  registered_by BIGINT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_proof_requests (
  proof_request_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  artwork_data_id BIGINT NOT NULL,
  management_no VARCHAR(80) NULL,
  request_date DATE NULL,
  requested_by BIGINT NULL,
  assignee_name VARCHAR(120) NULL,
  product_name VARCHAR(200) NOT NULL,
  part_sizes_text VARCHAR(1000) NULL,
  design_count INT NULL,
  planned_delivery_date DATE NULL,
  planned_quantity VARCHAR(200) NULL,
  direct_ship_flag BOOLEAN NOT NULL DEFAULT FALSE,
  pattern_output_flag BOOLEAN NOT NULL DEFAULT FALSE,
  machine_mode VARCHAR(300) NULL,
  color_setting_notes VARCHAR(1000) NULL,
  proof_arrival_desired_at VARCHAR(200) NULL,
  required_quantity VARCHAR(300) NULL,
  accessories_notes VARCHAR(1000) NULL,
  proof_spec_notes VARCHAR(1000) NULL,
  shipping_address_notes VARCHAR(1000) NULL,
  remark VARCHAR(1000) NULL,
  status VARCHAR(80) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_proof_assets (
  proof_asset_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  proof_request_id BIGINT NOT NULL,
  version_no INT NOT NULL,
  proof_pdf_url VARCHAR(1000) NOT NULL,
  proof_data_url VARCHAR(1000) NULL,
  remark VARCHAR(1000) NULL,
  status VARCHAR(80) NOT NULL,
  confirmation_token VARCHAR(128) NOT NULL UNIQUE,
  uploaded_by BIGINT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_proof_confirmations (
  confirmation_token VARCHAR(128) PRIMARY KEY,
  proof_asset_id BIGINT NOT NULL,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  decision VARCHAR(80) NOT NULL,
  comment VARCHAR(1000) NULL,
  responded_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
