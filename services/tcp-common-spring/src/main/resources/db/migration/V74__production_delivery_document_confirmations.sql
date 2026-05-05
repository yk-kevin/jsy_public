CREATE TABLE IF NOT EXISTS production_delivery_document_confirmations (
  delivery_document_confirmation_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  document_key VARCHAR(240) NOT NULL,
  document_kind VARCHAR(40) NOT NULL,
  delivery_address_id BIGINT NULL,
  document_title VARCHAR(200) NULL,
  delivery_date DATE NULL,
  confirmed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  confirmed_by BIGINT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'CONFIRMED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_delivery_doc_confirm_key (package_id, document_key),
  INDEX idx_production_delivery_doc_confirm_kind (package_id, document_kind, confirmed_at),
  INDEX idx_production_delivery_doc_confirm_address (delivery_address_id)
);
