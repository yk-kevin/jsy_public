# API 契约初始化

一期 API 采用 REST + OpenAPI。每个后端服务必须暴露：

```text
/actuator/health
/v3/api-docs
/swagger-ui
```

## 服务前缀

```text
/api/core/v1
/api/quote/v1
/api/production/v1
/api/delivery-finance/v1
/api/platform/v1
```

## 初始业务闭环

```text
core:
  POST /cases
  GET /cases
  GET /cases/{caseId}
  POST /cases/{caseId}/transitions

quote:
  POST /instructions
  POST /cost-calculations
  POST /quote-documents
  GET /quote-documents/{quoteDocumentId}
  POST /quote-documents/{quoteDocumentId}/pdf
  POST /final-quotes/{caseId}/pdf
  GET /customer-confirmations/{token}
  POST /customer-confirmations/{token}/responses

production:
  POST /proofs/{proofNo}/reproof
  GET /production-delivery-packages/by-case/{caseId}
  GET /production-delivery-packages/{packageId}/outputs?target={target}
  PUT /production-delivery-packages/{packageId}
  DELETE /production-delivery-packages/{packageId}/sku-items/{skuItemId}
  PUT /production-delivery-packages/{packageId}/plate-release-print-items
  PUT /production-delivery-packages/{packageId}/supplied-materials

platform:
  POST /auth/login
  GET /auth/me
  GET /roles
  GET /users
  POST /users
  POST /users/batch
  POST /api/files/upload
  GET /api/files?bizType={bizType}&bizId={bizId}
  GET /api/files/{fileId}/download
  DELETE /api/files/{fileId}

delivery_finance:
  POST /api/sales-imports/{caseId}/exports
  GET /api/sales-imports/{caseId}/exports
  GET /api/sales-imports/{caseId}/preview
```

`POST /api/core/v1/cases` 创建新規案件时，`styleCount` 是必填字段，表示本案件的 `柄数`，必须为 `1` 以上整数。后续报价反馈选择样品并创建第一轮校正依頼时，系统按该值自动生成 `production_proof_sample_items` 的 `柄1...柄N`；既存首轮校正依頼若单头已带案件 `styleCount` 但明细为空，读取详情时也会补齐。

## 校正サンプル送付

`POST /api/production/v1/proofs/{proofNo}/sample-shipments/batch`

工厂登记校正サンプル発送时，送付单位固定为 `柄 + 色候補`。请求的 `items` 每行必须包含：

- `sampleItemId`: 校正柄 ID。
- `colorCandidateId`: 该柄下的颜色候选 ID。
- `quantity`: 本次送付数量。

返回的 `sampleShipments` 每条记录返回 `sampleItemId`、`itemName`、`colorCandidateId`、`colorName`、送付先、受取方、数量和物流字段。前端不得再用一个“柄ごと数量”复制到所有颜色；多颜色柄必须按颜色候选分别登记。

## 再校正

`POST /api/production/v1/proofs/{proofNo}/reproof`

客户柄反馈存在 `NG` 时，后端创建新的 `production_proof_requests` 轮次，并返回新的 `proofNo` / `roundNo`。下一轮只复制非 OK 柄。请求包含：

- `reasonTypes`: 色 / 材質 / 印刷 / 工艺 / サイズ / その他
- `comment`
- `copyFiles`: 是否复制上一轮 `business_files`，默认 true
- `desiredDueDate`
- `sampleCount`
- `colorCount`

## V8 支給資材来源

`cost_quantity` grid 的列定义支持 `sourceField = suppliedMaterialFlag`，值类型为 boolean。原価計算页面只在当前可编辑 quote round 保存该 checkbox；历史 quote round 返回 `readonly = true`，前端必须只读展示。

`ProductionSuppliedMaterial` 是正式下版・生産連絡和仕様書共用的 quote-derived DTO，只包含：

- `sourceGridWorkbookId`
- `sourceGridSheetName`
- `sourceRowKey`
- `caseId`
- `materialName`
- `materialSpec`
- `quantity`
- `orderTarget`
- `quoteNote`
- `sortOrder`
- `remark`

正式生产资料包不得在该 DTO 中暴露 `unitCost`、`amount`、原価、利润、proof round、校正消費数量、予定期間或量産追加数量。`PUT /production-delivery-packages/{packageId}/supplied-materials` 只保存 package-level `remark`，来源键为 `packageId + sourceGridWorkbookId + sourceGridSheetName + sourceRowKey`。

## V9 下版・生産連絡资料与价格可见性

`ProductionDeliveryPackage` 新增 `labelTitle`。该字段只作为下版阶段的 `ラベルタイトル` 使用，保存时不得同步修改 `core_cases.product_name`；未设置时前端可 fallback 为既有 `productName`。

`ProductionSkuItem` 新增：

- `priceLabelCode`: 柄別的 `価格タグコード`。
- `plateReleaseFiles`: 下版后的生产资料。V28 起资料按资料包共用，文件归属为 `business_files.biz_type = production_delivery_package`、`biz_id = production_delivery_packages.production_delivery_package_id`、`file_type = plate_release_artwork`；返回到各 `ProductionSkuItem` 只是为了资料包输出时沿用既有 DTO 结构。

`manufacturingTotalQuantity` 默认等于 `massProductionQuantity`。校正阶段的自社部門配布数量和顧客送付数量只作为新版参考展示，不进入正式量産数量合计。

`DELETE /api/production/v1/production-delivery-packages/{packageId}/sku-items/{skuItemId}`

删除 `柄別内訳` 的可编辑行。由于 `production_sku_items` 会从校正结果自动补齐，接口使用 `excluded_from_production = true` 作为删除标记并从后续 API 明细中隐藏该行，同时删除该 SKU 关联的 `production_delivery_plan_items` 和 `business_files.biz_type = production_sku_item` 文件记录。再版锁定行不通过前端提供删除入口。

`PUT /api/production/v1/production-delivery-packages/{packageId}/plate-release-print-items`

保存非本体印刷品确认与邮件 / FAX 下单记录。当前支持：

- `itemType`: `BOX` / `PRICE_LABEL_STICKER` / `OTHER`
- `customerConfirmationStatus`
- `orderMethod`: `MAIL` / `FAX`
- `orderStatus`
- `orderedDate`
- `remark`

送信控え继续走 `business_files`，归属为 `biz_type = production_plate_release_print_item`。送信控え可上传，但不是完成状态的强制前置。

`GET /api/production/v1/production-delivery-packages/{packageId}/outputs?target=IN_HOUSE_FACTORY|THIRD_PARTY`

返回资料包输出预览 / 下载数据。`IN_HOUSE_FACTORY` 允许返回 `manufacturingUnitPrice` 和 `manufacturingAmount`；`THIRD_PARTY` 必须不返回制造单价和金额字段，前端也不得渲染对应列。

## V10 納品書、ラベル、分納

`CustomerAddress` 作为客户别納品先主数据，新增并返回：

- `recipientDepartment`
- `recipientName`
- `phone`

每条客户納品先仍表示一个收件组合；同一地址存在多个联系人时，以多条 `CustomerAddress` 记录表达。

`ProductionDeliveryAddress` 新增：

- `customerAddressId`: 来源客户納品先主数据 ID，可为空。

`addressType` / `deliveryType` 在 V10 正式使用以下用途值：

- `CUSTOMER_SAMPLE`: 客サンプル
- `LICENSOR_SAMPLE`: 版元サンプル
- `MASS_PRODUCTION`: 量産納品

`POST /api/production/v1/production-delivery-packages/{packageId}/delivery-document-confirmations`

`documentKind` 使用同一组三种用途值：`CUSTOMER_SAMPLE` / `LICENSOR_SAMPLE` / `MASS_PRODUCTION`。三种納品書共用同一版式，通过用途和納品先区分，不单独创建平行模板。

ラベル在前端共用一套出力结构，通过 `labelPurpose = SAMPLE | MASS` 区分サンプル分ラベル和量産納品分ラベル。量産納品分ラベル继续使用 V9 的 `labelTitle`、柄名 / 商品名和 `priceLabelCode`。

## V19 下版・生産・発送

`PUT /api/production/v1/production-delivery-packages/{packageId}` 不再接受或保存 `customerOrderNo`。客户注文書通过业务文件保存：

- `biz_type = production_delivery_package`
- `biz_id = production_delivery_packages.production_delivery_package_id`
- `file_type = customer_order`

`POST /api/production/v1/production-delivery-packages/{packageId}/status`

请求体：

- `status`: `PRODUCTION_IN_PROGRESS` / `SHIPPED` / `LOST_OR_CANCELLED`
- `reason`: 可选；未传时后端按动作记录默认理由。

规则：

- `PRODUCTION_IN_PROGRESS` 表示工場生産开始。
- `SHIPPED` 表示自社工厂発送済み；后端只允许 `production_routes.production_route_type = IN_HOUSE_FACTORY` 的资料包执行，且写入 `core_case_status_history`。
- `LOST_OR_CANCELLED` 表示工厂取消；允许管理员或工厂角色执行。
- 状态推进同时更新 `production_delivery_packages.package_status` 和 `core_cases.status`。

若既存资料包缺少 `production_route_type`，但 `production_routes.factory_id` 指向 `platform_factories.factory_type` 为 `自社` / `自社工場` / `IN_HOUSE_FACTORY` 的工厂，后端返回和校验时按 `IN_HOUSE_FACTORY` 处理，避免自社工厂历史数据无法执行 `発送済み`。

納品書确认仍使用 V10 的 `delivery-document-confirmations`，但 V19 起自社工厂発送済み按納品住所生成/推进納品書；他社/外包工厂不走系统納品書流程。

V28 起ラベル输出使用 `platform` 的 `ラベルテンプレート` 主数据。前端按选中模板的 `fieldKey / fieldLabel` 行定义生成输入、预览、印刷和 HTML 下载；初始迁移种出 4/5/6 行テンプレート。模板选择只影响输出版式，不新增后端生产状态。

## V28 ラベルテンプレートマスタ

`GET /api/platform/v1/masters/label-templates?labelPurpose=SAMPLE|MASS`

返回 ACTIVE/ARCHIVED ラベルテンプレート。指定 `labelPurpose` 时返回共通模板和对应用途模板。每个模板包含：

- `templateCode`
- `templateName`
- `labelPurpose`: `COMMON` / `SAMPLE` / `MASS`
- `status`
- `sortOrder`
- `fields`: 行定义列表

`fields` 每行包含：

- `fieldKey`: ラベル draft 字段 key。既有 key 包括 `title`、`productName`、`janCode`、`cartonCount`、`managementNo`、`deliveryDate`；自定义 key 作为空白可编辑行处理。
- `fieldLabel`: 输出到ラベル左侧的行标题。
- `defaultValue`
- `sortOrder`
- `status`

`POST /api/platform/v1/masters/label-templates`

新建模板并替换保存全部行定义。至少需要 1 行。

`PATCH /api/platform/v1/masters/label-templates/{labelTemplateId}`

更新模板；传入 `fields` 时整体替换行定义。

`DELETE /api/platform/v1/masters/label-templates/{labelTemplateId}`

停止模板，将 `status` 更新为 `ARCHIVED`。

## PDF 出力

`POST /api/quote/v1/quote-documents/{quoteDocumentId}/pdf`

- 生成 `御見積書（概算）` PDF。
- `business_files.biz_type = estimate_quote`
- `business_files.file_type = quote_pdf`
- 顧客向け PDF には内部原価、利益率、材料費、加工費などの内部成本项を含めない。

`POST /api/quote/v1/final-quotes/{caseId}/pdf`

- 生成 `最終御見積書` PDF。
- `business_files.biz_type = final_quote`
- `business_files.file_type = final_quote_pdf`

## 売上データ取込 preview

`GET /api/sales-imports/{caseId}/preview?salesDate=YYYY-MM-DD`

后端从客户主数据、商品主数据、系统配置、最终见积、发注书、生产出荷履历生成売上 Excel 明细预览。返回：

- `headers`: Excel 列顺序。
- `checks`: 生成前检查项。
- `missingFields`: 未满足检查项。
- `detail`: 按 `headers` 顺序组织的売上データ明細。
- `amountValid`: 金额是否满足 `売上数量 × 売上単価`。

OpenAPI JSON 是前端 API client 的来源。前端不得手写重复 DTO。

## 平台登录与用户管理

第一阶段先打通真实保存链路，不做细粒度权限拦截：

- `POST /api/platform/v1/auth/login` 使用 `loginId` + `password` 返回临时 token 和当前用户。
- `GET /api/platform/v1/auth/me` 返回当前登录用户；前端暂用 `x-login-id` 标识会话用户。
- `GET /api/platform/v1/roles` 返回角色定义。`ADMIN`、`SALES`、`SALES_MANAGER`、`PREPRESS`、`FACTORY`、`WAREHOUSE`、`FINANCE` 的 `effectiveRoleCode` 第一阶段均为 `ADMIN`。
- `GET /api/platform/v1/users` 从数据库读取用户列表。
- `POST /api/platform/v1/users` 新增单个用户。
- `POST /api/platform/v1/users/batch` 支持 Excel 解析后的批量用户新增，前端负责解析 `.xlsx/.xls/.csv` 并提交结构化 JSON。

注意：当前密码字段只用于 demo 链路打通，后续进入生产化前必须替换为安全哈希和正式会话/JWT。
