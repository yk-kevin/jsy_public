# Spec: Production Purchase List Status Taxonomy

## Spec Lifecycle

| Item | Content |
| --- | --- |
| Status | IMPLEMENTED |
| Start Trigger | 2026-05-05 user moved the status/list cleanup work to the `下版/生产/采购列表`. |
| End Condition | `下版・生産・仕入一覧` uses a small production-list-specific status vocabulary, supports list filtering by those grouped statuses, and no longer exposes old shipment/purchase micro states as first-class list statuses. |
| Owner Prompt Log | 2026-05-05: User said next target is the `下版/生产/采购列表` after quote/proof status cleanup. Prior prompt on 2026-05-05 already fixed the production detail status principle: show normalized case-state labels only: `下版/生产联络`, `生产中`, `生産完了`, `最终报价`, `入账`; old shipment, receiving, and purchase posting states are grouped under those labels. 2026-05-05: User requested updating the dashboard as well after the list implementation. 2026-05-05: User requested updating the states in the dashboard `进行中案件流程`. |
| Last Updated | 2026-05-05 |

## Current Implementation Findings

- The menu has only one formal entry for this domain: `/production/instructions`, labelled `下版・生産・仕入一覧`.
- The route currently renders the generic `WorkflowCaseListPage` with `statusGroup=plateReleasePending`.
- The current generic list shows only case number, customer, product, raw case status, and open action.
- Backend `plateReleasePending` is very broad. It includes:
  - `WAITING_PLATE_RELEASE`
  - `PLATE_RELEASED_BOM_LOCKED`
  - `WAITING_PRODUCTION_ORDER`
  - `PRODUCTION_INSTRUCTION_SENT`
  - `PRODUCTION_IN_PROGRESS`
  - `PRODUCTION_COMPLETED`
  - `SHIPPED`
  - `RECEIVED`
  - `WAITING_PURCHASE_POSTING`
  - `WAITING_FINAL_ESTIMATE`
  - `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK`
  - `CUSTOMER_ORDER_NOT_RECEIVED`
  - `SALES_DATA_NOT_IMPORTED`
  - `POSTED`
  - `COMPLETED`
  - plus cases with a current production delivery package.
- Production detail page already normalizes display status from case state through `productionContactStatus`.
- Prior business decision: purchase/receiving pages are not the formal next step from final quote/order issue, and finance now owns the payment/order issue path. This list must not resurrect purchase receiving as an independent menu/status workflow.

## Business Principle

- This list is the one workbench for the post-proof formal production package. It should help users find the current case phase, not model every historical micro-step.
- Status labels in this list are not the global case status taxonomy. They are production-list search groups derived from case status.
- Shipment, receiving, and purchase posting remain stored historical/backend states where they already exist, but in this list they are grouped into higher-level production/business stages.
- No historical data migration is required in this pass.

## Approved List Status Groups

| Group Code | Chinese Label | Included Stored Case Statuses | Meaning |
| --- | --- | --- | --- |
| `productionContact` | 下版/生产联络 | `WAITING_PLATE_RELEASE`, `PLATE_RELEASED_BOM_LOCKED`, `WAITING_PRODUCTION_ORDER`, `PRODUCTION_INSTRUCTION_SENT` | 打样已确认后，营业准备/维护正式生产资料包、下版信息和生产联络。 |
| `productionInProgress` | 生产中 | `PRODUCTION_IN_PROGRESS` | 已点击工厂生产，工厂正在生产。 |
| `productionCompleted` | 生産完了 | `PRODUCTION_COMPLETED`, `SHIPPED`, `RECEIVED`, `WAITING_PURCHASE_POSTING`, `WAITING_FINAL_ESTIMATE` | 交货准备全部确认后进入生产完成；旧出荷、入荷、仕入计上等中间态在本列表不单列。 |
| `finalQuote` | 最终报价 | `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK`, `CUSTOMER_ORDER_NOT_RECEIVED`, `SALES_DATA_NOT_IMPORTED` | 生产后进入最终报价/客户订单/销售取込相关阶段，在本列表只读查阅生产资料。 |
| `posted` | 入账 | `POSTED`, `COMPLETED` | 财务入账或案件完结后，在本列表只读查阅生产资料。 |

Default list scope:

```text
plateReleasePending = all five groups above, plus cases with a current production delivery package
```

## Display Rules

- Row status in `下版・生産・仕入一覧` should display the normalized group label above, not the raw case status label.
- The raw case status can remain available as secondary context if needed, but it should not be the primary list status.
- Selecting a status group in the list should call the backend with a matching `statusGroup`, not perform hidden mock filtering.
- The `打开` action always routes to `/production/:caseNo/instruction`; later-stage cases are allowed to open as read-only production package history.

## Dashboard Rules

- Dashboard should keep quote KPI cards as the quote-specific five statuses.
- Dashboard should add a separate production list KPI group using the same five production status groups in this spec.
- Clicking a production KPI card should navigate to:

```text
/production/instructions?statusGroup=<groupCode>
```

- The production list page must read `statusGroup` from the URL so dashboard navigation and list filtering stay consistent.
- Dashboard `进行中案件流程` should use a short linear stage model, not the old branched model that separately exposes `入庫`, `出荷`, and `売上計上`.
- Approved flow stages:

| Index | Stage Label | Meaning |
| --- | --- | --- |
| 0 | 报价中 | Case is in inquiry/spec/rough quote/customer rough-quote feedback/recalculation work. |
| 1 | 打样中 | Artwork, proof request, platemaking, factory proofing, receiving, feedback, or re-proof is active. |
| 2 | 下版/生产联络 | Proof approved or formal production package/contact is being prepared. |
| 3 | 生产中 | Factory production is active. |
| 4 | 生産完了 | Production completed; old shipment, receiving, purchase posting, and waiting final quote states are grouped here. |
| 5 | 最终报价 | Final quote/customer order/sales import preparation is active. |
| 6 | 入账 | Posting/import has been completed or the case is closed. |

## List Search Fields

Current pass:

| Search Field | Type | Notes |
| --- | --- | --- |
| Keyword | text | Search case number, customer name, product name on loaded real rows. |
| Production List Status | dropdown | Uses `production.purchase.stage` options and the five group codes above. |

Later possible fields:

| Search Field | Type | Notes |
| --- | --- | --- |
| Factory | searchable dropdown | Needs stable factory assignment source from formal production package. |
| Sales Owner | searchable dropdown | Same permission rule as estimate list. |
| Delivery date | date range | Prefer backend filtering when added. |

## Scope

### In

- Add production-list status group master options.
- Add backend `statusGroup` filters for the five grouped statuses.
- Replace the generic route with a dedicated list page that has keyword and grouped-status search.
- Normalize displayed list status to the five labels.
- Add focused frontend coverage.
- Add dashboard production KPI aggregation and click-through.

### Out

- No new production detail fields.
- No historical status migration.
- No independent purchase receiving menu/list.
- No final quote or finance workflow changes.
- No full backend keyword/date API expansion in this pass.

## Open Questions

| ID | Question | Current Default |
| --- | --- | --- |
| U-001 | Should the menu label keep `仕入` if visible statuses no longer expose purchase micro states? | Keep current menu label for now because the domain still includes procurement/accounting history, but do not show purchase micro states as top-level filters. |
| U-002 | Should `WAITING_FINAL_ESTIMATE` be `生産完了` or `最终报价`? | Use `生産完了`; final quote starts once the final quote/customer feedback/customer order chain is active. |
