INSERT INTO production_proof_supplied_materials
  (proof_request_id, case_id, material_name, quantity, planned_from_date, planned_to_date,
   detail_text, checked_flag, sort_order, created_by, updated_by)
SELECT next_r.proof_request_id,
       next_r.case_id,
       prev_m.material_name,
       prev_m.quantity,
       prev_m.planned_from_date,
       prev_m.planned_to_date,
       prev_m.detail_text,
       prev_m.checked_flag,
       prev_m.sort_order,
       prev_m.created_by,
       prev_m.updated_by
FROM production_proof_requests next_r
JOIN production_proof_requests prev_r
  ON prev_r.proof_request_id = next_r.previous_proof_id
JOIN production_proof_supplied_materials prev_m
  ON prev_m.proof_request_id = prev_r.proof_request_id
WHERE next_r.previous_proof_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM production_proof_supplied_materials existing
    WHERE existing.proof_request_id = next_r.proof_request_id
  )
ORDER BY next_r.proof_request_id, prev_m.sort_order, prev_m.supplied_material_id;
