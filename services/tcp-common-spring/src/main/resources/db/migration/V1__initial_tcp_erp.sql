CREATE TABLE IF NOT EXISTS platform_users (
  user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_no VARCHAR(64) NOT NULL UNIQUE,
  display_name VARCHAR(120) NOT NULL,
  role_code VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_customers (
  customer_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_no VARCHAR(64) NOT NULL UNIQUE,
  customer_name VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS core_cases (
  case_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_no VARCHAR(64) NOT NULL UNIQUE,
  customer_id BIGINT NULL,
  customer_name VARCHAR(200) NOT NULL,
  sales_user_id BIGINT NULL,
  status VARCHAR(80) NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  product_category VARCHAR(120) NULL,
  expected_quantity INT NULL,
  expected_delivery_date DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS core_case_status_history (
  history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  actor_user_id BIGINT NULL,
  from_status VARCHAR(80) NULL,
  to_status VARCHAR(80) NOT NULL,
  reason VARCHAR(500) NULL,
  related_document_type VARCHAR(80) NULL,
  related_document_id VARCHAR(80) NULL,
  remark VARCHAR(500) NULL,
  operated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_instructions (
  quote_instruction_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  requested_by BIGINT NULL,
  product_name VARCHAR(200) NOT NULL,
  expected_quantity INT NOT NULL,
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_cost_calculations (
  cost_calc_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  quote_instruction_id BIGINT NOT NULL,
  quantity_tier INT NOT NULL,
  sales_unit_price DECIMAL(12, 2) NOT NULL,
  sales_amount DECIMAL(14, 2) NOT NULL,
  cost_total DECIMAL(14, 2) NOT NULL,
  gross_profit DECIMAL(14, 2) NOT NULL,
  gross_margin_rate DECIMAL(7, 4) NOT NULL,
  status VARCHAR(80) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_documents (
  quote_document_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  cost_calc_id BIGINT NOT NULL,
  customer_name VARCHAR(200) NOT NULL,
  total_amount DECIMAL(14, 2) NOT NULL,
  status VARCHAR(80) NOT NULL,
  confirmation_token VARCHAR(128) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
