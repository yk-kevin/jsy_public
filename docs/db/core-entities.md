# 核心数据对象草案

## Case 案件

```text
case_id
case_no
customer_id
customer_name
product_id
spec_template_id
sales_user_id
status
product_name
product_category
expected_quantity
style_count
expected_delivery_date
created_at
updated_at
```

`style_count` 是新規案件必填的 `柄数`，第一轮校正依頼创建或读取空明细时会按该值初始化 `production_proof_sample_items`，默认生成 `柄1...柄N`。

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

## QuoteCostGridWorkbook 支給資材来源

`quote_cost_grid_workbook_columns` / `quote_cost_grid_template_columns` 的 `cost_quantity` sheet 新增非敏感 boolean 列：

```text
column_key = suppliedMaterialFlag
column_ref = AS
label = 支給資材
value_type = boolean
source_field = suppliedMaterialFlag
```

每个非 summary 明细行对应一个 `quote_cost_grid_workbook_cells` cell，默认 `raw_value = false`。只有该值显式为 true 的 quote grid 行才进入正式下版・生産連絡和仕様書支給資材。

## ProductionPackageQuoteSuppliedMaterial 正式支給資材备注

```text
production_package_quote_supplied_material_id
package_id
source_grid_workbook_id
source_grid_sheet_name
source_row_key
remark
created_at
updated_at
```

该表只保存正式资料包层面的 `備考`。品目、材料/规格、数量、発注先 / 加工方、見積備考从当前 quote version 的勾选 grid 行派生，不在下版页重复维护。旧 `production_proof_supplied_materials` 继续用于校正工厂页面，不再作为正式生产资料包来源。

## ProductionDeliveryPackage 下版・生産連絡资料包

V9 起资料包新增独立 `ラベルタイトル`：

```text
production_delivery_packages.label_title
```

该字段只服务下版后的ラベル输出，不反写 `core_cases.product_name`。未设置时输出可使用既有商品名作为显示 fallback。

V11 起资料包记录来源 `仕様テンプレート`：

```text
production_delivery_packages.spec_template_id
production_product_specifications.spec_template_id
```

进入下版・生産連絡资料包时，系统只把模板值写入空白的仕様、梱包、ラベル、納品書和生产注意事项字段；已有人为填写的字段不被自动覆盖。

`production_sku_items.excluded_from_production = true` 作为 `柄別内訳` 行删除标记使用。删除时不物理删除 SKU 行，以防 `source_sample_item_id` 在资料包聚合时被校正结果再次自动补齐；API 明细只返回未删除行，并同步清理该 SKU 关联的納品计划明细和 `production_sku_item` 文件记录。

## PlatformSpecTemplate 仕様テンプレート

V11 新增 `platform_spec_templates`，用于按客户+商品精确匹配的规格预填。

`cost_grid_template_version_id` 只决定首次创建原価計算 workbook 时使用的模板版本；案件数量候选仍以案件创建 / 编辑时录入的数量为准，模板不覆盖本次案件数量。

```text
spec_template_id
template_code
template_name
customer_id
product_id
cost_grid_template_version_id
size_spec
material
print_method
packing_method
supplied_materials
manufacturing_notes
final_spec_note
label_title
production_note
delivery_note
delivery_address_text
delivery_note_type
custom_carton_label_required
packing_instruction
type_detail_text
status
sort_order
```

自动匹配只接受 `customer_id + product_id` 精确命中。无精确模板时不做隐式 fallback，营业可在案件创建或编辑时手动选择。

## PlatformLabelTemplate ラベルテンプレート

V28 新增平台ラベルテンプレート主数据，用于下版・生産連絡的ラベル输出行定义。模板不写入生产状态，只决定前端输入、预览、印刷和 HTML 下载版式。

```text
platform_label_templates
label_template_id
template_code
template_name
label_purpose
status
sort_order
remark

platform_label_template_fields
label_template_field_id
label_template_id
field_key
field_label
default_value
sort_order
status
```

`label_purpose` 使用 `COMMON` / `SAMPLE` / `MASS`。初始迁移种出 `STANDARD_4`、`STANDARD_5`、`STANDARD_6`，分别对应既有 4/5/6 行ラベル模板。

## ProductionSkuItem 柄別下版资料

V9 起柄別明细新增：

```text
production_sku_items.price_label_code
```

`price_label_code` 用于ラベル第三行的 `価格タグコード`，也会被価格タグシール输出沿用。V28 起，下版后的生产资料不复用校正 / 制版来源文件，也不按每个柄拆上传；一套资料归属到资料包：

```text
biz_type = production_delivery_package
biz_id = production_delivery_packages.production_delivery_package_id
file_type = plate_release_artwork
```

`manufacturing_total_quantity` 默认只统计各柄的 `mass_production_quantity`。校正样品的自社部門配布数量和顧客送付数量可在新版案件中参考展示，但不进入量産数量合计。

## ProductionPlateReleasePrintItem 非本体印刷品

`production_plate_release_print_items` 保存 BOX、価格タグシール以及 OTHER 非本体印刷品的客户下版确认和邮件 / FAX 下单状态：

```text
production_plate_release_print_item_id
package_id
item_type
item_name
customer_confirmation_status
order_method
order_status
ordered_date
remark
sort_order
created_at
updated_at
```

送信控え继续统一走 `business_files`：

```text
biz_type = production_plate_release_print_item
biz_id = production_plate_release_print_items.production_plate_release_print_item_id
file_type = order_transmission_evidence
```

资料包输出按目标控制价格可见性：`IN_HOUSE_FACTORY` 可包含制造单价 / 金额，`THIRD_PARTY` 不返回也不渲染制造单价 / 金额。

## V10 納品書、ラベル、分納

客户别納品先主数据继续使用 `platform_customer_addresses`。V10 起该表补充一地址一联系人字段：

- `recipient_department`
- `recipient_name`
- `phone`

正式生产资料包的分納继续使用现有 `production_delivery_addresses`、`production_delivery_plans`、`production_delivery_plan_items`。V10 起 `production_delivery_addresses.customer_address_id` 记录来源客户納品先主数据。

V10 正式用途值：

- `CUSTOMER_SAMPLE`: 客サンプル
- `LICENSOR_SAMPLE`: 版元サンプル
- `MASS_PRODUCTION`: 量産納品

`production_delivery_document_confirmations.document_kind` 使用同一组用途值记录客サンプル納品書、版元サンプル納品書和量産納品書确认。V10 不自动拆分 `delivery_sales_posting_lines`；売上計上行拆分留给后续 delivery_finance 版本。

V19 起下版・生産連絡不再把 `顧客注文書番号` 当作核心字段维护。客户注文書文件统一落在：

```text
business_files.biz_type = production_delivery_package
business_files.biz_id = production_delivery_packages.production_delivery_package_id
business_files.file_type = customer_order
```

V19 的工厂动作不新增案件主状态枚举；`production_delivery_packages.package_status` 与 `core_cases.status` 继续使用既有状态值：

- `PRODUCTION_IN_PROGRESS`: 工場生産。
- `SHIPPED`: 自社工厂発送済み。
- `LOST_OR_CANCELLED`: 工厂取消或案件取消。

每次状态推进必须写入 `core_case_status_history`，`related_document_type = production_delivery_package`，`related_document_id = production_delivery_packages.production_delivery_package_id`。

自社工厂発送済み时，系统按 `production_delivery_addresses` 生成/推进 `production_delivery_document_confirmations`；他社/外包工厂不生成系统納品書，只能上传普通业务附件。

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

校正阶段的明细对象使用 `production_proof_sample_items` 保存，业务名称统一为 `柄`。第一轮校正依頼由案件 `style_count` 自动生成 `柄1...柄N`；若首轮单头已存在但明细为空，读取详情时也会按该值补齐。营业可在校正依頼页面继续维护名称、颜色候选和数量。`production_proof_sample_item_colors` 保存每个柄的颜色候选、样品数量和最终採用色；工厂的校正サンプル送付记录 `production_proof_sample_shipments` 以 `sample_item_id + color_candidate_id` 为业务单位，并冗余保存 `color_name` 作为当时送付记录显示值；营业反馈 `production_proof_sample_feedback_items.decision` 只使用 `OK` / `NG`。再校正只复制非 OK 柄作为新轮次普通可编辑当前柄，并通过 `source_sample_item_id` 保留谱系；上一轮设计通过轮次页面查看，不再复制为锁定参考柄。`status = SAMPLE_NOT_REQUIRED` 的柄表示本轮无需提交校正サンプル。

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
