UPDATE core_cases c
SET status = 'WAITING_FINAL_ESTIMATE',
    updated_at = CURRENT_TIMESTAMP
WHERE c.status = 'WAITING_PURCHASE_POSTING'
  AND EXISTS (
    SELECT 1
    FROM delivery_purchase_imports i
    WHERE i.case_id = c.case_id
      AND i.import_status = '取込済み'
  )
  AND EXISTS (
    SELECT 1
    FROM delivery_purchase_order_confirmations poc
    WHERE poc.case_id = c.case_id
      AND poc.status = 'CONFIRMED'
  );
