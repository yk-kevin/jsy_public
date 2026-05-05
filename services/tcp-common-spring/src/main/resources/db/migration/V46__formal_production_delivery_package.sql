CREATE TABLE IF NOT EXISTS production_delivery_packages (
  production_delivery_package_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  source_proof_request_id BIGINT NULL,
  package_status VARCHAR(80) NOT NULL DEFAULT 'DRAFT',
  production_note VARCHAR(1000) NULL,
  delivery_note VARCHAR(1000) NULL,
  active_marker VARCHAR(20) NOT NULL DEFAULT 'CURRENT',
  created_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_delivery_package_case_current (case_id, active_marker),
  INDEX idx_production_delivery_package_case (case_id),
  INDEX idx_production_delivery_package_source_proof (source_proof_request_id)
);

CREATE TABLE IF NOT EXISTS production_product_specifications (
  production_product_specification_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  source_quote_version_id BIGINT NULL,
  source_proof_request_id BIGINT NULL,
  product_type VARCHAR(120) NULL,
  pattern_count INT NULL,
  size_spec VARCHAR(500) NULL,
  material VARCHAR(500) NULL,
  print_method VARCHAR(500) NULL,
  packing_method VARCHAR(500) NULL,
  supplied_materials VARCHAR(1000) NULL,
  manufacturing_notes VARCHAR(1000) NULL,
  final_spec_note VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_product_spec_package (package_id)
);

CREATE TABLE IF NOT EXISTS production_sku_items (
  production_sku_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  source_sample_item_id BIGINT NULL,
  source_feedback_item_id BIGINT NULL,
  source_design_file_id BIGINT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  sku_code VARCHAR(120) NULL,
  jan_code VARCHAR(120) NULL,
  character_name VARCHAR(200) NULL,
  pattern_name VARCHAR(200) NULL,
  product_name VARCHAR(200) NULL,
  mass_production_quantity INT NULL,
  sample_tcp_quantity INT NULL,
  sample_movic_quantity INT NULL,
  sample_licensor_quantity INT NULL,
  extra_quantity INT NULL,
  manufacturing_total_quantity INT NULL,
  manufacturing_total_override_reason VARCHAR(1000) NULL,
  carton_packing_quantity INT NULL,
  carton_label_name VARCHAR(200) NULL,
  is_added_after_proof BOOLEAN NOT NULL DEFAULT FALSE,
  added_reason VARCHAR(1000) NULL,
  excluded_from_production BOOLEAN NOT NULL DEFAULT FALSE,
  excluded_reason VARCHAR(1000) NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_sku_package_source_sample (package_id, source_sample_item_id),
  INDEX idx_production_sku_package (package_id, sort_order, production_sku_item_id)
);

CREATE TABLE IF NOT EXISTS production_routes (
  production_route_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  production_route_type VARCHAR(80) NULL,
  factory_id BIGINT NULL,
  factory_name VARCHAR(200) NULL,
  production_responsibility_type VARCHAR(80) NULL,
  shipment_destination_type VARCHAR(80) NULL,
  quotation_required BOOLEAN NOT NULL DEFAULT FALSE,
  invoice_required BOOLEAN NOT NULL DEFAULT FALSE,
  import_export_fee_required BOOLEAN NOT NULL DEFAULT FALSE,
  material_supply_required BOOLEAN NOT NULL DEFAULT FALSE,
  assembly_required BOOLEAN NOT NULL DEFAULT FALSE,
  production_note VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_route_package (package_id)
);

CREATE TABLE IF NOT EXISTS production_delivery_addresses (
  production_delivery_address_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  address_type VARCHAR(80) NOT NULL,
  recipient_company VARCHAR(200) NULL,
  recipient_department VARCHAR(200) NULL,
  recipient_name VARCHAR(200) NULL,
  postal_code VARCHAR(40) NULL,
  address VARCHAR(1000) NULL,
  phone VARCHAR(80) NULL,
  desired_delivery_date DATE NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_production_delivery_address_package (package_id, address_type)
);

CREATE TABLE IF NOT EXISTS production_delivery_plans (
  production_delivery_plan_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  delivery_type VARCHAR(80) NOT NULL,
  delivery_address_id BIGINT NULL,
  desired_delivery_date DATE NULL,
  planned_ship_date DATE NULL,
  planned_arrival_date DATE NULL,
  inspection_override_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  inspection_type VARCHAR(120) NULL,
  inspection_site VARCHAR(200) NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'PLANNED',
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_production_delivery_plan_package (package_id, production_delivery_plan_id)
);

CREATE TABLE IF NOT EXISTS production_delivery_plan_items (
  production_delivery_plan_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  delivery_plan_id BIGINT NOT NULL,
  sku_item_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  carton_count INT NULL,
  carton_no_from INT NULL,
  carton_no_to INT NULL,
  label_required BOOLEAN NOT NULL DEFAULT TRUE,
  over_quantity_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  over_quantity_reason VARCHAR(1000) NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_production_delivery_plan_item_plan (delivery_plan_id),
  INDEX idx_production_delivery_plan_item_sku (sku_item_id)
);

CREATE TABLE IF NOT EXISTS production_inspection_plans (
  production_inspection_plan_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  inspection_required BOOLEAN NOT NULL DEFAULT FALSE,
  inspection_type VARCHAR(120) NULL,
  inspection_site VARCHAR(200) NULL,
  planned_inspection_date DATE NULL,
  inspection_note VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_production_inspection_plan_package (package_id)
);

CREATE TABLE IF NOT EXISTS production_delivery_documents (
  production_delivery_document_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  document_type VARCHAR(80) NOT NULL,
  delivery_plan_id BIGINT NULL,
  file_id BIGINT NULL,
  generated_at TIMESTAMP NULL,
  generated_by BIGINT NULL,
  version_no INT NOT NULL DEFAULT 1,
  status VARCHAR(80) NOT NULL DEFAULT 'GENERATED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_production_delivery_document_package (package_id, document_type)
);

CREATE TABLE IF NOT EXISTS delivery_receiving_confirmations (
  delivery_receiving_confirmation_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  package_id BIGINT NULL,
  confirmation_type VARCHAR(80) NOT NULL,
  factory_name VARCHAR(200) NULL,
  shipped_date DATE NULL,
  confirmed_date DATE NULL,
  confirmed_quantity INT NULL,
  inspection_result VARCHAR(120) NULL,
  confirmed_by BIGINT NULL,
  remark VARCHAR(1000) NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'CONFIRMED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_delivery_receiving_confirmation_case (case_id)
);

CREATE TABLE IF NOT EXISTS delivery_purchase_order_confirmations (
  purchase_order_confirmation_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  package_id BIGINT NULL,
  purchase_order_file_id BIGINT NULL,
  purchase_order_uploaded BOOLEAN NOT NULL DEFAULT FALSE,
  quantity_matched BOOLEAN NOT NULL DEFAULT FALSE,
  amount_matched BOOLEAN NOT NULL DEFAULT FALSE,
  difference_note VARCHAR(1000) NULL,
  remark VARCHAR(1000) NULL,
  confirmed_by BIGINT NULL,
  confirmed_at TIMESTAMP NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'UNCONFIRMED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_delivery_purchase_order_confirmation_case (case_id)
);

INSERT INTO production_delivery_packages
  (case_id, source_proof_request_id, package_status, production_note, delivery_note)
SELECT c.case_id,
       (
         select r.proof_request_id
         from production_proof_requests r
         where r.case_id = c.case_id and r.status = 'PROOF_APPROVED'
         order by r.round_no desc, r.proof_request_id desc
         limit 1
       ),
       case
         when c.status in ('PRODUCTION_INSTRUCTION_SENT', 'PRODUCTION_IN_PROGRESS', 'PRODUCTION_COMPLETED', 'SHIPPED', 'RECEIVED', 'WAITING_PURCHASE_POSTING', 'WAITING_FINAL_ESTIMATE', 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK', 'CUSTOMER_ORDER_NOT_RECEIVED', 'SALES_DATA_NOT_IMPORTED', 'POSTED', 'COMPLETED') then 'FACTORY_NOTIFIED'
         else 'DRAFT'
       end,
       null,
       null
from core_cases c
where c.status in (
  'WAITING_PLATE_RELEASE',
  'PLATE_RELEASED_BOM_LOCKED',
  'WAITING_PRODUCTION_ORDER',
  'PRODUCTION_INSTRUCTION_SENT',
  'PRODUCTION_IN_PROGRESS',
  'PRODUCTION_COMPLETED',
  'SHIPPED',
  'RECEIVED',
  'WAITING_PURCHASE_POSTING',
  'WAITING_FINAL_ESTIMATE',
  'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK',
  'CUSTOMER_ORDER_NOT_RECEIVED',
  'SALES_DATA_NOT_IMPORTED',
  'POSTED',
  'COMPLETED'
)
and not exists (
  select 1
  from production_delivery_packages p
  where p.case_id = c.case_id and p.active_marker = 'CURRENT'
);

INSERT INTO production_product_specifications
  (package_id, source_proof_request_id, product_type, pattern_count, final_spec_note)
SELECT p.production_delivery_package_id,
       p.source_proof_request_id,
       c.product_category,
       c.style_count,
       pr.final_spec
from production_delivery_packages p
join core_cases c on c.case_id = p.case_id
left join production_plate_releases pr on pr.case_id = p.case_id
where not exists (
  select 1
  from production_product_specifications s
  where s.package_id = p.production_delivery_package_id
);

INSERT INTO production_routes
  (package_id, production_route_type, factory_id, factory_name, shipment_destination_type, production_note)
SELECT p.production_delivery_package_id,
       case
         when pr.production_route in ('OVERSEAS_FACTORY', 'OUTSOURCED_FACTORY', 'IN_HOUSE_FACTORY') then pr.production_route
         else null
       end,
       pr.factory_id,
       f.factory_name,
       null,
       null
from production_delivery_packages p
left join production_plate_releases pr on pr.case_id = p.case_id
left join platform_factories f on f.factory_id = pr.factory_id
where not exists (
  select 1
  from production_routes r
  where r.package_id = p.production_delivery_package_id
);

INSERT INTO production_inspection_plans
  (package_id, inspection_required)
SELECT p.production_delivery_package_id, false
from production_delivery_packages p
where not exists (
  select 1
  from production_inspection_plans i
  where i.package_id = p.production_delivery_package_id
);
