UPDATE quote_cost_grid_template_cells
SET default_value = CAST(ROUND(CAST(REPLACE(REPLACE(REPLACE(default_value, ',', ''), '¥', ''), '￥', '') AS DECIMAL(18, 4)), 0) AS CHAR)
WHERE value_type = 'money'
  AND default_value IS NOT NULL
  AND default_value <> ''
  AND REPLACE(REPLACE(REPLACE(default_value, ',', ''), '¥', ''), '￥', '') REGEXP '^-?[0-9]+(\\.[0-9]+)?$';

UPDATE quote_cost_grid_workbook_cells
SET raw_value = CAST(ROUND(CAST(REPLACE(REPLACE(REPLACE(raw_value, ',', ''), '¥', ''), '￥', '') AS DECIMAL(18, 4)), 0) AS CHAR)
WHERE value_type = 'money'
  AND raw_value IS NOT NULL
  AND raw_value <> ''
  AND REPLACE(REPLACE(REPLACE(raw_value, ',', ''), '¥', ''), '￥', '') REGEXP '^-?[0-9]+(\\.[0-9]+)?$';

UPDATE platform_supplier_prices
SET unit_price = ROUND(unit_price, 0)
WHERE unit_price IS NOT NULL;

UPDATE platform_part_material_options
SET default_unit_price = ROUND(default_unit_price, 0)
WHERE default_unit_price IS NOT NULL;

UPDATE quote_cost_grid_template_rows
SET default_unit_price = ROUND(default_unit_price, 0)
WHERE default_unit_price IS NOT NULL;
