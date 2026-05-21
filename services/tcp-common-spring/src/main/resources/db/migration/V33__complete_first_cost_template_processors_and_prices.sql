UPDATE platform_part_material_processors x
SET status = 'INACTIVE',
    is_default = FALSE,
    remark = '重複加工方を標準加工方へ統合'
WHERE x.option_processor_id IN (
  SELECT option_processor_id
  FROM (
    SELECT x.option_processor_id
    FROM platform_part_material_processors x
    JOIN platform_factories f
      ON f.factory_id = x.processor_id
     AND f.status = 'ACTIVE'
    WHERE x.status = 'ACTIVE'
      AND x.processor_id <> (
        SELECT MIN(f2.factory_id)
        FROM platform_factories f2
        WHERE f2.factory_name = f.factory_name
          AND f2.status = 'ACTIVE'
      )
      AND EXISTS (
        SELECT 1
        FROM platform_part_material_processors canonical
        WHERE canonical.option_id = x.option_id
          AND canonical.processor_id = (
            SELECT MIN(f3.factory_id)
            FROM platform_factories f3
            WHERE f3.factory_name = f.factory_name
              AND f3.status = 'ACTIVE'
          )
          AND canonical.status = 'ACTIVE'
      )
  ) candidates
);

UPDATE platform_supplier_prices p
SET status = 'INACTIVE',
    remark = '重複加工方の単価を標準加工方へ統合'
WHERE p.supplier_price_id IN (
  SELECT supplier_price_id
  FROM (
    SELECT p.supplier_price_id
    FROM platform_supplier_prices p
    JOIN platform_factories f
      ON f.factory_id = p.supplier_id
     AND f.status = 'ACTIVE'
    WHERE p.status = 'ACTIVE'
      AND p.supplier_id <> (
        SELECT MIN(f2.factory_id)
        FROM platform_factories f2
        WHERE f2.factory_name = f.factory_name
          AND f2.status = 'ACTIVE'
      )
      AND EXISTS (
        SELECT 1
        FROM platform_supplier_prices canonical
        WHERE canonical.supplier_id = (
            SELECT MIN(f3.factory_id)
            FROM platform_factories f3
            WHERE f3.factory_name = f.factory_name
              AND f3.status = 'ACTIVE'
          )
          AND canonical.status = 'ACTIVE'
          AND (canonical.part_material_option_id = p.part_material_option_id OR (canonical.part_material_option_id IS NULL AND p.part_material_option_id IS NULL))
          AND (canonical.part_id = p.part_id OR (canonical.part_id IS NULL AND p.part_id IS NULL))
          AND (canonical.material_id = p.material_id OR (canonical.material_id IS NULL AND p.material_id IS NULL))
          AND (canonical.size_option_id = p.size_option_id OR (canonical.size_option_id IS NULL AND p.size_option_id IS NULL))
          AND (canonical.print_spec_id = p.print_spec_id OR (canonical.print_spec_id IS NULL AND p.print_spec_id IS NULL))
          AND (canonical.process_id = p.process_id OR (canonical.process_id IS NULL AND p.process_id IS NULL))
          AND canonical.unit = p.unit
          AND canonical.currency = p.currency
          AND canonical.unit_price = p.unit_price
      )
  ) candidates
);

UPDATE platform_factories f
SET status = 'INACTIVE',
    updated_at = CURRENT_TIMESTAMP
WHERE f.factory_id IN (
  SELECT factory_id
  FROM (
    SELECT f.factory_id
    FROM platform_factories f
    WHERE f.status = 'ACTIVE'
      AND f.factory_id <> (
        SELECT MIN(f2.factory_id)
        FROM platform_factories f2
        WHERE f2.factory_name = f.factory_name
      )
      AND NOT EXISTS (
        SELECT 1
        FROM platform_part_material_processors x
        WHERE x.processor_id = f.factory_id
          AND x.status = 'ACTIVE'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM platform_supplier_prices p
        WHERE p.supplier_id = f.factory_id
          AND p.status = 'ACTIVE'
      )
  ) candidates
);

INSERT INTO platform_part_material_processors
  (option_id, processor_id, is_default, sort_order, status, remark)
SELECT o.option_id, f.factory_id, TRUE, 10, 'ACTIVE', '部材・材料マスタの既定加工先'
FROM platform_part_material_options o
JOIN platform_factories f
  ON f.factory_name = o.default_processor_name
 AND f.status = 'ACTIVE'
WHERE o.default_processor_name IS NOT NULL
  AND o.default_processor_name <> ''
  AND f.factory_id = (
    SELECT MIN(f2.factory_id)
    FROM platform_factories f2
    WHERE f2.factory_name = o.default_processor_name
      AND f2.status = 'ACTIVE'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM platform_part_material_processors existing
    WHERE existing.option_id = o.option_id
      AND existing.processor_id = f.factory_id
      AND existing.status = 'ACTIVE'
  );

INSERT INTO platform_supplier_prices
  (supplier_id, part_material_option_id, part_id, material_id, size_option_id, print_spec_id,
   unit, currency, unit_price, valid_from, status, remark)
SELECT f.factory_id, o.option_id, o.part_id, o.material_id, o.default_size_option_id, o.default_print_spec_id,
       COALESCE(o.default_unit, 'pcs'), 'JPY', o.default_unit_price, CURRENT_DATE, 'ACTIVE', '部材・材料マスタの既定単価'
FROM platform_part_material_options o
JOIN platform_factories f
  ON f.factory_name = o.default_processor_name
 AND f.status = 'ACTIVE'
WHERE o.default_processor_name IS NOT NULL
  AND o.default_processor_name <> ''
  AND o.default_unit_price IS NOT NULL
  AND f.factory_id = (
    SELECT MIN(f2.factory_id)
    FROM platform_factories f2
    WHERE f2.factory_name = o.default_processor_name
      AND f2.status = 'ACTIVE'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM platform_supplier_prices existing
    WHERE existing.part_material_option_id = o.option_id
      AND existing.supplier_id = f.factory_id
      AND existing.status = 'ACTIVE'
  );

UPDATE quote_cost_grid_template_rows r
SET default_processor_name = (
      SELECT MIN(f.factory_name)
      FROM platform_part_material_processors pm
      JOIN platform_factories f ON f.factory_id = pm.processor_id
      WHERE pm.option_id = r.part_material_option_id
        AND pm.is_default = TRUE
        AND pm.status = 'ACTIVE'
    ),
    default_unit_price = COALESCE(
      (
        SELECT sp2.unit_price
        FROM platform_supplier_prices sp2
        JOIN platform_part_material_processors pm2 ON pm2.processor_id = sp2.supplier_id
        WHERE pm2.option_id = r.part_material_option_id
          AND pm2.is_default = TRUE
          AND pm2.status = 'ACTIVE'
          AND sp2.part_material_option_id = r.part_material_option_id
          AND sp2.status = 'ACTIVE'
          AND (sp2.valid_from IS NULL OR sp2.valid_from <= CURRENT_DATE)
          AND (sp2.valid_to IS NULL OR sp2.valid_to >= CURRENT_DATE)
        ORDER BY sp2.valid_from DESC, sp2.supplier_price_id DESC
        LIMIT 1
      ),
      (SELECT o.default_unit_price FROM platform_part_material_options o WHERE o.option_id = r.part_material_option_id)
    )
WHERE EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = r.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  )
  AND EXISTS (
    SELECT 1
    FROM platform_part_material_processors pm
    WHERE pm.option_id = r.part_material_option_id
      AND pm.is_default = TRUE
      AND pm.status = 'ACTIVE'
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = (
      SELECT MIN(f.factory_name)
      FROM quote_cost_grid_template_rows r
      JOIN platform_part_material_processors pm
        ON pm.option_id = r.part_material_option_id
       AND pm.is_default = TRUE
       AND pm.status = 'ACTIVE'
      JOIN platform_factories f ON f.factory_id = pm.processor_id
      WHERE r.template_sheet_id = c.template_sheet_id
        AND r.row_key = c.row_key
    ),
    formula_text = NULL,
    cell_role = 'input',
    value_type = 'text'
WHERE c.column_key = 'R'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    JOIN quote_cost_grid_template_rows r
      ON r.template_sheet_id = c.template_sheet_id
     AND r.row_key = c.row_key
    JOIN platform_part_material_processors pm
      ON pm.option_id = r.part_material_option_id
     AND pm.is_default = TRUE
     AND pm.status = 'ACTIVE'
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  )
  AND (c.default_value IS NULL OR c.default_value = '');

UPDATE quote_cost_grid_template_cells c
SET default_value = TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM CAST((
      SELECT COALESCE(
        (
          SELECT sp2.unit_price
          FROM platform_supplier_prices sp2
          JOIN platform_part_material_processors pm2 ON pm2.processor_id = sp2.supplier_id
          WHERE pm2.option_id = r.part_material_option_id
            AND pm2.is_default = TRUE
            AND pm2.status = 'ACTIVE'
            AND sp2.part_material_option_id = r.part_material_option_id
            AND sp2.status = 'ACTIVE'
            AND (sp2.valid_from IS NULL OR sp2.valid_from <= CURRENT_DATE)
            AND (sp2.valid_to IS NULL OR sp2.valid_to >= CURRENT_DATE)
          ORDER BY sp2.valid_from DESC, sp2.supplier_price_id DESC
          LIMIT 1
        ),
        r.default_unit_price
      )
      FROM quote_cost_grid_template_rows r
      WHERE r.template_sheet_id = c.template_sheet_id
        AND r.row_key = c.row_key
    ) AS CHAR))),
    formula_text = NULL,
    cell_role = 'input',
    value_type = 'money'
WHERE c.column_key = 'AF'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    JOIN quote_cost_grid_template_rows r
      ON r.template_sheet_id = c.template_sheet_id
     AND r.row_key = c.row_key
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
      AND (
        r.default_unit_price IS NOT NULL
        OR EXISTS (
          SELECT 1
          FROM platform_supplier_prices sp2
          JOIN platform_part_material_processors pm2 ON pm2.processor_id = sp2.supplier_id
          WHERE pm2.option_id = r.part_material_option_id
            AND pm2.is_default = TRUE
            AND pm2.status = 'ACTIVE'
            AND sp2.part_material_option_id = r.part_material_option_id
            AND sp2.status = 'ACTIVE'
            AND (sp2.valid_from IS NULL OR sp2.valid_from <= CURRENT_DATE)
            AND (sp2.valid_to IS NULL OR sp2.valid_to >= CURRENT_DATE)
        )
      )
  )
  AND (c.default_value IS NULL OR c.default_value = '');
