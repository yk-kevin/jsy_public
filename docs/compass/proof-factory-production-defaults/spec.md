# Proof Factory Production Defaults Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user requested the factory production/shipping page default production result inputs: produced quantity defaults to planned quantity, produced date defaults to today.

End Condition: Opening the factory production page shows unsaved production result rows initialized with produced quantity equal to the style planned quantity and produced date equal to the current local date.

## Owner Prompt Log

- 2026-05-05: User pointed to `工厂生产・发货` / `样式别生产结果` and requested `生产数` default to `计划数`, and `生产日` default to today.

## Business Context

Factory users normally produce the planned sample quantity. The page should make the common path fast while still allowing the factory to adjust actual produced quantity, discarded quantity, date, and remarks before saving.

## Canonical Rule

- Existing saved production results remain authoritative.
- If a style has no saved production result, `生产数` defaults to that style's `计划数量`.
- If a style has no saved production date, `生产日` defaults to today's date in `YYYY-MM-DD`.
- `废弃数` continues to default to `0`.
- No backend migration or historical record rewrite is needed.

## Scope In

- Factory production page initial form values.

## Scope Out

- No shipment default changes.
- No backend API change.
- No automatic save.

## Acceptance Criteria

- A style with planned quantity `20` and no production result opens with `生产数 = 20`.
- The same row opens with `生产日 = 当前日期`.
- Saved values continue to display instead of being overwritten.
