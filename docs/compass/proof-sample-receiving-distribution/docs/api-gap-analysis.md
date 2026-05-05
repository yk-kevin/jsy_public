# API Gap Analysis: Proof Sample Receiving / Distribution

## Scope

本文件对比当前实现与 `spec.md` 的差距。这里只记录差距，不改业务代码。

## Summary

当前实现已经具备样式、生产、发货、营业流水、反馈和 reproof 的基本表与接口，但核心业务约束多数还没有落在后端：

- `movement_type` 枚举与 spec 不一致。
- 可分配余量当前只在前端计算。
- 接收/分发/反馈/生产/发货/下一轮创建缺少统一的后端最新轮次只读校验。
- `REMAKE` 原因、无 REMAKE 不能创建下一轮、重复下一轮拒绝，都还不是后端规则。
- 后端没有稳定业务错误码。

## Gap Matrix

| Spec 要求 | 当前实现 | 差距 | 后续 Slice |
| --- | --- | --- | --- |
| `movement_type` 只允许 `SALES_EFFECTIVE_RECEIVE` / `INTERNAL_DISTRIBUTION` / `SALES_KEEP` / `CUSTOMER_SEND` | DB 无约束；后端任意写入；前端使用 `RECEIVED` / `CUSTOMER_SENT` / `SALES_KEEP` / `INTERNAL_DEPARTMENT` | 枚举不一致，且缺少后端校验 | Slice 2 |
| `quantity <= 0` 后端拒绝 | 后端将 null 写 0，不拒绝 0 或负数 | 缺 `INVALID_QUANTITY` | Slice 3 / 4 |
| `SALES_EFFECTIVE_RECEIVE` 可以超过工厂发给营业数量 | 当前后端没有 shipment 未收数量校验 | 行为符合“不严格仓库模型”，但枚举未统一 | Slice 2 / 4 |
| 工厂直发客户不进入营业可分配余量 | 前端公式不引用工厂直发客户；后端无权威余量计算 | 需要后端明确计算和校验 | Slice 4 |
| 分发/留样/寄客户超过可分配余量被拒绝 | 前端展示余量，但提交不校验；后端不校验 | 缺 `SAMPLE_STOCK_NOT_ENOUGH` | Slice 3 / 4 |
| 历史轮次只读 | 请求书表单后端限制；其他接口主要靠前端 readonly | 后端规则不完整 | Slice 3 / 4 / 9 |
| `REMAKE` 必须填写原因 | 后端不校验；前端也不是严格表单校验 | 缺 `REMAKE_REASON_REQUIRED` | Slice 3 / 4 |
| 没有 `REMAKE` 不能创建下一轮 | 后端不校验；无 REMAKE 也可创建空样式下一轮 | 缺 `NO_REMAKE_SAMPLE_ITEMS` | Slice 3 / 4 |
| 同一轮重复创建下一轮必须拒绝 | 后端不校验；会继续按 `max(round_no)+1` 创建 | 缺 `REPROOF_ALREADY_EXISTS` | Slice 3 / 4 |
| 下一轮只复制 `REMAKE` 样式 | `copyRemakeSampleItems` 只查询 `decision = 'REMAKE'` | 复制范围本身符合，但缺前置校验 | Slice 3 / 4 |
| 后端错误码稳定 | 当前自由文本 `ResponseStatusException` | 缺统一错误码响应 | Slice 4 |
| 最终验证必须运行后端业务规则测试 | 当前未发现专门测试覆盖这些规则 | 缺测试 | Slice 3 / Regression |

## Endpoint Detail

### GET /api/production/v1/proofs/{proofNo}

当前能力：

- 返回打样主信息、handoff、旧 receiving/sorting/feedback、新样式数据、发货、样品流水、修订历史、轮次。

差距：

- 不返回后端计算的 `salesAvailableQuantity`。
- 不返回后端判断的 `editable` / `readonlyReason`。
- 旧 `receiving` / `sorting` / `feedback` 与新样式流水并存，页面解释容易混乱。

### PUT /api/production/v1/proof-sample-items/{sampleItemId}/production-result

当前能力：

- 工厂/管理员保存生产数、废弃数、生产日、备注。
- 按 `sample_item_id` upsert。

差距：

- 不校验当前 proof 状态。
- 不校验当前轮次是否最新。
- 不校验 `producedQuantity` / `discardedQuantity` 非负。
- 不返回 `INVALID_QUANTITY` 或 `PROOF_ROUND_READONLY`。

### POST /api/production/v1/proofs/{proofNo}/sample-shipments

当前能力：

- 工厂/管理员追加发货。
- 检查 sample item 属于 proof。
- 限制 `destinationType` 为 `SALES` 或 `CUSTOMER`。

差距：

- 不校验当前 proof 状态。
- 不校验当前轮次是否最新。
- 不校验 `quantity > 0`。
- 不返回稳定错误码。

### POST /api/production/v1/proofs/{proofNo}/sample-stock-movements

当前能力：

- 营业/管理员追加营业样品流水。
- 检查 sample item 属于 proof。
- 写入 `sourceShipmentId`、`movementType`、`destinationName`、`quantity`、日期、经办人、备注。

差距：

- 不校验 `movementType`。
- 当前默认 `movementType = RECEIVED`，与 spec 不一致。
- 不校验 `quantity > 0`。
- 不计算可分配余量。
- 不阻止超量分发/留样/寄客户。
- 不校验当前轮次最新和状态可写。
- 不返回 spec 定义错误码。

### PUT /api/production/v1/proofs/{proofNo}/sample-feedback

当前能力：

- 营业/管理员按样式 upsert `OK` / `REMAKE`。
- 若存在 REMAKE，将 proof/case 推到 `REPROOF_REQUIRED`。
- 若所有样式 OK，将 proof 推到 `PROOF_APPROVED`，case 推到 `WAITING_PLATE_RELEASE`。

差距：

- 不校验 `REMAKE` 原因必填。
- 不校验当前轮次最新。
- 不校验当前状态可登记反馈。
- 不返回 spec 定义错误码。

### POST /api/production/v1/proofs/{proofNo}/reproof

当前能力：

- 创建下一轮。
- 复制 proof 文件。
- 复制请求书字段。
- 只复制 `REMAKE` 样式和样式文件。
- 将当前轮标记为 `REPROOF_REQUIRED`。

差距：

- 没有 REMAKE 样式仍可创建下一轮。
- 同一轮可重复创建下一轮。
- 不校验当前 proof 状态必须允许创建下一轮。
- 不校验当前轮次最新。
- 不返回 spec 定义错误码。

## Required Reverse Answers

### 当前 GET /proofs/{proofNo} 实际返回哪些字段？

详见 `current-implementation.md` 的 “GET /proofs/{proofNo}” 章节。简要说，当前返回：

- `main`
- `handoff`
- `handoffFiles`
- `receiving`
- `sorting`
- `feedback`
- `sampleItems`
- `sampleShipments`
- `sampleStockMovements`
- `requestFormRevisions`
- `rounds`

### 当前 sample-stock-movements 支持哪些 movement_type？

后端实际支持任意字符串，因为没有枚举校验；为空默认 `RECEIVED`。

前端当前内置：

- `RECEIVED`
- `CUSTOMER_SENT`
- `SALES_KEEP`
- `INTERNAL_DEPARTMENT`

### 当前可分配余量是前端计算还是后端计算？

当前是前端计算。后端没有权威计算，也没有超量拒绝。

### 当前历史轮次是否由后端限制只读？

只有请求书表单保存接口有后端只读限制。接收/分发/反馈/生产/发货/样式需求/下一轮创建没有统一后端只读限制，主要依赖前端 readonly。

### 当前 reproof 是否只复制 REMAKE 样式？

复制样式的 SQL 只选择 `decision = 'REMAKE'`，所以复制范围是 REMAKE 样式。但创建下一轮本身不要求存在 REMAKE。

### 当前 REMAKE 是否强制填写原因？

不是。后端不强制；前端也没有在保存反馈时强制。

### 当前是否阻止重复创建下一轮？

不是。当前后端未阻止同一轮重复创建下一轮。

## Engineering Notes for Next Slices

1. Slice 2 需要先做枚举收敛，不宜在前端继续兼容旧枚举。
2. Slice 3 应先写后端业务规则测试，让当前缺口红灯化。
3. Slice 4 再实现后端规则和错误码。
4. 前端余量可以保留即时展示，但最终可分配余量和拒绝逻辑必须以后端为准。
5. 旧 receiving/sorting/feedback 字段是否继续返回需要另行决策；本 Slice 只记录现状。
