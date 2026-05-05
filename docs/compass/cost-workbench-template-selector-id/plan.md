# Cost Workbench Template Selector ID Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/cost-workbench-template-selector-id/spec.md`

## Scope In

- Add template version ID to the existing workbench template label helper.
- Reuse the ID-bearing label in dropdown, current tag, and binding summary.
- Verify admin frontend lint.

## Scope Out

- No route, backend, or database changes.

## Prompt Intake

- 2026-05-05: User requested showing template ID in the estimate calculation workbench template dropdown.

## Slices

1. Spec And Plan
   Status: DONE
   Modules: `docs/compass/cost-workbench-template-selector-id`
   Acceptance: Requirement is recorded before implementation.

2. Frontend Label Update
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/estimates/EstimateCalculationPage.tsx`
   Acceptance: Template selector and selected-template displays include template version ID.

3. Verification
   Status: DONE
   Modules: frontend
   Acceptance: `npm --workspace tcp-erp-admin run lint` passes.

## Verification Log

- 2026-05-05: `npm --workspace tcp-erp-admin run lint` passed.

## Risks

- Labels will be a little longer; the existing selector already has a dedicated width class, so this pass does not redesign layout.
