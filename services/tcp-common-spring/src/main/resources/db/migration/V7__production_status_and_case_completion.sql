CREATE TABLE IF NOT EXISTS production_status_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  production_instruction_id BIGINT NOT NULL,
  from_status VARCHAR(80) NULL,
  to_status VARCHAR(80) NOT NULL,
  action VARCHAR(120) NOT NULL,
  operator BIGINT NULL,
  operated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  remark VARCHAR(1000) NULL
);

CREATE INDEX idx_production_status_history_instruction ON production_status_history (production_instruction_id, id);
CREATE INDEX idx_production_status_history_case ON production_status_history (case_id, id);
