# Spec: 下版生产资料包后续阶段只读查看

## Spec Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | IMPLEMENTED |
| Start Trigger | 2026-05-03 用户要求案件进入采购/入荷阶段后，下版/生产联络仍能看到原资料，但只能查看不能编辑 |
| End Condition | 下版/生产联络列表能看到已进入采购/入荷阶段的案件；详情页继续展示生产资料包数据，但对出荷后状态只读锁定 |
| Owner Prompt Log | 2026-05-03：用户说明采购/入库阶段已经到了，但下版/生产联络的数据仍是事实来源，需要保留查看入口 |
| Last Updated | 2026-05-03 |

## 1. Background / 背景

- 当前 `下版・生産連絡` 列表使用 `plateReleasePending` 状态组，只包含到 `PRODUCTION_COMPLETED`。
- 一旦案件进入 `SHIPPED`、`RECEIVED` 或 `WAITING_PURCHASE_POSTING`，它会出现在采购/入荷列表，但从下版/生产联络列表消失。
- 下版/生产联络详情页承载 SKU、规格、生产路径、交货计划、文件和工厂推进履历，这些数据在后续采购/入荷阶段仍然需要查阅。

## 2. Goal / 目标

- 采购/入荷阶段已经到达时，用户仍能从下版/生产联络列表进入该案件资料包。
- 出荷后及更后续状态，资料包作为锁定快照，只能查看，不能编辑。
- 页面要明确提示“后续阶段只读”，避免用户误以为保存失败或权限不足。

## 3. Scope

### In

- 扩展下版/生产联络列表状态组覆盖生产资料包后续可查状态。
- 下版/生产联络详情页按状态计算只读。
- 禁用表单、上传、保存、生成、发送工厂和生产推进按钮。
- 增加只读提示。
- 增加前端/后端回归验证。

### Out

- 不改生产资料包后端保存 API。
- 不新增独立工厂门户。
- 不改采购/入荷业务规则。

## 4. State Rules

- 可编辑状态：
  - `WAITING_PLATE_RELEASE`
  - `PLATE_RELEASED_BOM_LOCKED`
  - `WAITING_PRODUCTION_ORDER`
  - `PRODUCTION_INSTRUCTION_SENT`
  - `FACTORY_NOTIFIED`
  - `PRODUCTION_IN_PROGRESS`
  - `PRODUCTION_COMPLETED`
  - `DRAFT`
- 只读状态：
  - `SHIPPED`
  - `RECEIVED`
  - `WAITING_PURCHASE_POSTING`
  - `WAITING_FINAL_ESTIMATE`
  - `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK`
  - `CUSTOMER_ORDER_NOT_RECEIVED`
  - `SALES_DATA_NOT_IMPORTED`
  - `POSTED`
  - `COMPLETED`

## 5. Page Skeleton

- `/production/instructions`
  - 列出待下版到后续采购/入荷阶段仍需查阅的正式生产资料包案件。
- `/production/:caseNo/instruction`
  - 仍显示全部资料包阶段。
  - 只读状态下顶部显示 warning。
  - 表单、上传、保存、生成输出、发送工厂和状态推进全部禁用。
  - 入荷确认入口仍可点击，用于跳回当前业务阶段。

## 6. Acceptance

- A-001：`SHIPPED` 案件仍能出现在下版/生产联络列表。
- A-002：`SHIPPED` 案件进入生产资料包详情后显示只读提示。
- A-003：只读状态下 SKU、规格、路径、交货、文件上传、输出生成、工厂推进都不能编辑或提交。
- A-004：采购/入荷页面不受影响。
