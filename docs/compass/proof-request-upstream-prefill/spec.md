# Proof Request Upstream Prefill Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user observed that many proof request form fields are not automatically brought over from the case and cost/quote flow.

End Condition: Proof request form fields that have clear upstream sources are prefilled from proof/case/quote-derived data when the user has not saved an explicit value.

## Owner Prompt Log

- 2026-05-05: User reported that the proof request sheet still behaves like an empty form and does not carry enough data from the previous case and cost calculation steps.

## Business Context

The proof request sheet is created after quote confirmation. It should start as a usable business document, not as a blank template. Sales can still edit and save the form, but initial values should be derived from upstream structured data where the meaning is clear.

## Canonical Rule

- Saved proof request form values are authoritative and must not be overwritten.
- When a form field has no saved value, derive a default from `production_proof_requests` and related upstream case/quote data.
- Template static defaults are fallback only after upstream defaults.
- Unknown or ambiguous print/process fields remain manual until their source is explicitly mapped.

## Initial Field Mapping

| Form Field | Source |
| --- | --- |
| `plannedDeliveryDate` | `production_proof_requests.planned_delivery_date` |
| `plannedQuantity` | `production_proof_requests.planned_quantity` |
| `proofArrivalDesiredAt` | `production_proof_requests.proof_arrival_desired_at` |
| `requiredQuantity` | `production_proof_requests.required_quantity` |
| `accessoriesNotes` | `production_proof_requests.accessories_notes` |
| `directShipping` | `production_proof_requests.direct_ship_flag` as `yes/no` |
| `patternOutput` | `production_proof_requests.pattern_output_flag` as `yes/no` |
| `part1Size`, `part2Size` | first two lines of `production_proof_requests.part_sizes_text` |
| `mimakiPrintMode`, `rolandPrintMode` | `production_proof_requests.machine_mode` if present |
| `proofSpecNotes` | `production_proof_requests.proof_spec_notes` |
| `shippingAddressNotes` | `production_proof_requests.shipping_address_notes` |
| `remark` | `production_proof_requests.remark` |

## Scope In

- Backend proof request form read endpoint.
- No schema migration.

## Scope Out

- No automatic extraction from arbitrary cost-grid cells in this pass.
- No print color/process master mapping until field-to-source meaning is confirmed.
- No overwrite of saved form values.

## Open Questions

- Which cost calculation columns should feed acrylic-specific print settings such as density, white plate, primer, print side, and acrylic plate type?

## Acceptance Criteria

- Opening a proof request form with no saved values shows planned delivery date and planned quantity from upstream proof/case/quote data.
- Saved user edits still win over upstream defaults.
- Production backend compile passes.
