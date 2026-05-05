# API Contract: Proof Sample Receiving / Distribution

## Scope

本文件是 Long Task Execution Mode 下的最小接口契约，供 Slice 2/3/4/5 前后端实现使用。业务边界仍以 `spec.md` 为准。

## Stock Movement Types

`production_proof_sample_stock_movements.movement_type` 与前端 `movementType` 只允许：

| movementType | 含义 | 余量影响 |
| --- | --- | --- |
| `SALES_EFFECTIVE_RECEIVE` | 营业收到有效样品数量 | 增加营业可分配余量 |
| `INTERNAL_DISTRIBUTION` | 内部分发 | 减少营业可分配余量 |
| `SALES_KEEP` | 营业留样 | 减少营业可分配余量 |
| `CUSTOMER_SEND` | 营业寄送客户 | 减少营业可分配余量 |

不再使用：

- `RECEIVED`
- `INTERNAL_DEPARTMENT`
- `CUSTOMER_SHIP`
- `CUSTOMER_SENT`

## Available Quantity

后端权威公式：

```text
available =
  sum(SALES_EFFECTIVE_RECEIVE)
  - sum(INTERNAL_DISTRIBUTION)
  - sum(SALES_KEEP)
  - sum(CUSTOMER_SEND)
```

工厂直发客户 `sampleShipments.destinationType = CUSTOMER` 不进入营业有效样品数量，也不参与营业可分配余量。

## Error Response

后端业务规则错误返回稳定 JSON：

```json
{
  "code": "INVALID_QUANTITY",
  "message": "Quantity must be positive",
  "details": [],
  "path": "/api/production/v1/proofs/PR-001/sample-stock-movements",
  "timestamp": "2026-05-02T00:00:00Z"
}
```

错误码：

| code | HTTP | 含义 |
| --- | --- | --- |
| `INVALID_QUANTITY` | 400 | 数量缺失、非整数或 `quantity <= 0` |
| `SAMPLE_STOCK_NOT_ENOUGH` | 409 | 分发/留样/寄客户超过后端计算的可分配余量 |
| `PROOF_ROUND_READONLY` | 403 | 历史轮次、已关闭轮次或非最新轮次不可写 |
| `REMAKE_REASON_REQUIRED` | 400 | `REMAKE` 未填写原因 |
| `NO_REMAKE_SAMPLE_ITEMS` | 409 | 没有 `REMAKE` 样式时创建下一轮 |
| `REPROOF_ALREADY_EXISTS` | 409 | 同一轮已创建下一轮 |
| `INVALID_PROOF_STATUS` | 409 | 当前状态不允许执行操作 |
| `FACTORY_COMPLETION_NOT_READY` | 409 | 工厂确认完成时仍有样式缺少生产结果或发货记录 |

## Proof Status Flow

- 工厂共享后进入 `PROOF_SAMPLE_IN_PROGRESS`，允许工厂登记生产结果和发货记录。
- 工厂点击“生产并发货完成”后进入 `PROOF_SAMPLE_RECEIVING`，工厂生产/发货编辑关闭。
- 营业样品流水和客户反馈只在 `PROOF_SAMPLE_RECEIVING` 的当前最新轮次写入。

## Endpoint Rules

### POST /api/production/v1/proofs/{proofNo}/sample-stock-movements

Required:

- `sampleItemId`
- `movementType`
- `destinationName`
- `quantity > 0`

Rules:

- `movementType` 必须是本契约枚举。
- `SALES_EFFECTIVE_RECEIVE` 不校验是否超过工厂发给营业数量。
- `INTERNAL_DISTRIBUTION` / `SALES_KEEP` / `CUSTOMER_SEND` 不得超过可分配余量。
- 只能写当前最新轮次，且状态必须允许营业登记。

### PUT /api/production/v1/proofs/{proofNo}/sample-feedback

Rules:

- 只能写当前最新轮次。
- 状态必须允许客户反馈登记。
- `decision = REMAKE` 时 `reason` 必填。
- 全部 OK 后进入 `PROOF_APPROVED` / `WAITING_PLATE_RELEASE`。
- 任意 REMAKE 后进入 `REPROOF_REQUIRED`。

### POST /api/production/v1/proofs/{proofNo}/factory-complete

Rules:

- 只能由 `ADMIN` / `FACTORY` 调用。
- 只能写当前最新轮次。
- 当前状态必须是 `PROOF_SAMPLE_IN_PROGRESS`。
- 每个样式必须已有生产结果，且 `producedQuantity > 0`。
- 每个样式必须至少有一条工厂发货记录，且发货总数 > 0。
- 成功后 proof/case 状态进入 `PROOF_SAMPLE_RECEIVING`。

### POST /api/production/v1/proofs/{proofNo}/reproof

Rules:

- 只能从当前最新轮次创建。
- 当前状态必须是 `REPROOF_REQUIRED`。
- 必须存在至少一个 `REMAKE` 样式。
- 同一轮只能创建一次下一轮。
- 下一轮只复制 `REMAKE` 样式。

### PUT /api/production/v1/proof-sample-items/{sampleItemId}/production-result

Rules:

- 只能写当前最新轮次。
- 当前状态必须允许工厂生产登记。
- `producedQuantity`、`discardedQuantity` 必须 `>= 0`。

### POST /api/production/v1/proofs/{proofNo}/sample-shipments

Rules:

- 只能写当前最新轮次。
- 当前状态必须允许工厂发货登记。
- `destinationType` 只允许 `SALES` / `CUSTOMER`。
- `quantity > 0`。
