# 核心数据对象草案

## Case 案件

```text
case_id
case_no
customer_id
customer_name
sales_user_id
status
product_name
product_category
expected_quantity
expected_delivery_date
created_at
updated_at
```

## CostCalculation 原価計算書

```text
cost_calc_id
case_id
quote_version_id
spec_draft_id
quantity_tier
sales_unit_price
sales_amount
cost_total
gross_profit
gross_margin_rate
status
is_final
created_by
created_at
```

## CostItem 成本明细

```text
cost_item_id
cost_calc_id
item_category
part_name
material_name
size_text
print_color
process_name
processor_name
delivery_date
order_quantity
unit_price
amount
remark
check_status
sort_order
```

## Spec 仕様書

```text
spec_id
case_id
management_no
customer_name
product_name
quantity
mass_production_date
manufacturer
version
lock_status
created_by
created_at
```

## Variant 款式/SKU

```text
variant_id
spec_id
variant_code
variant_name
product_name
jan_code
sample_qty
mass_production_qty
manufacturing_total_qty
```

## ProofRequest 校正依頼

```text
proof_request_id
case_id
spec_id
quote_version_id
management_no
request_date
request_user_id
product_name
planned_delivery_date
planned_quantity
pattern_count
direct_ship_flag
pattern_output_flag
status
remark
round_no
previous_proof_id
parent_proof_no
reproof_reason_types
reproof_comment
```

再校正时会新建下一轮 `ProofRequest`，而不是只改当前状态。新轮次通过 `round_no` 表示第几回校正，通过 `previous_proof_id` / `parent_proof_no` 追溯上一轮；上一轮反馈原因记录在 `reproof_reason_types` 和 `reproof_comment`。

## DeliveryPlan 納品计划

```text
delivery_id
case_id
spec_id
delivery_type
delivery_name
postal_code
address
recipient
tel
desired_delivery_date
quantity
status
```

## PlatformRole 角色

```text
role_code
role_name
description
effective_role_code
created_at
```

第一阶段角色定义保留业务角色名，但 `effective_role_code` 全部落到 `ADMIN`，等主流程稳定后再拆真实权限。

## PlatformUser 用户

```text
user_id
user_no
login_id
display_name
role_code
email
department
status
password_hash
created_at
updated_at
```

`platform_users` 是登录、用户新增、Excel 批量新增的结构化数据源。当前 `password_hash` 暂为 demo 密码字段，生产化前需要改为安全哈希。

## BusinessFile 业务文件关联

```text
id
biz_type
biz_id
case_id
file_type
file_name
file_url
file_size
mime_type
storage_provider
storage_key
uploaded_by
uploaded_at
remark
```

`business_files` 用于把上传文件统一关联到校正依頼、顧客発注書、売上取込 Excel 等业务对象。文件本体优先落 MinIO；本地存储不可用时仍保留文件元数据和业务归属。

PDF 出力文件也走 `business_files`：

```text
概算見積書 PDF:
  biz_type = estimate_quote
  file_type = quote_pdf

最終見積 PDF:
  biz_type = final_quote
  file_type = final_quote_pdf
```

## SalesExportHistory 売上 Excel 出力履歴

```text
export_history_id
case_id
customer_order_id
sales_import_id
file_name
file_url
export_type
export_status
amount
tax_amount
total_amount
exported_by
exported_at
aladdin_import_status
aladdin_voucher_no
remark
```

`sales_export_history` 用于保存売上データ取込 Excel 的出力履歴，页面刷新后可以重新读取。

## Customer Master

客户主数据不再把联系人、地址、销售财务字段都堆在 `platform_customers` 上。新结构如下：

```text
platform_customers:
  customer_id
  customer_code
  customer_name
  customer_short_name
  status
  remark

platform_customer_contacts:
  contact_id
  customer_id
  contact_name
  department
  position_name
  email
  phone
  is_default_contact
  status

platform_customer_addresses:
  customer_address_id
  customer_id
  address_code
  address_name
  postal_code
  address
  is_default_delivery
  status

platform_customer_billing_settings:
  customer_id
  payment_terms
  payment_type
  status
```

业务模块默认读取 `is_default_contact = true` 的联系人和 `is_default_delivery = true` 的收货地址；未显式配置默认时取最早有效记录。

## SalesImport Master Mapping

売上データ取込 Excel 的字段不再由前端常量拼接，来源如下：

```text
platform_customers:
  customer_code
  customer_short_name

platform_customer_addresses:
  address_code
  address_name

platform_customer_billing_settings:
  payment_type

platform_products:
  product_code
  item_name1
  item_name2
  default_packing_type
  qty_per_case

platform_system_configs:
  default_warehouse_code
  default_transaction_type_code
```

`GET /api/sales-imports/{caseId}/preview` 负责把主数据、最终见积、客户发注书和出荷履历映射成 Excel 明细，并返回生成前检查结果。
