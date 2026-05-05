CREATE TABLE IF NOT EXISTS production_proof_sample_items (
  sample_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  source_sample_item_id BIGINT NULL,
  item_name VARCHAR(200) NOT NULL,
  customer_requirement VARCHAR(1000) NULL,
  customer_file_id BIGINT NULL,
  planned_quantity INT NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'PLANNED',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_proof_sample_items_proof (proof_request_id, sort_order, sample_item_id),
  INDEX idx_proof_sample_items_case (case_id, sample_item_id)
);

CREATE TABLE IF NOT EXISTS production_proof_sample_production_results (
  production_result_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sample_item_id BIGINT NOT NULL,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  produced_quantity INT NOT NULL DEFAULT 0,
  discarded_quantity INT NOT NULL DEFAULT 0,
  remark VARCHAR(1000) NULL,
  produced_at DATE NULL,
  updated_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_proof_sample_production_item (sample_item_id),
  INDEX idx_proof_sample_production_proof (proof_request_id)
);

CREATE TABLE IF NOT EXISTS production_proof_sample_shipments (
  shipment_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  sample_item_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  destination_type VARCHAR(40) NOT NULL,
  recipient_name VARCHAR(200) NOT NULL,
  quantity INT NOT NULL,
  shipped_date DATE NULL,
  tracking_no VARCHAR(160) NULL,
  delivery_company VARCHAR(160) NULL,
  remark VARCHAR(1000) NULL,
  created_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_proof_sample_shipments_proof (proof_request_id, shipment_id),
  INDEX idx_proof_sample_shipments_item (sample_item_id, shipment_id)
);

CREATE TABLE IF NOT EXISTS production_proof_sample_stock_movements (
  movement_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  sample_item_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  source_shipment_id BIGINT NULL,
  movement_type VARCHAR(60) NOT NULL,
  destination_name VARCHAR(200) NOT NULL,
  quantity INT NOT NULL,
  moved_date DATE NULL,
  operator_name VARCHAR(160) NULL,
  remark VARCHAR(1000) NULL,
  created_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_proof_sample_stock_proof (proof_request_id, movement_id),
  INDEX idx_proof_sample_stock_item (sample_item_id, movement_id)
);

CREATE TABLE IF NOT EXISTS production_proof_sample_feedback_items (
  feedback_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  sample_item_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  decision VARCHAR(40) NOT NULL,
  reason VARCHAR(500) NULL,
  comment VARCHAR(1000) NULL,
  registered_by BIGINT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_proof_sample_feedback_item (sample_item_id),
  INDEX idx_proof_sample_feedback_proof (proof_request_id)
);

INSERT INTO production_proof_sample_items
  (proof_request_id, case_id, item_name, customer_requirement, planned_quantity, status, sort_order)
SELECT r.proof_request_id,
       r.case_id,
       coalesce(nullif(r.product_name, ''), concat('サンプル ', r.proof_request_id)),
       r.remark,
       null,
       'PLANNED',
       10
from production_proof_requests r
where not exists (
  select 1
  from production_proof_sample_items i
  where i.proof_request_id = r.proof_request_id
);
