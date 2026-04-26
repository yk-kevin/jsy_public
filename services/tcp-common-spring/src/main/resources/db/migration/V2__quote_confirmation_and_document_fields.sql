ALTER TABLE quote_documents ADD COLUMN product_name VARCHAR(200) NULL;
ALTER TABLE quote_documents ADD COLUMN spec_summary VARCHAR(1000) NULL;
ALTER TABLE quote_documents ADD COLUMN quantity INT NULL;
ALTER TABLE quote_documents ADD COLUMN unit_price DECIMAL(12, 2) NULL;
ALTER TABLE quote_documents ADD COLUMN remark VARCHAR(1000) NULL;

CREATE TABLE IF NOT EXISTS quote_confirmations (
  confirmation_token VARCHAR(128) PRIMARY KEY,
  quote_document_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  decision VARCHAR(80) NOT NULL,
  comment VARCHAR(1000) NULL,
  responded_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
