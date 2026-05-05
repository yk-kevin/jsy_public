# Plan: Cost Workbench Unused Rules Cleanup

## Plan Lifecycle

| Item | Value |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-04 user asked to clean unused auxiliary calculation rules and case template sections from the rough quote workbench. |
| End Condition | Frontend, backend workbook creation, migration cleanup, and verification are complete. |
| Last Updated | 2026-05-04 |

## Scope In

- Estimate calculation workbench UI cleanup.
- Quote API workbook-copy behavior cleanup.
- Forward migration for residual workbook/template helper sheets.
- Tests and verification log.

## Scope Out

- No change to core quantity cost formulas.
- No change to customer-facing quote output mappings.
- No compatibility routes or fallback display for removed sections.

## Prompt Intake

| Date | Prompt Summary | Plan Handling |
| --- | --- | --- |
| 2026-05-04 | Remove all auxiliary calculation rules from the rough quote workbench; case templates also have no effect and should not appear when disabled. | Implement as a hard cleanup across UI, workbook creation, and existing workbook data. |

## Slices

| Slice | Status | Modules | Acceptance |
| --- | --- | --- | --- |
| Workbench UI cleanup | DONE | `apps/tcp-erp-admin` | Workbench does not render helper/case-template tabs, alerts, or panels. |
| Workbook creation cleanup | DONE | `services/tcp-quote-api` | New workbooks skip helper/case-template sheet roles. |
| Data cleanup migration | DONE | `services/tcp-common-spring` | Existing workbook helper/case-template sheets and helper template sheets are deleted. |
| Verification | DONE | frontend, quote API | Type checks and quote API tests pass. |

## Verification Log

| Date | Command / Check | Result | Notes |
| --- | --- | --- | --- |
| 2026-05-04 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run lint --workspace apps/tcp-erp-admin` | PASS | Frontend estimate calculation page type/lint check passed. |
| 2026-05-04 | `mvn -pl services/tcp-quote-api -am test` | PASS | Quote API tests pass after removing helper/case-template sheets, cleaning residual data, and updating old auxiliary-cell test expectations. |
| 2026-05-04 | Keyword scan on estimate calculation page | PASS | `補助計算ルール`, `案件テンプレート`, and removed sheet-role display strings are no longer present in the estimate calculation page. |
