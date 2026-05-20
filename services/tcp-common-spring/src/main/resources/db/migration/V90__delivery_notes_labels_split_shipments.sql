ALTER TABLE platform_customer_addresses
  ADD COLUMN recipient_department VARCHAR(200) NULL AFTER address_name;

ALTER TABLE platform_customer_addresses
  ADD COLUMN recipient_name VARCHAR(200) NULL AFTER recipient_department;

ALTER TABLE platform_customer_addresses
  ADD COLUMN phone VARCHAR(80) NULL AFTER address;

UPDATE platform_customer_addresses a
SET a.recipient_department = COALESCE(
      NULLIF(a.recipient_department, ''),
      (
        SELECT c.department
        FROM platform_customer_contacts c
        WHERE c.customer_id = a.customer_id
          AND c.status = 'ACTIVE'
        ORDER BY c.is_default_contact DESC, c.contact_id
        LIMIT 1
      )
    ),
    a.recipient_name = COALESCE(
      NULLIF(a.recipient_name, ''),
      (
        SELECT c.contact_name
        FROM platform_customer_contacts c
        WHERE c.customer_id = a.customer_id
          AND c.status = 'ACTIVE'
        ORDER BY c.is_default_contact DESC, c.contact_id
        LIMIT 1
      )
    ),
    a.phone = COALESCE(
      NULLIF(a.phone, ''),
      (
        SELECT c.phone
        FROM platform_customer_contacts c
        WHERE c.customer_id = a.customer_id
          AND c.status = 'ACTIVE'
        ORDER BY c.is_default_contact DESC, c.contact_id
        LIMIT 1
      )
    )
WHERE EXISTS (
  SELECT 1
  FROM platform_customer_contacts c
  WHERE c.customer_id = a.customer_id
    AND c.status = 'ACTIVE'
);

ALTER TABLE production_delivery_addresses
  ADD COLUMN customer_address_id BIGINT NULL AFTER package_id;

CREATE INDEX idx_production_delivery_address_customer_address
  ON production_delivery_addresses (customer_address_id);

UPDATE production_delivery_addresses pda
SET pda.customer_address_id = (
  SELECT a.customer_address_id
  FROM production_delivery_packages p
  JOIN core_cases c
    ON c.case_id = p.case_id
  JOIN platform_customer_addresses a
    ON a.customer_id = c.customer_id
   AND a.status = 'ACTIVE'
  WHERE p.production_delivery_package_id = pda.package_id
    AND (
      (pda.address IS NOT NULL AND pda.address <> '' AND pda.address = a.address)
      OR (pda.recipient_company IS NOT NULL AND pda.recipient_company <> '' AND pda.recipient_company = a.address_name)
    )
  ORDER BY a.customer_address_id
  LIMIT 1
)
WHERE pda.customer_address_id IS NULL
  AND EXISTS (
    SELECT 1
    FROM production_delivery_packages p
    JOIN core_cases c
      ON c.case_id = p.case_id
    JOIN platform_customer_addresses a
      ON a.customer_id = c.customer_id
     AND a.status = 'ACTIVE'
    WHERE p.production_delivery_package_id = pda.package_id
      AND (
        (pda.address IS NOT NULL AND pda.address <> '' AND pda.address = a.address)
        OR (pda.recipient_company IS NOT NULL AND pda.recipient_company <> '' AND pda.recipient_company = a.address_name)
      )
  );
