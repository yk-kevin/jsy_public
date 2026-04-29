ALTER TABLE quote_documents ADD COLUMN source_grid_workbook_id BIGINT NULL;
ALTER TABLE quote_documents ADD COLUMN source_grid_sheet_name VARCHAR(120) NULL;
ALTER TABLE quote_documents ADD COLUMN source_grid_template_version_id BIGINT NULL;

ALTER TABLE quote_document_drafts ADD COLUMN source_grid_workbook_id BIGINT NULL;
ALTER TABLE quote_document_drafts ADD COLUMN source_grid_sheet_name VARCHAR(120) NULL;
ALTER TABLE quote_document_drafts ADD COLUMN source_grid_template_version_id BIGINT NULL;

ALTER TABLE quote_document_draft_lines ADD COLUMN source_grid_workbook_id BIGINT NULL;
ALTER TABLE quote_document_draft_lines ADD COLUMN source_grid_sheet_name VARCHAR(120) NULL;
ALTER TABLE quote_document_draft_lines ADD COLUMN source_quantity_cell_ref VARCHAR(16) NULL;
ALTER TABLE quote_document_draft_lines ADD COLUMN source_unit_price_cell_ref VARCHAR(16) NULL;
ALTER TABLE quote_document_draft_lines ADD COLUMN source_amount_cell_ref VARCHAR(16) NULL;

CREATE INDEX idx_quote_documents_grid_source ON quote_documents (source_grid_workbook_id);
CREATE INDEX idx_quote_document_drafts_grid_source ON quote_document_drafts (source_grid_workbook_id);
CREATE INDEX idx_quote_draft_lines_grid_source ON quote_document_draft_lines (source_grid_workbook_id);

CREATE TABLE IF NOT EXISTS quote_cost_grid_template_output_mappings (
  mapping_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_version_id BIGINT NOT NULL,
  target_scope VARCHAR(40) NOT NULL,
  target_field VARCHAR(80) NOT NULL,
  source_sheet_name VARCHAR(120) NOT NULL,
  source_cell_ref VARCHAR(16) NOT NULL,
  value_type VARCHAR(40) NOT NULL DEFAULT 'number',
  sensitive_flag BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_template_output_mapping (template_version_id, target_scope, target_field),
  INDEX idx_grid_template_output_mapping_template (template_version_id, sort_order)
);

UPDATE quote_cost_grid_template_cells
SET sensitive_flag = FALSE
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'cost_quantity'
)
  AND cell_ref IN ('L10', 'L1', 'Y1');

INSERT INTO quote_cost_grid_template_output_mappings
  (template_version_id, target_scope, target_field, source_sheet_name, source_cell_ref, value_type, sensitive_flag, sort_order)
VALUES
  (1, 'QUOTE_DOCUMENT', 'quantity', '__SELECTED__', 'L10', 'number', FALSE, 10),
  (1, 'QUOTE_DOCUMENT', 'unitPrice', '__SELECTED__', 'L1', 'money', FALSE, 20),
  (1, 'QUOTE_DOCUMENT', 'totalAmount', '__SELECTED__', 'Y1', 'money', FALSE, 30),
  (1, 'QUOTE_DRAFT_LINE', 'quantity', '__SELECTED__', 'L10', 'number', FALSE, 40),
  (1, 'QUOTE_DRAFT_LINE', 'unitPrice', '__SELECTED__', 'L1', 'money', FALSE, 50),
  (1, 'QUOTE_DRAFT_LINE', 'amount', '__SELECTED__', 'Y1', 'money', FALSE, 60);
