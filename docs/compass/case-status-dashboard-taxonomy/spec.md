# Spec: Case Status Dashboard Taxonomy

## Spec Lifecycle

| Item | Content |
| --- | --- |
| Status | IMPLEMENTED |
| Start Trigger | 2026-05-05 user requested a full review of case workflow statuses from the dashboard: how many statuses exist and which states can support dashboard statistics and list-page drilldown. |
| End Condition | New cases use the five approved quote statuses, the dashboard shows only those quote-related status aggregations, and clicking any quote aggregation opens the estimate case list with the matching search condition. |
| Owner Prompt Log | 2026-05-05: User identified dashboard status statistics as a heavier adjustment and asked to clarify total case statuses and which can be counted and clicked into list pages. 2026-05-05: User decided to start with the estimate case list and requested Chinese explanation of quote-related statuses. 2026-05-05: User clarified the real quote operation sequence: create case, choose/use template, fill each candidate quantity, edit rough quote document, generate rough quote, create a second quote round from offline customer discussion, and later return from plate-release/production flow for final quote. 2026-05-05: User corrected the direction: quote statuses must be few and cut away from other workflow states; approved five statuses only: first quote in progress, re-quote in progress, final quote in progress, quote confirmed, quote terminated. 2026-05-05: User clarified that the estimate list page should not repeat dashboard-like quote KPI cards above the filters. |
| Last Updated | 2026-05-05 |

## Background

`core_cases.status` is the authoritative case workflow state. Current implementation has several parallel interpretations:

- `CaseStatus` enum in backend and `CASE_STATUSES` in shared frontend package.
- Dashboard KPI grouping in `DashboardController`.
- List page `statusGroup` filtering in `JdbcCaseRepository`.
- Frontend dashboard title-to-statusGroup mapping in `DashboardPage`.
- Dropdown master options under `estimate.status_group`.

These must be unified before changing the dashboard KPI model.

## Current Authoritative Case Statuses

Current enum count: 33 statuses.

| Phase | Status | Label | Dashboard/List Treatment Draft |
| --- | --- | --- | --- |
| Intake / Estimate | `INQUIRY_DRAFT` | 询价草稿 | Count under estimate preparation or only in all in-progress. |
| Intake / Estimate | `WAITING_SPEC_INPUT` | 待规格录入 | Count under estimate preparation. |
| Intake / Estimate | `WAITING_ESTIMATE` | 待概算核价 | Count under estimate preparation. |
| Intake / Estimate | `ESTIMATE_PENDING_APPROVAL` | 概算报价待审批 | Count under estimate preparation/approval. |
| Intake / Estimate | `ESTIMATE_PENDING_CUSTOMER_CONFIRMATION` | 概算报价待客户确认 | Count as customer feedback pending. |
| Artwork / Proof Prep | `WAITING_ARTWORK` | 待入稿 | Count as proof preparation pending. |
| Artwork / Proof Prep | `ARTWORK_REGISTERED` | 入稿已登记 | Count as proof preparation pending. |
| Artwork / Proof Prep | `PROOF_REQUEST_CREATED` | 打样请求草稿 | Count as proof request pending. |
| Proof | `PLATEMAKING_IN_PROGRESS` | 制版处理中 | Count under proofing. |
| Proof | `PROOF_PDF_READY` | 校正PDF完成 | Count under proofing. |
| Proof | `PROOF_SAMPLE_IN_PROGRESS` | 校正品制作中 | Count under proofing. |
| Proof | `PROOF_SAMPLE_SHIPPED` | 校正品已発送 | Count under proof receiving/customer feedback. |
| Proof | `PROOF_SAMPLE_RECEIVING` | 校正品受入・客户反馈待登记 | Count under proof receiving/customer feedback. |
| Proof | `CUSTOMER_PROOF_CONFIRMING` | 客户校正确认中 | Count under proofing; current implementation misses this in `proofing`. |
| Proof | `REPROOF_REQUIRED` | 再校正 | Count under proofing or proof request pending depending on UI wording. |
| Proof Complete | `PROOF_APPROVED` | 校了 | Count under plate release pending, not proofing. Current implementation includes this in `proofing` because of `PROOF%`. |
| Estimate Rework | `SPEC_CHANGE_RECALCULATION` | 规格变更待重算 | Count under estimate preparation/recalculation. |
| Plate / Production Prep | `WAITING_PLATE_RELEASE` | 待下版 | Count under plate release/production prep. |
| Plate / Production Prep | `PLATE_RELEASED_BOM_LOCKED` | 已下版/BOM已锁定 | Count under production prep. |
| Plate / Production Prep | `WAITING_PRODUCTION_ORDER` | 待生产下达 | Count under production prep. |
| Production | `PRODUCTION_INSTRUCTION_SENT` | 生産連絡済み | Count under production prep or production in progress. |
| Production | `PRODUCTION_IN_PROGRESS` | 生产中 | Count under production/delivery. |
| Production | `PRODUCTION_COMPLETED` | 生産完了 | Count under delivery/purchase prep. |
| Delivery / Receiving | `SHIPPED` | 已出荷 | Count under delivery/purchase prep. |
| Delivery / Receiving | `RECEIVED` | 已入荷 | Count under delivery/purchase prep. |
| Final Estimate | `WAITING_FINAL_ESTIMATE` | 待最終見積 | Count under final estimate pending. |
| Final Estimate | `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK` | 最終見積待客户反馈登记 | Count under final estimate pending. |
| Finance | `CUSTOMER_ORDER_NOT_RECEIVED` | 顧客発注書未受领 | Count under customer order pending. |
| Finance | `WAITING_PURCHASE_POSTING` | 待仕入计上 | Count under purchase posting pending. Current dashboard has no KPI. |
| Finance | `SALES_DATA_NOT_IMPORTED` | 売上数据未取込 | Count under sales posting pending. |
| Finance | `POSTED` | 已计上 | Usually not a dashboard action unless used as completion pending. |
| Closed | `COMPLETED` | 已完结 | Archive/list filter only, not in-progress KPI. |
| Closed | `LOST_OR_CANCELLED` | 失注/取消 | Archive/list filter only, not in-progress KPI. |

## Current Supported List `statusGroup` Values

| statusGroup | Current Backend Meaning | Current Dashboard Click | Notes |
| --- | --- | --- | --- |
| `inProgress` | All except `COMPLETED`, `LOST_OR_CANCELLED` | Yes: `進行中案件` | Broad overview. |
| `estimatePending` | `WAITING_ESTIMATE`, `ESTIMATE_PENDING_APPROVAL` | Yes: `概算待ち` | Misses `WAITING_SPEC_INPUT` and `SPEC_CHANGE_RECALCULATION`. |
| `proofing` | `PROOF%`, `PLATEMAKING%`, `REPROOF_REQUIRED` | Yes: `校正中` | Includes `PROOF_APPROVED`, misses `CUSTOMER_PROOF_CONFIRMING`. Needs correction. |
| `finalEstimatePending` | `WAITING_FINAL_ESTIMATE`, `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK` | Yes: `最終見積待ち` | Usable. |
| `customerOrderPending` | `CUSTOMER_ORDER_NOT_RECEIVED` | Yes: `顧客発注書未受領` | Usable. |
| `salesDataPending` | `SALES_DATA_NOT_IMPORTED` | Yes: `売上データ未取込` | Usable. |
| `plateReleasePending` | Broad post-proof / production / finance visibility group plus existing production package | No dashboard KPI; used by production workflow route | Too broad for a dashboard counter. |
| `productionPending` | `WAITING_PRODUCTION_ORDER`, `PRODUCTION_INSTRUCTION_SENT`, `PRODUCTION_IN_PROGRESS`, `PRODUCTION_COMPLETED` | No | Backend-only filter currently. |
| `shipmentPending` | `PRODUCTION_COMPLETED`, `SHIPPED` | No | Backend-only filter currently. |
| `purchaseReceivingPending` | `SHIPPED`, `RECEIVED`, `WAITING_PURCHASE_POSTING` | No | Backend-only filter currently. |

## Estimate Case List Status View

The estimate case list currently displays `core_cases.status`, which is the case workflow status. It is not the same thing as `quote_documents.status`, `quote_versions.status`, or `quote_final_estimates.status`.

### Quote-Related Case Statuses

For user-facing explanation, quote-related case statuses can be grouped as follows.

| Group | Status | Current Label | Chinese Explanation |
| --- | --- | --- | --- |
| Initial / Rough Quote | `INQUIRY_DRAFT` | 询价草稿 | 已创建询价/案件草稿，还没有进入正式报价准备。 |
| Initial / Rough Quote | `WAITING_SPEC_INPUT` | 待规格录入 | 等待录入报价所需的产品规格、客户条件、数量等基础信息。 |
| Initial / Rough Quote | `WAITING_ESTIMATE` | 待概算核价 | 资料基本齐了，等待做概算成本核算/报价试算。 |
| Initial / Rough Quote | `ESTIMATE_PENDING_APPROVAL` | 概算报价待审批 | 概算报价已算出，但需要主管/规则审批，例如低毛利。 |
| Initial / Rough Quote | `ESTIMATE_PENDING_CUSTOMER_CONFIRMATION` | 概算报价待客户确认 | 概算报价已发给客户，等待营业登记客户反馈。 |
| Initial / Rough Quote | `SPEC_CHANGE_RECALCULATION` | 规格变更待重算 | 客户或样品反馈导致规格变化，需要回到概算重新计算。 |
| Final Quote | `WAITING_FINAL_ESTIMATE` | 待最終見積 | 量产/入荷等条件已形成，等待制作最终报价。 |
| Final Quote | `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK` | 最終見積待客户反馈登记 | 最终报价已发出，等待营业登记客户最终确认/反馈。 |
| Quote Result / Exit | `CUSTOMER_ORDER_NOT_RECEIVED` | 顧客発注書未受领 | 最终报价已确认或进入受注侧，等待客户正式订单/发注书。属于报价之后的衔接状态。 |
| Quote Result / Exit | `LOST_OR_CANCELLED` | 失注/取消 | 客户拒绝、取消或项目失注。可能发生在概算或最终报价反馈之后。 |

Count for quote-related case statuses in the estimate list: 10 if including final quote handoff and lost/cancelled; 8 if counting only active rough/final quote work states and excluding order handoff/lost.

### Quote Object Statuses

The quote domain itself has additional statuses that should not be mixed directly into the case list `ステータス` column.

| Object | Status | Chinese Explanation |
| --- | --- | --- |
| `quote_documents` / cost calculation | `DRAFT` | 报价单草稿。 |
| `quote_documents` / cost calculation | `CALCULATED` | 已计算出报价/成本结果。 |
| `quote_documents` / cost calculation | `PENDING_CUSTOMER_CONFIRMATION` | 报价单等待客户确认。 |
| `quote_documents` / cost calculation | `CUSTOMER_CONFIRMED` | 客户已确认该报价。 |
| `quote_documents` / cost calculation | `CUSTOMER_REJECTED` | 客户拒绝该报价。 |
| `quote_documents` / cost calculation | `CHANGE_REQUESTED` | 客户要求变更条件/重新报价。 |
| `quote_versions` current implementation | `現行` | 当前有效报价版本。 |
| `quote_versions` current implementation | `履歴` | 历史报价版本，只读追溯。 |

Draft future version vocabulary from previous product spec: `draft` = 草稿, `sent` = 已发送客户, `selected` = 已选用, `obsolete` = 已作废/被新版本替代.

### Quote Workbench Status Model From User Decision

The quote case list should expose a small quote-side status vocabulary. It must be cut away from proof, plate release, production, delivery, and finance states.

Approved quote status count: 5.

| Quote Status | Chinese Label | Meaning | List/Search Behavior |
| --- | --- | --- | --- |
| `FIRST_QUOTE_IN_PROGRESS` | 首轮报价中 | 案件处在第一次概算报价作业中，覆盖选模板、填候选数量、编辑/生成首轮概算报价书、等待首轮线下反馈登记前后的报价侧工作。 | 独立筛选。 |
| `REQUOTE_IN_PROGRESS` | 再报价中 | 客户线下沟通后需要第二轮或后续轮次报价。 | 聚合筛选：实际明细可显示“第 2 轮报价 / 第 3 轮报价 / 第 x 轮报价”，但列表总筛选只使用“再报价中”。 |
| `FINAL_QUOTE_IN_PROGRESS` | 最终报价中 | 下版/生产侧流程回到报价侧，正在制作、编辑、生成或确认最终报价。 | 独立筛选。 |
| `QUOTE_CONFIRMED` | 报价已确定 | 概算报价或最终报价已经被客户确认，报价侧结果成立。 | 可作为结果筛选，不代表生产/财务状态。 |
| `QUOTE_TERMINATED` | 报价终止 | 客户拒绝、失注、取消，或报价侧不再继续。 | 可作为结果/归档筛选。 |

Round number is not a status. It is a separate display field:

```text
quote_round_no = 1 -> 首轮报价
quote_round_no >= 2 -> 第 x 轮报价
```

For list aggregation:

```text
quote_status = REQUOTE_IN_PROGRESS
matches all records where quote_round_no >= 2 and quote result is not confirmed/terminated/final quote.
```

Implementation note for this iteration: `quote_status` is persisted as the quote-side workbench status. Re-quote aggregation is represented by storing `REQUOTE_IN_PROGRESS` for second and later active quote rounds, while `quote_round_no` carries the visible round number.

### Implementation Decision For This Iteration

- Persist quote-side status separately from the whole-case workflow state.
- New records must use only the five approved quote statuses.
- Historical data is not migrated in this iteration. Existing rows without the new quote status may remain blank or outside quote-status aggregations until touched by a new quote-side operation.
- Dashboard quote-related aggregations in this iteration show only the five quote statuses.
- Clicking a dashboard quote status aggregation opens the estimate case list with the matching quote-status search condition.
- The estimate case list must not repeat dashboard-like quote KPI cards above the list filters; the dashboard is the aggregation entry point, and the list page is the filtered work surface.

## Future Dashboard Grouping Principle

- Dashboard counters should be action queues, not every technical status.
- Quote dashboard counters in this iteration map to exactly one backend `quoteStatus`.
- Future non-quote counters should map to explicit backend filters rather than frontend title text.
- The list page dropdown and dashboard cards must share the same quote status dictionary.
- Technical statuses remain visible inside list/detail pages, but dashboard should show grouped business work queues.
- Closed statuses should not be included in in-progress counts.

## Future Non-Quote Dashboard Work Queues

| Queue | Suggested statusGroup | Statuses | Click Target |
| --- | --- | --- | --- |
| 進行中案件 | `inProgress` | All non-closed statuses | `/estimates?statusGroup=inProgress` |
| 概算準備・核価待ち | `estimateWorkPending` | `INQUIRY_DRAFT`, `WAITING_SPEC_INPUT`, `WAITING_ESTIMATE`, `ESTIMATE_PENDING_APPROVAL`, `SPEC_CHANGE_RECALCULATION` | `/estimates?statusGroup=estimateWorkPending` |
| 概算顧客確認待ち | `roughQuoteFeedbackPending` | `ESTIMATE_PENDING_CUSTOMER_CONFIRMATION` | `/estimates?statusGroup=roughQuoteFeedbackPending` |
| 校正準備待ち | `proofRequestPending` | `WAITING_ARTWORK`, `ARTWORK_REGISTERED`, `PROOF_REQUEST_CREATED`, `REPROOF_REQUIRED` | `/estimates?statusGroup=proofRequestPending` |
| 校正進行中 | `proofing` | `PLATEMAKING_IN_PROGRESS`, `PROOF_PDF_READY`, `PROOF_SAMPLE_IN_PROGRESS`, `PROOF_SAMPLE_SHIPPED`, `PROOF_SAMPLE_RECEIVING`, `CUSTOMER_PROOF_CONFIRMING` | `/estimates?statusGroup=proofing` |
| 下版・量産準備待ち | `productionPreparationPending` | `PROOF_APPROVED`, `WAITING_PLATE_RELEASE`, `PLATE_RELEASED_BOM_LOCKED`, `WAITING_PRODUCTION_ORDER`, `PRODUCTION_INSTRUCTION_SENT` | `/estimates?statusGroup=productionPreparationPending` |
| 量産・出荷進行中 | `deliveryPending` | `PRODUCTION_IN_PROGRESS`, `PRODUCTION_COMPLETED`, `SHIPPED`, `RECEIVED` | `/estimates?statusGroup=deliveryPending` |
| 最終見積待ち | `finalEstimatePending` | `WAITING_FINAL_ESTIMATE`, `FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK` | `/estimates?statusGroup=finalEstimatePending` |
| 顧客発注書待ち | `customerOrderPending` | `CUSTOMER_ORDER_NOT_RECEIVED` | `/estimates?statusGroup=customerOrderPending` |
| 仕入計上待ち | `purchasePostingPending` | `WAITING_PURCHASE_POSTING` | `/estimates?statusGroup=purchasePostingPending` |
| 売上計上待ち | `salesPostingPending` | `SALES_DATA_NOT_IMPORTED` | `/estimates?statusGroup=salesPostingPending` |

## Open Questions

| ID | Question | Current Default | Decision |
| --- | --- | --- | --- |
| U-001 | Should dashboard show all 11 proposed work queues, or only the highest-priority subset? | Start with action queues that users review daily; keep full set in list filters. | Pending user decision. |
| U-002 | Should `POSTED` appear as a dashboard queue before final completion? | No; treat as near-closed unless user wants a completion-confirmation queue. | Pending user decision. |
| U-003 | Should `proofSummary` cards remain separate after dashboard status queue redesign? | Likely merge into proof queue/list filters to avoid duplicate counters. | Pending user decision. |
| U-004 | Should finance queue click targets stay under `/estimates`, or route to finance-specific lists? | Use `/estimates` first for consistent case list drilldown; later add domain list routes if needed. | Pending user decision. |

## Acceptance Draft

- There is one canonical quote status definition used by dashboard, list filters, dropdown labels, and tests.
- Dashboard counters never rely on hard-coded title text to decide click behavior.
- Dashboard quote counters use `quoteStatus` metadata from the API.
- Every visible quote dashboard counter is clickable to a list page with matching quote-status records.
- Estimate list page does not render quote KPI cards above the filter form.
- Quote list/search exposes only the five approved quote statuses for quote-side filtering.
- Quote round number is displayed separately from quote status and is not used as a status value.
