# Spec: Dashboard Primary Case Action

## Spec Lifecycle

| Item | Content |
| --- | --- |
| Status | IMPLEMENTED |
| Start Trigger | 2026-05-05 user review of dashboard UI: only the new case action is meaningful; place it on the title row and keep it fixed while scrolling. |
| End Condition | Dashboard header shows only the new case action on the right side of the title row; the header remains sticky under the global header during scroll. |
| Owner Prompt Log | 2026-05-05: User requested removing non-essential dashboard quick action buttons and moving the new case button next to the Sales Management System title. |
| Last Updated | 2026-05-05 |

## Background

The dashboard is the first ERP landing page for internal users. It currently has a separate quick-action card with four buttons: new case, estimate cases, proof requests, and sales posting/payment confirmation. The latter three duplicate left-navigation entries and do not add real workflow value.

## Goal

- Keep the dashboard focused on the primary operational action: creating a new estimate case.
- Place the new case button on the same row as the dashboard title, aligned to the far right.
- Keep the dashboard title/action row fixed below the global header while users scroll.
- Remove the standalone quick-action card from the dashboard.

## Scope

### In

- `apps/tcp-erp-admin` dashboard UI only.
- Page header presentation support needed by the dashboard.
- Frontend regression coverage for the dashboard action set.

### Out

- No backend/API/data model changes.
- No menu permission changes.
- No change to KPI links or left-navigation entries.

## Page Skeleton

Dashboard:

- Breadcrumb remains above the page title.
- Title row shows `販売管理システム`.
- Right side of the title row shows only `新規案件作成`.
- No separate quick-action card is rendered.
- Scrolling keeps the dashboard title/action row visible below the global app header.

## Open Questions

| ID | Question | Current Default | Decision |
| --- | --- | --- | --- |
| U-001 | Should other pages also use sticky page headers? | No. Only the dashboard enables sticky behavior in this iteration. | Revisit per page during UI review. |

## Acceptance

- Dashboard primary action navigates to `/estimates/new`.
- Dashboard quick action card no longer appears.
- Dashboard header has sticky behavior while the global app header remains above it.
- Existing dashboard KPI navigation remains unchanged.
