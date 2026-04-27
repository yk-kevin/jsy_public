ALTER TABLE platform_customers ADD COLUMN sales_customer_code VARCHAR(64) NULL;
ALTER TABLE platform_customers ADD COLUMN customer_short_name VARCHAR(120) NULL;
ALTER TABLE platform_customers ADD COLUMN delivery_destination_code VARCHAR(64) NULL;
ALTER TABLE platform_customers ADD COLUMN delivery_destination_short_name VARCHAR(120) NULL;
ALTER TABLE platform_customers ADD COLUMN payment_type VARCHAR(40) NULL;
ALTER TABLE platform_customers ADD COLUMN sales_person_code VARCHAR(64) NULL;

ALTER TABLE platform_products ADD COLUMN item_name1 VARCHAR(200) NULL;
ALTER TABLE platform_products ADD COLUMN item_name2 VARCHAR(200) NULL;
ALTER TABLE platform_products ADD COLUMN default_packing_type VARCHAR(40) NULL;
ALTER TABLE platform_products ADD COLUMN qty_per_case INT NULL;

CREATE TABLE IF NOT EXISTS platform_system_configs (
  config_key VARCHAR(120) PRIMARY KEY,
  config_value VARCHAR(500) NOT NULL,
  description VARCHAR(500) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

UPDATE platform_customers
SET sales_customer_code = 'C-10234',
    customer_short_name = '山田商事',
    delivery_destination_code = 'D-20411',
    delivery_destination_short_name = '山田商事 本社',
    payment_type = '掛け',
    sales_person_code = 'S001'
WHERE customer_no = 'C001';

UPDATE platform_customers
SET sales_customer_code = 'C-10235',
    customer_short_name = '鈴木製作所',
    delivery_destination_code = 'D-20412',
    delivery_destination_short_name = '鈴木製作所 本社',
    payment_type = '掛け',
    sales_person_code = 'S002'
WHERE customer_no = 'C002';

UPDATE platform_products
SET product_code = 'PRD-A4-0001',
    item_name1 = product_name,
    item_name2 = '4色フルカラー',
    default_packing_type = '1',
    qty_per_case = 100
WHERE product_code = 'P001';

UPDATE platform_products
SET product_code = 'PRD-BOOK-0001',
    item_name1 = product_name,
    item_name2 = '中綴じ本文',
    default_packing_type = '1',
    qty_per_case = 50
WHERE product_code = 'P002';

INSERT INTO platform_system_configs (config_key, config_value, description)
SELECT 'default_warehouse_code', 'WH-TOKYO', '売上データ取込のデフォルト出庫倉庫コード'
WHERE NOT EXISTS (SELECT 1 FROM platform_system_configs WHERE config_key = 'default_warehouse_code');

INSERT INTO platform_system_configs (config_key, config_value, description)
SELECT 'default_transaction_type_code', '01', '売上データ取込のデフォルト取引区分コード'
WHERE NOT EXISTS (SELECT 1 FROM platform_system_configs WHERE config_key = 'default_transaction_type_code');
