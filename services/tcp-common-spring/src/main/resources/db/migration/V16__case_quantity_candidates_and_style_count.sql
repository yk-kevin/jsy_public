ALTER TABLE core_cases ADD COLUMN expected_quantity_candidates VARCHAR(500) NULL;
ALTER TABLE core_cases ADD COLUMN style_count INT NULL;

UPDATE core_cases
SET expected_quantity_candidates = CAST(expected_quantity AS CHAR)
WHERE expected_quantity IS NOT NULL
  AND expected_quantity_candidates IS NULL;
