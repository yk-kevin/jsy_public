# Proof Template Default Values Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-template-default-values/spec.md`

## Scope In

- Adjust proof template edit permission for sales.
- Improve default-value editing in the template detail page.
- Keep upstream defaults only where they should beat template defaults.
- Verify backend/frontend builds.

## Scope Out

- No template version lifecycle.
- No historical data migration.

## Prompt Intake

- 2026-05-05: User requested template-level default values editable by sales.
- 2026-05-05: User requested default values for every key in template `1`.

## Slices

1. Spec And Rule
   Status: DONE
   Modules: `docs/compass/proof-template-default-values`
   Acceptance: Template default ownership rule is recorded.

2. Backend Permission And Merge Rule
   Status: DONE
   Modules: `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
   Acceptance: Sales can edit visible templates and DB-default false booleans do not override template defaults.

3. Frontend Template Default UX
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/masters/ProofRequestTemplateMasterPage.tsx`
   Acceptance: Default value editor matches field type.

4. Verification
   Status: DONE
   Modules: production backend, admin frontend
   Acceptance: Compile/typecheck pass.

5. Seed Template Defaults
   Status: DONE
   Modules: `services/tcp-common-spring/src/main/resources/db/migration`
   Acceptance: Template `1` field defaults are complete and local DB/browser show them.

## Verification Log

- 2026-05-05: `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: `mvn -pl services/tcp-production-api -am -DskipTests compile` passed.
- 2026-05-05: `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-production-api mvn -pl services/tcp-production-api -am -DskipTests package` passed.
- 2026-05-05: Restarted `tcp-production-api`; `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Browser verification on `http://localhost:5173/masters/proof-request-templates/1` showed select-type default values rendered as dropdown controls and file defaults disabled.
- 2026-05-05: Added `V82__proof_request_template_default_values.sql` and applied it to local MySQL; template `1` has `empty_default_count = 0`.
- 2026-05-05: Browser refresh reached the login page because the local session expired; no password submission was performed. DB verification is the acceptance signal for this seed update.

## Risks

- Without template versioning, editing a public template affects future proof request forms that have not saved values yet.
