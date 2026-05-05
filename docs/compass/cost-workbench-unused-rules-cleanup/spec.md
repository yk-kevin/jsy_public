# Spec: Cost Workbench Unused Rules Cleanup

## Spec Lifecycle

| Item | Value |
| --- | --- |
| Status | IMPLEMENTED |
| Start Trigger | 2026-05-04 user reported that the estimate calculation workbench still shows auxiliary calculation rules and case templates that do not affect the current business flow. |
| End Condition | The estimate calculation workbench only exposes quantity cost calculation and quote output behavior; unused helper/case-template sheets are not copied into case workbooks and existing residual workbook data is cleaned. |
| Last Updated | 2026-05-04 |

## Owner Prompt Log

| Date | Prompt Summary | Handling |
| --- | --- | --- |
| 2026-05-04 | User asked to fully clean the auxiliary calculation rules from the rough quote workbench because they have no effect. User also noted case templates have no effect and should not still appear when disabled in the cost calculation template. | Remove helper/case-template workbook exposure, stop future workbook inheritance, and clean existing residual workbook sheets. |

## Business Rule

- `helper_calculator` sheets are not part of the Phase 1 estimate calculation workbench.
- Case-template sheets (`spec_template`, `style_detail_template`, `content_template`) are not workbench operation areas. If they are disabled in the cost template, they must not appear in a case workbook; for this cleanup pass, they are not copied into workbooks at all.
- The workbench remains focused on quantity cost sheets and quote output generation.
- No fallback or compatibility display should keep these unused sections visible.

## Scope In

- Remove helper/case-template panels from `apps/tcp-erp-admin` estimate calculation workbench.
- Stop `tcp-quote-api` from copying helper/case-template sheets from cost templates to case workbooks.
- Clean existing workbook residual helper/case-template sheets with a forward migration.
- Remove helper template sheets from template data because they do not produce a usable workbench result.

## Scope Out

- No change to quantity candidate handling.
- No change to quote output mapping or quote PDF generation.
- No new customer or factory portal behavior.

## Acceptance Criteria

- `/estimates/:caseNo/calculation` no longer shows `補助計算ルール` or `案件テンプレート`.
- Newly created grid workbooks contain quantity sheets and quote output sheets, but no `helper_calculator`, `spec_template`, `style_detail_template`, or `content_template` sheets.
- Existing workbooks no longer retain those unused sheets after migration.
- Frontend type checks and quote API tests pass.
