UPDATE core_cases c
SET status = CASE
  WHEN (
    SELECT r.status
    FROM production_proof_requests r
    WHERE r.case_id = c.case_id
      AND r.round_no = (SELECT MAX(r2.round_no) FROM production_proof_requests r2 WHERE r2.case_id = c.case_id)
      AND r.proof_request_id = (
        SELECT MAX(r3.proof_request_id)
        FROM production_proof_requests r3
        WHERE r3.case_id = c.case_id
          AND r3.round_no = r.round_no
      )
    LIMIT 1
  ) = 'PROOF_APPROVED' THEN 'WAITING_PLATE_RELEASE'
  ELSE (
    SELECT r.status
    FROM production_proof_requests r
    WHERE r.case_id = c.case_id
      AND r.round_no = (SELECT MAX(r2.round_no) FROM production_proof_requests r2 WHERE r2.case_id = c.case_id)
      AND r.proof_request_id = (
        SELECT MAX(r3.proof_request_id)
        FROM production_proof_requests r3
        WHERE r3.case_id = c.case_id
          AND r3.round_no = r.round_no
      )
    LIMIT 1
  )
END
WHERE (
  SELECT r.status
  FROM production_proof_requests r
  WHERE r.case_id = c.case_id
    AND r.round_no = (SELECT MAX(r2.round_no) FROM production_proof_requests r2 WHERE r2.case_id = c.case_id)
    AND r.proof_request_id = (
      SELECT MAX(r3.proof_request_id)
      FROM production_proof_requests r3
      WHERE r3.case_id = c.case_id
        AND r3.round_no = r.round_no
    )
  LIMIT 1
) IN (
  'PROOF_REQUEST_CREATED',
  'PLATEMAKING_IN_PROGRESS',
  'PROOF_SAMPLE_IN_PROGRESS',
  'PROOF_SAMPLE_SHIPPED',
  'PROOF_SAMPLE_RECEIVING',
  'CUSTOMER_PROOF_CONFIRMING',
  'REPROOF_REQUIRED',
  'PROOF_APPROVED'
)
AND c.status IN (
  'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION',
  'WAITING_ARTWORK',
  'ARTWORK_REGISTERED',
  'PROOF_REQUEST_CREATED',
  'PLATEMAKING_IN_PROGRESS',
  'PROOF_SAMPLE_IN_PROGRESS',
  'PROOF_SAMPLE_SHIPPED',
  'PROOF_SAMPLE_RECEIVING',
  'CUSTOMER_PROOF_CONFIRMING',
  'REPROOF_REQUIRED',
  'PROOF_APPROVED'
);
