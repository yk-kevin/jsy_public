# Cost Template Visible Column Contract Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/cost-template-visible-column-contract/spec.md`

## Scope In

- Record the visible-column rule.
- Tighten template editor behavior around processor price labels.
- Rename the unit-price source option so column design is understandable.
- Verify frontend lint.

## Scope Out

- No backend formula rewrite.
- No cost workbook generation redesign.
- No deletion of existing template columns.

## Prompt Intake

- 2026-05-05: User defined that every field shown below must exist in column design, and deleting it from column design must remove it from the lower grid.

## Slices

1. Spec And Plan
   Status: DONE
   Modules: `docs/compass/cost-template-visible-column-contract`
   Acceptance: Rule is recorded as ACTIVE spec and executable plan.

2. Template Editor Contract
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/masters/CostGridTemplateMasterPage.tsx`
   Acceptance: No processor price label is visible unless an explicit `unitPrice` column exists.

3. Master Option Label
   Status: DONE
   Modules: `services/tcp-common-spring/src/main/resources/db/migration`
   Acceptance: `template.part_material_source.unitPrice` label is clarified as cost unit price.

4. Verification
   Status: DONE
   Modules: frontend
   Acceptance: Admin lint passes.

## Verification Log

- 2026-05-05: `npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: Repackaged and restarted local `tcp-platform-api`; local Flyway reached V81 and existing `原価単価` template column labels became `成本单价`.
- 2026-05-05: Browser check on `http://localhost:5173/masters/cost-grid-templates/3` confirmed the column design row now shows `成本单价`, matching the lower grid column header.

## Risks

- Existing templates can still have old column labels such as `単価`; this pass clarifies the source option, not every existing template column label.
