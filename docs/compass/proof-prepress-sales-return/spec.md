# Proof Prepress Sales Return Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user requested that after a proof request is sent to prepress and reaches `制版处理中`, sales/admin can pull it back to `打样请求准备中` to revise and resend the proof request sheet.

End Condition: Sales/admin can return a `PLATEMAKING_IN_PROGRESS` proof request to `PROOF_REQUEST_CREATED`, sales can edit/resend it, and prepress users cannot list or open the returned request.

## Owner Prompt Log

- 2026-05-05: User said sales may want to redo and push another proof request sheet after sending to prepress. The proposed button is `退回 打样请求准备中`, available to sales and admin; once returned, prepress should not be able to view it.

## Business Context

The proof request sheet is owned by sales before `送制版`. Once sent, prepress can supplement design/proofing data. If sales discovers the request itself must be revised before prepress continues, this is not a reproof round; it is a return to the same round's preparation state.

## Canonical Rule

- Return is allowed only from `PLATEMAKING_IN_PROGRESS`.
- Return can be triggered by `ADMIN`, `SALES`, or `SALES_MANAGER`.
- Return sets `production_proof_requests.status` and the case status back to `PROOF_REQUEST_CREATED`.
- Return resets the handoff prepress marker to a sales-returned/preparation value.
- After return, sales can edit the proof request form and sample style requirements using the existing preparation-state rules.
- After return, prepress users must not see the request in the list and must not be able to open it by URL.
- This return does not create a new proof round and does not alter historical sample item data.

## Scope In

- Production backend transition endpoint.
- Production backend proof list/detail visibility for prepress users.
- Admin frontend proof detail action button.
- API client method and frontend permission.
- Quote-to-proof flow documentation update.

## Scope Out

- No new reproof round.
- No customer-facing workflow.
- No approval flow.
- No deletion of already uploaded files.

## Acceptance Criteria

- A sales/admin user viewing a `制版处理中` proof request sees a `退回打样请求准备中` button.
- Clicking the button returns the proof request to `打样请求准备中`.
- The returned request can be edited and sent to prepress again by sales/admin.
- A prepress user cannot list or open a returned `PROOF_REQUEST_CREATED` proof request.
