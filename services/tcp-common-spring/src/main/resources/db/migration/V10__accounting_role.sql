INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'ACCOUNTING', '経理担当', '経理担当。売上取込と案件完結を担当', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'ACCOUNTING');
