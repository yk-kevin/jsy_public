CREATE TABLE IF NOT EXISTS sales_export_history (
  export_history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  customer_order_id BIGINT NULL,
  sales_import_id BIGINT NULL,
  file_name VARCHAR(300) NOT NULL,
  file_url VARCHAR(1000) NULL,
  export_type VARCHAR(80) NOT NULL,
  export_status VARCHAR(80) NOT NULL,
  amount DECIMAL(14, 2) NULL,
  tax_amount DECIMAL(14, 2) NULL,
  total_amount DECIMAL(14, 2) NULL,
  exported_by BIGINT NULL,
  exported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  aladdin_import_status VARCHAR(80) NULL,
  aladdin_voucher_no VARCHAR(120) NULL,
  remark VARCHAR(1000) NULL
);

CREATE INDEX idx_sales_export_history_case ON sales_export_history (case_id, export_history_id);

CREATE TABLE IF NOT EXISTS business_files (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  biz_type VARCHAR(120) NOT NULL,
  biz_id VARCHAR(120) NOT NULL,
  case_id BIGINT NULL,
  file_type VARCHAR(120) NOT NULL,
  file_name VARCHAR(300) NOT NULL,
  file_url VARCHAR(1000) NULL,
  file_size BIGINT NULL,
  mime_type VARCHAR(200) NULL,
  storage_provider VARCHAR(80) NULL,
  storage_key VARCHAR(500) NULL,
  uploaded_by BIGINT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  remark VARCHAR(1000) NULL
);

CREATE INDEX idx_business_files_biz ON business_files (biz_type, biz_id, id);
CREATE INDEX idx_business_files_case ON business_files (case_id, id);
