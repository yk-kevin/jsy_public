# Current Implementation: Proof Sample Receiving / Distribution

## Scope

本文件是 Slice 1 的当前实现反向梳理，只描述现有代码行为，不提出或实现业务代码变更。

主要读取范围：

- `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
- `packages/api-client/src/index.ts`
- `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
- `apps/tcp-erp-admin/src/pages/proofs/ProofFactoryPage.tsx`
- `apps/tcp-erp-admin/src/pages/proofs/ProofReceivingPage.tsx`
- `services/tcp-common-spring/src/main/resources/db/migration/V41__proof_sample_item_workflow.sql`
- `scripts/check-quote-proof-flow.sh`

## GET /proofs/{proofNo}

当前后端入口：

- `GET /api/production/v1/proofs/{proofNo}`
- Controller: `ProductionWorkflowController.proof(...)`

当前返回 `ProofDetailDto`，实际字段结构如下。

### main

来自 `production_proof_requests` + `core_cases`：

- `proofRequestId`
- `proofNo`
- `caseId`
- `caseNo`
- `customerName`
- `productName`
- `requestDate`
- `plannedDeliveryDate`
- `plannedQuantity`
- `colorSettingNotes`
- `shippingAddressNotes`
- `remark`
- `status`
- `assigneeName`
- `roundNo`
- `parentProofNo`
- `reproofReasonTypes`
- `reproofComment`

### handoff

来自 `production_proof_handoffs`：

- `proofHandoffId`
- `prepressStatus`
- `factoryShareStatus`
- `sharedAt`
- `assigneeName`

### handoffFiles

来自旧交接文件结构：

- `id`
- `fileRole`
- `fileName`
- `ownerName`
- `status`

### receiving

来自旧接收结构 `production_proof_receivings`：

- `proofReceivingId`
- `receivedDate`
- `receiverName`
- `receivedQuantity`
- `appearanceResult`
- `trackingNo`
- `deliveryCompany`
- `shippedDate`
- `arrivedDate`
- `status`
- `remark`

这组字段仍是旧“整轮接收”模型，不是本 spec 定义的“营业收到有效样品数量”流水模型。

### sorting

来自旧分拣结构：

- `sortingId`
- `destinationName`
- `quantity`
- `deliveryMethod`
- `status`

### feedback

来自旧整轮反馈结构：

- `sampleFeedbackId`
- `decision`
- `reasons`
- `comment`
- `registeredAt`

### sampleItems

来自 `production_proof_sample_items`，每个样式返回：

- `sampleItemId`
- `proofRequestId`
- `caseId`
- `sourceSampleItemId`
- `itemName`
- `customerRequirement`
- `customerFileId`
- `plannedQuantity`
- `status`
- `sortOrder`
- `files`
- `productionResult`
- `feedback`

其中 `files` 来自 `business_files`：

- `id`
- `fileType`
- `fileName`
- `fileUrl`
- `remark`
- `uploadedAt`

其中 `productionResult` 来自 `production_proof_sample_production_results`：

- `productionResultId`
- `sampleItemId`
- `producedQuantity`
- `discardedQuantity`
- `remark`
- `producedAt`
- `updatedAt`

其中 `feedback` 来自 `production_proof_sample_feedback_items`：

- `feedbackItemId`
- `sampleItemId`
- `decision`
- `reason`
- `comment`
- `registeredAt`

### sampleShipments

来自 `production_proof_sample_shipments`：

- `shipmentId`
- `proofRequestId`
- `sampleItemId`
- `itemName`
- `destinationType`
- `recipientName`
- `quantity`
- `shippedDate`
- `trackingNo`
- `deliveryCompany`
- `remark`
- `createdAt`

当前 `destinationType` 后端只允许：

- `SALES`
- `CUSTOMER`

### sampleStockMovements

来自 `production_proof_sample_stock_movements`：

- `movementId`
- `proofRequestId`
- `sampleItemId`
- `itemName`
- `sourceShipmentId`
- `movementType`
- `destinationName`
- `quantity`
- `movedDate`
- `operatorName`
- `remark`
- `createdAt`

### requestFormRevisions

来自 `production_proof_request_form_revisions`：

- `revisionId`
- `proofRequestId`
- `templateId`
- `beforeFieldsJson`
- `afterFieldsJson`
- `editedBy`
- `editorName`
- `editorRole`
- `editedAt`
- `remark`

### rounds

来自同案件下 `production_proof_requests`：

- `proofRequestId`
- `proofNo`
- `roundNo`
- `status`
- `parentProofNo`
- `reproofReasonTypes`
- `reproofComment`

## sample-stock-movements 当前支持的 movement_type

当前数据库 `movement_type` 是 `VARCHAR(60)`，没有 check constraint。

当前后端 `POST /proofs/{proofNo}/sample-stock-movements` 对 `movementType` 不做枚举校验：

- 入参为空时默认写入 `RECEIVED`
- 入参不为空时原样写入数据库

当前前端 `ProofReceivingPage` 显示/提交的 movement type：

- `RECEIVED`：营业收货
- `CUSTOMER_SENT`：寄给客户
- `SALES_KEEP`：营业留样
- `INTERNAL_DEPARTMENT`：内部部门留样

与当前 spec 的权威枚举不一致：

- spec 要求 `SALES_EFFECTIVE_RECEIVE`
- spec 要求 `INTERNAL_DISTRIBUTION`
- spec 要求 `SALES_KEEP`
- spec 要求 `CUSTOMER_SEND`

## 当前可分配余量计算

当前可分配余量只在前端计算。

`ProofReceivingPage.salesAvailableQuantity(...)` 使用：

```text
RECEIVED
- CUSTOMER_SENT
- INTERNAL_DEPARTMENT
- SALES_KEEP
```

当前后端没有计算并返回可分配余量，也没有在 `POST /sample-stock-movements` 中阻止超发。

## 当前历史轮次只读限制

当前存在两种不同层级的限制：

- 打样请求书表单 `PUT /proofs/{proofNo}/request-form` 有后端只读限制：`requireProofRequestFormEditable(...)` 会拒绝历史轮次、关闭状态和非授权状态。
- 样式需求、生产结果、工厂发货、营业样品流水、样式反馈、创建下一轮这些接口没有统一调用后端轮次只读校验。

当前前端页面有只读判断：

- `ProofDetailPage`：历史轮次、`REPROOF_REQUIRED`、`PROOF_APPROVED`、`COMPLETED`、`已完结` 视为只读。
- `ProofFactoryPage`：历史轮次、`REPROOF_REQUIRED`、`PROOF_APPROVED`、`COMPLETED` 视为只读；还要求 `factoryShareStatus = 工場共有済み`。
- `ProofReceivingPage`：历史轮次、`PROOF_APPROVED`、`COMPLETED`、`已完结` 视为只读。

重要缺口：

- `ProofReceivingPage` 当前没有把 `REPROOF_REQUIRED` 视为只读。
- 后端没有对接收/分发/反馈/生产/发货接口统一拒绝历史轮次写入。

## 当前 reproof 行为

当前 `POST /proofs/{proofNo}/reproof` 会：

1. 根据当前 proof 的案件取 `max(round_no) + 1` 作为下一轮。
2. 新建 `production_proof_requests`，状态为 `PROOF_REQUEST_CREATED`。
3. 新建 handoff。
4. 默认复制 proof 级文件。
5. 复制请求书字段。
6. 调用 `copyRemakeSampleItems(...)` 复制上一轮 `decision = 'REMAKE'` 的样式及样式文件。
7. 将当前 proof 状态更新为 `REPROOF_REQUIRED`。
8. 将案件状态更新为 `PROOF_REQUEST_CREATED`。

当前 `copyRemakeSampleItems(...)` 的确只复制 `REMAKE` 样式。

但当前 `createReproof(...)` 没有校验：

- 当前轮是否已有 `REMAKE` 样式。
- 当前轮是否已经创建过下一轮。
- 当前 proof 状态是否必须为 `REPROOF_REQUIRED`。
- 当前轮是否为最新轮次。

因此当前接口可能在没有 `REMAKE` 样式时创建一个没有样式的新轮次，也可能从同一轮重复创建后续轮次。

## 当前 REMAKE 原因校验

当前 `PUT /proofs/{proofNo}/sample-feedback` 不强制 `REMAKE` 填写 `reason`。

当前前端在“创建下一轮”按钮里会收集有 reason 的 remake 项；如果没有 reason，会显示“重做样式がありません”。但这不是后端校验，也不能阻止直接调用接口保存无原因 `REMAKE`。

## 当前重复创建下一轮限制

当前没有发现后端限制同一轮重复创建下一轮。

`createReproof(...)` 每次按案件 `max(round_no) + 1` 生成新轮次。若对同一个旧轮次重复调用，仍可能创建新的更高轮次，并把 `parentProofNo` 指向同一个旧轮次。

## 当前 quantity 校验

当前前端表单使用 `InputNumber min={1}` 或 `min={0}`：

- 工厂生产数/废弃数：前端允许 0。
- 工厂发货数量：前端最小 1。
- 营业样品流水数量：前端最小 1。

当前后端：

- 生产结果：`null` 默认 0，不拒绝负数。
- 工厂发货：`null` 默认 0，不拒绝 0 或负数。
- 营业样品流水：`null` 默认 0，不拒绝 0 或负数。

## 当前错误响应

当前后端主要使用 `ResponseStatusException` 和自由文本 message，例如：

- `Sample item does not belong to proof`
- `destinationType must be CUSTOMER or SALES`
- `This proof round is readonly`

没有发现稳定业务错误码：

- `INVALID_QUANTITY`
- `SAMPLE_STOCK_NOT_ENOUGH`
- `PROOF_ROUND_READONLY`
- `REMAKE_REASON_REQUIRED`
- `NO_REMAKE_SAMPLE_ITEMS`
- `REPROOF_ALREADY_EXISTS`
- `INVALID_PROOF_STATUS`

## 当前回归脚本

`scripts/check-quote-proof-flow.sh` 已检查：

- 报价/打样阶段案件是否缺 quote version。
- sample feedback 存在但 proof request 缺失。
- proof request 是否存在非枚举状态。
- case status 是否匹配 latest proof round。
- 工厂阶段是否缺 factory share 记录。
- 工厂发给营业但缺 sample stock movement 时给 warning。
- REMAKE feedback 存在但下一轮没有复制 remake items 时给 error。
- 主数据下拉疑似乱码。

当前脚本没有检查：

- 旧 movement type 是否存在。
- 营业可分配余量是否为负。
- `REMAKE` 是否缺 reason。
- 同一轮是否重复创建多个下一轮。
- 历史轮次是否被写入。
