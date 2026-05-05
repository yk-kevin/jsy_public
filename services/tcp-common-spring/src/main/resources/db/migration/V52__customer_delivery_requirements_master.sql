CREATE TABLE IF NOT EXISTS customer_delivery_requirements (
  customer_delivery_requirement_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  requirement_type VARCHAR(120) NULL,
  title VARCHAR(200) NOT NULL,
  description VARCHAR(2000) NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'ACTIVE',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customer_delivery_requirement_customer (customer_id, sort_order, customer_delivery_requirement_id)
);
