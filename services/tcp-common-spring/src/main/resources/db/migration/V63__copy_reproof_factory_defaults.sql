UPDATE production_proof_handoffs next_h
SET sample_factory_type = (
      SELECT source.sample_factory_type
      FROM (
        SELECT next_inner.proof_handoff_id, prev_h.sample_factory_type
        FROM production_proof_handoffs next_inner
        JOIN production_proof_requests next_r
          ON next_r.proof_request_id = next_inner.proof_request_id
        JOIN production_proof_handoffs prev_h
          ON prev_h.proof_request_id = next_r.previous_proof_id
      ) source
      WHERE source.proof_handoff_id = next_h.proof_handoff_id
      LIMIT 1
    ),
    sample_factory_id = (
      SELECT source.sample_factory_id
      FROM (
        SELECT next_inner.proof_handoff_id, prev_h.sample_factory_id
        FROM production_proof_handoffs next_inner
        JOIN production_proof_requests next_r
          ON next_r.proof_request_id = next_inner.proof_request_id
        JOIN production_proof_handoffs prev_h
          ON prev_h.proof_request_id = next_r.previous_proof_id
      ) source
      WHERE source.proof_handoff_id = next_h.proof_handoff_id
      LIMIT 1
    ),
    production_factory_type = (
      SELECT source.production_factory_type
      FROM (
        SELECT next_inner.proof_handoff_id, prev_h.production_factory_type
        FROM production_proof_handoffs next_inner
        JOIN production_proof_requests next_r
          ON next_r.proof_request_id = next_inner.proof_request_id
        JOIN production_proof_handoffs prev_h
          ON prev_h.proof_request_id = next_r.previous_proof_id
      ) source
      WHERE source.proof_handoff_id = next_h.proof_handoff_id
      LIMIT 1
    ),
    production_factory_id = (
      SELECT source.production_factory_id
      FROM (
        SELECT next_inner.proof_handoff_id, prev_h.production_factory_id
        FROM production_proof_handoffs next_inner
        JOIN production_proof_requests next_r
          ON next_r.proof_request_id = next_inner.proof_request_id
        JOIN production_proof_handoffs prev_h
          ON prev_h.proof_request_id = next_r.previous_proof_id
      ) source
      WHERE source.proof_handoff_id = next_h.proof_handoff_id
      LIMIT 1
    ),
    factories_same_flag = (
      SELECT source.factories_same_flag
      FROM (
        SELECT next_inner.proof_handoff_id, prev_h.factories_same_flag
        FROM production_proof_handoffs next_inner
        JOIN production_proof_requests next_r
          ON next_r.proof_request_id = next_inner.proof_request_id
        JOIN production_proof_handoffs prev_h
          ON prev_h.proof_request_id = next_r.previous_proof_id
      ) source
      WHERE source.proof_handoff_id = next_h.proof_handoff_id
      LIMIT 1
    ),
    factory_selection_note = (
      SELECT source.factory_selection_note
      FROM (
        SELECT next_inner.proof_handoff_id, prev_h.factory_selection_note
        FROM production_proof_handoffs next_inner
        JOIN production_proof_requests next_r
          ON next_r.proof_request_id = next_inner.proof_request_id
        JOIN production_proof_handoffs prev_h
          ON prev_h.proof_request_id = next_r.previous_proof_id
      ) source
      WHERE source.proof_handoff_id = next_h.proof_handoff_id
      LIMIT 1
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE factory_share_status <> '工場共有済み'
  AND sample_factory_id IS NULL
  AND proof_handoff_id IN (
    SELECT proof_handoff_id
    FROM (
      SELECT next_inner.proof_handoff_id
      FROM production_proof_handoffs next_inner
      JOIN production_proof_requests next_r
        ON next_r.proof_request_id = next_inner.proof_request_id
      JOIN production_proof_handoffs prev_h
        ON prev_h.proof_request_id = next_r.previous_proof_id
      WHERE next_r.previous_proof_id IS NOT NULL
        AND prev_h.sample_factory_id IS NOT NULL
    ) candidates
  );
