CREATE TABLE IF NOT EXISTS platform_roles (
  role_code VARCHAR(64) PRIMARY KEY,
  role_name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  effective_role_code VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE platform_users ADD COLUMN login_id VARCHAR(120) NULL;
ALTER TABLE platform_users ADD COLUMN email VARCHAR(200) NULL;
ALTER TABLE platform_users ADD COLUMN department VARCHAR(120) NULL;
ALTER TABLE platform_users ADD COLUMN status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE platform_users ADD COLUMN password_hash VARCHAR(200) NULL;
ALTER TABLE platform_users ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE platform_users
SET login_id = user_no
WHERE login_id IS NULL;

UPDATE platform_users
SET password_hash = 'admin'
WHERE password_hash IS NULL;

ALTER TABLE platform_users
  MODIFY COLUMN login_id VARCHAR(120) NOT NULL;

ALTER TABLE platform_users
  ADD CONSTRAINT uk_platform_users_login_id UNIQUE (login_id);

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'ADMIN', '管理者', '第1段階では全機能を利用可能', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'ADMIN');

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'SALES', '営業', '営業担当。第1段階では管理者権限で運用', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'SALES');

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'SALES_MANAGER', '営業責任者', '営業責任者。第1段階では管理者権限で運用', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'SALES_MANAGER');

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'PREPRESS', '制版担当', '制版担当。第1段階では管理者権限で運用', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'PREPRESS');

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'FACTORY', '工場担当', '工場担当。第1段階では管理者権限で運用', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'FACTORY');

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'WAREHOUSE', '倉庫担当', '倉庫担当。第1段階では管理者権限で運用', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'WAREHOUSE');

INSERT INTO platform_roles (role_code, role_name, description, effective_role_code)
SELECT 'FINANCE', '財務担当', '財務担当。第1段階では管理者権限で運用', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role_code = 'FINANCE');

INSERT INTO platform_users
  (user_no, login_id, display_name, role_code, email, department, status, password_hash)
SELECT 'U0001', 'admin', '管理者', 'ADMIN', 'admin@tcp.local', 'システム管理', 'ACTIVE', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM platform_users WHERE login_id = 'admin');
