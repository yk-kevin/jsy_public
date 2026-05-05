UPDATE quote_cost_grid_workbook_columns wc
SET source_type = COALESCE(
      (
        SELECT tc.source_type
        FROM quote_cost_grid_workbook_sheets ws
        JOIN quote_cost_grid_workbooks wb ON wb.grid_workbook_id = ws.grid_workbook_id
        JOIN quote_cost_grid_template_sheets ts
          ON ts.template_version_id = wb.template_version_id
         AND (
              (ws.sheet_role = 'cost_quantity' AND ts.sheet_role = 'cost_quantity')
              OR (ws.sheet_role <> 'cost_quantity' AND ts.sheet_name = ws.sheet_name)
            )
        JOIN quote_cost_grid_template_columns tc
          ON tc.template_sheet_id = ts.template_sheet_id
         AND tc.column_key = wc.column_key
        WHERE ws.workbook_sheet_id = wc.workbook_sheet_id
        LIMIT 1
      ),
      source_type
    ),
    source_field = (
      SELECT tc.source_field
      FROM quote_cost_grid_workbook_sheets ws
      JOIN quote_cost_grid_workbooks wb ON wb.grid_workbook_id = ws.grid_workbook_id
      JOIN quote_cost_grid_template_sheets ts
        ON ts.template_version_id = wb.template_version_id
       AND (
            (ws.sheet_role = 'cost_quantity' AND ts.sheet_role = 'cost_quantity')
            OR (ws.sheet_role <> 'cost_quantity' AND ts.sheet_name = ws.sheet_name)
          )
      JOIN quote_cost_grid_template_columns tc
        ON tc.template_sheet_id = ts.template_sheet_id
       AND tc.column_key = wc.column_key
      WHERE ws.workbook_sheet_id = wc.workbook_sheet_id
      LIMIT 1
    )
WHERE EXISTS (
  SELECT 1
  FROM quote_cost_grid_workbook_sheets ws
  JOIN quote_cost_grid_workbooks wb ON wb.grid_workbook_id = ws.grid_workbook_id
  JOIN quote_cost_grid_template_sheets ts
    ON ts.template_version_id = wb.template_version_id
   AND (
        (ws.sheet_role = 'cost_quantity' AND ts.sheet_role = 'cost_quantity')
        OR (ws.sheet_role <> 'cost_quantity' AND ts.sheet_name = ws.sheet_name)
      )
  JOIN quote_cost_grid_template_columns tc
    ON tc.template_sheet_id = ts.template_sheet_id
   AND tc.column_key = wc.column_key
  WHERE ws.workbook_sheet_id = wc.workbook_sheet_id
);
