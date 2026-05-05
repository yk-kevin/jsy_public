ALTER TABLE core_cases
  ADD COLUMN actual_quantity INT NULL;

ALTER TABLE quote_cost_grid_workbook_columns
  ADD COLUMN source_type VARCHAR(40) NOT NULL DEFAULT 'manual';

ALTER TABLE quote_cost_grid_workbook_columns
  ADD COLUMN source_field VARCHAR(120) NULL;
