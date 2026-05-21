CREATE TABLE IF NOT EXISTS tmp_cost_grid_template_keep (
  keep_id BIGINT NOT NULL
);

DELETE FROM tmp_cost_grid_template_keep;

INSERT INTO tmp_cost_grid_template_keep (keep_id)
SELECT template_version_id
FROM quote_cost_grid_template_versions
ORDER BY CASE WHEN status = 'PUBLISHED' THEN 0 ELSE 1 END, template_version_id DESC
LIMIT 1;

UPDATE platform_spec_templates
SET cost_grid_template_version_id = (SELECT keep_id FROM tmp_cost_grid_template_keep)
WHERE cost_grid_template_version_id IS NOT NULL
  AND cost_grid_template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep);

DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep)
);

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep)
);

DELETE FROM quote_cost_grid_template_columns
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep)
);

DELETE FROM quote_cost_grid_template_sheets
WHERE template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep);

DELETE FROM quote_cost_grid_template_output_mappings
WHERE template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep);

DELETE FROM quote_cost_grid_template_versions
WHERE template_version_id <> (SELECT keep_id FROM tmp_cost_grid_template_keep);

DROP TABLE tmp_cost_grid_template_keep;

CREATE UNIQUE INDEX uk_quote_cost_grid_template_versions_name
ON quote_cost_grid_template_versions (template_name);
