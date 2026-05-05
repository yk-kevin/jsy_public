# Quote Condition Change Quantity Scope Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-04 user reported that after registering customer feedback as condition change / re-quote, unselecting 1000/2000/3000 and adding 2500 still opened the second quote round with 1000/2000/3000.

End Condition: A condition-change quote round uses exactly the quantities selected/added in the feedback dialog, the new round's cost grid contains only those quantity sheets, and history shows the previous round's quantity prices/amounts.

## Owner Prompt Log

- 2026-05-04: User clarified that when all existing quantities are unchecked and 2500 is entered, the second quote round must have only 2500. The old 1000/2000/3000 quantity sheets belong only to the first-round history. The history view also must show unit price and amount for those first-round quantity candidates.
- 2026-05-04: Implemented the backend quantity scope rule, history amount hydration, V60 amount backfill migration, and repaired local case `QF-2026-0504-TOKYO-BEIJING-121334` so current V2 is 2500-only while V1 history keeps 1000/2000/3000.

## Business Rule

On customer feedback `条件変更・再报价`, the next quote version's quantity candidate set is:

```text
selected source quantities + newly added quantities
```

It is not a fallback union with the previous round. If selected source quantities is explicitly empty and new quantities contains 2500, the new version has only 2500.

Historical quote versions remain read-only and must keep their own quantity tiers and cost grid workbook sheets. The current version must not display historical quantity sheets except when the user explicitly opens that historical version.

## Scope In

- Fix condition-change feedback quantity submission and backend interpretation of empty selections.
- Ensure copied/new grid workbooks for the new quote version contain only target quantities.
- Ensure quote version history details show quantity tier unit price and amount for historical versions.
- Add/update focused tests or local verification for the 1000/2000/3000 -> 2500 case.

## Scope Out

- No change to final estimate quantity change flow.
- No redesign of quote approval or quote document PDF/Excel output.
- No compatibility path that silently keeps deselected source quantities.

## Acceptance Criteria

- From quote document page, choosing condition change, unchecking 1000/2000/3000, adding 2500, and registering creates a second quote version whose candidate quantities are `[2500]`.
- The second quote version cost calculation page has exactly one cost quantity sheet: `2500`.
- Opening first-round history shows its own quantity candidates `1000/2000/3000`.
- First-round history quantity rows show unit price and amount when quote/cost grid data exists.
