# Proof Sample Style Letter Names Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user requested that each added customer original sample style use names like `样式A`, `样式B`, `样式C`, `样式D`, `样式E` instead of numeric names.

End Condition: New sample style rows in the proof request detail page default to letter-based names, and backend insert fallback uses the same naming rule when the frontend sends an empty name.

## Owner Prompt Log

- 2026-05-05: User pointed to the proof request detail `客户原始样本需求` section and requested every added style to be named in the `样式A/B/C/D/E` format.

## Business Context

Proof sample items are the business granularity for customer original sample requirements, prepress design files, factory proof production, receiving, distribution, and customer feedback. Sales users add these styles on the proof request detail page before uploading per-style attachments.

## Canonical Rule

- The default name for the first added sample style is `样式A`.
- The second and later rows continue alphabetically: `样式B`, `样式C`, `样式D`, `样式E`.
- If more than 26 rows are added, the sequence continues as `样式AA`, `样式AB`, etc.
- User-entered names remain authoritative.
- Existing historical rows are not migrated.
- Reproof rows that inherit an original sample style keep the original locked name.

## Scope In

- Frontend default item naming on add/save/upload flows in proof detail.
- Backend fallback naming when a new sample item is saved without a name.

## Scope Out

- No migration of existing `样式1` records.
- No change to sample item locking or reproof copy behavior.
- No change to SKU/package aggregation beyond preserving existing saved names.

## Acceptance Criteria

- Clicking `添加样式` creates a row named `样式A`, then `样式B`, then `样式C`.
- Saving a newly added row with a blank style name stores the corresponding letter-based default.
- Existing rows and inherited reproof style names are not renamed by this change.
