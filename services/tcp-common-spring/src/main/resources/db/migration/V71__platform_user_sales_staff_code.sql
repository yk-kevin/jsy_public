ALTER TABLE platform_users ADD COLUMN sales_staff_code VARCHAR(64) NULL;

UPDATE platform_users
SET sales_staff_code = user_no
WHERE sales_staff_code IS NULL
  AND role_code IN ('SALES', 'SALES_MANAGER', 'ADMIN');
