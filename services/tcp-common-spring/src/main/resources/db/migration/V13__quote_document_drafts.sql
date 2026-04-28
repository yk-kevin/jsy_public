CREATE TABLE IF NOT EXISTS quote_document_drafts (
  quote_draft_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  quote_document_id BIGINT NULL,
  quote_no VARCHAR(120) NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'DRAFT',
  quote_date DATE NULL,
  valid_until_text VARCHAR(200) NULL,
  delivery_date_text VARCHAR(200) NULL,
  delivery_place_text VARCHAR(200) NULL,
  payment_terms_text VARCHAR(200) NULL,
  tax_note_text VARCHAR(200) NULL,
  display_product_name VARCHAR(300) NULL,
  body_spec_text VARCHAR(2000) NULL,
  backing_spec_text VARCHAR(2000) NULL,
  assembly_method_text VARCHAR(2000) NULL,
  remarks VARCHAR(3000) NULL,
  recipient_name VARCHAR(120) NULL,
  recipient_email VARCHAR(200) NULL,
  recipient_department VARCHAR(120) NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_quote_draft_case (case_id),
  INDEX idx_quote_draft_document (quote_document_id)
);

CREATE TABLE IF NOT EXISTS quote_document_draft_lines (
  quote_line_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  quote_draft_id BIGINT NOT NULL,
  source_sheet_id BIGINT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  spec VARCHAR(300) NULL,
  quantity INT NOT NULL DEFAULT 0,
  unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_quote_draft_line_draft (quote_draft_id, sort_order),
  INDEX idx_quote_draft_line_sheet (source_sheet_id)
);

CREATE TABLE IF NOT EXISTS quote_document_send_history (
  send_history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  quote_draft_id BIGINT NOT NULL,
  quote_document_id BIGINT NULL,
  recipient_name VARCHAR(120) NULL,
  recipient_email VARCHAR(200) NOT NULL,
  attachment_type VARCHAR(40) NOT NULL,
  send_method VARCHAR(40) NOT NULL DEFAULT 'EMAIL',
  sent_by VARCHAR(120) NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  remark VARCHAR(500) NULL,
  INDEX idx_quote_send_history_draft (quote_draft_id, sent_at),
  INDEX idx_quote_send_history_document (quote_document_id)
);
