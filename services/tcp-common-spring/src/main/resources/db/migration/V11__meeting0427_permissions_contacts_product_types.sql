ALTER TABLE platform_users ADD COLUMN sales_group VARCHAR(40) NULL;
ALTER TABLE platform_users ADD COLUMN manager_user_id BIGINT NULL;

UPDATE platform_users
SET sales_group = 'OEM'
WHERE role_code IN ('SALES', 'SALES_MANAGER', 'PREPRESS')
  AND sales_group IS NULL;

UPDATE platform_users
SET status = 'INACTIVE'
WHERE role_code IN ('WAREHOUSE', 'ACCOUNTING', 'FINANCE');

DELETE FROM platform_roles
WHERE role_code IN ('WAREHOUSE', 'ACCOUNTING', 'FINANCE');

ALTER TABLE platform_customers ADD COLUMN postal_code VARCHAR(20) NULL;
ALTER TABLE platform_customers ADD COLUMN contact_department VARCHAR(120) NULL;

CREATE TABLE IF NOT EXISTS platform_customer_contacts (
  contact_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  contact_name VARCHAR(120) NOT NULL,
  department VARCHAR(120) NULL,
  position_name VARCHAR(120) NULL,
  email VARCHAR(200) NULL,
  phone VARCHAR(80) NULL,
  remark VARCHAR(500) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_customer_contacts_customer (customer_id, contact_id)
);

INSERT INTO platform_customer_contacts
  (customer_id, contact_name, department, email, phone, status)
SELECT customer_id, contact_name, contact_department, email, phone, status
FROM platform_customers
WHERE contact_name IS NOT NULL
  AND contact_name <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM platform_customer_contacts c
    WHERE c.customer_id = platform_customers.customer_id
      AND c.contact_name = platform_customers.contact_name
  );

ALTER TABLE platform_factories ADD COLUMN postal_code VARCHAR(20) NULL;

CREATE TABLE IF NOT EXISTS platform_product_types (
  product_type_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_type_name VARCHAR(120) NOT NULL UNIQUE,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO platform_product_types (product_type_name, status)
SELECT DISTINCT product_category, 'ACTIVE'
FROM platform_products
WHERE product_category IS NOT NULL
  AND product_category <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM platform_product_types t
    WHERE t.product_type_name = platform_products.product_category
  );

ALTER TABLE core_cases ADD COLUMN customer_contact_id BIGINT NULL;
ALTER TABLE core_cases ADD COLUMN expected_delivery_start_date DATE NULL;
ALTER TABLE core_cases ADD COLUMN expected_delivery_end_date DATE NULL;
ALTER TABLE core_cases ADD COLUMN sales_group VARCHAR(40) NULL;

UPDATE core_cases
SET expected_delivery_start_date = expected_delivery_date,
    expected_delivery_end_date = expected_delivery_date
WHERE expected_delivery_date IS NOT NULL
  AND expected_delivery_start_date IS NULL
  AND expected_delivery_end_date IS NULL;

UPDATE core_cases
SET sales_group = 'OEM'
WHERE sales_group IS NULL;

ALTER TABLE production_proof_requests ADD COLUMN assignee_user_id BIGINT NULL;

UPDATE production_proof_requests
SET assignee_user_id = (
  SELECT u.user_id
  FROM platform_users u
  WHERE u.display_name = production_proof_requests.assignee_name
  ORDER BY u.user_id
  LIMIT 1
)
WHERE assignee_user_id IS NULL
  AND assignee_name IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM platform_users u
    WHERE u.display_name = production_proof_requests.assignee_name
  );
