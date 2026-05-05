ALTER TABLE platform_customers ADD COLUMN customer_code VARCHAR(64) NULL AFTER customer_id;

UPDATE platform_customers
SET customer_code = COALESCE(NULLIF(customer_no, ''), CONCAT('CUST-', customer_id))
WHERE customer_code IS NULL OR customer_code = '';

UPDATE platform_customers
SET customer_short_name = customer_name
WHERE customer_short_name IS NULL OR customer_short_name = '';

ALTER TABLE platform_customers MODIFY customer_code VARCHAR(64) NOT NULL;
CREATE UNIQUE INDEX uk_platform_customers_customer_code ON platform_customers (customer_code);

ALTER TABLE platform_customer_contacts
  ADD COLUMN is_default_contact BOOLEAN NOT NULL DEFAULT FALSE AFTER phone;

UPDATE platform_customer_contacts
SET is_default_contact = FALSE;

CREATE TEMPORARY TABLE tmp_default_customer_contacts AS
SELECT customer_id, MIN(contact_id) AS default_contact_id
FROM platform_customer_contacts
WHERE status = 'ACTIVE'
GROUP BY customer_id;

UPDATE platform_customer_contacts
SET is_default_contact = TRUE
WHERE contact_id IN (
  SELECT default_contact_id
  FROM tmp_default_customer_contacts
);

DROP TABLE tmp_default_customer_contacts;

CREATE TABLE IF NOT EXISTS platform_customer_billing_settings (
  customer_id BIGINT PRIMARY KEY,
  payment_terms VARCHAR(200) NULL,
  payment_type VARCHAR(40) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_customer_billing_settings_status (status)
);

INSERT INTO platform_customer_billing_settings
  (customer_id, payment_terms, payment_type, status)
SELECT customer_id, payment_terms, payment_type, status
FROM platform_customers
WHERE NOT EXISTS (
  SELECT 1
  FROM platform_customer_billing_settings b
  WHERE b.customer_id = platform_customers.customer_id
);

CREATE TABLE IF NOT EXISTS platform_customer_addresses (
  customer_address_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  address_code VARCHAR(64) NULL,
  address_name VARCHAR(120) NULL,
  postal_code VARCHAR(20) NULL,
  address VARCHAR(500) NOT NULL,
  is_default_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_customer_addresses_customer (customer_id, is_default_delivery, customer_address_id)
);

INSERT INTO platform_customer_addresses
  (customer_id, address_code, address_name, postal_code, address, is_default_delivery, status, remark)
SELECT da.customer_id,
       COALESCE(NULLIF(da.address_code, ''), CONCAT(c.customer_code, '-D001')),
       COALESCE(NULLIF(da.address_name_short, ''), NULLIF(c.customer_short_name, ''), c.customer_name),
       da.postal_code,
       da.address,
       da.is_default,
       da.status,
       da.remark
FROM platform_customer_delivery_addresses da
JOIN platform_customers c ON c.customer_id = da.customer_id
WHERE da.address IS NOT NULL
  AND da.address <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM platform_customer_addresses a
    WHERE a.customer_id = da.customer_id
  );

INSERT INTO platform_customer_addresses
  (customer_id, address_code, address_name, postal_code, address, is_default_delivery, status, remark)
SELECT c.customer_id,
       CONCAT(c.customer_code, '-D001'),
       COALESCE(NULLIF(c.customer_short_name, ''), c.customer_name),
       c.postal_code,
       c.address,
       TRUE,
       c.status,
       '既存顧客マスタから移行'
FROM platform_customers c
WHERE c.address IS NOT NULL
  AND c.address <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM platform_customer_addresses a
    WHERE a.customer_id = c.customer_id
  );

UPDATE platform_customer_addresses SET is_default_delivery = FALSE;

CREATE TEMPORARY TABLE tmp_default_customer_addresses AS
SELECT customer_id, MIN(customer_address_id) AS default_address_id
FROM platform_customer_addresses
WHERE status = 'ACTIVE'
GROUP BY customer_id;

UPDATE platform_customer_addresses
SET is_default_delivery = TRUE
WHERE customer_address_id IN (
  SELECT default_address_id
  FROM tmp_default_customer_addresses
);

DROP TABLE tmp_default_customer_addresses;

CREATE TABLE IF NOT EXISTS platform_customer_address_files (
  address_file_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_address_id BIGINT NOT NULL,
  file_id BIGINT NULL,
  file_type VARCHAR(80) NULL,
  title VARCHAR(200) NULL,
  description VARCHAR(1000) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_customer_address_files_address (customer_address_id, sort_order, address_file_id)
);

DROP TABLE platform_customer_delivery_addresses;

ALTER TABLE platform_customers DROP COLUMN customer_no;
ALTER TABLE platform_customers DROP COLUMN contact_name;
ALTER TABLE platform_customers DROP COLUMN contact_department;
ALTER TABLE platform_customers DROP COLUMN postal_code;
ALTER TABLE platform_customers DROP COLUMN email;
ALTER TABLE platform_customers DROP COLUMN phone;
ALTER TABLE platform_customers DROP COLUMN address;
ALTER TABLE platform_customers DROP COLUMN payment_terms;
ALTER TABLE platform_customers DROP COLUMN sales_owner;
ALTER TABLE platform_customers DROP COLUMN sales_customer_code;
ALTER TABLE platform_customers DROP COLUMN delivery_destination_code;
ALTER TABLE platform_customers DROP COLUMN delivery_destination_short_name;
ALTER TABLE platform_customers DROP COLUMN payment_type;
ALTER TABLE platform_customers DROP COLUMN sales_person_code;
