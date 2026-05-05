# Proof Request Current Quote Quantity Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user reported that proof request `PR-DEMO-20260505-002-01` still shows planned quantity `1000` even though the latest quote round quantity candidate is `1100`.

End Condition: New proof requests created from quote sample feedback use the current quote round quantity. The local demo proof request displays `1100` after repair. Backend verification and browser verification are recorded.

## Owner Prompt Log

- 2026-05-05: User pointed out that the proof request page did not get the latest quote round quantity candidate and still displayed `1000`.

## Business Context

The proof request is created after customer quote feedback chooses sample/proof confirmation. At that moment the planned proof quantity must come from the effective/current quote round, because requote may replace the original case quantity candidates.

## Canonical Rule

- Proof request planned quantity is initialized from the current quote round quantity candidates.
- If an actual quantity exists on the case, actual quantity remains the strongest value.
- If the current quote round has one or more quantity tiers, use the first sorted positive tier as the proof request planned quantity.
- Case-level expected quantity and expected quantity candidates are fallback only.
- Existing proof request records are not broadly migrated in this pass; the current local demo row may be repaired to unblock demo verification.

## Scope In

- Quote API proof-request creation path after sample feedback.
- Local demo proof record repair for `DEMO-20260505-002`.
- Browser verification of the proof request detail display.

## Scope Out

- No redesign of proof request quantity editing.
- No broad historical migration.
- No change to proof sample-item planned quantities.

## Acceptance Criteria

- Creating a proof request after requote with current quantity `[1100]` stores planned quantity `1100 個`.
- `PR-DEMO-20260505-002-01` displays `予定数量 1100 個`.
- Quote backend compile passes.
