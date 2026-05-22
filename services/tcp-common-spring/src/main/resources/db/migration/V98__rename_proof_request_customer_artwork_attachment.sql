UPDATE production_proof_request_template_fields
SET field_label = '顧客原稿添付'
WHERE field_key = 'sampleDesign';

UPDATE production_proof_request_values
SET field_label = '顧客原稿添付'
WHERE field_key = 'sampleDesign';
