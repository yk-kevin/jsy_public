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
```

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
