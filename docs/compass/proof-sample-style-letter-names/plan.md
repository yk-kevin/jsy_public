# Proof Sample Style Letter Names Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-sample-style-letter-names/spec.md`

## Scope In

- Add a shared frontend helper for sample style names.
- Replace numeric default names in proof detail sample item flows.
- Align the production backend insert fallback with the same letter sequence.
- Run focused frontend/backend verification.

## Scope Out

- No historical data migration.
- No visual redesign of the sample style card.

## Prompt Intake

- 2026-05-05: User requested style names to default as `样式A/B/C/D/E`.

## Slices

1. Spec And Impact Check
   Status: DONE
   Modules: `docs/compass/proof-sample-style-letter-names`, proof flow docs, proof detail page, production API
   Acceptance: Naming rule and affected code paths are recorded.

2. Frontend Default Naming
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
   Acceptance: Add/save/upload fallback names use letter-based style names.

3. Backend Fallback Naming
   Status: DONE
   Modules: `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
   Acceptance: Empty new sample item names fall back to the same letter-based style names.

4. Verification
   Status: DONE
   Modules: admin frontend, production backend
   Acceptance: Lint/compile pass, with browser verification if the local session permits.

## Verification Log

- 2026-05-05: `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: `mvn -pl services/tcp-production-api -am -DskipTests compile` passed.
- 2026-05-05: `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-production-api mvn -pl services/tcp-production-api -am -DskipTests package` passed.
- 2026-05-05: Restarted local MySQL and `tcp-production-api` after MySQL exited during restart; `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Browser click verification was not performed to avoid adding an unsaved sample row to the user's active proof form.

## Risks

- Browser verification may require a fresh login session; if blocked, code-level verification will be recorded and no password form will be submitted.
