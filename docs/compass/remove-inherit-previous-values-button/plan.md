# Remove Inherit Previous Values Button Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/remove-inherit-previous-values-button/spec.md`

## Scope In

- Remove the button from `EstimateCalculationPage`.
- Remove now-unused frontend handler if no longer referenced.
- Verify admin frontend lint.

## Scope Out

- No backend/API cleanup.

## Prompt Intake

- 2026-05-05: User requested deleting the circled button.

## Slices

1. Spec And Plan
   Status: DONE
   Modules: `docs/compass/remove-inherit-previous-values-button`
   Acceptance: Requirement is recorded before code changes.

2. Frontend Removal
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/estimates/EstimateCalculationPage.tsx`
   Acceptance: Button and unused click handler are removed.

3. Verification
   Status: DONE
   Modules: frontend
   Acceptance: `npm --workspace tcp-erp-admin run lint` passes.

## Verification Log

- 2026-05-05: `npm --workspace tcp-erp-admin run lint` passed.

## Risks

- Backend endpoint remains available for now but is no longer exposed from this workbench.
