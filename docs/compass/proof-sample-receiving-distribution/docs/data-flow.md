# Data Flow: Proof Sample Receiving / Distribution

## Scope

本文件描述当前实现中的数据流，不定义新实现。

## 1. 打样详情读取

```mermaid
flowchart TD
    A["Frontend /proofs/:proofNo"] --> B["GET /api/production/v1/proofs/{proofNo}"]
    B --> C["production_proof_requests + core_cases"]
    B --> D["production_proof_handoffs"]
    B --> E["production_proof_sample_items"]
    E --> F["business_files proof-sample-item"]
    E --> G["production_proof_sample_production_results"]
    E --> H["production_proof_sample_feedback_items"]
    B --> I["production_proof_sample_shipments"]
    B --> J["production_proof_sample_stock_movements"]
    B --> K["production_proof_request_form_revisions"]
    B --> L["same-case production_proof_requests as rounds"]
```

前端页面共用这份 `ProofDetail`：

- `ProofDetailPage` 用于打样请求书、样式需求、制版资料、轮次切换。
- `ProofFactoryPage` 用于工厂生产结果和发货登记。
- `ProofReceivingPage` 用于营业收样流水、分发、反馈、创建下一轮。

## 2. 营业填写打样请求书

```mermaid
flowchart TD
    A["Sales/Admin edits request form"] --> B["PUT /proofs/{proofNo}/request-form"]
    B --> C["requireProofRequestFormEditable"]
    C --> D["replace production_proof_request_values"]
    D --> E["sync production_proof_requests main fields"]
    E --> F["insert production_proof_request_form_revisions when changed"]
```

这是当前唯一明确有后端历史轮次只读校验的写入路径。

## 3. 样式需求保存

```mermaid
flowchart TD
    A["Sales/Admin edits sample items"] --> B["PUT /proofs/{proofNo}/sample-items"]
    B --> C["insert/update production_proof_sample_items"]
    B --> D["delete omitted sample items and related files/shipments/movements/feedback"]
```

当前后端不检查：

- 当前轮是否最新。
- proof 状态是否允许销售编辑。
- 删除样式时是否已有生产/发货/流水/反馈业务事实。

## 4. 送制版 / 共享工厂

```mermaid
flowchart TD
    A["Sales clicks send prepress"] --> B["POST /proof-handoffs/{id}/send-prepress"]
    B --> C["handoff.prepress_status = 制版依頼済み"]
    C --> D["proof.status = PLATEMAKING_IN_PROGRESS"]
    E["Prepress/Admin clicks share factory"] --> F["POST /proof-handoffs/{id}/share-factory"]
    F --> G["handoff.factory_share_status = 工場共有済み"]
    G --> H["proof.status = PROOF_SAMPLE_IN_PROGRESS"]
```

## 5. 工厂生产与发货

```mermaid
flowchart TD
    A["Factory/Admin opens factory page"] --> B["GET proof detail"]
    B --> C["Frontend readonly check latest round + factory shared"]
    C --> D["PUT /proof-sample-items/{sampleItemId}/production-result"]
    C --> E["POST /proofs/{proofNo}/sample-shipments"]
    D --> F["upsert production_proof_sample_production_results"]
    E --> G["insert production_proof_sample_shipments"]
```

当前前端限制：

- 只有最新轮次。
- proof 未关闭。
- `factoryShareStatus = 工場共有済み`。
- 当前用户是 `ADMIN` 或 `FACTORY`。

当前后端没有对应完整限制：

- 生产结果接口只检查角色和 sample item 属于哪个 proof。
- 发货接口只检查角色、sample item 归属和 `destinationType` 是 `SALES` / `CUSTOMER`。
- 数量没有后端正数校验。

## 6. 营业样品流水

```mermaid
flowchart TD
    A["Sales/Admin opens receiving page"] --> B["GET proof detail"]
    B --> C["Frontend calculates received/out/available"]
    C --> D["POST /proofs/{proofNo}/sample-stock-movements"]
    D --> E["insert production_proof_sample_stock_movements"]
```

当前前端余量公式：

```text
available =
  movement(RECEIVED)
  - movement(CUSTOMER_SENT)
  - movement(INTERNAL_DEPARTMENT)
  - movement(SALES_KEEP)
```

当前后端写入逻辑：

- 不计算可分配余量。
- 不阻止超量分发。
- 不限制 `movementType` 枚举。
- `movementType` 缺省为 `RECEIVED`。
- 不限制 `sourceShipmentId` 必须是发给营业的 shipment。
- 不限制营业有效收样数量不得超过工厂发给营业数量；这一点与 spec 的“不做严格仓库模型”一致。

当前最大差距：

- spec 要求以后端计算可分配余量为准，但当前只有前端计算。
- spec 要求工厂直发客户不进入营业可分配余量；当前前端公式本身不引用 `sampleShipments.CUSTOMER`，但后端没有提供权威计算。

## 7. 样式反馈

```mermaid
flowchart TD
    A["Sales/Admin saves sample feedback"] --> B["PUT /proofs/{proofNo}/sample-feedback"]
    B --> C["upsert production_proof_sample_feedback_items"]
    C --> D{"has any REMAKE?"}
    D -->|yes| E["proof/case status = REPROOF_REQUIRED"]
    D -->|no and all OK| F["proof status = PROOF_APPROVED; case = WAITING_PLATE_RELEASE"]
```

当前后端：

- 不要求 `REMAKE` 原因。
- 不限制当前轮必须是最新轮。
- 不限制当前状态必须为 `PROOF_SAMPLE_IN_PROGRESS`。
- 不阻止历史轮次被写入反馈。

## 8. 创建下一轮

```mermaid
flowchart TD
    A["Sales/Admin clicks create reproof"] --> B["POST /proofs/{proofNo}/reproof"]
    B --> C["select current proof"]
    C --> D["nextRound = max(case.round_no) + 1"]
    D --> E["insert new production_proof_requests"]
    E --> F["insert handoff"]
    F --> G["copy proof files if copyFiles != false"]
    G --> H["copy request form values"]
    H --> I["copy only previous sample items whose feedback = REMAKE"]
    I --> J["mark previous proof REPROOF_REQUIRED"]
    J --> K["case status = PROOF_REQUEST_CREATED"]
```

当前实现符合：

- 下一轮样式复制查询只选择 `decision = 'REMAKE'`。

当前实现缺口：

- 没有 `NO_REMAKE_SAMPLE_ITEMS`：无 REMAKE 仍可建下一轮。
- 没有 `REPROOF_ALREADY_EXISTS`：同一轮可重复创建。
- 没有 `INVALID_PROOF_STATUS`：不限制只能从 `REPROOF_REQUIRED` 创建。
- 没有 `PROOF_ROUND_READONLY`：不限制只能从最新轮创建。

## 9. 旧整轮接收模型与新样式流水并存

当前 `GET /proofs/{proofNo}` 同时返回：

- 旧模型：`receiving`、`sorting`、`feedback`
- 新样式模型：`sampleItems`、`sampleShipments`、`sampleStockMovements`、`sampleItems.feedback`

当前 receiving 页面主要使用新样式模型，但旧字段仍在接口里存在。这是后续实现时需要谨慎处理的兼容边界：按 AGENTS.md 规则，不能在新需求里继续堆双模型，必须明确本期权威对象。
