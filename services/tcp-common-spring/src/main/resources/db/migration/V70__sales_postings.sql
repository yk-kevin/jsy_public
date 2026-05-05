CREATE TABLE IF NOT EXISTS delivery_sales_postings (
  sales_posting_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  customer_order_id BIGINT NULL,
  sales_import_id BIGINT NULL,
  final_estimate_id BIGINT NULL,
  sales_date DATE NULL,
  ship_date DATE NULL,
  cash_type VARCHAR(10) NULL,
  staff_code VARCHAR(64) NULL,
  customer_code VARCHAR(64) NULL,
  customer_name_short VARCHAR(120) NULL,
  delivery_code VARCHAR(64) NULL,
  delivery_name_short VARCHAR(120) NULL,
  warehouse_code VARCHAR(64) NULL,
  project_no VARCHAR(64) NULL,
  partner_no VARCHAR(120) NULL,
  transaction_type_code VARCHAR(20) NULL,
  payment_confirmation_type VARCHAR(40) NOT NULL DEFAULT 'UNCONFIRMED',
  payment_confirmed_date DATE NULL,
  payment_amount DECIMAL(14, 2) NULL,
  payment_method VARCHAR(80) NULL,
  payment_reference_no VARCHAR(120) NULL,
  payment_confirmed_by BIGINT NULL,
  payment_confirmed_at TIMESTAMP NULL,
  payment_remark VARCHAR(1000) NULL,
  posting_status VARCHAR(80) NOT NULL DEFAULT 'DRAFT',
  finalized_by BIGINT NULL,
  finalized_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_delivery_sales_posting_case (case_id)
);

CREATE INDEX idx_delivery_sales_posting_status
  ON delivery_sales_postings (posting_status, sales_posting_id);

CREATE TABLE IF NOT EXISTS delivery_sales_posting_lines (
  sales_posting_line_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sales_posting_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  line_no INT NOT NULL,
  item_code VARCHAR(64) NULL,
  lot_no VARCHAR(64) NULL,
  item_name1 VARCHAR(200) NULL,
  item_name2 VARCHAR(200) NULL,
  packing_type VARCHAR(20) NULL,
  qty_per_case DECIMAL(14, 2) NULL,
  case_qty DECIMAL(14, 2) NULL,
  sales_qty DECIMAL(14, 2) NULL,
  unit_price DECIMAL(14, 2) NULL,
  amount DECIMAL(14, 2) NULL,
  detail_note1 VARCHAR(100) NULL,
  detail_note2 VARCHAR(100) NULL,
  detail_memo VARCHAR(300) NULL,
  order_no VARCHAR(120) NULL,
  voucher_note VARCHAR(300) NULL,
  voucher_memo VARCHAR(300) NULL,
  ext_field1 VARCHAR(120) NULL,
  ext_field2 VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_delivery_sales_posting_lines_posting
  ON delivery_sales_posting_lines (sales_posting_id, line_no);

CREATE INDEX idx_delivery_sales_posting_lines_case
  ON delivery_sales_posting_lines (case_id, line_no);
