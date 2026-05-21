INSERT INTO production_proof_requests
  (proof_request_id, case_id, artwork_data_id, management_no, request_date, requested_by,
   assignee_user_id, assignee_name, product_name, part_sizes_text, design_count,
   planned_delivery_date, planned_quantity, direct_ship_flag, pattern_output_flag,
   machine_mode, color_setting_notes, proof_arrival_desired_at, required_quantity,
   accessories_notes, proof_spec_notes, shipping_address_notes, remark, status,
   round_no, previous_proof_id, parent_proof_no, reproof_reason_types, reproof_comment)
SELECT 127, case_id, artwork_data_id, 'PR-2025-00128-R1', DATE '2025-05-20', requested_by,
       assignee_user_id, assignee_name, product_name, part_sizes_text, design_count,
       DATE '2025-05-25', planned_quantity, direct_ship_flag, pattern_output_flag,
       machine_mode, '初回色確認', proof_arrival_desired_at, required_quantity,
       accessories_notes, '初回校正', shipping_address_notes, '初回校正', 'PROOF_APPROVED',
       1, NULL, NULL, NULL, NULL
FROM production_proof_requests
WHERE proof_request_id = 128
  AND NOT EXISTS (
    SELECT 1 FROM production_proof_requests
    WHERE case_id = 568 AND round_no = 1
  );

INSERT INTO production_proof_handoffs
  (proof_request_id, case_id, prepress_status, factory_share_status, shared_at,
   shared_by, assignee_name, sample_factory_type, sample_factory_id,
   production_factory_type, production_factory_id, factories_same_flag, factory_selection_note)
SELECT 127, case_id, '完了', '工場共有済み', TIMESTAMP '2025-05-20 10:00:00',
       shared_by, assignee_name, sample_factory_type, sample_factory_id,
       production_factory_type, production_factory_id, factories_same_flag, factory_selection_note
FROM production_proof_handoffs
WHERE proof_request_id = 128
  AND EXISTS (SELECT 1 FROM production_proof_requests WHERE proof_request_id = 127)
  AND NOT EXISTS (SELECT 1 FROM production_proof_handoffs WHERE proof_request_id = 127);

INSERT INTO production_proof_sample_items
  (proof_request_id, case_id, source_sample_item_id, item_name, customer_requirement,
   customer_file_id, planned_quantity, status, sort_order)
SELECT 127, case_id, NULL, item_name, '初回色確認', customer_file_id,
       planned_quantity, 'PLANNED', sort_order
FROM production_proof_sample_items
WHERE proof_request_id = 128
  AND EXISTS (SELECT 1 FROM production_proof_requests WHERE proof_request_id = 127)
  AND NOT EXISTS (SELECT 1 FROM production_proof_sample_items WHERE proof_request_id = 127);

UPDATE production_proof_requests
SET reproof_reason_types = 'ブラウザ検証用: 青味が強いため再校正'
WHERE case_id = 568
  AND management_no IN ('PR-2025-00128', 'PR-2025-00128-R3')
  AND reproof_reason_types LIKE '%?%';
