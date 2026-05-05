# Proof Template Default Values Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user clarified that proof request sheets use templates, and the template itself should hold default values that sales can edit directly.

End Condition: Sales can edit visible proof request templates, template fields expose practical default-value controls, and proof request forms use template defaults for non-case-specific fields unless a user has already saved a value.

## Owner Prompt Log

- 2026-05-05: User said proof request sheet templates should directly contain default values, and sales should edit those values on the template.
- 2026-05-05: User requested filling default values for every field key in proof request template `1`.

## Business Context

Proof request templates represent reusable standard proofing instructions. Case-specific facts such as delivery date and quantity should still come from the case/quote/proof record, while process defaults such as direct shipping, pattern output, print settings, acrylic plate type, and notes should live in the template so sales can maintain them without code changes.

## Canonical Rule

- Saved proof request form values are always authoritative.
- Case-specific upstream defaults are used for fields like planned delivery date and planned quantity.
- Template defaults are used for standard instruction fields and as fallback when upstream has no value.
- Stored boolean defaults from a proof request row are not meaningful unless true; false is the DB default and should not override template defaults.
- Sales users may edit templates they can see.
- The standard public acrylic proof request template must ship with a complete set of defaults for all existing field keys, including file fields using a non-file textual placeholder.

## Scope In

- Proof template edit permission.
- Template default-value editor UX.
- Proof request form default merge rule for boolean instruction fields.

## Scope Out

- No new template versioning model.
- No cost-grid-to-proof-field extraction beyond the existing upstream field defaults.

## Acceptance Criteria

- A sales user can update a visible proof request template.
- Select-type template fields use dropdown options when editing default values.
- Template defaults appear on the proof request form when the field has no saved value and no stronger case-specific upstream value.
- Production backend and admin frontend typechecks pass.
- Template `1` has non-empty `default_value` for every existing field key.
