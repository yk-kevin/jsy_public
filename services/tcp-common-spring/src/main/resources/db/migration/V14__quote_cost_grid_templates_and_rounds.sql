ALTER TABLE quote_documents ADD COLUMN quote_version_id BIGINT NULL;
ALTER TABLE quote_document_drafts ADD COLUMN quote_version_id BIGINT NULL;
ALTER TABLE quote_document_drafts DROP INDEX uk_quote_draft_case;

CREATE INDEX idx_quote_documents_version ON quote_documents (quote_version_id);
CREATE INDEX idx_quote_document_drafts_version ON quote_document_drafts (quote_version_id);
CREATE UNIQUE INDEX uk_quote_document_drafts_case_version ON quote_document_drafts (case_id, quote_version_id);

CREATE TABLE IF NOT EXISTS quote_cost_grid_template_versions (
  template_version_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_name VARCHAR(200) NOT NULL,
  product_type VARCHAR(120) NULL,
  version_no VARCHAR(40) NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'DRAFT',
  visibility VARCHAR(40) NOT NULL DEFAULT 'PRIVATE',
  parent_template_version_id BIGINT NULL,
  owner_user_id BIGINT NULL,
  published_by BIGINT NULL,
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_grid_template_status (status, visibility),
  INDEX idx_grid_template_parent (parent_template_version_id)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_template_sheets (
  template_sheet_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_version_id BIGINT NOT NULL,
  sheet_name VARCHAR(120) NOT NULL,
  sheet_role VARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_template_sheet (template_version_id, sheet_name),
  INDEX idx_grid_template_sheet_version (template_version_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_template_rows (
  template_row_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_sheet_id BIGINT NOT NULL,
  row_key VARCHAR(80) NOT NULL,
  row_no INT NOT NULL,
  label VARCHAR(200) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_template_row (template_sheet_id, row_key),
  INDEX idx_grid_template_row_sheet (template_sheet_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_template_columns (
  template_column_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_sheet_id BIGINT NOT NULL,
  column_key VARCHAR(80) NOT NULL,
  column_ref VARCHAR(12) NOT NULL,
  label VARCHAR(200) NOT NULL,
  value_type VARCHAR(40) NOT NULL DEFAULT 'text',
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_template_column (template_sheet_id, column_key),
  INDEX idx_grid_template_column_sheet (template_sheet_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_template_cells (
  template_cell_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_sheet_id BIGINT NOT NULL,
  row_key VARCHAR(80) NOT NULL,
  column_key VARCHAR(80) NOT NULL,
  cell_ref VARCHAR(16) NOT NULL,
  cell_role VARCHAR(40) NOT NULL DEFAULT 'input',
  value_type VARCHAR(40) NOT NULL DEFAULT 'number',
  default_value VARCHAR(500) NULL,
  formula_text VARCHAR(1000) NULL,
  editable BOOLEAN NOT NULL DEFAULT TRUE,
  sensitive_flag BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_template_cell (template_sheet_id, cell_ref),
  INDEX idx_grid_template_cell_sheet (template_sheet_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_workbooks (
  grid_workbook_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  quote_version_id BIGINT NOT NULL,
  template_version_id BIGINT NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'EDITING',
  readonly_flag BOOLEAN NOT NULL DEFAULT FALSE,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_grid_workbook_version (quote_version_id),
  INDEX idx_grid_workbook_case (case_id, quote_version_id)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_workbook_sheets (
  workbook_sheet_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  grid_workbook_id BIGINT NOT NULL,
  sheet_name VARCHAR(120) NOT NULL,
  sheet_role VARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_workbook_sheet (grid_workbook_id, sheet_name),
  INDEX idx_grid_workbook_sheet_workbook (grid_workbook_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_workbook_rows (
  workbook_row_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  workbook_sheet_id BIGINT NOT NULL,
  row_key VARCHAR(80) NOT NULL,
  row_no INT NOT NULL,
  label VARCHAR(200) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_workbook_row (workbook_sheet_id, row_key),
  INDEX idx_grid_workbook_row_sheet (workbook_sheet_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_workbook_columns (
  workbook_column_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  workbook_sheet_id BIGINT NOT NULL,
  column_key VARCHAR(80) NOT NULL,
  column_ref VARCHAR(12) NOT NULL,
  label VARCHAR(200) NOT NULL,
  value_type VARCHAR(40) NOT NULL DEFAULT 'text',
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_workbook_column (workbook_sheet_id, column_key),
  INDEX idx_grid_workbook_column_sheet (workbook_sheet_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quote_cost_grid_workbook_cells (
  workbook_cell_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  workbook_sheet_id BIGINT NOT NULL,
  row_key VARCHAR(80) NOT NULL,
  column_key VARCHAR(80) NOT NULL,
  cell_ref VARCHAR(16) NOT NULL,
  cell_role VARCHAR(40) NOT NULL DEFAULT 'input',
  value_type VARCHAR(40) NOT NULL DEFAULT 'number',
  raw_value VARCHAR(500) NULL,
  formula_text VARCHAR(1000) NULL,
  calculated_value VARCHAR(500) NULL,
  error_message VARCHAR(1000) NULL,
  editable BOOLEAN NOT NULL DEFAULT TRUE,
  sensitive_flag BOOLEAN NOT NULL DEFAULT TRUE,
  overridden BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_grid_workbook_cell (workbook_sheet_id, cell_ref),
  INDEX idx_grid_workbook_cell_sheet (workbook_sheet_id, sort_order)
);

INSERT INTO quote_cost_grid_template_versions
  (template_version_id, template_name, product_type, version_no, status, visibility, published_at)
VALUES
  (1, 'アクリルスタンド原価計算', 'アクリルスタンド', 'v1', 'PUBLISHED', 'PUBLIC', CURRENT_TIMESTAMP);

INSERT INTO quote_cost_grid_template_sheets
  (template_sheet_id, template_version_id, sheet_name, sheet_role, sort_order)
VALUES
  (1, 1, '16200', 'cost_quantity', 10),
  (2, 1, '10800', 'cost_quantity', 20),
  (3, 1, '5400', 'cost_quantity', 30),
  (4, 1, '本体(※8面に変更)', 'helper_calculator', 40),
  (5, 1, '御見積書', 'quote', 50);

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
VALUES
  (1, 'sales', 1, '売価・利益率', 1),
  (1, 'pattern', 8, '柄数', 8),
  (1, 'perPattern', 9, '各数量', 9),
  (1, 'quantity', 10, '数量', 10),
  (1, 'body', 13, '本体', 13),
  (1, 'backingPaper', 16, '台紙', 16),
  (1, 'instruction', 17, '取説', 17),
  (1, 'opp', 19, 'OPP', 19),
  (1, 'setFee', 30, 'セット代', 30),
  (1, 'inspection', 31, '検品代', 31),
  (1, 'domesticFreight', 41, '国内運賃', 41),
  (1, 'summary', 43, '合計', 43),
  (2, 'sales', 1, '売価・利益率', 1),
  (2, 'pattern', 8, '柄数', 8),
  (2, 'perPattern', 9, '各数量', 9),
  (2, 'quantity', 10, '数量', 10),
  (2, 'body', 13, '本体', 13),
  (2, 'backingPaper', 16, '台紙', 16),
  (2, 'instruction', 17, '取説', 17),
  (2, 'opp', 19, 'OPP', 19),
  (2, 'setFee', 30, 'セット代', 30),
  (2, 'inspection', 31, '検品代', 31),
  (2, 'domesticFreight', 41, '国内運賃', 41),
  (2, 'summary', 43, '合計', 43),
  (3, 'sales', 1, '売価・利益率', 1),
  (3, 'pattern', 8, '柄数', 8),
  (3, 'perPattern', 9, '各数量', 9),
  (3, 'quantity', 10, '数量', 10),
  (3, 'body', 13, '本体', 13),
  (3, 'backingPaper', 16, '台紙', 16),
  (3, 'instruction', 17, '取説', 17),
  (3, 'opp', 19, 'OPP', 19),
  (3, 'setFee', 30, 'セット代', 30),
  (3, 'inspection', 31, '検品代', 31),
  (3, 'domesticFreight', 41, '国内運賃', 41),
  (3, 'summary', 43, '合計', 43),
  (4, 'helperInput', 40, '数量・サイズ', 40),
  (4, 'helperOutput', 83, '本体単価候補', 83),
  (5, 'quote', 1, '見積書', 1);

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, sort_order)
VALUES
  (1, 'B', 'B', '部材', 'text', 2), (1, 'D', 'D', '材料', 'text', 4), (1, 'G', 'G', 'サイズ', 'text', 7),
  (1, 'J', 'J', '印刷', 'text', 10), (1, 'L', 'L', '数量/単価', 'number', 12), (1, 'R', 'R', '別途費用', 'number', 18),
  (1, 'Y', 'Y', '売上合計', 'money', 25), (1, 'AA', 'AA', '原価単価', 'money', 27), (1, 'AC', 'AC', '発注数量', 'number', 29),
  (1, 'AF', 'AF', '単価', 'money', 32), (1, 'AH', 'AH', '金額/利益率', 'money', 34), (1, 'AJ', 'AJ', '合計', 'money', 36),
  (2, 'B', 'B', '部材', 'text', 2), (2, 'D', 'D', '材料', 'text', 4), (2, 'G', 'G', 'サイズ', 'text', 7),
  (2, 'J', 'J', '印刷', 'text', 10), (2, 'L', 'L', '数量/単価', 'number', 12), (2, 'R', 'R', '別途費用', 'number', 18),
  (2, 'Y', 'Y', '売上合計', 'money', 25), (2, 'AA', 'AA', '原価単価', 'money', 27), (2, 'AC', 'AC', '発注数量', 'number', 29),
  (2, 'AF', 'AF', '単価', 'money', 32), (2, 'AH', 'AH', '金額/利益率', 'money', 34), (2, 'AJ', 'AJ', '合計', 'money', 36),
  (3, 'B', 'B', '部材', 'text', 2), (3, 'D', 'D', '材料', 'text', 4), (3, 'G', 'G', 'サイズ', 'text', 7),
  (3, 'J', 'J', '印刷', 'text', 10), (3, 'L', 'L', '数量/単価', 'number', 12), (3, 'R', 'R', '別途費用', 'number', 18),
  (3, 'Y', 'Y', '売上合計', 'money', 25), (3, 'AA', 'AA', '原価単価', 'money', 27), (3, 'AC', 'AC', '発注数量', 'number', 29),
  (3, 'AF', 'AF', '単価', 'money', 32), (3, 'AH', 'AH', '金額/利益率', 'money', 34), (3, 'AJ', 'AJ', '合計', 'money', 36),
  (4, 'L', 'L', '数量/仕様', 'number', 12), (4, 'S', 'S', '計算数量', 'number', 19), (4, 'V', 'V', '面付け/シート', 'number', 22),
  (4, 'X', 'X', '板代', 'money', 24), (4, 'Z', 'Z', '原価単価', 'money', 26), (4, 'AA', 'AA', '単価候補', 'money', 27),
  (5, 'A', 'A', '見積書', 'text', 1);

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
VALUES
  (1, 'sales', 'L', 'L1', 'input', 'money', '355', NULL, TRUE, TRUE, 1),
  (1, 'sales', 'R', 'R1', 'input', 'money', '0', NULL, TRUE, TRUE, 2),
  (1, 'sales', 'Y', 'Y1', 'formula', 'money', NULL, '=L10*L1+R1', FALSE, TRUE, 3),
  (1, 'sales', 'AH', 'AH1', 'formula', 'percent', NULL, '=(Y1-AJ43)/Y1', FALSE, TRUE, 4),
  (1, 'pattern', 'L', 'L8', 'input', 'number', '18', NULL, TRUE, TRUE, 8),
  (1, 'perPattern', 'L', 'L9', 'input', 'number', '900', NULL, TRUE, TRUE, 9),
  (1, 'quantity', 'L', 'L10', 'formula', 'number', NULL, '=L8*L9', FALSE, TRUE, 10),
  (1, 'body', 'B', 'B13', 'fixed', 'text', '本体', NULL, FALSE, TRUE, 13),
  (1, 'body', 'D', 'D13', 'input', 'text', '透明アクリル3mm厚', NULL, TRUE, TRUE, 14),
  (1, 'body', 'G', 'G13', 'input', 'text', '200×120', NULL, TRUE, TRUE, 15),
  (1, 'body', 'J', 'J13', 'input', 'text', 'UVインクジェット4C＋白 / 0C', NULL, TRUE, TRUE, 16),
  (1, 'body', 'AC', 'AC13', 'formula', 'number', NULL, '=L10+(L8*20)', FALSE, TRUE, 17),
  (1, 'body', 'AF', 'AF13', 'input', 'money', '227.25', NULL, TRUE, TRUE, 18),
  (1, 'body', 'AH', 'AH13', 'formula', 'money', NULL, '=AC13*AF13', FALSE, TRUE, 19),
  (1, 'backingPaper', 'B', 'B16', 'fixed', 'text', '台紙', NULL, FALSE, TRUE, 20),
  (1, 'backingPaper', 'AC', 'AC16', 'formula', 'number', NULL, '=L10+(L8*50)', FALSE, TRUE, 21),
  (1, 'backingPaper', 'AF', 'AF16', 'input', 'money', '6', NULL, TRUE, TRUE, 22),
  (1, 'backingPaper', 'AH', 'AH16', 'formula', 'money', NULL, '=AC16*AF16', FALSE, TRUE, 23),
  (1, 'instruction', 'B', 'B17', 'fixed', 'text', '取説', NULL, FALSE, TRUE, 24),
  (1, 'instruction', 'AC', 'AC17', 'formula', 'number', NULL, '=L10+500', FALSE, TRUE, 25),
  (1, 'instruction', 'AF', 'AF17', 'input', 'money', '3', NULL, TRUE, TRUE, 26),
  (1, 'instruction', 'AH', 'AH17', 'formula', 'money', NULL, '=AC17*AF17', FALSE, TRUE, 27),
  (1, 'opp', 'B', 'B19', 'fixed', 'text', 'OPP', NULL, FALSE, TRUE, 28),
  (1, 'opp', 'AC', 'AC19', 'formula', 'number', NULL, '=L10+500', FALSE, TRUE, 29),
  (1, 'opp', 'AF', 'AF19', 'input', 'money', '6.2', NULL, TRUE, TRUE, 30),
  (1, 'opp', 'AH', 'AH19', 'formula', 'money', NULL, '=AC19*AF19', FALSE, TRUE, 31),
  (1, 'setFee', 'B', 'B30', 'fixed', 'text', 'セット代', NULL, FALSE, TRUE, 32),
  (1, 'setFee', 'AC', 'AC30', 'formula', 'number', NULL, '=AC13', FALSE, TRUE, 33),
  (1, 'setFee', 'AF', 'AF30', 'input', 'money', '18', NULL, TRUE, TRUE, 34),
  (1, 'setFee', 'AH', 'AH30', 'formula', 'money', NULL, '=AC30*AF30', FALSE, TRUE, 35),
  (1, 'inspection', 'B', 'B31', 'fixed', 'text', '検品代', NULL, FALSE, TRUE, 36),
  (1, 'inspection', 'AC', 'AC31', 'formula', 'number', NULL, '=AC30', FALSE, TRUE, 37),
  (1, 'inspection', 'AF', 'AF31', 'input', 'money', '3.7', NULL, TRUE, TRUE, 38),
  (1, 'inspection', 'AH', 'AH31', 'formula', 'money', NULL, '=AC31*AF31', FALSE, TRUE, 39),
  (1, 'domesticFreight', 'B', 'B41', 'fixed', 'text', '国内運賃', NULL, FALSE, TRUE, 40),
  (1, 'domesticFreight', 'AC', 'AC41', 'formula', 'number', NULL, '=L10/100', FALSE, TRUE, 41),
  (1, 'domesticFreight', 'AF', 'AF41', 'input', 'money', '1000', NULL, TRUE, TRUE, 42),
  (1, 'domesticFreight', 'AH', 'AH41', 'formula', 'money', NULL, '=AC41*AF41', FALSE, TRUE, 43),
  (1, 'summary', 'AJ', 'AJ43', 'formula', 'money', NULL, '=SUM(AH13:AI42)', FALSE, TRUE, 44),
  (1, 'summary', 'AA', 'AA43', 'formula', 'money', NULL, '=AJ43/L10', FALSE, TRUE, 45),
  (2, 'sales', 'L', 'L1', 'input', 'money', '366', NULL, TRUE, TRUE, 101),
  (2, 'sales', 'R', 'R1', 'input', 'money', '0', NULL, TRUE, TRUE, 102),
  (2, 'sales', 'Y', 'Y1', 'formula', 'money', NULL, '=L10*L1+R1', FALSE, TRUE, 103),
  (2, 'sales', 'AH', 'AH1', 'formula', 'percent', NULL, '=(Y1-AJ43)/Y1', FALSE, TRUE, 104),
  (2, 'pattern', 'L', 'L8', 'input', 'number', '18', NULL, TRUE, TRUE, 108),
  (2, 'perPattern', 'L', 'L9', 'input', 'number', '600', NULL, TRUE, TRUE, 109),
  (2, 'quantity', 'L', 'L10', 'formula', 'number', NULL, '=L8*L9', FALSE, TRUE, 110),
  (2, 'body', 'B', 'B13', 'fixed', 'text', '本体', NULL, FALSE, TRUE, 113),
  (2, 'body', 'D', 'D13', 'input', 'text', '透明アクリル3mm厚', NULL, TRUE, TRUE, 114),
  (2, 'body', 'G', 'G13', 'input', 'text', '200×120', NULL, TRUE, TRUE, 115),
  (2, 'body', 'J', 'J13', 'input', 'text', 'UVインクジェット4C＋白 / 0C', NULL, TRUE, TRUE, 116),
  (2, 'body', 'AC', 'AC13', 'formula', 'number', NULL, '=L10+(L8*20)', FALSE, TRUE, 117),
  (2, 'body', 'AF', 'AF13', 'input', 'money', '227.57', NULL, TRUE, TRUE, 118),
  (2, 'body', 'AH', 'AH13', 'formula', 'money', NULL, '=AC13*AF13', FALSE, TRUE, 119),
  (2, 'backingPaper', 'B', 'B16', 'fixed', 'text', '台紙', NULL, FALSE, TRUE, 120),
  (2, 'backingPaper', 'AC', 'AC16', 'formula', 'number', NULL, '=L10+(L8*50)', FALSE, TRUE, 121),
  (2, 'backingPaper', 'AF', 'AF16', 'input', 'money', '8', NULL, TRUE, TRUE, 122),
  (2, 'backingPaper', 'AH', 'AH16', 'formula', 'money', NULL, '=AC16*AF16', FALSE, TRUE, 123),
  (2, 'instruction', 'B', 'B17', 'fixed', 'text', '取説', NULL, FALSE, TRUE, 124),
  (2, 'instruction', 'AC', 'AC17', 'formula', 'number', NULL, '=L10+500', FALSE, TRUE, 125),
  (2, 'instruction', 'AF', 'AF17', 'input', 'money', '3', NULL, TRUE, TRUE, 126),
  (2, 'instruction', 'AH', 'AH17', 'formula', 'money', NULL, '=AC17*AF17', FALSE, TRUE, 127),
  (2, 'opp', 'B', 'B19', 'fixed', 'text', 'OPP', NULL, FALSE, TRUE, 128),
  (2, 'opp', 'AC', 'AC19', 'formula', 'number', NULL, '=L10+500', FALSE, TRUE, 129),
  (2, 'opp', 'AF', 'AF19', 'input', 'money', '6.2', NULL, TRUE, TRUE, 130),
  (2, 'opp', 'AH', 'AH19', 'formula', 'money', NULL, '=AC19*AF19', FALSE, TRUE, 131),
  (2, 'setFee', 'B', 'B30', 'fixed', 'text', 'セット代', NULL, FALSE, TRUE, 132),
  (2, 'setFee', 'AC', 'AC30', 'formula', 'number', NULL, '=AC13', FALSE, TRUE, 133),
  (2, 'setFee', 'AF', 'AF30', 'input', 'money', '18', NULL, TRUE, TRUE, 134),
  (2, 'setFee', 'AH', 'AH30', 'formula', 'money', NULL, '=AC30*AF30', FALSE, TRUE, 135),
  (2, 'inspection', 'B', 'B31', 'fixed', 'text', '検品代', NULL, FALSE, TRUE, 136),
  (2, 'inspection', 'AC', 'AC31', 'formula', 'number', NULL, '=AC30', FALSE, TRUE, 137),
  (2, 'inspection', 'AF', 'AF31', 'input', 'money', '3.7', NULL, TRUE, TRUE, 138),
  (2, 'inspection', 'AH', 'AH31', 'formula', 'money', NULL, '=AC31*AF31', FALSE, TRUE, 139),
  (2, 'domesticFreight', 'B', 'B41', 'fixed', 'text', '国内運賃', NULL, FALSE, TRUE, 140),
  (2, 'domesticFreight', 'AC', 'AC41', 'formula', 'number', NULL, '=L10/100', FALSE, TRUE, 141),
  (2, 'domesticFreight', 'AF', 'AF41', 'input', 'money', '1000', NULL, TRUE, TRUE, 142),
  (2, 'domesticFreight', 'AH', 'AH41', 'formula', 'money', NULL, '=AC41*AF41', FALSE, TRUE, 143),
  (2, 'summary', 'AJ', 'AJ43', 'formula', 'money', NULL, '=SUM(AH13:AI42)', FALSE, TRUE, 144),
  (2, 'summary', 'AA', 'AA43', 'formula', 'money', NULL, '=AJ43/L10', FALSE, TRUE, 145),
  (3, 'sales', 'L', 'L1', 'input', 'money', '380', NULL, TRUE, TRUE, 201),
  (3, 'sales', 'R', 'R1', 'input', 'money', '0', NULL, TRUE, TRUE, 202),
  (3, 'sales', 'Y', 'Y1', 'formula', 'money', NULL, '=L10*L1+R1', FALSE, TRUE, 203),
  (3, 'sales', 'AH', 'AH1', 'formula', 'percent', NULL, '=(Y1-AJ43)/Y1', FALSE, TRUE, 204),
  (3, 'pattern', 'L', 'L8', 'input', 'number', '18', NULL, TRUE, TRUE, 208),
  (3, 'perPattern', 'L', 'L9', 'input', 'number', '300', NULL, TRUE, TRUE, 209),
  (3, 'quantity', 'L', 'L10', 'formula', 'number', NULL, '=L8*L9', FALSE, TRUE, 210),
  (3, 'body', 'B', 'B13', 'fixed', 'text', '本体', NULL, FALSE, TRUE, 213),
  (3, 'body', 'D', 'D13', 'input', 'text', '透明アクリル3mm厚', NULL, TRUE, TRUE, 214),
  (3, 'body', 'G', 'G13', 'input', 'text', '200×120', NULL, TRUE, TRUE, 215),
  (3, 'body', 'J', 'J13', 'input', 'text', 'UVインクジェット4C＋白 / 0C', NULL, TRUE, TRUE, 216),
  (3, 'body', 'AC', 'AC13', 'formula', 'number', NULL, '=L10+(L8*20)', FALSE, TRUE, 217),
  (3, 'body', 'AF', 'AF13', 'input', 'money', '228.48', NULL, TRUE, TRUE, 218),
  (3, 'body', 'AH', 'AH13', 'formula', 'money', NULL, '=AC13*AF13', FALSE, TRUE, 219),
  (3, 'backingPaper', 'B', 'B16', 'fixed', 'text', '台紙', NULL, FALSE, TRUE, 220),
  (3, 'backingPaper', 'AC', 'AC16', 'formula', 'number', NULL, '=L10+(L8*50)', FALSE, TRUE, 221),
  (3, 'backingPaper', 'AF', 'AF16', 'input', 'money', '10', NULL, TRUE, TRUE, 222),
  (3, 'backingPaper', 'AH', 'AH16', 'formula', 'money', NULL, '=AC16*AF16', FALSE, TRUE, 223),
  (3, 'instruction', 'B', 'B17', 'fixed', 'text', '取説', NULL, FALSE, TRUE, 224),
  (3, 'instruction', 'AC', 'AC17', 'formula', 'number', NULL, '=L10+500', FALSE, TRUE, 225),
  (3, 'instruction', 'AF', 'AF17', 'input', 'money', '3', NULL, TRUE, TRUE, 226),
  (3, 'instruction', 'AH', 'AH17', 'formula', 'money', NULL, '=AC17*AF17', FALSE, TRUE, 227),
  (3, 'opp', 'B', 'B19', 'fixed', 'text', 'OPP', NULL, FALSE, TRUE, 228),
  (3, 'opp', 'AC', 'AC19', 'formula', 'number', NULL, '=L10+500', FALSE, TRUE, 229),
  (3, 'opp', 'AF', 'AF19', 'input', 'money', '6.2', NULL, TRUE, TRUE, 230),
  (3, 'opp', 'AH', 'AH19', 'formula', 'money', NULL, '=AC19*AF19', FALSE, TRUE, 231),
  (3, 'setFee', 'B', 'B30', 'fixed', 'text', 'セット代', NULL, FALSE, TRUE, 232),
  (3, 'setFee', 'AC', 'AC30', 'formula', 'number', NULL, '=AC13', FALSE, TRUE, 233),
  (3, 'setFee', 'AF', 'AF30', 'input', 'money', '18', NULL, TRUE, TRUE, 234),
  (3, 'setFee', 'AH', 'AH30', 'formula', 'money', NULL, '=AC30*AF30', FALSE, TRUE, 235),
  (3, 'inspection', 'B', 'B31', 'fixed', 'text', '検品代', NULL, FALSE, TRUE, 236),
  (3, 'inspection', 'AC', 'AC31', 'formula', 'number', NULL, '=AC30', FALSE, TRUE, 237),
  (3, 'inspection', 'AF', 'AF31', 'input', 'money', '3.7', NULL, TRUE, TRUE, 238),
  (3, 'inspection', 'AH', 'AH31', 'formula', 'money', NULL, '=AC31*AF31', FALSE, TRUE, 239),
  (3, 'domesticFreight', 'B', 'B41', 'fixed', 'text', '国内運賃', NULL, FALSE, TRUE, 240),
  (3, 'domesticFreight', 'AC', 'AC41', 'formula', 'number', NULL, '=L10/100', FALSE, TRUE, 241),
  (3, 'domesticFreight', 'AF', 'AF41', 'input', 'money', '1000', NULL, TRUE, TRUE, 242),
  (3, 'domesticFreight', 'AH', 'AH41', 'formula', 'money', NULL, '=AC41*AF41', FALSE, TRUE, 243),
  (3, 'summary', 'AJ', 'AJ43', 'formula', 'money', NULL, '=SUM(AH13:AI42)', FALSE, TRUE, 244),
  (3, 'summary', 'AA', 'AA43', 'formula', 'money', NULL, '=AJ43/L10', FALSE, TRUE, 245),
  (4, 'helperInput', 'L', 'L40', 'input', 'number', '13194', NULL, TRUE, TRUE, 301),
  (4, 'helperInput', 'L', 'L46', 'input', 'number', '200', NULL, TRUE, TRUE, 302),
  (4, 'helperInput', 'L', 'L47', 'input', 'number', '90', NULL, TRUE, TRUE, 303),
  (4, 'helperInput', 'S', 'S77', 'formula', 'number', NULL, '=L40', FALSE, TRUE, 304),
  (4, 'helperOutput', 'V', 'V82', 'fixed', 'number', '8', NULL, FALSE, TRUE, 305),
  (4, 'helperOutput', 'V', 'V83', 'formula', 'number', NULL, '=S77/V82+6', FALSE, TRUE, 306),
  (4, 'helperOutput', 'X', 'X80', 'input', 'money', '710', NULL, TRUE, TRUE, 307),
  (4, 'helperOutput', 'X', 'X83', 'formula', 'money', NULL, '=V83*X80', FALSE, TRUE, 308),
  (4, 'helperOutput', 'Z', 'Z83', 'formula', 'money', NULL, '=((866.3*V83)+X83)/S77', FALSE, TRUE, 309),
  (4, 'helperOutput', 'AA', 'AA83', 'formula', 'money', NULL, '=Z83*1.15', FALSE, TRUE, 310),
  (5, 'quote', 'A', 'A1', 'fixed', 'text', '御見積書', NULL, FALSE, FALSE, 401);
