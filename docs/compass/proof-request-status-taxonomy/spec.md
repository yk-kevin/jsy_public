# Spec: Proof Request Status Taxonomy

## Spec Lifecycle

| Item | Content |
| --- | --- |
| Status | IMPLEMENTED |
| Start Trigger | 2026-05-05 user requested a summary of proof request dropdown search options and which proof request statuses should exist. |
| End Condition | Proof request list status dropdown contains only the six backend-aligned statuses, re-proof search aggregates all rounds where `round_no >= 2`, and browser/tests verify the list behavior. |
| Owner Prompt Log | 2026-05-05: User asked to start summarizing proof request list dropdown search and proof request statuses after completing quote status cleanup. 2026-05-05: User pointed out that backend likely has no proof termination today, and that re-proof is multi-round. 2026-05-05: User approved implementing this backend-aligned model. |
| Last Updated | 2026-05-05 |

## Current Implementation Findings

- The proof list currently filters by `proof.status`, `proof.round`, factory name, and desired delivery date.
- `proof.status` dropdown currently contains workflow/case-like values including `PROOF_REQUEST_CREATED`, `PLATEMAKING_IN_PROGRESS`, `PROOF_SAMPLE_IN_PROGRESS`, `PROOF_SAMPLE_SHIPPED`, `PROOF_SAMPLE_RECEIVING`, `CUSTOMER_PROOF_CONFIRMING`, `REPROOF_REQUIRED`, `PROOF_APPROVED`, and `WAITING_PLATE_RELEASE`.
- `WAITING_PLATE_RELEASE` is a case handoff state after proof approval, not a proof request status.
- `PROOF_SAMPLE_SHIPPED` and `CUSTOMER_PROOF_CONFIRMING` are currently not stable top-level proof request states in the implemented workflow; shipment and customer feedback are better represented by structured shipment/feedback records.
- `REPROOF_REQUIRED` is the current round's closed/action-needed state after remake feedback. It means a next proof round can be created; it is not the same thing as "all re-proof rounds".
- Re-proof is already multi-round in backend through `round_no`, `previous_proof_id`, and `parent_proof_no`. Creating the next round inserts a new `production_proof_requests` row with `round_no = max(round_no) + 1` and status `PROOF_REQUEST_CREATED`.
- There is currently no backend proof termination/cancel status or action.
- Proof request form dropdowns are template-driven through `platform_dropdown_options` categories such as `proof.yes_no`, `proof.print_density`, `proof.cut_start`, `proof.white_plate_escape`, `proof.white_print_count`, `proof.primer_plate`, `proof.print_side`, `proof.acrylic_plate_type`, `proof.color_adjustment`, and `proof.stand_base`.

## Recommended Principle

- Proof request status should describe only the current workbench state of a proof request.
- Round number is not a status. First proof / re-proof should be searchable by round aggregation.
- Factory, assignee, desired date, customer feedback decision, and shipment facts are search dimensions or structured records, not statuses.
- Case-level states after proof, such as waiting for plate release, must not appear in the proof request status dropdown.

## Proposed Proof Request Statuses

Current backend-aligned count for discussion: 6 stored statuses. No `打样终止` is included in the current implementation model.

| Status Code | Chinese Label | Meaning |
| --- | --- | --- |
| `PROOF_REQUEST_CREATED` | 打样请求准备中 | 营业正在填写校正依頼书、样式明细、客户资料，尚未送制版。当前后端已使用。 |
| `PLATEMAKING_IN_PROGRESS` | 制版处理中 | 营业已送制版；制版正在补充设计资料、确认工厂共享前资料。当前后端已使用。 |
| `PROOF_SAMPLE_IN_PROGRESS` | 工厂打样中 | 已共享工厂；工厂制作样品、登记生产结果和发货事实。当前后端已使用。 |
| `PROOF_SAMPLE_RECEIVING` | 样品反馈登记中 | 工厂完成样品制作/发货后，营业接收、分发、寄客户，并登记客户线下反馈。当前后端已使用。 |
| `REPROOF_REQUIRED` | 需再打样 | 当前轮客户反馈存在重做样式；当前轮只读，允许创建下一轮。当前后端已使用。 |
| `PROOF_APPROVED` | 打样已确认 | 当前轮样品全部 OK，打样侧结束，并推进案件到待下版。当前后端已使用。 |

Derived/list aggregation, not stored as status:

| Aggregation | Rule |
| --- | --- |
| `FIRST_PROOF` / 首轮打样 | `round_no = 1`. |
| `REPROOF` / 再打样 | `round_no >= 2`; covers second, third, fourth, and later proof rounds. |
| `REPROOF_REQUIRED` / 需创建下一轮 | Latest round status is `REPROOF_REQUIRED` and no later round exists yet. This is an action queue, not the stored status of the next round. |

Display rule:

```text
round_no = 1 -> 首轮打样
round_no >= 2 -> 第 x 轮打样
```

When a next re-proof round is created:

```text
previous latest round: REPROOF_REQUIRED, readonly
new latest round: round_no + 1, status = PROOF_REQUEST_CREATED
```

## Proposed List Search Options

The proof request list should support these search dimensions:

| Search Field | Type | Notes |
| --- | --- | --- |
| Keyword | text | Search proof no, case no, customer name, product name. |
| Proof Status | dropdown | Uses the stored proof request statuses above. |
| Proof Round Group | dropdown | All / 首轮打样 / 再打样; `再打样` aggregates every `round_no >= 2`. |
| Current Owner | dropdown | 营业 / 制版 / 工厂; derived from status or explicit assignee. |
| Factory | searchable dropdown | Active factories only; search by factory name/code/type. |
| Desired Delivery Date | date range | Prefer range over single day. |
| Sales Owner | searchable dropdown | For admin/sales manager only, consistent with estimate list. |
| Feedback Result | dropdown | All / 有重做 / 全部 OK / 未登记; derived from sample feedback records. |

## Proposed Proof Request Form Dropdown Categories

These are request-form fields, not list search statuses:

| Category Key | Field Meaning | Keep As Master Data? |
| --- | --- | --- |
| `proof.yes_no` | 有/无, direct shipping, pattern output, back print, stand stopper | Yes |
| `proof.print_density` | MIMAKI density / print density | Yes |
| `proof.cut_start` | CUT start instruction | Yes |
| `proof.white_plate_escape` | White plate escape | Yes |
| `proof.white_print_count` | White print count | Yes |
| `proof.primer_plate` | Primer plate | Yes |
| `proof.print_side` | Print side | Yes |
| `proof.acrylic_plate_type` | Acrylic plate type | Yes |
| `proof.color_adjustment` | Color adjustment method | Yes |
| `proof.stand_base` | Stand base type | Yes |
| `sample.department` | Internal sample distribution department | Yes |

## Open Questions

| ID | Question | Current Default |
| --- | --- | --- |
| U-001 | Should `需创建下一轮` appear as a visible list filter, or only as a row action/next action? | Decided: keep it as a status option because the backend already stores `REPROOF_REQUIRED`. |
| U-002 | Should proof request status be renamed into new proof-only codes, or keep current backend codes and only clean labels/search grouping? | Decided: keep current backend codes for this pass; remove only invalid/misleading dropdown options. |
| U-003 | Should `打样终止` be designed later with an explicit cancellation action? | Decided: later. Do not include it in current dropdown/status list because backend has no implementation. |
