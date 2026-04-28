CREATE TABLE IF NOT EXISTS quote_cost_templates (
  cost_template_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_name VARCHAR(200) NOT NULL,
  product_type VARCHAR(120) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cost_template_name (template_name)
);

CREATE TABLE IF NOT EXISTS quote_cost_workbooks (
  cost_workbook_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  cost_template_id BIGINT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'draft',
  source_file_id BIGINT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cost_workbook_case (case_id),
  INDEX idx_cost_workbook_template (cost_template_id)
);

CREATE TABLE IF NOT EXISTS quote_cost_sheets (
  cost_sheet_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cost_workbook_id BIGINT NOT NULL,
  sheet_name VARCHAR(80) NOT NULL,
  quantity INT NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'editing',
  recommended BOOLEAN NOT NULL DEFAULT FALSE,
  unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  sales_total DECIMAL(14, 2) NOT NULL DEFAULT 0,
  cost_total DECIMAL(14, 2) NOT NULL DEFAULT 0,
  cost_unit DECIMAL(12, 2) NOT NULL DEFAULT 0,
  margin_rate DECIMAL(7, 2) NOT NULL DEFAULT 0,
  packaging_text VARCHAR(1000) NULL,
  pattern_breakdown_text VARCHAR(1000) NULL,
  calculation_check_status VARCHAR(40) NOT NULL DEFAULT 'success',
  calculation_check_message VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cost_sheet_workbook_quantity (cost_workbook_id, quantity),
  INDEX idx_cost_sheet_workbook (cost_workbook_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_sheet_rows (
  cost_row_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cost_sheet_id BIGINT NOT NULL,
  part VARCHAR(120) NOT NULL,
  material VARCHAR(300) NULL,
  size_text VARCHAR(120) NULL,
  print_color VARCHAR(200) NULL,
  process_name VARCHAR(200) NULL,
  supplier_name VARCHAR(200) NULL,
  order_quantity DECIMAL(14, 2) NOT NULL DEFAULT 0,
  unit_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
  amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  note VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cost_row_sheet (cost_sheet_id, sort_order)
);
