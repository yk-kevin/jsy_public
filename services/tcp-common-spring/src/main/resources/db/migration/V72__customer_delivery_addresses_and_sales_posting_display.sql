CREATE TABLE IF NOT EXISTS platform_customer_delivery_addresses (
  customer_delivery_address_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  address_code VARCHAR(64) NULL,
  address_name_short VARCHAR(120) NULL,
  recipient_company VARCHAR(200) NULL,
  recipient_department VARCHAR(120) NULL,
  recipient_name VARCHAR(120) NULL,
  postal_code VARCHAR(20) NULL,
  address VARCHAR(500) NULL,
  phone VARCHAR(80) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_customer_delivery_addresses_customer (customer_id, is_default, customer_delivery_address_id)
);

INSERT INTO platform_customer_delivery_addresses
  (customer_id, address_code, address_name_short, recipient_company, recipient_department,
   recipient_name, postal_code, address, phone, is_default, status, remark)
SELECT customer_id, delivery_destination_code, delivery_destination_short_name,
       coalesce(delivery_destination_short_name, customer_name), contact_department,
       contact_name, postal_code, address, phone, true, status, '既存顧客マスタから移行'
FROM platform_customers c
WHERE NOT EXISTS (
    SELECT 1
    FROM platform_customer_delivery_addresses a
    WHERE a.customer_id = c.customer_id
  )
  AND (
    delivery_destination_code IS NOT NULL
    OR delivery_destination_short_name IS NOT NULL
    OR address IS NOT NULL
  );

ALTER TABLE delivery_sales_postings
  ADD COLUMN delivery_address_id BIGINT NULL AFTER delivery_name_short;

ALTER TABLE delivery_sales_postings
  ADD COLUMN delivery_address_text VARCHAR(1000) NULL AFTER delivery_address_id;
