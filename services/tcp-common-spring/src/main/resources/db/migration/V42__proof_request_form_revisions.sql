CREATE TABLE IF NOT EXISTS production_proof_request_form_revisions (
  revision_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  template_id BIGINT NOT NULL,
  before_fields_json LONGTEXT NULL,
  after_fields_json LONGTEXT NOT NULL,
  edited_by BIGINT NULL,
  editor_name VARCHAR(160) NULL,
  editor_role VARCHAR(80) NULL,
  edited_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  remark VARCHAR(1000) NULL,
  INDEX idx_proof_request_form_revisions_proof (proof_request_id, revision_id)
);
