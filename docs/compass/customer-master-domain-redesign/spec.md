# Customer Master Domain Redesign Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 用户确认客户主数据要重新设计，并同意新增 `platform_customer_billing_settings` 后要求开始改代码。

End Condition: 客户主数据以客户表、联系人表、地址表、地址附件、账务设置为唯一结构化来源；新建客户必须具备至少一个联系人和至少一个地址；报价、生产、销售/财务等模块不再读取客户表上的旧冗余字段。

## Owner Prompt Log

- 2026-05-05: 用户指出客户主数据详情页冗余严重，不是简单整理 UI，而是客户表要重新设计。
- 2026-05-05: 用户定义客户基础字段：客户名称、内部客户 ID、用户可编辑且全局唯一的客户自定义 ID；去掉 `customer_no`，`sales_customer_code` 使用同一个客户自定义 ID；`customer_short_name` 创建时默认取客户名称且可编辑。
- 2026-05-05: 用户定义客户地址进入客户地址子表；一个客户可有多个地址，创建时至少一个地址；地址可有多个附件描述地址；地址可标记默认收货地址。
- 2026-05-05: 用户定义客户联系人进入联系人表；一个客户可有多个联系人，创建时至少一个联系人；可指定默认联系人。
- 2026-05-05: 用户明确地址表不要存联系人冗余数据，手机号、邮箱等来自联系人表。
- 2026-05-05: 用户确认新增 `platform_customer_billing_settings`，用于承载报价/销售财务需要的账务字段。
- 2026-05-05: 用户指出客户详情联系人 Tab 下方常驻新增表单很奇怪，要求改成通过“添加联系人”按钮再进入新增联系人。
- 2026-05-05: 用户要求收货地址 Tab 也采用同样交互，改成通过“添加收货地址”按钮再进入新增地址。
- 2026-05-05: 用户指出“交货注意”作为独立 Tab 有问题；每个收货地址下的附件已经能满足地址说明、地图、图片等需求，因此客户详情不再保留独立“交货注意”入口。

## Business Goal

客户主数据要从“客户表承载所有信息”的扁平结构，调整为可交付的主数据域模型：

```text
platform_customers
  -> platform_customer_contacts
  -> platform_customer_addresses
     -> platform_customer_address_files
  -> platform_customer_billing_settings
```

客户表只保存客户身份与展示名称。联系人、地址、地址附件、账务设置分别成为独立结构化对象，供其他业务模块通过默认联系人、默认收货地址和账务设置读取。

## Scope In

- `platform_customers` 保留并重塑为客户基础表：
  - `customer_id`
  - `customer_code`: 用户可编辑的全局唯一客户自定义 ID，创建时可自动生成。
  - `customer_name`
  - `customer_short_name`
  - `status`
  - `remark`
- 新增或调整客户联系人：
  - `platform_customer_contacts.is_default_contact`
  - 联系人字段保存姓名、部门、职位、邮箱、手机号、备注、状态。
- 新增客户地址：
  - `platform_customer_addresses`
  - 字段保存地址编码、地址简称/名称、邮编、地址文本、默认收货标记、备注、状态。
  - 不保存收件人、电话、邮箱等联系人字段。
- 新增客户地址附件：
  - `platform_customer_address_files`
  - 用于把地址说明图片、地图、补充说明文件关联到客户地址。
- 新增客户账务设置：
  - `platform_customer_billing_settings`
  - 保存 `payment_terms`、`payment_type` 等报价和销售计上需要的客户账务字段。
- 平台 API 与前端客户列表/详情/新建页使用新模型。
- 案件创建、报价默认值/PDF、生产纳品地址初始化、销售计上预览/生成改为读取默认联系人、默认收货地址、账务设置。

## Scope Out

- 不新增客户门户。
- 不做旧字段兼容双读。
- 不要求把所有历史案件快照重算为新客户数据。
- 不保留独立“交货注意”页面入口；交货说明材料归属到具体收货地址附件。

## Domain Rules

1. 客户创建必须提交 `customerName`、至少一个联系人、至少一个地址。
2. `customerCode` 为空时由系统生成；用户修改时必须校验全局唯一。
3. `customerShortName` 为空时默认使用 `customerName`。
4. 每个客户可有多个联系人；业务默认读取 `isDefaultContact = true` 的联系人；没有显式默认时取该客户最早有效联系人。
5. 每个客户可有多个地址；业务默认读取 `isDefaultDelivery = true` 的地址；没有显式默认时取该客户最早有效地址。
6. 地址对象不保存联系人冗余字段。
7. 报价条款读取 `platform_customer_billing_settings.payment_terms`。
8. 销售/财务支払区分读取 `platform_customer_billing_settings.payment_type`。
9. 销售得意先コード读取 `platform_customers.customer_code`。

## Page Skeleton

- 客户列表：
  - 展示客户自定义 ID、客户名称、简称、状态。
  - 编辑动作进入详情页。
- 客户详情：
  - 基本信息：客户自定义 ID、客户名称、简称、状态、备注。
  - 联系人：列表、默认联系人标记，通过“添加联系人”按钮打开录入弹窗。
  - 收货地址：列表、默认收货地址标记、地址附件，通过“添加收货地址”按钮打开录入弹窗。
  - 账务设置：支払区分、支払条件。
- 新建客户：
  - 同一页面一次提交基础信息、至少一个联系人、至少一个收货地址、账务设置。

## Affected Modules

- platform: 客户主数据表结构、API、客户详情/新建 UI。
- core/admin frontend: 新建案件时从客户默认联系人和默认地址带出初始值。
- quote: 概算报价书默认内容、报价 PDF、最终报价 PDF。
- production: 纳品地址初始化。
- delivery_finance: 売上データ取込 preview 与销售计上草稿。

## Open Questions

- 地址附件最终是否复用统一 `business_files` 展示组件还是单独维护专用 UI。本轮先建立专用关联表并在客户详情提供基础上传入口。

## Acceptance Criteria

- 新建客户时没有联系人或没有地址会被拒绝。
- 新建客户可自动生成客户自定义 ID，手工修改重复 ID 会被拒绝。
- 客户详情不再展示旧的客户表冗余字段。
- 报价、生产、销售/财务模块编译通过，并且不再直接读取 `platform_customers.customer_no`、`sales_customer_code`、`payment_terms`、`payment_type`、`address`、`phone`、`email`、`contact_name`、`contact_department`。
- 数据库迁移可在已有数据上创建新结构并完成必要回填。
