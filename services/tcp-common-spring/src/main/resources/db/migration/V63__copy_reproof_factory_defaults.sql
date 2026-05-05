UPDATE production_proof_handoffs next_h
SET sample_factory_type = (
      SELECT prev_h.sample_factory_type
      FROM production_proof_requests next_r
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.proof_request_id = next_h.proof_request_id
      LIMIT 1
    ),
    sample_factory_id = (
      SELECT prev_h.sample_factory_id
      FROM production_proof_requests next_r
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.proof_request_id = next_h.proof_request_id
      LIMIT 1
    ),
    production_factory_type = (
      SELECT prev_h.production_factory_type
      FROM production_proof_requests next_r
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.proof_request_id = next_h.proof_request_id
      LIMIT 1
    ),
    production_factory_id = (
      SELECT prev_h.production_factory_id
      FROM production_proof_requests next_r
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.proof_request_id = next_h.proof_request_id
      LIMIT 1
    ),
    factories_same_flag = (
      SELECT prev_h.factories_same_flag
      FROM production_proof_requests next_r
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.proof_request_id = next_h.proof_request_id
      LIMIT 1
    ),
    factory_selection_note = (
      SELECT prev_h.factory_selection_note
      FROM production_proof_requests next_r
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.proof_request_id = next_h.proof_request_id
      LIMIT 1
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE factory_share_status <> '工場共有済み'
  AND sample_factory_id IS NULL
  AND EXISTS (
    SELECT 1
    FROM production_proof_requests next_r
    JOIN production_proof_handoffs prev_h
      ON prev_h.proof_request_id = next_r.previous_proof_id
    WHERE next_r.proof_request_id = next_h.proof_request_id
      AND next_r.previous_proof_id IS NOT NULL
      AND prev_h.sample_factory_id IS NOT NULL
  );
