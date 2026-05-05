UPDATE platform_customer_delivery_addresses a
SET address_code = (
  SELECT COALESCE(NULLIF(c.delivery_destination_code, ''), CONCAT(c.customer_no, '-D001'), CONCAT('CUST-', c.customer_id, '-D001'))
  FROM platform_customers c
  WHERE c.customer_id = a.customer_id
)
WHERE address_code IS NULL OR address_code = '';

UPDATE platform_customer_delivery_addresses a
SET address_name_short = (
  SELECT COALESCE(NULLIF(c.delivery_destination_short_name, ''), NULLIF(c.customer_short_name, ''), c.customer_name)
  FROM platform_customers c
  WHERE c.customer_id = a.customer_id
)
WHERE address_name_short IS NULL OR address_name_short = '';

UPDATE delivery_sales_postings p
SET customer_code = (
  SELECT COALESCE(NULLIF(cust.sales_customer_code, ''), cust.customer_no)
  FROM core_cases c
  JOIN platform_customers cust ON cust.customer_id = c.customer_id
  WHERE c.case_id = p.case_id
)
WHERE (customer_code IS NULL OR customer_code = '')
  AND posting_status IN ('DRAFT', 'PAYMENT_CONFIRMED');

UPDATE delivery_sales_postings p
SET customer_name_short = (
  SELECT COALESCE(NULLIF(cust.customer_short_name, ''), cust.customer_name, c.customer_name)
  FROM core_cases c
  LEFT JOIN platform_customers cust ON cust.customer_id = c.customer_id
  WHERE c.case_id = p.case_id
)
WHERE (customer_name_short IS NULL OR customer_name_short = '')
  AND posting_status IN ('DRAFT', 'PAYMENT_CONFIRMED');

UPDATE delivery_sales_postings p
SET delivery_code = (
  SELECT COALESCE(
    (SELECT da.address_code
     FROM platform_customer_delivery_addresses da
     WHERE da.customer_id = cust.customer_id
       AND da.status = 'ACTIVE'
     ORDER BY da.is_default DESC, da.customer_delivery_address_id
     LIMIT 1),
    NULLIF(cust.delivery_destination_code, ''),
    CONCAT(cust.customer_no, '-D001'),
    CONCAT('CUST-', cust.customer_id, '-D001')
  )
  FROM core_cases c
  JOIN platform_customers cust ON cust.customer_id = c.customer_id
  WHERE c.case_id = p.case_id
)
WHERE (delivery_code IS NULL OR delivery_code = '')
  AND posting_status IN ('DRAFT', 'PAYMENT_CONFIRMED');

UPDATE delivery_sales_postings p
SET delivery_name_short = (
  SELECT COALESCE(
    (SELECT da.address_name_short
     FROM platform_customer_delivery_addresses da
     WHERE da.customer_id = cust.customer_id
       AND da.status = 'ACTIVE'
     ORDER BY da.is_default DESC, da.customer_delivery_address_id
     LIMIT 1),
    NULLIF(cust.delivery_destination_short_name, ''),
    NULLIF(cust.customer_short_name, ''),
    cust.customer_name,
    c.customer_name
  )
  FROM core_cases c
  LEFT JOIN platform_customers cust ON cust.customer_id = c.customer_id
  WHERE c.case_id = p.case_id
)
WHERE (delivery_name_short IS NULL OR delivery_name_short = '')
  AND posting_status IN ('DRAFT', 'PAYMENT_CONFIRMED');
