# Dashboard Primary Case Action Plan

## Plan Lifecycle

| Item | Content |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 dashboard UI review prompt. |
| End Condition | Code and regression checks complete; plan updated with verification result. |
| Last Updated | 2026-05-05 |

## Summary

Move the dashboard's only meaningful quick action, new case creation, into the dashboard page header and remove duplicated navigation buttons.

## Prompt Intake

| Date | Prompt Summary | Written To | Status |
| --- | --- | --- | --- |
| 2026-05-05 | Only the new case button is useful on the dashboard; place it at the far right of the Sales Management System title row and keep the row fixed while scrolling. | `spec.md` Goal / Page Skeleton | DONE |

## Scope

### In

- Dashboard header action layout.
- Optional sticky mode for `PageHeader`.
- Dashboard regression assertions.

### Out

- Backend logic.
- Role/permission behavior.
- KPI cards and dashboard data APIs.

## Implementation Slices

| Slice | Content | Main Files | Acceptance |
| --- | --- | --- | --- |
| 1 | Add optional sticky/title-action header behavior | `apps/tcp-erp-admin/src/components/PageHeader.tsx`, `apps/tcp-erp-admin/src/styles/theme.css` | DONE: Only dashboard opts into sticky header. |
| 2 | Remove dashboard quick-action card and move new case button into header | `apps/tcp-erp-admin/src/pages/dashboard/DashboardPage.tsx` | DONE: Only `新規案件作成` remains as dashboard primary action. |
| 3 | Add regression assertion | `apps/tcp-erp-admin/src/App.test.tsx` | DONE: Test checks duplicated dashboard action buttons are absent. |

## Data / Migration

- None.

## Frontend

- Use existing Ant Design `Button` and `PlusOutlined`.
- Do not introduce new routes or mock business data.

## Backend

- None.

## Regression

- Run the admin frontend test or a focused dashboard test.

## Verification Log

| Date | Verification | Result | Notes |
| --- | --- | --- | --- |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "dashboard"` | PASS | Dashboard shell and KPI navigation tests passed. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin run lint` | PASS | TypeScript check completed with no errors. |
| 2026-05-05 | Browser verification at `http://localhost:5173/dashboard` | PASS | Only the new case action remains in the dashboard title row; removed quick-action card buttons are absent; the title/action row stays fixed while scrolling. |

## Risks

| Risk | Handling |
| --- | --- |
| Sticky title could overlap global header. | Use `top: 64px`, lower z-index than `.app-header`, and dashboard-only opt-in. |

## Done Definition

- Code implements the spec.
- Regression command passes or any blocker is documented.
